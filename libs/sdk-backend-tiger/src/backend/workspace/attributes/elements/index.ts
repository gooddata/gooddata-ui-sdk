// (C) 2019-2026 GoodData Corporation

import { invariant } from "ts-invariant";

import {
    type DependsOn,
    type DependsOnDateFilter,
    type DependsOnMatchFilter,
    type ElementsRequest,
} from "@gooddata/api-client-tiger";
import { ActionsApi_ComputeLabelElementsPost } from "@gooddata/api-client-tiger/endpoints/labelElements";
import { InMemoryPaging, ServerPaging } from "@gooddata/sdk-backend-base";
import {
    type FilterWithResolvableElements,
    type IElementsQuery,
    type IElementsQueryAttributeFilter,
    type IElementsQueryFactory,
    type IElementsQueryOptions,
    type IElementsQueryResult,
    type IFilterElementsQuery,
    type IPagedResource,
    NotSupported,
    UnexpectedError,
    isElementsQueryOptionsElementsByValue,
    isValueBasedElementsQueryOptionsElements,
} from "@gooddata/sdk-backend-spi";
import {
    type DateAttributeGranularity,
    type IAbsoluteDateFilter,
    type IAbsoluteGranularityDateFilter,
    type IArbitraryAttributeFilter,
    type IAttributeElement,
    type IAttributeFilter,
    type IMatchAttributeFilter,
    type IParameterizedDateFilter,
    type IRelativeDateFilter,
    type MatchFilterOperator,
    type ObjRef,
    filterAttributeElements,
    filterIsEmpty,
    filterObjRef,
    isArbitraryAttributeFilter,
    isAttributeElementsByRef,
    isAttributeFilter,
    isAttributeFilterWithSelection,
    isComputedAttributeRef,
    isIdentifierRef,
    isMatchAttributeFilter,
    isNegativeAttributeFilter,
    objRefToString,
} from "@gooddata/sdk-model";

import { TigerCancellationConverter } from "../../../../cancelation/index.js";
import { attributeNumberFormat } from "../../../../convertors/fromBackend/attributeNumberFormat.js";
import { dateValueGranularity } from "../../../../convertors/fromBackend/computedAttributeDateGranularity.js";
import {
    createDateValueFormatter,
    guardDateValueFormatter,
} from "../../../../convertors/fromBackend/dateFormatting/dateValueFormatter.js";
import { createDateValueNormalizer } from "../../../../convertors/fromBackend/dateFormatting/dateValueNormalizer.js";
import { type FormattingLocale } from "../../../../convertors/fromBackend/dateFormatting/defaultDateFormatter.js";
import { type DateFormatter } from "../../../../convertors/fromBackend/dateFormatting/types.js";
import { isSupportedTigerGranularity } from "../../../../convertors/fromBackend/dateGranularityConversions.js";
import { toLabelQualifier, toObjQualifier } from "../../../../convertors/toBackend/ObjRefConverter.js";
import { type TigerAuthenticatedCallGuard } from "../../../../types/index.js";

import { getRelativeDateFilterShiftedValues } from "./date.js";
import { mapDashboardDateFilterToDependentDateFilter } from "./dependentDateFilters.js";

const MATCH_OPERATOR_TO_TIGER: Record<MatchFilterOperator, "STARTS_WITH" | "ENDS_WITH" | "CONTAINS"> = {
    startsWith: "STARTS_WITH",
    endsWith: "ENDS_WITH",
    contains: "CONTAINS",
};

/**
 * The collectLabelElements API takes labels and computed attributes by bare id, so an id shared by
 * both is ambiguous and resolves label-first. The optional `type` discriminator resolves the
 * ambiguity; state it for a computed attribute (its fabricated display form ref carries the
 * "computedAttribute" type) and leave it out otherwise — for a label the default resolution is
 * already correct, and an explicit "label" would only invalidate every recorded request body.
 */
function toElementsLabelType(ref: ObjRef): "computedAttribute" | undefined {
    return isIdentifierRef(ref) && ref.type === "computedAttribute" ? "computedAttribute" : undefined;
}

/**
 * Elements query result that carries the number format of the element values on every page.
 */
class TigerElementsQueryResult implements IElementsQueryResult {
    constructor(
        private readonly page: IPagedResource<IAttributeElement>,
        public readonly numberFormat: string | undefined,
    ) {}

    get items(): IAttributeElement[] {
        return this.page.items;
    }
    get limit(): number {
        return this.page.limit;
    }
    get offset(): number {
        return this.page.offset;
    }
    get totalCount(): number {
        return this.page.totalCount;
    }
    get cacheId(): string | undefined {
        return this.page.cacheId;
    }

    next = async (): Promise<IElementsQueryResult> =>
        new TigerElementsQueryResult(await this.page.next(), this.numberFormat);

