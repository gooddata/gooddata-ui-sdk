// (C) 2019-2026 GoodData Corporation

import { _isEmpty } from "@gooddata/util";

import { type DatePeriodGranularity, type DatePeriodRange } from "../base/dateGranularities.js";
import { type DateFilterGranularity, type DateString } from "../dateFilterConfig/index.js";
import { type IParameterizedDateFilterOptions } from "../execution/filter/factory.js";
import {
    type EmptyValues,
    type IAttributeElements,
    type ILowerBoundedFilter,
    type IUpperBoundedFilter,
    type MatchFilterOperator,
    type MeasureValueFilterCondition,
    isAttributeElementsByRef,
} from "../execution/filter/index.js";
import { idRef } from "../objRef/factory.js";
import { type Identifier, type ObjRef, isObjRef } from "../objRef/index.js";

import { type IDashboardObjectIdentity } from "./common.js";
import { type IDashboardParameter } from "./parameter.js";

/**
 * Date filter type - relative
 * @beta
 */
export type DateFilterRelativeType = "relative";

/**
 * Date filter type - absolute
 * @beta
 */
export type DateFilterAbsoluteType = "absolute";

/**
 * Date filter type - relative or absolute
 * @beta
 */
export type DateFilterType = DateFilterRelativeType | DateFilterAbsoluteType;

/**
 * Parent filter of an attribute filter of the filter context
 * @beta
 */
export interface IDashboardAttributeFilterParent {
    /**
     * Local identifier of the parent filter
     */
    filterLocalIdentifier: string;
    /**
     * Specification of the connection point(s) between the parent and child filter in the data model
     */
    over: {
        attributes: ObjRef[];
    };
}

/**
 * Dependent date filter of an attribute filter of the filter context
 * @beta
 */
export interface IDashboardAttributeFilterByDate {
    /**
     * Local identifier of the date filter
     *
     * @remarks Historically, this can also be filled by a date dataset identifier
     * (legacy format), so when matching, both forms should be considered.
     */
    filterLocalIdentifier: string;
    /**
     * To distinguish between different types of date filters (common, specific)
     */
    isCommonDate: boolean;
    /**
     * Target date dimension (date dataset) the dependency applies through.
     *
     * @remarks Only meaningful when {@link IDashboardAttributeFilterByDate.isCommonDate} is true: the
     * common date filter has no dimension of its own, so this carries the dimension the common date
     * range should be applied through, while {@link IDashboardAttributeFilterByDate.filterLocalIdentifier}
     * references the common date filter by its own localIdentifier. For specific (non-common) date filters
     * the dimension is derived from the referenced filter, so this is redundant and left unset. Absent on
     * legacy records, where the dataset identifier was stored in `filterLocalIdentifier` instead.
     */
    dataSet?: ObjRef;
}

/**
 * Attribute filter selection mode value
 * @beta
 */
export type DashboardAttributeFilterSelectionMode = "single" | "multi";

/**
 * Attribute filter of the filter context
 * @public
 */
export interface IDashboardAttributeFilter {
    attributeFilter: {
        /**
         * Display form object ref
         */
        displayForm: ObjRef;

        /**
         * Is negative filter?
         */
        negativeSelection: boolean;

        /**
         * Selected attribute elements
         * @beta
         */
        attributeElements: IAttributeElements;

        /**
         * Identifier of the filter which is valid in the scope of the filter context
         */
        localIdentifier?: string;

        /**
         * Parent filters that are limiting elements available in this filter
         * @beta
         */
        filterElementsBy?: IDashboardAttributeFilterParent[];

        /**
         * Date filters that are limiting attributes elements available in this filter.
         * @beta
         */
        filterElementsByDate?: IDashboardAttributeFilterByDate[];

        /**
         * Items that are limiting attribute elements available in this filter.
         * @alpha
         */
        validateElementsBy?: ObjRef[];

        /**
         * Custom title of the attribute filter. If specified has priority over the default attribute filter title.
         */
        title?: string;

        /**
         * Selection mode which defines how many elements can be in attributeElements.
         * Default value is 'multi' if property is missing.
         * @beta
         */
        selectionMode?: DashboardAttributeFilterSelectionMode;
    };
}

/**
 * Type-guard testing whether the provided object is an instance of {@link IDashboardAttributeFilter}.
 * @alpha
 */
export function isDashboardAttributeFilter(obj: unknown): obj is IDashboardAttributeFilter {
    return !_isEmpty(obj) && !!(obj as IDashboardAttributeFilter).attributeFilter;
}

/**
 * Returns true when given filter has selection mode set to single
 * @alpha
 */
export function isSingleSelectionFilter(filter: IDashboardAttributeFilter): boolean {
    return filter.attributeFilter.selectionMode === "single";
}

/**
 * Returns true when given filter has negative selection
 * @alpha
 */
export function isNegativeAttributeFilter(filter: IDashboardAttributeFilter) {
    return !!filter.attributeFilter.negativeSelection;
}

/**
 * Returns count of selected elements
 * @alpha
 */
export function getSelectedElementsCount(filter: IDashboardAttributeFilter) {
    return isAttributeElementsByRef(filter.attributeFilter.attributeElements)
        ? filter.attributeFilter.attributeElements.uris.length
        : filter.attributeFilter.attributeElements.values.length;
}

/**
 * Arbitrary attribute filter of the filter context.
 *
 * @remarks
 * Allows filtering by custom string values that don't need to exist as actual attribute elements.
 * Unlike {@link IDashboardAttributeFilter}, values are free-form strings, not references to existing elements.
 *
 * @alpha
 */
