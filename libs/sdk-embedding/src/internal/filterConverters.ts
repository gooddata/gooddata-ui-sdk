// (C) 2020-2026 GoodData Corporation

import {
    type DatePeriodGranularity,
    type DatePeriodLiteral,
    type EmptyValues,
    type ILowerBoundedFilter,
    type IUpperBoundedFilter,
    type ObjRef,
    type ObjectType,
    idRef,
    isDatePeriodGranularity,
    isValidDatePeriodRange,
} from "@gooddata/sdk-model";
import { _isEmpty } from "@gooddata/util";

import {
    type DateFilterItemOfAnyType,
    type FilterItem,
    type IArbitraryAttributeFilterItem,
    type IMatchAttributeFilterItem,
    type IMeasureValueFilter,
    type INegativeAttributeFilter,
    type IPositiveAttributeFilter,
    type IRankingFilter,
    isAbsoluteDateFilter,
    isAbsoluteGranularityDateFilter,
    isArbitraryAttributeFilterItem,
    isAttributeFilter,
    isDateFilterOfAnyType,
    isMatchAttributeFilterItem,
    isMeasureValueFilter,
    isNegativeAttributeFilter,
    isParameterizedDateFilter,
    isPositiveAttributeFilter,
    isRankingFilter,
    isRelativeDateFilter,
    isRemoveAttributeFilter,
    isRemoveDateFilter,
    isRemoveMeasureValueFilter,
    isRemoveRankingFilter,
} from "../iframe/EmbeddedGdc.js";
import {
    type ILocalIdentifierQualifier,
    type MeasureValueFilterCondition,
    type ObjQualifier,
    type RankingFilterOperator,
    isLocalIdentifierQualifier,
    isObjIdentifierQualifier,
    isObjectUriQualifier,
} from "../iframe/legacyTypes.js";

const EXTERNAL_DATE_FILTER_FORMAT = "YYYY-MM-DD";

/**
 * What an attribute filter's `displayForm` identifier points at: a label or a computed attribute.
 * A computed attribute is referenced directly, so this is the only thing that tells the two apart.
 */
export type DisplayFormRefType = "displayForm" | "computedAttribute";

/**
 * Resolves the display form reference type from the (optional) type carried by an identifier qualifier.
 * Only `computedAttribute` is significant; anything else, including a missing type, is a label.
 */
export function toDisplayFormRefType(type: ObjectType | undefined): DisplayFormRefType {
    return type === "computedAttribute" ? "computedAttribute" : "displayForm";
}

export interface ITransformedArbitraryAttributeFilter {
    dfIdentifier: string;
    /**
     * Whether `dfIdentifier` names a label or a computed attribute. Undefined only for legacy uri-based
     * references; consumers treat it as a label.
     */
    dfType?: DisplayFormRefType;
    values: string[];
    negativeSelection?: boolean;
}

export interface ITransformedMatchAttributeFilter {
    dfIdentifier: string;
    /**
     * Whether `dfIdentifier` names a label or a computed attribute.
     */
    dfType?: DisplayFormRefType;
    operator: "contains" | "startsWith" | "endsWith";
    literal: string;
    caseSensitive?: boolean;
    negativeSelection?: boolean;
}

export interface IExternalFiltersObject {
    attributeFilters: ITransformedAttributeFilterItem[];
    dateFilters: Array<
        | ITransformedDateFilterItem
        | ITransformedParameterizedDateFilterItem
        | ITransformedAbsoluteGranularityDateFilterItem
    >;
    rankingFilter?: ITransformedRankingFilter;
    arbitraryAttributeFilters?: ITransformedArbitraryAttributeFilter[];
    matchAttributeFilters?: ITransformedMatchAttributeFilter[];
    measureValueFilters?: ITransformedMeasureValueFilter[];
}

