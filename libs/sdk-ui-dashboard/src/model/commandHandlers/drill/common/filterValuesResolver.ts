// (C) 2021-2026 GoodData Corporation

import { invariant } from "ts-invariant";

import { type IAnalyticalBackend } from "@gooddata/sdk-backend-spi";
import {
    type DateFilterOfAnyType,
    type DatePeriodLiteral,
    type IAbsoluteGranularityDateFilter,
    type IAttributeElement,
    type IAttributeFilter,
    type IRelativeDateFilter,
    type WeekStart,
    attributeElementsCount,
    filterAttributeElements,
    filterObjRef,
    isAbsoluteDateFilter,
    isAbsoluteGranularityDateFilter,
    isAttributeFilter,
    isDateFilterOfAnyType,
    isObjRef,
    isRelativeDateFilter,
    objRefToString,
} from "@gooddata/sdk-model";
import { _isEmpty } from "@gooddata/util";

import {
    type IResolvedAttributeFilterValues,
    type IResolvedDateFilterValue,
    type IResolvedFilterValues,
    type ResolvableFilter,
} from "../../../types/commonTypes.js";

import { periodLiteralToFirstDay, periodLiteralToLastDay } from "./periodDays.js";

const MAX_ELEMENTS_COUNT_PER_REQUEST = 500; // should cover all attribute filters created by UI where we have 500 elements limit

/**
 * Resolves filter values
 *
 * @param filters - Filters with resolvable values
 *  = all selected elements of attribute filter
 *  + from/to limits of relative date filter
 *  + from/to limits of absolute date filter
 *  + first and last day of absolute date filter with granularity; an empty string stands for the
 *    missing side of an open range. The resolution fails for a period that is not valid.
 *  @param backend - Analytical backend instance
 *  @param workspace - Workspace id
 *  @param options - `weekStart` is the first day of the week; required when a filter has whole weeks,
 *    as their days depend on it, and the resolution fails without it
 * @returns Map of resolved filter values per filter's identifier (date dimension ref or attribute DF ref)
 * @alpha
 */
export async function resolveFilterValues(
    filters: ResolvableFilter[],
    backend?: IAnalyticalBackend,
    workspace?: string,
    options: { weekStart?: WeekStart } = {},
): Promise<IResolvedFilterValues> {
    const promises: Promise<IResolvedDateFilterValue | IResolvedAttributeFilterValues | undefined>[] =
        filters.map((filter) => {
            if (isAbsoluteDateFilter(filter)) {
                const resolved: IResolvedDateFilterValue = {
                    from: filter.absoluteDateFilter.from,
                    to: filter.absoluteDateFilter.to,
                };
                return Promise.resolve(resolved);
            }

            if (isAbsoluteGranularityDateFilter(filter)) {
                return Promise.resolve(resolveAbsoluteGranularityDateFilterValues(filter, options.weekStart));
            }

            invariant(backend, `backend needs to be provided for this type of filter: ${filter}`);
            invariant(workspace, `workspace needs to be provided for this type of filter: ${filter}`);
            if (isAttributeFilter(filter)) {
                return resolveAttributeFilterValues(filter, backend, workspace);
            } else if (isRelativeDateFilter(filter)) {
                return resolveRelativeDateFilterValues(filter, backend, workspace);
            }
            return Promise.resolve(undefined);
        });
    return Promise.all(promises).then((resolvedValues) => {
        const resolvedValuesMap: IResolvedFilterValues = {
            dateFilters: [],
            attributeFilters: {},
        };
        return resolvedValues.reduce((result, _resolvedValue, index): IResolvedFilterValues => {
            const filter = filters[index];
            const ref = filterObjRef(filter);
            invariant(ref, `filter without reference not supported: ${filter}`);
            if (isDateFilterOfAnyType(filter)) {
                const value = getResolvedFilterValues(resolvedValues, filter, index);
                if (value) {
                    result.dateFilters.push(value);
                }
            }
            if (isAttributeFilter(filter)) {
                const refString = objRefToString(ref);
                const value = getResolvedFilterValues(resolvedValues, filter, index);
                if (value) {
                    result.attributeFilters[refString] = value;
                }
            }
            return result;
        }, resolvedValuesMap);
    });
}

/**
 * Stands for the missing side of an open range.
 */
const OPEN_RANGE_BOUNDARY = "";

function resolveAbsoluteGranularityDateFilterValues(
    filter: IAbsoluteGranularityDateFilter,
    weekStart: WeekStart | undefined,
): IResolvedDateFilterValue {
    const { granularity, from, to } = filter.absoluteGranularityDateFilter;

    return {
        from: resolvedDay(filter, from, periodLiteralToFirstDay(granularity, from, weekStart)),
        to: resolvedDay(filter, to, periodLiteralToLastDay(granularity, to, weekStart)),
    };
}