export interface IDashboardArbitraryAttributeFilter {
    arbitraryAttributeFilter: {
        /**
         * Display form object ref
         */
        displayForm: ObjRef;

        /**
         * Arbitrary string values to filter by
         */
        values: Array<string | null>;

        /**
         * Is negative filter?
         */
        negativeSelection: boolean;

        /**
         * Identifier of the filter which is valid in the scope of the filter context
         */
        localIdentifier?: string;

        /**
         * Custom title of the filter. If specified has priority over the default filter title.
         */
        title?: string;

        /**
         * Parent filters that are limiting autocomplete suggestions available in this filter.
         * @beta
         */
        filterElementsBy?: IDashboardAttributeFilterParent[];

        /**
         * Date filters that are limiting autocomplete suggestions available in this filter.
         * @beta
         */
        filterElementsByDate?: IDashboardAttributeFilterByDate[];

        /**
         * Items that are limiting attribute elements for autocomplete suggestions available in this filter.
         * @alpha
         */
        validateElementsBy?: ObjRef[];
    };
}

/**
 * Type-guard testing whether the provided object is an instance of {@link IDashboardArbitraryAttributeFilter}.
 * @alpha
 */
export function isDashboardArbitraryAttributeFilter(obj: unknown): obj is IDashboardArbitraryAttributeFilter {
    return (
        !_isEmpty(obj) &&
        !!(obj as IDashboardArbitraryAttributeFilter).arbitraryAttributeFilter &&
        isObjRef((obj as IDashboardArbitraryAttributeFilter).arbitraryAttributeFilter.displayForm)
    );
}

/**
 * Match attribute filter of the filter context.
 *
 * @remarks
 * Allows filtering by pattern matching on attribute values using operators
 * like "contains", "startsWith", or "endsWith".
 *
 * @alpha
 */
export interface IDashboardMatchAttributeFilter {
    matchAttributeFilter: {
        /**
         * Display form object ref
         */
        displayForm: ObjRef;

        /**
         * Match operator
         */
        operator: MatchFilterOperator;

        /**
         * The literal string to match against attribute values
         */
        literal: string;

        /**
         * Whether matching is case sensitive. Defaults to false.
         */
        caseSensitive?: boolean;

        /**
         * Whether this is a negative match (NOT LIKE). Defaults to false.
         */
        negativeSelection?: boolean;

        /**
         * Identifier of the filter which is valid in the scope of the filter context
         */
        localIdentifier?: string;

        /**
         * Custom title of the filter. If specified has priority over the default filter title.
         */
        title?: string;
    };
}

/**
 * Type-guard testing whether the provided object is an instance of {@link IDashboardMatchAttributeFilter}.
 * @alpha
 */
export function isDashboardMatchAttributeFilter(obj: unknown): obj is IDashboardMatchAttributeFilter {
    return (
        !_isEmpty(obj) &&
        !!(obj as IDashboardMatchAttributeFilter).matchAttributeFilter &&
        isObjRef((obj as IDashboardMatchAttributeFilter).matchAttributeFilter.displayForm)
    );
}

/**
 * Union of text mode attribute filter types (arbitrary and match).
 *
 * @remarks
 * These filters use free-text values rather than element selection.
 *
 * @alpha
 */
export type DashboardTextAttributeFilter =
    | IDashboardArbitraryAttributeFilter
    | IDashboardMatchAttributeFilter;

/**
 * Type-guard testing whether the provided object is a text mode attribute filter
 * ({@link IDashboardArbitraryAttributeFilter} or {@link IDashboardMatchAttributeFilter}).
 * @alpha
 */
export function isDashboardTextAttributeFilter(obj: unknown): obj is DashboardTextAttributeFilter {
    return isDashboardArbitraryAttributeFilter(obj) || isDashboardMatchAttributeFilter(obj);
}

/**
 * Union of all dashboard attribute-based filter types, including element selection
 * filters and text mode filters (arbitrary, match).
 *
 * @alpha
 */
export type DashboardAttributeFilterItem =
    | IDashboardAttributeFilter
    | IDashboardArbitraryAttributeFilter
    | IDashboardMatchAttributeFilter;

/**
 * Type-guard testing whether the provided object is an instance of {@link DashboardAttributeFilterItem}.
 * @alpha
 */
export function isDashboardAttributeFilterItem(obj: unknown): obj is DashboardAttributeFilterItem {
    return (
        isDashboardAttributeFilter(obj) ||
        isDashboardArbitraryAttributeFilter(obj) ||
        isDashboardMatchAttributeFilter(obj)
    );
}

/**
 * Properties shared by the bodies of the date filters of the filter context.
 * @public
 */
export interface IDashboardDateFilterBodyBase {
    /**
     * DateDataSet object ref
     */
    dataSet?: ObjRef;

    /**
     * Identifier of the filter which is valid in the scope of the filter context
     */
    localIdentifier?: string;

    /**
     * How to treat empty date values.
     *
     * @alpha
     */
    emptyValueHandling?: EmptyValues;
}

/**
 * Date filter of the filter context
 * @public
 */
export interface IDashboardDateFilter {
    dateFilter: IDashboardDateFilterBodyBase & {
        /**
         * Date filter type - relative or absolute
         * @beta
         */
        type: DateFilterType;

        /**
         * Date filter granularity
         *
         * @remarks
         * For an absolute filter, a granularity other than day is deprecated, whole weeks, months, quarters
         * and years are expressed by {@link IDashboardAbsoluteGranularityDateFilter}.
         * @beta
         */
        granularity: DateFilterGranularity;

        /**
         * Filter - from
         * @beta
         */
        from?: DateString | number;

        /**
         * Filter - to
         * @beta
         */
        to?: DateString | number;

        /**
         * Date attribute object ref
         */
        attribute?: ObjRef;

        /**
         * Additional bounded filter
         * @alpha
         */
        boundedFilter?: IUpperBoundedFilter | ILowerBoundedFilter;
    };
}