export interface ITransformedRankingFilter {
    measureLocalIdentifier: string;
    attributeLocalIdentifiers?: string[];
    operator: RankingFilterOperator;
    value: number;
    strictLimitOfRows?: boolean;
}

export interface ITransformedMeasureValueFilter {
    measureIdentifier: string;
    localIdentifier?: string;
    conditions?: MeasureValueFilterCondition[];
    dimensionality?: ObjQualifier[];
}

export interface ITransformedDateFilterItem {
    granularity?: string;
    from: string | number;
    to: string | number;
    boundedFilter?: IUpperBoundedFilter | ILowerBoundedFilter;
    emptyValueHandling?: EmptyValues;
    datasetUri?: string;
    datasetIdentifier?: string;
    localIdentifier?: string; // to support multiple date filters
}

/**
 * A date filter that references a period. It has no range: the backend resolves the period's range.
 */
export interface ITransformedParameterizedDateFilterItem {
    parameterRef: ObjRef;
    datasetUri?: string;
    datasetIdentifier?: string;
    emptyValueHandling?: EmptyValues;
    localIdentifier?: string;
}

function isTransformedParameterizedDateFilterItem(
    dateFilter:
        | ITransformedDateFilterItem
        | ITransformedParameterizedDateFilterItem
        | ITransformedAbsoluteGranularityDateFilterItem,
): dateFilter is ITransformedParameterizedDateFilterItem {
    return "parameterRef" in dateFilter;
}

/**
 * An absolute date filter with granularity: a range of whole weeks, months, quarters or years. Unlike
 * {@link ITransformedDateFilterItem}, the range may be open on one side.
 */
export interface ITransformedAbsoluteGranularityDateFilterItem {
    type: "absoluteGranularity";
    granularity: DatePeriodGranularity;
    from?: DatePeriodLiteral;
    to?: DatePeriodLiteral;
    emptyValueHandling?: EmptyValues;
    datasetUri?: string;
    datasetIdentifier?: string;
    localIdentifier?: string;
}

export interface ITransformedAttributeFilterItem {
    negativeSelection: boolean;
    attributeElements: string[];
    dfIdentifier?: string;
    /**
     * Whether `dfIdentifier` names a label or a computed attribute. Undefined when the filter is
     * referenced by uri; consumers treat it as a label.
     */
    dfType?: DisplayFormRefType;
    dfUri?: string;
    displayAsLabel?: ObjRef;
}

const DATE_FORMAT_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const DATE_FORMAT_REGEX_TIME_SUPPORT = /^\d{4}-\d{2}-\d{2}( \d{2}:\d{2})?$/;
// When second granularities are enabled, absolute date filters may carry second precision - (YYYY-MM-DD HH:mm:ss)
const DATE_FORMAT_REGEX_TIME_SUPPORT_WITH_SECONDS = /^\d{4}-\d{2}-\d{2}( \d{2}:\d{2}(:\d{2})?)?$/;
export const ALL_TIME_GRANULARITY = "ALL_TIME_GRANULARITY";
const EMPTY_VALUES: readonly EmptyValues[] = ["include", "exclude", "only"];

export type ITransformedFilterItem = ITransformedDateFilterItem | ITransformedAttributeFilterItem;

function validateDataSet(dataSet: ObjQualifier | undefined): boolean {
    if (!dataSet) {
        return false;
    }

    const { uri, identifier } = getObjectUriIdentifier(dataSet);
    return typeof uri === "string" || typeof identifier === "string";
}

function getAbsoluteDateValueFormatRegex(isTimeSupported: boolean, isSecondsSupported: boolean): RegExp {
    if (!isTimeSupported) {
        return DATE_FORMAT_REGEX;
    }
    return isSecondsSupported ? DATE_FORMAT_REGEX_TIME_SUPPORT_WITH_SECONDS : DATE_FORMAT_REGEX_TIME_SUPPORT;
}