    goTo = async (pageIndex: number): Promise<IElementsQueryResult> =>
        new TigerElementsQueryResult(await this.page.goTo(pageIndex), this.numberFormat);

    all = (): Promise<IAttributeElement[]> => this.page.all();

    allSorted = (
        compareFn: (a: IAttributeElement, b: IAttributeElement) => number,
    ): Promise<IAttributeElement[]> => this.page.allSorted(compareFn);
}

export class TigerWorkspaceElements implements IElementsQueryFactory {
    constructor(
        private readonly authCall: TigerAuthenticatedCallGuard,
        public readonly workspace: string,
        private readonly dateFormatter: DateFormatter,
    ) {}

    public forDisplayForm(ref: ObjRef): IElementsQuery {
        return new TigerWorkspaceElementsQuery(this.authCall, ref, this.workspace, this.dateFormatter);
    }

    public forFilter(filter: FilterWithResolvableElements): IFilterElementsQuery {
        return new TigerWorkspaceFilterElementsQuery(this.authCall, filter);
    }
}

class TigerWorkspaceElementsQuery implements IElementsQuery {
    private limit: number = 100;
    private offset: number = 0;
    private signal: AbortSignal | null = null;
    private options: IElementsQueryOptions | undefined;
    private attributeFilters: IElementsQueryAttributeFilter[] | undefined;
    private dateFilters:
        | (
              | IRelativeDateFilter
              | IAbsoluteDateFilter
              | IAbsoluteGranularityDateFilter
              | IParameterizedDateFilter
          )[]
        | undefined;
    private validateBy: ObjRef[] | undefined;

    constructor(
        private readonly authCall: TigerAuthenticatedCallGuard,
        private readonly ref: ObjRef,
        private readonly workspace: string,
        private readonly dateFormatter: DateFormatter,
    ) {}

    public withSignal(signal: AbortSignal): IElementsQuery {
        this.signal = signal;
        return this;
    }

    public withLimit(limit: number): IElementsQuery {
        invariant(limit > 0, `limit must be a positive number, got: ${limit}`);

        this.limit = limit;

        return this;
    }

    public withOffset(offset: number): IElementsQuery {
        this.offset = offset;
        return this;
    }

    public withAttributeFilters(filters: IElementsQueryAttributeFilter[]): IElementsQuery {
        this.attributeFilters = filters;
        return this;
    }

    public withDateFilters(
        filters: (
            | IRelativeDateFilter
            | IAbsoluteDateFilter
            | IAbsoluteGranularityDateFilter
            | IParameterizedDateFilter
        )[],
    ): IElementsQuery {
        this.dateFilters = filters;
        return this;
    }

    public withMeasures(): IElementsQuery {
        throw new NotSupported(
            "withMeasures is not supported in sdk-backend-tiger yet. Use withAvailableElementsOnly instead.",
        );
    }

    public withAvailableElementsOnly(validateBy: ObjRef[]): IElementsQuery {
        this.validateBy = validateBy.length > 0 ? validateBy : undefined;
        return this;
    }

    public withOptions(options: IElementsQueryOptions): IElementsQuery {
        this.options = options;
        return this;
    }

    public async query(): Promise<IElementsQueryResult> {
        return this.queryWorker(this.options);
    }

    private getExactFilterSpec(options: IElementsQueryOptions): Partial<ElementsRequest> {
        const { elements } = options;
        if (elements) {
            invariant(
                isValueBasedElementsQueryOptionsElements(elements),
                "Specifying elements by URIs is not supported. Use specification by value instead.",
            );

            return isElementsQueryOptionsElementsByValue(elements)
                ? {
                      exactFilter: elements.values as string[],
                      filterBy: {
                          labelType: "REQUESTED",
                      },
                  }
                : {
                      exactFilter: elements.primaryValues as string[],
                      filterBy: {
                          labelType: "PRIMARY",
                      },
                  };
        }

        return {};
    }