/**
 * Absolute date filter of the filter context that selects whole weeks, months, quarters or years.
 *
 * @alpha
 */
export interface IDashboardAbsoluteGranularityDateFilter {
    dashboardAbsoluteGranularityDateFilter: IDashboardDateFilterBodyBase & {
        /**
         * Granularity of the periods in 'from' and 'to'
         */
        granularity: DatePeriodGranularity;
    } & DatePeriodRange;
}

/**
 * Date filter of the filter context whose date range comes from a date range parameter.
 *
 * @remarks
 * The date data set is optional, as in {@link IDashboardDateFilter}.
 *
 * @alpha
 */
export interface IDashboardParameterizedDateFilter {
    /**
     * Body of the filter: the optional date data set and the date range parameter.
     */
    dashboardParameterizedDateFilter: IDashboardDateFilterBodyBase & {
        /**
         * Date range parameter whose date range the filter uses
         */
        parameter: ObjRef;
    };
}

/**
 * Date filter of the filter context of any type.
 * @alpha
 */
export type DashboardDateFilterOfAnyType =
    | IDashboardDateFilter
    | IDashboardAbsoluteGranularityDateFilter
    | IDashboardParameterizedDateFilter;

/**
 * Type-guard testing whether the provided object is an instance of {@link IDashboardDateFilter}.
 * @alpha
 */
export function isDashboardDateFilter(obj: unknown): obj is IDashboardDateFilter {
    return !_isEmpty(obj) && !!(obj as IDashboardDateFilter).dateFilter;
}

/**
 * Type-guard testing whether the provided object is an instance of {@link IDashboardAbsoluteGranularityDateFilter}.
 * @alpha
 */
export function isDashboardAbsoluteGranularityDateFilter(
    obj: unknown,
): obj is IDashboardAbsoluteGranularityDateFilter {
    return (
        !_isEmpty(obj) &&
        !!(obj as IDashboardAbsoluteGranularityDateFilter).dashboardAbsoluteGranularityDateFilter
    );
}

/**
 * Type-guard testing whether the provided object is an instance of {@link IDashboardParameterizedDateFilter}.
 * @alpha
 */
export function isDashboardParameterizedDateFilter(obj: unknown): obj is IDashboardParameterizedDateFilter {
    return (
        typeof obj === "object" &&
        obj !== null &&
        "dashboardParameterizedDateFilter" in obj &&
        !!obj.dashboardParameterizedDateFilter
    );
}

/**
 * Type-guard testing whether the provided object is an instance of {@link DashboardDateFilterOfAnyType}.
 * @alpha
 */
export function isDashboardDateFilterOfAnyType(obj: unknown): obj is DashboardDateFilterOfAnyType {
    return (
        isDashboardDateFilter(obj) ||
        isDashboardAbsoluteGranularityDateFilter(obj) ||
        isDashboardParameterizedDateFilter(obj)
    );
}

/**
 * Type-guard testing whether the provided object is an instance of {@link IDashboardDateFilter} without date dataSet (aka dimension) defined.
 * @alpha
 */
export function isDashboardCommonDateFilter(obj: unknown): obj is IDashboardDateFilter {
    return (
        !_isEmpty(obj) &&
        !!(obj as IDashboardDateFilter).dateFilter &&
        !(obj as IDashboardDateFilter).dateFilter.dataSet
    );
}

/**
 * Type-guard testing whether the provided object is a common date filter of any type, i.e. an instance of
 * {@link DashboardDateFilterOfAnyType} without date dataSet (aka dimension) defined.
 * @alpha
 */
export function isDashboardCommonDateFilterOfAnyType(obj: unknown): obj is DashboardDateFilterOfAnyType {
    if (isDashboardDateFilter(obj)) {
        return !obj.dateFilter.dataSet;
    }
    if (isDashboardAbsoluteGranularityDateFilter(obj)) {
        return !obj.dashboardAbsoluteGranularityDateFilter.dataSet;
    }
    if (isDashboardParameterizedDateFilter(obj)) {
        return !obj.dashboardParameterizedDateFilter.dataSet;
    }
    return false;
}

/**
 * Type-guard testing whether the provided object is an instance of {@link IDashboardDateFilter} with date dataSet (aka dimension) defined.
 * @alpha
 */
export function isDashboardDateFilterWithDimension(obj: unknown): obj is IDashboardDateFilter {
    return (
        !_isEmpty(obj) &&
        !!(obj as IDashboardDateFilter).dateFilter &&
        !!(obj as IDashboardDateFilter).dateFilter.dataSet
    );
}

/**
 * Type-guard testing whether the provided object is a date filter with dimension of any type, i.e. an instance of
 * {@link DashboardDateFilterOfAnyType} with date dataSet (aka dimension) defined.
 * @alpha
 */
export function isDashboardDateFilterWithDimensionOfAnyType(
    obj: unknown,
): obj is DashboardDateFilterOfAnyType {
    if (isDashboardDateFilter(obj)) {
        return !!obj.dateFilter.dataSet;
    }
    if (isDashboardAbsoluteGranularityDateFilter(obj)) {
        return !!obj.dashboardAbsoluteGranularityDateFilter.dataSet;
    }
    if (isDashboardParameterizedDateFilter(obj)) {
        return !!obj.dashboardParameterizedDateFilter.dataSet;
    }
    return false;
}

/**
 * Returns true when given date filter has type set to relative.
 * @alpha
 */