function isValidDateFilterFormat(
    filterItem: DateFilterItemOfAnyType,
    shouldValidateDataSet: boolean = true,
    isTimeSupported: boolean = false,
    isSecondsSupported: boolean = false,
): boolean {
    if (isAbsoluteDateFilter(filterItem)) {
        const {
            absoluteDateFilter: { from, to, dataSet, emptyValueHandling },
        } = filterItem;

        const isValidDataSet = shouldValidateDataSet ? validateDataSet(dataSet) : true;
        const valueFormatRegex = getAbsoluteDateValueFormatRegex(isTimeSupported, isSecondsSupported);
        return (
            isValidDataSet &&
            (emptyValueHandling === undefined || EMPTY_VALUES.includes(emptyValueHandling)) &&
            typeof from === "string" &&
            typeof to === "string" &&
            valueFormatRegex.test(from) &&
            valueFormatRegex.test(to)
        );
    } else if (isAbsoluteGranularityDateFilter(filterItem)) {
        const {
            absoluteGranularityDateFilter: { from, to, dataSet, granularity, emptyValueHandling },
        } = filterItem;

        const isValidDataSet = shouldValidateDataSet ? validateDataSet(dataSet) : true;
        // a range open on one side is not supported in embedding yet
        return (
            isValidDataSet &&
            from !== undefined &&
            to !== undefined &&
            (emptyValueHandling === undefined || EMPTY_VALUES.includes(emptyValueHandling)) &&
            isDatePeriodGranularity(granularity) &&
            isValidDatePeriodRange(granularity, from, to)
        );
    } else if (isRelativeDateFilter(filterItem)) {
        const {
            relativeDateFilter: { from, to, dataSet, emptyValueHandling },
        } = filterItem;

        const isValidDataSet = shouldValidateDataSet ? validateDataSet(dataSet) : true;
        return (
            isValidDataSet &&
            typeof from === "number" &&
            typeof to === "number" &&
            (emptyValueHandling === undefined || EMPTY_VALUES.includes(emptyValueHandling))
        );
    } else if (isParameterizedDateFilter(filterItem)) {
        const {
            parameterizedDateFilter: { dataSet, parameter, emptyValueHandling },
        } = filterItem;

        const isValidDataSet = shouldValidateDataSet ? validateDataSet(dataSet) : true;
        // because of untyped postMessages
        const isValidEmptyValueHandling =
            emptyValueHandling === undefined ||
            emptyValueHandling === "include" ||
            emptyValueHandling === "exclude" ||
            emptyValueHandling === "only";
        return (
            isValidDataSet &&
            isObjIdentifierQualifier(parameter) &&
            typeof parameter.identifier === "string" &&
            isValidEmptyValueHandling
        );
    }

    return false;
}

function isValidAttributeFilterFormat(filterItem: unknown): boolean {
    if (!isAttributeFilter(filterItem)) {
        return false;
    }

    if (isPositiveAttributeFilter(filterItem)) {
        const {
            positiveAttributeFilter: { displayForm, in: attributeElements, selectionMode = "multi" },
        } = filterItem;

        // because of untyped postMessages
        if (selectionMode !== "single" && selectionMode !== "multi") {
            return false;
        }
        const { uri, identifier } = getObjectUriIdentifier(displayForm);

        const validElementsForSelectionMode =
            selectionMode === "single" ? attributeElements.length <= 1 : attributeElements.length !== 0;

        return (
            (typeof uri === "string" || typeof identifier === "string") &&
            Array.isArray(attributeElements) &&
            validElementsForSelectionMode
        );
    } else if (isNegativeAttributeFilter(filterItem)) {
        const {
            negativeAttributeFilter: { displayForm, notIn: attributeElements, selectionMode = "multi" },
        } = filterItem;

        const { uri, identifier } = getObjectUriIdentifier(displayForm);

        const validSelectionMode = selectionMode === "multi";
        // attributeElements could be empty in case of setting All Value
        return (
            (typeof uri === "string" || typeof identifier === "string") &&
            Array.isArray(attributeElements) &&
            validSelectionMode
        );
    } else if (isArbitraryAttributeFilterItem(filterItem)) {
        return isValidArbitraryAttributeFilterFormat(filterItem);
    } else if (isMatchAttributeFilterItem(filterItem)) {
        return isValidMatchAttributeFilterFormat(filterItem);
    }
    return false;
}