    private getDependsOnSpec(): Partial<ElementsRequest> {
        const { attributeFilters, dateFilters } = this;

        let result: Array<DependsOn | DependsOnDateFilter | DependsOnMatchFilter> = [];
        if (attributeFilters) {
            const selectionFilters = attributeFilters
                // Only include non-empty selection-based parent filters
                .filter(
                    (filter) =>
                        isAttributeFilterWithSelection(filter.attributeFilter) &&
                        !filterIsEmpty(filter.attributeFilter),
                )
                .map((filter) => {
                    const { attributeFilter } = filter;
                    const complementFilter = isNegativeAttributeFilter(attributeFilter);
                    const labelRef = filterObjRef(attributeFilter);
                    const label = objRefToString(labelRef);
                    const type = toElementsLabelType(labelRef);
                    const elements = filterAttributeElements(attributeFilter)!;
                    const values = isAttributeElementsByRef(elements) ? elements.uris : elements.values;

                    return {
                        label,
                        ...(type && { type }),
                        values: values,
                        complementFilter,
                    };
                });

            result = [...result, ...selectionFilters];

            const arbitraryFilters = attributeFilters
                .filter(
                    (
                        filter,
                    ): filter is IElementsQueryAttributeFilter & {
                        attributeFilter: IArbitraryAttributeFilter;
                    } =>
                        isArbitraryAttributeFilter(filter.attributeFilter) &&
                        !filterIsEmpty(filter.attributeFilter),
                )
                .map((filter) => {
                    const { label, values, negativeSelection } =
                        filter.attributeFilter.arbitraryAttributeFilter;
                    const type = toElementsLabelType(label);

                    return {
                        label: objRefToString(label),
                        ...(type && { type }),
                        values,
                        complementFilter: negativeSelection ?? false,
                    };
                });

            result = [...result, ...arbitraryFilters];

            const matchFilters: DependsOnMatchFilter[] = attributeFilters
                .filter(
                    (
                        filter,
                    ): filter is IElementsQueryAttributeFilter & { attributeFilter: IMatchAttributeFilter } =>
                        isMatchAttributeFilter(filter.attributeFilter),
                )
                .map((filter) => {
                    const { label, literal, operator, caseSensitive, negativeSelection } =
                        filter.attributeFilter.matchAttributeFilter;

                    return {
                        matchFilter: {
                            matchAttributeFilter: {
                                label: toLabelQualifier(label),
                                literal,
                                matchType: MATCH_OPERATOR_TO_TIGER[operator],
                                ...(caseSensitive ? { caseSensitive } : {}),
                                ...(negativeSelection ? { negate: true } : {}),
                            },
                        },
                    };
                });

            result = [...result, ...matchFilters];
        }

        if (dateFilters) {
            const dependsOn: DependsOnDateFilter[] = dateFilters.map(
                mapDashboardDateFilterToDependentDateFilter,
            );

            result = [...result, ...dependsOn];
        }
        return result.length > 0 ? { dependsOn: result } : {};
    }

    private buildElementsRequest(
        options: IElementsQueryOptions | undefined,
        labelIdentifier: string,
        cacheId: string | undefined,
    ): ElementsRequest {
        const labelType = toElementsLabelType(this.ref);
        return {
            label: labelIdentifier,
            ...(labelType && { type: labelType }),
            ...(options?.complement && { complementFilter: options.complement }),
            ...(options?.filter && { patternFilter: options.filter }),
            ...this.getExactFilterSpec(options ?? {}),
            ...this.getDependsOnSpec(),
            ...(options?.excludePrimaryLabel && {
                excludePrimaryLabel: options.excludePrimaryLabel,
            }),
            ...(options?.order && {
                sortOrder: options.order === "asc" ? "ASC" : "DESC",
            }),
            ...(this.validateBy && { validateBy: this.validateBy.map(this.mapValidationItems) }),
            ...(cacheId && { cacheId: cacheId }),
            ...(options?.filterByPrimaryLabel && {
                filterBy: {
                    labelType: "PRIMARY",
                },
            }),
        };
    }

    private mapElementToAttributeElement(
        element: { title: string | null; primaryTitle?: string | null },
        shouldFormatTitle: boolean,
        dateValueFormatter: ReturnType<typeof createDateValueFormatter>,
        dateValueNormalizer: ReturnType<typeof createDateValueNormalizer>,
        sdkGranularity: DateAttributeGranularity | undefined,
        locale: FormattingLocale,
        pattern: string,
        timezone: string | undefined,
    ): IAttributeElement {
        let objWithFormatted = {};

        if (shouldFormatTitle && sdkGranularity) {
            const formattedTitle = dateValueFormatter(
                element.title,
                sdkGranularity,
                locale,
                pattern,
                timezone,
            );
            const normalizedValue = dateValueNormalizer(element.title, sdkGranularity, locale, timezone);
            // a null value is formatted and normalized to "", which is no formatted value: leaving it out lets
            // consumers fall back to the empty value placeholder
            objWithFormatted = {
                ...(formattedTitle ? { formattedTitle } : {}),
                ...(normalizedValue ? { normalizedValue } : {}),
            };
        }

        return {
            title: element.title,
            uri: element.primaryTitle ?? element.title,
            ...objWithFormatted,
        };
    }