export function isRelativeDashboardDateFilter(dateFilter: IDashboardDateFilter): boolean {
    return dateFilter.dateFilter.type === "relative";
}

/**
 * Returns true when given date filter has type set to relative and bounded filter is set.
 * @alpha
 */
export function isRelativeBoundedDashboardDateFilter(dateFilter: IDashboardDateFilter): boolean {
    return isRelativeDashboardDateFilter(dateFilter) && !_isEmpty(dateFilter.dateFilter.boundedFilter);
}

/**
 * Returns true when given date filter has type set to absolute.
 * @alpha
 */
export function isAbsoluteDashboardDateFilter(dateFilter: IDashboardDateFilter): boolean {
    return dateFilter.dateFilter.type === "absolute";
}

/**
 * Creates a new relative dashboard date filter.
 *
 * @param granularity - granularity of the filters (month, year, etc.)
 * @param from - start of the interval – negative numbers mean the past, zero means today, positive numbers mean the future
 * @param to - end of the interval – negative numbers mean the past, zero means today, positive numbers mean the future
 * @param dataSet - optional ref of the date data set to filter on
 * @param localIdentifier - optional local identifier of the filter
 * @param boundedFilter - optional bounded filter to use in the filter
 * @param emptyValueHandling - optional handling of empty date values
 * @alpha
 */
export function newRelativeDashboardDateFilter(
    granularity: DateFilterGranularity,
    from: number,
    to: number,
    dataSet?: ObjRef,
    localIdentifier?: string,
    boundedFilter?: IUpperBoundedFilter | ILowerBoundedFilter,
    emptyValueHandling?: EmptyValues,
): IDashboardDateFilter {
    return {
        dateFilter: {
            type: "relative",
            granularity,
            from,
            to,
            dataSet,
            ...(boundedFilter ? { boundedFilter } : {}),
            ...(localIdentifier ? { localIdentifier } : {}),
            ...(emptyValueHandling ? { emptyValueHandling } : {}),
        },
    };
}

/**
 * Creates a new absolute dashboard date filter.
 *
 * @param from - start of the interval in ISO-8601 calendar date format
 * @param to - end of the interval in ISO-8601 calendar date format
 * @param dataSet - optional ref of the date data set to filter on
 * @param localIdentifier - optional local identifier of the filter
 * @param emptyValueHandling - optional handling of empty date values
 * @remarks
 * The filter selects days. Whole weeks, months, quarters and years are expressed by
 * {@link IDashboardAbsoluteGranularityDateFilter}.
 * @alpha
 */
export function newAbsoluteDashboardDateFilter(
    from: DateString,
    to: DateString,
    dataSet?: ObjRef,
    localIdentifier?: string,
    emptyValueHandling?: EmptyValues,
): IDashboardDateFilter {
    return {
        dateFilter: {
            type: "absolute",
            granularity: "GDC.time.date",
            from,
            to,
            dataSet,
            ...(localIdentifier ? { localIdentifier } : {}),
            ...(emptyValueHandling ? { emptyValueHandling } : {}),
        },
    };
}

/**
 * Options of a new dashboard parameterized date filter.
 *
 * @alpha
 */
export interface IDashboardParameterizedDateFilterOptions extends IParameterizedDateFilterOptions {
    /**
     * Date data set to filter on.
     */
    dataSet?: ObjRef;
}

/**
 * Creates a new dashboard date filter that takes its date range from a date range parameter.
 *
 * @param parameter - ref or identifier of the date range parameter
 * @param options - date data set, local identifier and empty values handling of the filter
 * @alpha
 */
export function newDashboardParameterizedDateFilter(
    parameter: ObjRef | Identifier,
    options: IDashboardParameterizedDateFilterOptions = {},
): IDashboardParameterizedDateFilter {
    const { dataSet, localIdentifier, emptyValueHandling } = options;
    return {
        dashboardParameterizedDateFilter: {
            parameter: isObjRef(parameter) ? parameter : idRef(parameter, "parameter"),
            ...(dataSet ? { dataSet } : {}),
            ...(localIdentifier ? { localIdentifier } : {}),
            ...(emptyValueHandling ? { emptyValueHandling } : {}),
        },
    };
}

/**
 * Creates a new all time date filter. This filter is used to indicate that there should be no filtering on the dates.
 *
 * @alpha
 */
export function newAllTimeDashboardDateFilter(
    dataSet?: ObjRef,
    localIdentifier?: string,
    emptyValueHandling?: EmptyValues,
): IDashboardDateFilter {
    return {
        dateFilter: {
            type: "relative",
            granularity: "GDC.time.date",
            dataSet,
            ...(localIdentifier ? { localIdentifier } : {}),
            ...(emptyValueHandling ? { emptyValueHandling } : {}),
        },
    };
}

/**
 * Type-guard testing whether the provided object is an All time dashboard date filter.
 * @alpha
 */
export function isAllTimeDashboardDateFilter(obj: unknown): boolean {
    return (
        isDashboardDateFilter(obj) &&
        (obj.dateFilter.from === null || obj.dateFilter.from === undefined) &&
        (obj.dateFilter.to === null || obj.dateFilter.to === undefined)
    );
}

/**
 * Type-guard testing whether the provided object is an All time dashboard date filter
 * with `emptyValueHandling` explicitly defined.
 *
 * @remarks
 * This is useful to distinguish between:
 * - a "noop" All time filter (implicit default, no additional config), and
 * - an All time filter that carries extra configuration (e.g. empty date values handling).
 *
 * @alpha
 */
export function isAllTimeDashboardDateFilterWithEmptyValueHandling(
    obj: unknown,
): obj is IDashboardDateFilter & { dateFilter: { emptyValueHandling: EmptyValues } } {
    return (
        isAllTimeDashboardDateFilter(obj) &&
        (obj as IDashboardDateFilter).dateFilter.emptyValueHandling !== undefined
    );
}