function isValidRankingFilterOperator(operator: unknown): boolean {
    return operator === "TOP" || operator === "BOTTOM";
}

function isValidRankingFilterValue(value: unknown): boolean {
    return typeof value === "number" && value > 0 && value <= 99_999 && value % 1 === 0;
}

function isValidLocalIdentifier(localIdentifier: unknown): boolean {
    return isLocalIdentifierQualifier(localIdentifier) && typeof localIdentifier.localIdentifier === "string";
}

function isValidRankingFilterAttributes(attributes?: ILocalIdentifierQualifier[]): boolean {
    return (
        !attributes ||
        (Array.isArray(attributes) && attributes.length > 0 && attributes.every(isValidLocalIdentifier))
    );
}

function isValidRankingFilterFormat(rankingFilterItem: IRankingFilter): boolean {
    const { measure, attributes, value, operator, strictLimitOfRows } = rankingFilterItem.rankingFilter;
    return (
        isValidLocalIdentifier(measure) &&
        isValidRankingFilterAttributes(attributes) &&
        isValidRankingFilterOperator(operator) &&
        isValidRankingFilterValue(value) &&
        (strictLimitOfRows === undefined || typeof strictLimitOfRows === "boolean")
    );
}

const VALID_COMPARISON_OPERATORS = [
    "GREATER_THAN",
    "GREATER_THAN_OR_EQUAL_TO",
    "LESS_THAN",
    "LESS_THAN_OR_EQUAL_TO",
    "EQUAL_TO",
    "NOT_EQUAL_TO",
];

const VALID_RANGE_OPERATORS = ["BETWEEN", "NOT_BETWEEN"];

function isValidMeasureValueFilterCondition(condition: unknown): condition is MeasureValueFilterCondition {
    if (_isEmpty(condition)) {
        return false;
    }
    const candidate = condition as Partial<MeasureValueFilterCondition>;
    if ("comparison" in candidate && candidate.comparison) {
        const { operator, value } = candidate.comparison;
        return VALID_COMPARISON_OPERATORS.includes(operator) && typeof value === "number";
    }
    if ("range" in candidate && candidate.range) {
        const { operator, from, to } = candidate.range;
        return VALID_RANGE_OPERATORS.includes(operator) && typeof from === "number" && typeof to === "number";
    }
    return false;
}

function isValidMeasureValueFilterDimensionality(dimensionality: unknown): dimensionality is ObjQualifier[] {
    return (
        Array.isArray(dimensionality) &&
        dimensionality.every((item) => {
            const { uri, identifier } = getObjectUriIdentifier(item as ObjQualifier);
            return typeof uri === "string" || typeof identifier === "string";
        })
    );
}

function isValidMeasureValueFilterFormat(filterItem: IMeasureValueFilter): boolean {
    const { measure, localIdentifier, conditions, dimensionality, treatNullValuesAs } =
        filterItem.measureValueFilter;
    if (_isEmpty(measure) || !isObjIdentifierQualifier(measure)) {
        return false;
    }
    if (localIdentifier !== undefined && typeof localIdentifier !== "string") {
        return false;
    }
    if (treatNullValuesAs !== undefined && typeof treatNullValuesAs !== "number") {
        return false;
    }
    // Omitted or empty `conditions` clears the filter; otherwise every entry must be a valid condition.
    if (conditions !== undefined) {
        if (!Array.isArray(conditions)) {
            return false;
        }
        if (conditions.length > 0 && !conditions.every(isValidMeasureValueFilterCondition)) {
            return false;
        }
    }
    if (dimensionality !== undefined && !isValidMeasureValueFilterDimensionality(dimensionality)) {
        return false;
    }
    return true;
}