/**
 * A period that is not valid fails the resolution: neither its literal nor an empty string, which
 * stands for an open range, is a day the receiver could use.
 */
function resolvedDay(
    filter: IAbsoluteGranularityDateFilter,
    period: DatePeriodLiteral | undefined,
    day: string | undefined,
): string {
    if (period === undefined) {
        return OPEN_RANGE_BOUNDARY;
    }
    invariant(
        day,
        `period '${period}' of granularity '${filter.absoluteGranularityDateFilter.granularity}' cannot be resolved to a day`,
    );
    return day;
}

async function resolveRelativeDateFilterValues(
    filter: IRelativeDateFilter,
    backend: IAnalyticalBackend,
    workspace: string,
) {
    let foundDayDisplayForm;
    if (isObjRef(filter.relativeDateFilter.dataSet)) {
        const dataSet = await backend
            .workspace(workspace)
            .catalog()
            .forDataset(filter.relativeDateFilter.dataSet)
            .withGroups(false)
            .load();

        if (dataSet.dateDatasets()[0]) {
            const dateDataSetAttributes = dataSet.dateDatasets()[0].dateAttributes;
            const foundDayAttribute = dateDataSetAttributes.find(
                (dateDataSetAttr) => dateDataSetAttr.granularity === "GDC.time.date",
            );
            foundDayDisplayForm = foundDayAttribute?.defaultDisplayForm;
        }
    }

    const attributesService = backend.workspace(workspace).attributes();
    const elementsQuery = attributesService.elements().forFilter(filter, foundDayDisplayForm?.ref);
    const elements = await elementsQuery.query();

    // No matching elements (e.g. the filter resolves to an empty range) — skip this filter rather
    // than crashing on items[0], which would fail the whole drill with a generic "Failed to load URL".
    if (elements.items.length === 0) {
        return undefined;
    }

    // check for next page to see if we need to use skipped response
    const hasNextPage = elements.limit + elements.offset < elements.totalCount;
    // last page of the response to get last element
    const result = hasNextPage
        ? await elements.goTo(Math.ceil(elements.totalCount / elements.limit) - 1)
        : elements;

    return {
        from: elements.items[0].title,
        to: getLastTitle(result.items),
    };
}

async function resolveAttributeFilterValues(
    filter: IAttributeFilter,
    backend: IAnalyticalBackend,
    workspace: string,
): Promise<IResolvedAttributeFilterValues> {
    const result: IResolvedAttributeFilterValues = {};
    const attributesService = backend.workspace(workspace).attributes();
    const elementsQuery = attributesService.elements().forFilter(filter);
    const selectedElements = filterAttributeElements(filter);
    if (!selectedElements) {
        return result;
    }
    const selectedElementsCount = attributeElementsCount(selectedElements);
    // nothing to resolve at all (eg. ALL filter)
    if (selectedElementsCount === 0) {
        return result;
    }
    const requestLimit = Math.min(selectedElementsCount, MAX_ELEMENTS_COUNT_PER_REQUEST);
    let elementsPage = await elementsQuery.withLimit(requestLimit).query();
    const elements: IAttributeElement[] = [];

    while (!_isEmpty(elementsPage.items)) {
        elements.push(...elementsPage.items);
        elementsPage = await elementsPage.next();
    }
    return elements.reduce((map, element) => {
        //Object keys in JavaScript are, always strings
        //console.log(map["null"]===map[null]); // true
        const key = element.uri === null ? "null" : element.uri;
        map[key] = element.title;
        return map;
    }, result);
}

// to handle the fact, that array of promises' results is combining two different types
function getResolvedFilterValues(
    array: (IResolvedDateFilterValue | IResolvedAttributeFilterValues | undefined)[],
    filter: IAttributeFilter,
    index: number,
): IResolvedAttributeFilterValues | undefined;
function getResolvedFilterValues(
    array: (IResolvedDateFilterValue | IResolvedAttributeFilterValues | undefined)[],
    filter: DateFilterOfAnyType,
    index: number,
): IResolvedDateFilterValue | undefined;
function getResolvedFilterValues(
    array: (IResolvedDateFilterValue | IResolvedAttributeFilterValues | undefined)[],
    filter: IAttributeFilter | DateFilterOfAnyType,
    index: number,
): IResolvedAttributeFilterValues | IResolvedDateFilterValue | undefined {
    if (isDateFilterOfAnyType(filter)) {
        return array[index];
    }
    return array[index];
}

function getLastTitle(items: IAttributeElement[]): string | null {
    return items.length > 0 ? items[items.length - 1].title : null;
}