/**
 * Type-guard testing whether the provided object is a noop "All time" dashboard date filter.
 *
 * @remarks
 * This is useful to distinguish between:
 * - a noop "All time" filter (implicit default, no additional config), and
 * - an "All time" filter that carries extra configuration (e.g. empty date values handling).
 *
 * @alpha
 */
export function isNoopAllTimeDashboardDateFilter(obj: unknown): boolean {
    return isAllTimeDashboardDateFilter(obj) && !isAllTimeDashboardDateFilterWithEmptyValueHandling(obj);
}

/**
 * Measure value filter of the filter context.
 *
 * @remarks
 * Allows filtering data points across dashboard visualizations based on the value of a metric.
 * Conditions are OR-ed together (e.g. `value > 100 OR value < 10`).
 * When `conditions` is empty or undefined, the filter is treated as "All" (no filtering).
 *
 * @alpha
 */
export interface IDashboardMeasureValueFilter {
    dashboardMeasureValueFilter: {
        /**
         * Reference to the metric being filtered. Always uses ObjRef (not LocalIdRef)
         * because dashboard MVF references a catalog metric, not a local measure in an insight.
         */
        measure: ObjRef;

        /**
         * Identifier of the filter which is valid in the scope of the filter context.
         * Mandatory for dashboard measure value filters.
         */
        localIdentifier: string;

        /**
         * OR-ed conditions (comparison or range). Empty or undefined means "All" (no filtering).
         */
        conditions?: MeasureValueFilterCondition[];

        /**
         * Attributes or date dimensions used as the fixed granularity for this filter.
         *
         * @remarks
         * When omitted, the backend derives the granularity from each affected widget.
         */
        dimensionality?: ObjRef[];

        /**
         * Custom title of the filter. If specified has priority over the default metric title.
         */
        title?: string;
    };
}

/**
 * Type-guard testing whether the provided object is an instance of {@link IDashboardMeasureValueFilter}.
 * @alpha
 */
export function isDashboardMeasureValueFilter(obj: unknown): obj is IDashboardMeasureValueFilter {
    return !_isEmpty(obj) && !!(obj as IDashboardMeasureValueFilter).dashboardMeasureValueFilter;
}

/**
 * Returns the local identifier of a dashboard measure value filter.
 *
 * @alpha
 */
export function dashboardMeasureValueFilterLocalIdentifier(filter: IDashboardMeasureValueFilter): string {
    return filter.dashboardMeasureValueFilter.localIdentifier;
}

/**
 * Type-guard testing whether the provided object is an "All" dashboard measure value filter —
 * a no-op MVF with no effective conditions (undefined or empty array). Such filters do not
 * restrict execution and are typically stripped from stored filter contexts.
 *
 * @alpha
 */
export function isAllDashboardMeasureValueFilter(obj: unknown): boolean {
    if (!isDashboardMeasureValueFilter(obj)) {
        return false;
    }
    const conditions = obj.dashboardMeasureValueFilter.conditions;
    return !conditions || conditions.length === 0;
}

/**
 * Type-guard testing whether the provider object is an All values attribute filter
 * @alpha
 */
export function isAllValuesDashboardAttributeFilter(obj: unknown): boolean {
    if (isDashboardAttributeFilter(obj) && obj.attributeFilter.negativeSelection) {
        if (isAttributeElementsByRef(obj.attributeFilter.attributeElements)) {
            return obj.attributeFilter.attributeElements.uris.length === 0;
        } else {
            return obj.attributeFilter.attributeElements.values.length === 0;
        }
    }
    if (isDashboardArbitraryAttributeFilter(obj) && obj.arbitraryAttributeFilter.negativeSelection) {
        return obj.arbitraryAttributeFilter.values.length === 0;
    }
    return false;
}

/**
 * Returns the display form of any attribute-based dashboard filter.
 *
 * @alpha
 */
export function dashboardAttributeFilterItemDisplayForm(filter: DashboardAttributeFilterItem): ObjRef {
    if (isDashboardAttributeFilter(filter)) {
        return filter.attributeFilter.displayForm;
    }
    if (isDashboardArbitraryAttributeFilter(filter)) {
        return filter.arbitraryAttributeFilter.displayForm;
    }
    return filter.matchAttributeFilter.displayForm;
}

/**
 * Returns the local identifier of any attribute-based dashboard filter.
 *
 * @alpha
 */
export function dashboardAttributeFilterItemLocalIdentifier(
    filter: DashboardAttributeFilterItem,
): string | undefined {
    if (isDashboardAttributeFilter(filter)) {
        return filter.attributeFilter.localIdentifier;
    }
    if (isDashboardArbitraryAttributeFilter(filter)) {
        return filter.arbitraryAttributeFilter.localIdentifier;
    }
    return filter.matchAttributeFilter.localIdentifier;
}

/**
 * Returns the title of any attribute-based dashboard filter.
 *
 * @alpha
 */
export function dashboardAttributeFilterItemTitle(filter: DashboardAttributeFilterItem): string | undefined {
    if (isDashboardAttributeFilter(filter)) {
        return filter.attributeFilter.title;
    }
    if (isDashboardArbitraryAttributeFilter(filter)) {
        return filter.arbitraryAttributeFilter.title;
    }
    return filter.matchAttributeFilter.title;
}

/**
 * Returns the parent attribute filter dependencies of any attribute-based dashboard filter.
 *
 * Standard and arbitrary filters support parent filtering; match filters do not,
 * so this returns undefined for match filters.
 *
 * @alpha
 */