const VALID_MATCH_OPERATORS = ["contains", "startsWith", "endsWith"];

function isValidArbitraryAttributeFilterFormat(filterItem: IArbitraryAttributeFilterItem): boolean {
    const {
        arbitraryAttributeFilter: { displayForm, values, negativeSelection },
    } = filterItem;
    return (
        typeof displayForm?.identifier === "string" &&
        Array.isArray(values) &&
        values.every((v) => typeof v === "string") &&
        (negativeSelection === undefined || typeof negativeSelection === "boolean")
    );
}

function isValidMatchAttributeFilterFormat(filterItem: IMatchAttributeFilterItem): boolean {
    const {
        matchAttributeFilter: { displayForm, operator, literal },
    } = filterItem;
    return (
        typeof displayForm?.identifier === "string" &&
        typeof literal === "string" &&
        VALID_MATCH_OPERATORS.includes(operator)
    );
}

// `dataSet` is required in AD only.
// In AD, we call this function with `shouldValidateDataSet = true`
// In KD, we call this function with `shouldValidateDataSet = false`
function isValidFilterItemFormat(
    filterItem: unknown,
    shouldValidateDataSet: boolean = true,
    isTimeSupported: boolean = false,
    isSecondsSupported: boolean = false,
): boolean {
    if (isDateFilterOfAnyType(filterItem)) {
        return isValidDateFilterFormat(
            filterItem,
            shouldValidateDataSet,
            isTimeSupported,
            isSecondsSupported,
        );
    } else if (isAttributeFilter(filterItem)) {
        return isValidAttributeFilterFormat(filterItem);
    } else if (isRankingFilter(filterItem)) {
        return isValidRankingFilterFormat(filterItem);
    } else if (isMeasureValueFilter(filterItem)) {
        return isValidMeasureValueFilterFormat(filterItem);
    }
    return false;
}

function isValidRemoveFilterItemFormat(filterItem: unknown): boolean {
    if (isRemoveDateFilter(filterItem)) {
        const { dataSet } = filterItem;
        const { uri, identifier } = getObjectUriIdentifier(dataSet);
        return typeof uri === "string" || typeof identifier === "string";
    } else if (isRemoveAttributeFilter(filterItem)) {
        const { displayForm } = filterItem;
        const { uri, identifier } = getObjectUriIdentifier(displayForm);
        return typeof uri === "string" || typeof identifier === "string";
    } else if (isRemoveRankingFilter(filterItem)) {
        return true;
    } else if (isRemoveMeasureValueFilter(filterItem)) {
        const { measure, localIdentifier } = filterItem.removeMeasureValueFilter;
        if (!isObjIdentifierQualifier(measure) || typeof measure.identifier !== "string") {
            return false;
        }
        return localIdentifier === undefined || typeof localIdentifier === "string";
    }

    return false;
}

export function isValidRemoveFiltersFormat(filters: unknown[]): boolean {
    return !_isEmpty(filters) && filters.every(isValidRemoveFilterItemFormat);
}

export function isValidFiltersFormat(
    filters: unknown[],
    shouldValidateDataSet: boolean = true,
    isTimeSupported: boolean = false,
    isSecondsSupported: boolean = false,
): boolean {
    return (
        !_isEmpty(filters) &&
        filters.every((filter) =>
            isValidFilterItemFormat(filter, shouldValidateDataSet, isTimeSupported, isSecondsSupported),
        )
    );
}

function getObjectUriIdentifier(obj: ObjQualifier | undefined): {
    uri?: string;
    identifier?: string;
    type?: ObjectType;
} {
    if (!obj) {
        return {};
    }

    return {
        uri: isObjectUriQualifier(obj) ? obj.uri : undefined,
        identifier: isObjIdentifierQualifier(obj) ? obj.identifier : undefined,
        type: isObjIdentifierQualifier(obj) ? obj.type : undefined,
    };
}