    private async queryWorker(options: IElementsQueryOptions | undefined): Promise<IElementsQueryResult> {
        const { ref } = this;
        if (!isIdentifierRef(ref)) {
            throw new UnexpectedError("Tiger backend does not allow referencing objects by URI");
        }

        // resolved from the first response; the same for every page of the query
        let numberFormat: string | undefined;
        // When the format cannot be applied, values of a computed attribute are shown raw and values of a date
        // attribute are formatted by the default pattern. One formatter serves every page, so a failing format
        // is applied and reported only once.
        const isComputedAttribute = isComputedAttributeRef(ref);
        const dateValueFormatter = guardDateValueFormatter(
            createDateValueFormatter(this.dateFormatter),
            ref.identifier,
            isComputedAttribute ? "rawValue" : "defaultPattern",
        );

        const paging = await ServerPaging.for(
            async ({ offset, limit, cacheId }) => {
                const elementsRequest = this.buildElementsRequest(options, ref.identifier, cacheId);

                const response = await this.authCall((client) => {
                    return ActionsApi_ComputeLabelElementsPost(
                        client.axios,
                        "",
                        {
                            limit: limit,
                            offset: offset,
                            elementsRequest,
                            workspaceId: this.workspace,
                        },
                        {
                            ...new TigerCancellationConverter(this.signal).forAxios(),
                        },
                    );
                });

                const {
                    paging,
                    elements,
                    format,
                    granularity,
                    cacheId: responseCacheId,
                    numberFormat: responseNumberFormat,
                    dataType,
                } = response.data;

                numberFormat = attributeNumberFormat(responseNumberFormat, dataType);

                // Only date attributes carry a granularity, date computed attributes do not carry it yet and
                // fall back to a default one. Values of other attributes and of granularities the SDK does not
                // model are not formatted.
                const sdkGranularity = dateValueGranularity(granularity, dataType, isComputedAttribute);
                if (granularity && !isSupportedTigerGranularity(granularity)) {
                    invariant.warn(
                        `Unsupported tiger date granularity "${granularity}" — values of the "${ref.identifier}" attribute are not formatted.`,
                    );
                }
                const locale = format?.locale as FormattingLocale;
                const pattern = format?.pattern as string;
                // the same timezone handling as for the values in execution results
                const timezone = format?.timezone;
                const shouldFormatTitle = !!(sdkGranularity && format);
                const dateValueNormalizer = createDateValueNormalizer();

                return {
                    items: elements.map((element) =>
                        this.mapElementToAttributeElement(
                            element,
                            shouldFormatTitle,
                            dateValueFormatter,
                            dateValueNormalizer,
                            sdkGranularity,
                            locale,
                            pattern,
                            timezone,
                        ),
                    ),
                    totalCount: paging.total,
                    cacheId: responseCacheId,
                };
            },
            this.limit,
            this.offset,
            this.options?.cacheId,
        );

        // Only results that have a number format to carry get the elements-specific page object; every other
        // result stays the plain server paging, the same as the results of every other query service.
        return numberFormat === undefined ? paging : new TigerElementsQueryResult(paging, numberFormat);
    }

    private mapValidationItems(item: ObjRef) {
        return toObjQualifier(item).identifier;
    }
}

class TigerWorkspaceFilterElementsQuery implements IFilterElementsQuery {
    private limit: number = 100;
    private offset: number = 0;

    constructor(
        _authCall: TigerAuthenticatedCallGuard,
        private readonly filter: IAttributeFilter | IRelativeDateFilter,
    ) {}

    // oxlint-disable-next-line sonarjs/no-identical-functions
    public withLimit(limit: number): IFilterElementsQuery {
        invariant(limit > 0, `limit must be a positive number, got: ${limit}`);

        this.limit = limit;

        return this;
    }

    public withOffset(offset: number): IFilterElementsQuery {
        this.offset = offset;
        return this;
    }

    public async query(): Promise<IElementsQueryResult> {
        if (isAttributeFilter(this.filter)) {
            return this.queryAttributeFilterElements();
        } else {
            return this.queryDateFilterElements();
        }
    }

    private async queryAttributeFilterElements(): Promise<IElementsQueryResult> {
        const selectedElements = filterAttributeElements(this.filter) || { values: [] };
        // Tiger supports only elements by value, but KD sends them in format of elementsByRef so we need to handle both formats in the same way
        const values = isAttributeElementsByRef(selectedElements)
            ? selectedElements.uris
            : selectedElements.values;

        const elements = values.map((element): IAttributeElement => ({
            title: element,
            uri: element,
        }));

        return Promise.resolve(new InMemoryPaging<IAttributeElement>(elements, this.limit, this.offset));
    }

    private async queryDateFilterElements(): Promise<IElementsQueryResult> {
        const relativeDateFilters = getRelativeDateFilterShiftedValues(new Date(), this.filter as any);

        const items: IAttributeElement[] = relativeDateFilters.map((relativeDateFilter: string) => ({
            title: relativeDateFilter,
            uri: relativeDateFilter,
        }));

        return Promise.resolve(new InMemoryPaging<IAttributeElement>(items, this.limit, this.offset));
    }
}