export function dashboardAttributeFilterItemFilterElementsBy(
    filter: DashboardAttributeFilterItem,
): IDashboardAttributeFilterParent[] | undefined {
    if (isDashboardAttributeFilter(filter)) {
        return filter.attributeFilter.filterElementsBy;
    }
    if (isDashboardArbitraryAttributeFilter(filter)) {
        return filter.arbitraryAttributeFilter.filterElementsBy;
    }
    return undefined;
}

/**
 * Returns the dependent date filter dependencies of any attribute-based dashboard filter.
 *
 * Standard and arbitrary filters support dependent date filtering; match filters do not,
 * so this returns undefined for match filters.
 *
 * @alpha
 */
export function dashboardAttributeFilterItemFilterElementsByDate(
    filter: DashboardAttributeFilterItem,
): IDashboardAttributeFilterByDate[] | undefined {
    if (isDashboardAttributeFilter(filter)) {
        return filter.attributeFilter.filterElementsByDate;
    }
    if (isDashboardArbitraryAttributeFilter(filter)) {
        return filter.arbitraryAttributeFilter.filterElementsByDate;
    }
    return undefined;
}

/**
 * Returns the validateElementsBy of any attribute-based dashboard filter.
 *
 * Standard and arbitrary filters support element validation; match filters do not,
 * so this returns undefined for match filters.
 *
 * @alpha
 */
export function dashboardAttributeFilterItemValidateElementsBy(
    filter: DashboardAttributeFilterItem,
): ObjRef[] | undefined {
    if (isDashboardAttributeFilter(filter)) {
        return filter.attributeFilter.validateElementsBy;
    }
    if (isDashboardArbitraryAttributeFilter(filter)) {
        return filter.arbitraryAttributeFilter.validateElementsBy;
    }
    return undefined;
}

/**
 * Returns objRef of the dashboard filter.
 *
 * For attribute filters (including text mode filters), this will be reference to the display form.
 * For date filters, it's reference to the data set, or undefined if it's the default date filter.
 * For measure value filters, it's reference to the metric.
 *
 * @alpha
 */
export function dashboardFilterObjRef(filter: FilterContextItem): ObjRef | undefined {
    if (isDashboardAttributeFilterItem(filter)) {
        return dashboardAttributeFilterItemDisplayForm(filter);
    }
    if (isDashboardDateFilter(filter)) {
        return filter.dateFilter.dataSet;
    }
    if (isDashboardAbsoluteGranularityDateFilter(filter)) {
        return filter.dashboardAbsoluteGranularityDateFilter.dataSet;
    }
    if (isDashboardParameterizedDateFilter(filter)) {
        return filter.dashboardParameterizedDateFilter.dataSet;
    }
    if (isDashboardMeasureValueFilter(filter)) {
        return filter.dashboardMeasureValueFilter.measure;
    }
    return undefined;
}

/**
 * Returns granularity of the dashboard date filter.
 *
 * @remarks
 * It is the granularity of a date filter and of an absolute date filter with granularity. Any other filter,
 * including a date filter with a period parameter, has none, so `undefined` is returned.
 *
 * @alpha
 */
export function dashboardFilterGranularity(
    filter: FilterContextItem,
): DateFilterGranularity | DatePeriodGranularity | undefined {
    if (isDashboardDateFilter(filter)) {
        return filter.dateFilter.granularity;
    }
    if (isDashboardAbsoluteGranularityDateFilter(filter)) {
        return filter.dashboardAbsoluteGranularityDateFilter.granularity;
    }
    return undefined;
}

/**
 * Returns local identifier of the dashboard filter.
 *
 * @alpha
 */
export function dashboardFilterLocalIdentifier(filter: FilterContextItem): string | undefined {
    if (isDashboardAttributeFilterItem(filter)) {
        return dashboardAttributeFilterItemLocalIdentifier(filter);
    }
    if (isDashboardDateFilter(filter)) {
        return filter.dateFilter.localIdentifier;
    }
    if (isDashboardAbsoluteGranularityDateFilter(filter)) {
        return filter.dashboardAbsoluteGranularityDateFilter.localIdentifier;
    }
    if (isDashboardParameterizedDateFilter(filter)) {
        return filter.dashboardParameterizedDateFilter.localIdentifier;
    }
    if (isDashboardMeasureValueFilter(filter)) {
        return filter.dashboardMeasureValueFilter.localIdentifier;
    }

    return undefined;
}

/**
 * Returns a copy of the dashboard filter that references the given object.
 *
 * @remarks
 * It is the counterpart of {@link dashboardFilterObjRef}. It sets the display form of attribute filters,
 * the data set of date filters and the metric of measure value filters. A date filter given no reference
 * loses its data set, so it becomes the common date filter. The other filters cannot exist without
 * the reference, so they are returned unchanged when it is missing.
 *
 * @param filter - filter to change
 * @param ref - reference to the object the filter is to use
 * @alpha
 */