/**
 * The `dfType` of a transformed attribute filter: present only for identifier-based references,
 * where it is the sole distinction between a label and a computed attribute.
 */
function getDfType(
    identifier: string | undefined,
    type: ObjectType | undefined,
): DisplayFormRefType | undefined {
    return identifier === undefined ? undefined : toDisplayFormRefType(type);
}

function transformDateFilterItem(
    dateFilterItem: DateFilterItemOfAnyType,
):
    | ITransformedDateFilterItem
    | ITransformedParameterizedDateFilterItem
    | ITransformedAbsoluteGranularityDateFilterItem
    | undefined {
    if (isAbsoluteDateFilter(dateFilterItem)) {
        const {
            absoluteDateFilter: { dataSet, from, to, emptyValueHandling },
            localIdentifier,
        } = dateFilterItem;
        const { uri: datasetUri, identifier: datasetIdentifier } = getObjectUriIdentifier(dataSet);
        return {
            to,
            from,
            ...(emptyValueHandling === undefined ? {} : { emptyValueHandling }),
            datasetUri,
            datasetIdentifier,
            ...(localIdentifier ? { localIdentifier } : {}),
        };
    } else if (isAbsoluteGranularityDateFilter(dateFilterItem)) {
        const {
            absoluteGranularityDateFilter: { dataSet, granularity, from, to, emptyValueHandling },
            localIdentifier,
        } = dateFilterItem;
        const { uri: datasetUri, identifier: datasetIdentifier } = getObjectUriIdentifier(dataSet);
        return {
            type: "absoluteGranularity",
            granularity,
            ...(from === undefined ? {} : { from }),
            ...(to === undefined ? {} : { to }),
            ...(emptyValueHandling === undefined ? {} : { emptyValueHandling }),
            datasetUri,
            datasetIdentifier,
            ...(localIdentifier ? { localIdentifier } : {}),
        };
    } else if (isRelativeDateFilter(dateFilterItem)) {
        const {
            relativeDateFilter: { granularity, dataSet, from, to, boundedFilter, emptyValueHandling },
            localIdentifier,
        } = dateFilterItem;
        const { uri: datasetUri, identifier: datasetIdentifier } = getObjectUriIdentifier(dataSet);
        return {
            to,
            from,
            granularity,
            datasetUri,
            datasetIdentifier,
            ...(emptyValueHandling === undefined ? {} : { emptyValueHandling }),
            ...(boundedFilter ? { boundedFilter } : {}),
            ...(localIdentifier ? { localIdentifier } : {}),
        };
    } else if (isParameterizedDateFilter(dateFilterItem)) {
        const {
            parameterizedDateFilter: { dataSet, parameter, emptyValueHandling },
            localIdentifier,
        } = dateFilterItem;
        const { uri: datasetUri, identifier: datasetIdentifier } = getObjectUriIdentifier(dataSet);
        return {
            parameterRef: idRef(parameter.identifier, "parameter"),
            datasetUri,
            datasetIdentifier,
            ...(emptyValueHandling ? { emptyValueHandling } : {}),
            ...(localIdentifier ? { localIdentifier } : {}),
        };
    }

    const unknownFilter: never = dateFilterItem;
    console.warn("Skipping a date filter of an unknown type.", unknownFilter);
    return undefined;
}