export function dashboardFilterWithObjRef<T extends FilterContextItem>(
    filter: T,
    ref: ObjRef | undefined,
): T {
    if (isDashboardDateFilter(filter)) {
        return { ...filter, dateFilter: withDataSet(filter.dateFilter, ref) };
    }
    if (isDashboardAbsoluteGranularityDateFilter(filter)) {
        return {
            ...filter,
            dashboardAbsoluteGranularityDateFilter: withDataSet(
                filter.dashboardAbsoluteGranularityDateFilter,
                ref,
            ),
        };
    }
    if (isDashboardParameterizedDateFilter(filter)) {
        return {
            ...filter,
            dashboardParameterizedDateFilter: withDataSet(filter.dashboardParameterizedDateFilter, ref),
        };
    }
    if (!ref) {
        return filter;
    }
    if (isDashboardAttributeFilter(filter)) {
        return { ...filter, attributeFilter: { ...filter.attributeFilter, displayForm: ref } };
    }
    if (isDashboardArbitraryAttributeFilter(filter)) {
        return {
            ...filter,
            arbitraryAttributeFilter: { ...filter.arbitraryAttributeFilter, displayForm: ref },
        };
    }
    if (isDashboardMatchAttributeFilter(filter)) {
        return { ...filter, matchAttributeFilter: { ...filter.matchAttributeFilter, displayForm: ref } };
    }
    if (isDashboardMeasureValueFilter(filter)) {
        return {
            ...filter,
            dashboardMeasureValueFilter: { ...filter.dashboardMeasureValueFilter, measure: ref },
        };
    }

    return filter;
}

function withDataSet<F extends { dataSet?: ObjRef }>(filter: F, dataSet: ObjRef | undefined): F {
    const { dataSet: _dataSet, ...rest } = filter;
    return (dataSet ? { ...rest, dataSet } : rest) as F;
}

/**
 * Supported filter context items
 * @alpha
 */
export type FilterContextItem =
    | DashboardAttributeFilterItem
    | IDashboardDateFilter
    | IDashboardAbsoluteGranularityDateFilter
    | IDashboardParameterizedDateFilter
    | IDashboardMeasureValueFilter;

/**
 * Type-guard testing whether the provided object is an instance of {@link FilterContextItem}.
 *
 * @remarks
 * Does not cover the absolute date filter with granularity and the parameterized date filter,
 * {@link isFilterContextItemOfAnyType} does.
 *
 * @alpha
 */
export function isFilterContextItem(
    obj: unknown,
): obj is Exclude<
    FilterContextItem,
    IDashboardAbsoluteGranularityDateFilter | IDashboardParameterizedDateFilter
> {
    return (
        isDashboardDateFilter(obj) ||
        isDashboardAttributeFilterItem(obj) ||
        isDashboardMeasureValueFilter(obj)
    );
}

/**
 * Type-guard testing whether the provided object is an instance of {@link FilterContextItem}, including
 * the absolute date filter with granularity and the parameterized date filter.
 *
 * @alpha
 */
export function isFilterContextItemOfAnyType(obj: unknown): obj is FilterContextItem {
    return (
        isFilterContextItem(obj) ||
        isDashboardAbsoluteGranularityDateFilter(obj) ||
        isDashboardParameterizedDateFilter(obj)
    );
}

/**
 * Common filter context properties
 *
 * @alpha
 */
export interface IFilterContextBase {
    /**
     * Filter context title
     */
    readonly title: string;

    /**
     * Filter context description
     */
    readonly description: string;

    /**
     * Attribute or date filters
     */
    readonly filters: FilterContextItem[];
}

/**
 * Filter context definition represents modifier or created filter context
 *
 * @alpha
 */
export interface IFilterContextDefinition extends IFilterContextBase, Partial<IDashboardObjectIdentity> {}

/**
 * Type-guard testing whether the provided object is an instance of {@link IFilterContextDefinition}.
 * @alpha
 */
export function isFilterContextDefinition(obj: unknown): obj is IFilterContextDefinition {
    // Currently, we have no better way to distinguish between IFilterContext and ITempFilterContext
    return hasFilterContextBaseProps(obj) && !isObjRef((obj as any).ref);
}

/**
 * Filter context consists of configured attribute and date filters
 * (which could be applied to the dashboard, widget alert, or scheduled email)
 *
 * @alpha
 */
export interface IFilterContext extends IFilterContextBase, IDashboardObjectIdentity {}

/**
 * Type-guard testing whether the provided object is an instance of {@link IFilterContext}.
 * @alpha
 */
export function isFilterContext(obj: unknown): obj is IFilterContext {
    // Currently, we have no better way to distinguish between IFilterContext and ITempFilterContext
    return hasFilterContextBaseProps(obj) && isObjRef((obj as any).ref);
}

/**
 * Temporary filter context serves to override original dashboard filter context during the dashboard export
 *
 * @alpha
 */
export interface ITempFilterContext {
    /**
     * Filter context created time
     * YYYY-MM-DD HH:mm:ss
     */
    readonly created: string;

    /**
     * Attribute or date filters
     */
    readonly filters: FilterContextItem[];

    /**
     * Temp filter context ref
     */
    readonly ref: ObjRef;

    /**
     * Temp filter context uri
     */
    readonly uri: string;
}

/**
 * Type-guard testing whether the provided object is an instance of {@link ITempFilterContext}.
 * @alpha
 */
export function isTempFilterContext(obj: unknown): obj is ITempFilterContext {
    // Currently, we have no better way to distinguish between IFilterContext and ITempFilterContext
    return (
        hasFilterContextBaseProps(obj) &&
        isObjRef((obj as any).ref) &&
        !(obj as IFilterContext).identifier &&
        !(obj as IFilterContext).title
    );
}

/**
 * Returns the identifier a backend stamps on the filter context it synthesizes from stored export
 * metadata when a dashboard is loaded for an export render (identified by `exportId`).
 *
 * @remarks
 * The synthesized context replaces the dashboard's persisted filter context so that the export
 * renders with the filters captured at export-request time. It is structurally a regular
 * {@link IFilterContext}, so this identifier is its only distinguishing mark; use
 * {@link isExportOverrideFilterContext} to test for it.
 *
 * The literal must stay stable across versions: the host application that loads the dashboard and
 * the dashboard engine that consumes it may run different SDK versions (module federation).
 *
 * @param exportId - identifier of the export the dashboard is being rendered for
 * @internal
 */