function transformPositiveNegativeAttributeFilterItem(
    attributeFilterItem: IPositiveAttributeFilter | INegativeAttributeFilter,
): ITransformedAttributeFilterItem {
    if (isPositiveAttributeFilter(attributeFilterItem)) {
        const {
            positiveAttributeFilter: { in: attributeElements, displayForm },
            displayAsLabel,
        } = attributeFilterItem;
        const { uri: dfUri, identifier: dfIdentifier, type } = getObjectUriIdentifier(displayForm);
        const { identifier: displayAsLabelIdentifier } = getObjectUriIdentifier(displayAsLabel);
        return {
            negativeSelection: false,
            attributeElements,
            dfIdentifier,
            dfType: getDfType(dfIdentifier, type),
            dfUri,
            ...(displayAsLabelIdentifier
                ? {
                      displayAsLabel: idRef(displayAsLabelIdentifier, "displayForm"),
                  }
                : {}),
        };
    }

    const {
        negativeAttributeFilter: { notIn: attributeElements, displayForm },
        displayAsLabel,
    } = attributeFilterItem;
    const { uri: dfUri, identifier: dfIdentifier, type } = getObjectUriIdentifier(displayForm);
    const { identifier: displayAsLabelIdentifier } = getObjectUriIdentifier(displayAsLabel);
    return {
        negativeSelection: true,
        attributeElements,
        dfIdentifier,
        dfType: getDfType(dfIdentifier, type),
        dfUri,
        ...(displayAsLabelIdentifier
            ? {
                  displayAsLabel: idRef(displayAsLabelIdentifier, "displayForm"),
              }
            : {}),
    };
}

function transformArbitraryAttributeFilterItem(
    filterItem: IArbitraryAttributeFilterItem,
): ITransformedArbitraryAttributeFilter {
    const {
        arbitraryAttributeFilter: { displayForm, values, negativeSelection },
    } = filterItem;
    return {
        dfIdentifier: displayForm.identifier,
        dfType: toDisplayFormRefType(displayForm.type),
        values,
        ...(negativeSelection === undefined ? {} : { negativeSelection }),
    };
}

function transformMatchAttributeFilterItem(
    filterItem: IMatchAttributeFilterItem,
): ITransformedMatchAttributeFilter {
    const {
        matchAttributeFilter: { displayForm, operator, literal, caseSensitive, negativeSelection },
    } = filterItem;
    return {
        dfIdentifier: displayForm.identifier,
        dfType: toDisplayFormRefType(displayForm.type),
        operator,
        literal,
        ...(caseSensitive === undefined ? {} : { caseSensitive }),
        ...(negativeSelection === undefined ? {} : { negativeSelection }),
    };
}

function transformRankingFilterItem(rankingFilterItem: IRankingFilter): ITransformedRankingFilter {
    const { measure, attributes, value, operator, strictLimitOfRows } = rankingFilterItem.rankingFilter;
    const attributesProp = attributes
        ? {
              attributeLocalIdentifiers: attributes.map((attribute) => attribute.localIdentifier),
          }
        : {};
    const strictLimitOfRowsProp = strictLimitOfRows === undefined ? {} : { strictLimitOfRows };

    return {
        measureLocalIdentifier: measure.localIdentifier,
        ...attributesProp,
        value,
        operator,
        ...strictLimitOfRowsProp,
    };
}

function transformMeasureValueFilterItem(
    measureValueFilterItem: IMeasureValueFilter,
): ITransformedMeasureValueFilter {
    const { measure, localIdentifier, conditions, dimensionality } =
        measureValueFilterItem.measureValueFilter;
    return {
        measureIdentifier: measure.identifier,
        ...(localIdentifier ? { localIdentifier } : {}),
        ...(conditions && conditions.length > 0 ? { conditions } : {}),
        ...(dimensionality && dimensionality.length > 0 ? { dimensionality } : {}),
    };
}