export function exportOverrideFilterContextIdentifier(exportId: string): string {
    return `identifier-${exportId}`;
}

/**
 * Tests whether the provided filter context carries filters supplied by export metadata in place
 * of the dashboard's persisted filter context: either a {@link ITempFilterContext}, or a filter
 * context stamped with {@link exportOverrideFilterContextIdentifier} for the given export.
 *
 * @param obj - object to test
 * @param exportId - identifier of the export the dashboard is being rendered for, if any
 * @internal
 */
export function isExportOverrideFilterContext(obj: unknown, exportId: string | undefined): boolean {
    if (isTempFilterContext(obj)) {
        return true;
    }
    return (
        exportId !== undefined &&
        isFilterContext(obj) &&
        obj.identifier === exportOverrideFilterContextIdentifier(exportId)
    );
}

/**
 * Reference to a particular dashboard date filter
 * This is commonly used to define filters to ignore
 * for the particular dashboard widget
 *
 * @public
 */
export interface IDashboardDateFilterReference {
    /**
     * Dashboard filter reference type
     */
    type: "dateFilterReference";

    /**
     * DataSet reference of the target date filter
     */
    dataSet: ObjRef;
}

/**
 * Type-guard testing whether the provided object is an instance of {@link IDashboardDateFilterReference}.
 * @alpha
 */
export function isDashboardDateFilterReference(obj: unknown): obj is IDashboardDateFilterReference {
    return !_isEmpty(obj) && (obj as IDashboardDateFilterReference).type === "dateFilterReference";
}

/**
 * Reference to a particular dashboard attribute filter
 * This is commonly used to define filters to ignore
 * for the particular dashboard widget
 *
 * @public
 */
export interface IDashboardAttributeFilterReference {
    /**
     * Dashboard filter reference type
     */
    type: "attributeFilterReference";

    /**
     * Attribute display form reference of the target attribute filter
     */
    displayForm: ObjRef;
}

/**
 * Type-guard testing whether the provided object is an instance of {@link IDashboardAttributeFilterReference}.
 * @public
 */
export function isDashboardAttributeFilterReference(obj: unknown): obj is IDashboardAttributeFilterReference {
    return !_isEmpty(obj) && (obj as IDashboardAttributeFilterReference).type === "attributeFilterReference";
}

/**
 * Reference to a particular dashboard measure value filter
 * This is commonly used to define filters to ignore
 * for the particular dashboard widget
 *
 * @public
 */
export interface IDashboardMeasureValueFilterReference {
    /**
     * Dashboard filter reference type
     */
    type: "measureValueFilterReference";

    /**
     * Metric reference of the target measure value filter
     */
    measure: ObjRef;
}

/**
 * Type-guard testing whether the provided object is an instance of {@link IDashboardMeasureValueFilterReference}.
 * @public
 */
export function isDashboardMeasureValueFilterReference(
    obj: unknown,
): obj is IDashboardMeasureValueFilterReference {
    return (
        !_isEmpty(obj) &&
        (obj as IDashboardMeasureValueFilterReference).type === "measureValueFilterReference"
    );
}

/**
 * Reference to a particular dashboard filter
 * This is commonly used to define filters to ignore
 * for the particular dashboard widget
 *
 * @public
 */
export type IDashboardFilterReference =
    | IDashboardDateFilterReference
    | IDashboardAttributeFilterReference
    | IDashboardMeasureValueFilterReference;

/**
 * Gets reference to object being used for filtering. For attribute filters, this will be reference to the display
 * form. For date filters this will be reference to the data set. For measure value filters this will be reference
 * to the metric.
 *
 * @alpha
 */
export function dashboardFilterReferenceObjRef(ref: IDashboardFilterReference): ObjRef {
    if (isDashboardAttributeFilterReference(ref)) {
        return ref.displayForm;
    }
    if (isDashboardMeasureValueFilterReference(ref)) {
        return ref.measure;
    }
    return ref.dataSet;
}

/**
 * @internal
 */
function hasFilterContextBaseProps(obj: unknown): boolean {
    return !_isEmpty(obj) && !!(obj as IFilterContextBase).filters;
}

/**
 * Interface that represents saved dashboard filter view created for a specific dashboard by a specific user.
 *
 * There should always be just one default filter view for the user and the dashboard at any given time.
 * The consistency must be handled by backend or client. The reason why the flag cannot be on the dashboard
 * is that each user can have a different default filter view per dashboard and also the filter views can be
 * created by users that have only VIEW permission for the workspace and cannot modify the dashboard object.
 *
 * @alpha
 */
export interface IDashboardFilterView {
    readonly ref: ObjRef;
    readonly name: string;
    readonly dashboard: ObjRef;
    readonly user: ObjRef;
    readonly filterContext: IFilterContextDefinition;
    readonly isDefault?: boolean;
    readonly tabLocalIdentifier?: string;
    /**
     * Dashboard parameter overrides captured at the time the view was saved.
     * Absent when the view was saved before parameters were supported.
     *
     * @alpha
     */
    readonly parameters?: IDashboardParameter[];
}
/**
 * Interface that represents an entity provided to SPI function that creates a new dashboard filter view
 * {@link IDashboardFilterView} entity.
 *
 * @alpha
 */
export interface IDashboardFilterViewSaveRequest {
    readonly name: string;
    readonly dashboard: ObjRef;
    readonly filterContext: IFilterContextDefinition;
    readonly isDefault?: boolean;
    readonly tabLocalIdentifier?: string;
    /**
     * Dashboard parameter overrides to capture in the filter view alongside the filter context.
     *
     * @alpha
     */
    readonly parameters?: IDashboardParameter[];
}