export function transformFilterContext(filters: FilterItem[]): IExternalFiltersObject {
    const defaultFiltersObject: IExternalFiltersObject = {
        attributeFilters: [],
        dateFilters: [],
    };
    if (_isEmpty(filters)) {
        return defaultFiltersObject;
    }

    return filters.reduce(
        (externalFilters: IExternalFiltersObject, filterItem: FilterItem): IExternalFiltersObject => {
            if (isDateFilterOfAnyType(filterItem)) {
                const dateFilter = transformDateFilterItem(filterItem);
                if (dateFilter) {
                    externalFilters.dateFilters.push(dateFilter);
                }
            } else if (isAttributeFilter(filterItem)) {
                if (isArbitraryAttributeFilterItem(filterItem)) {
                    const arbitraryFilter = transformArbitraryAttributeFilterItem(filterItem);
                    if (!externalFilters.arbitraryAttributeFilters) {
                        externalFilters.arbitraryAttributeFilters = [];
                    }
                    externalFilters.arbitraryAttributeFilters.push(arbitraryFilter);
                } else if (isMatchAttributeFilterItem(filterItem)) {
                    const matchFilter = transformMatchAttributeFilterItem(filterItem);
                    if (!externalFilters.matchAttributeFilters) {
                        externalFilters.matchAttributeFilters = [];
                    }
                    externalFilters.matchAttributeFilters.push(matchFilter);
                } else {
                    const attributeFilter = transformPositiveNegativeAttributeFilterItem(filterItem);
                    externalFilters.attributeFilters.push(attributeFilter);
                }
            } else if (isRankingFilter(filterItem)) {
                const rankingFilter = transformRankingFilterItem(filterItem);
                externalFilters.rankingFilter = rankingFilter;
            } else if (isMeasureValueFilter(filterItem)) {
                const measureValueFilter = transformMeasureValueFilterItem(filterItem);
                if (!externalFilters.measureValueFilters) {
                    externalFilters.measureValueFilters = [];
                }
                externalFilters.measureValueFilters.push(measureValueFilter);
            }

            return externalFilters;
        },
        defaultFiltersObject,
    );
}

/**
 * Tells whether the transformed date filter is an absolute date filter with granularity.
 */
export function isTransformedAbsoluteGranularityDateFilterItem(
    filterItem: unknown,
): filterItem is ITransformedAbsoluteGranularityDateFilterItem {
    return (
        (filterItem as Partial<ITransformedAbsoluteGranularityDateFilterItem> | undefined)?.type ===
        "absoluteGranularity"
    );
}

function isTransformedDateFilterItem(
    filterItem: ITransformedFilterItem,
): filterItem is ITransformedDateFilterItem {
    const { from, to } = filterItem as ITransformedDateFilterItem;
    return !_isEmpty(filterItem) && from !== undefined && to !== undefined;
}

function isTransformedAttributeFilterItem(
    filterItem: ITransformedFilterItem,
): filterItem is ITransformedAttributeFilterItem {
    const { attributeElements } = filterItem as ITransformedAttributeFilterItem;
    return !_isEmpty(filterItem) && attributeElements !== undefined;
}

export function isAllTimeDateFilterItem(filterItem: ITransformedFilterItem): boolean {
    return (
        !_isEmpty(filterItem) &&
        (filterItem as ITransformedDateFilterItem).granularity === ALL_TIME_GRANULARITY
    );
}

export function isAllValueAttributeFilterItem(filterItem: ITransformedFilterItem): boolean {
    return (
        !_isEmpty(filterItem) &&
        isTransformedAttributeFilterItem(filterItem) &&
        !filterItem.attributeElements.length
    );
}

export const filterConverters = {
    EXTERNAL_DATE_FILTER_FORMAT,
    ALL_TIME_GRANULARITY,
    isValidDateFilterFormat,
    isValidFilterItemFormat,
    isValidRemoveFilterItemFormat,
    isValidRemoveFiltersFormat,
    isValidFiltersFormat,
    getObjectUriIdentifier,
    transformFilterContext,
    isTransformedDateFilterItem,
    isTransformedParameterizedDateFilterItem,
    isTransformedAttributeFilterItem,
    isAllTimeDateFilterItem,
    isAllValueAttributeFilterItem,
};
