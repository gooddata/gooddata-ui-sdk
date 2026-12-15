// (C) 2020-2026 GoodData Corporation

import {
    type DashboardAttributeFilterConfigMode,
    type DashboardDateFilterConfigMode,
    type DatePeriodGranularity,
    type DatePeriodRange,
    type EmptyValues,
    type ILowerBoundedFilter,
    type IUpperBoundedFilter,
} from "@gooddata/sdk-model";
import { _isEmpty } from "@gooddata/util";

import {
    type ILocalIdentifierQualifier,
    type IObjIdentifierQualifier,
    type MeasureValueFilterCondition,
    type ObjQualifier,
    type RankingFilterOperator,
} from "./legacyTypes.js";

/**
 * Attribute filter config with props non relevant for execution, but important for UI.
 * @public
 */
export interface IAttributeFilterConfig {
    /**
     * Configures the visibility mode of the attribute filter.
     *
     * @alpha
     */
    mode?: DashboardAttributeFilterConfigMode;
    /**
     * Configures the label used for representing attribute filter elements in UI.
     *
     * @alpha
     */
    displayAsLabel?: ObjQualifier;
}
/**
 * Attribute filters were exposed in the 'old' format that did not match backend and used the
 * textFilter boolean indicator. We have to honor this for the public API.
 * @public
 */
export interface IPositiveAttributeFilter extends IAttributeFilterConfig {
    positiveAttributeFilter: {
        displayForm: ObjQualifier;
        in: string[];
        textFilter?: boolean;
        selectionMode?: AttributeFilterItemSelectionMode;
    };
}
/**
 * @public
 */
export interface INegativeAttributeFilter extends IAttributeFilterConfig {
    negativeAttributeFilter: {
        displayForm: ObjQualifier;
        notIn: string[];
        textFilter?: boolean;
        selectionMode?: "multi";
    };
}

/**
 * @public
 */
export interface IAbsoluteDateFilter {
    absoluteDateFilter: {
        // dataSet is required in AD only
        dataSet?: ObjQualifier;
        from: string;
        to: string;
        /**
         * How the filter treats empty date values. Present in an event only when the filter says so.
         * A command without it sets a filter that does not say.
         */
        emptyValueHandling?: EmptyValues;
    };
    /**
     * Configures the visibility mode of the date filter.
     *
     * @alpha
     */
    mode?: DashboardDateFilterConfigMode;
    /**
     * Local identifier of the date filter.
     *
     * @alpha
     */
    localIdentifier?: string;
}

/**
 * Absolute date filter that selects whole weeks, months, quarters or years.
 *
 * @remarks
 * 'from' is the first and 'to' the last period of the range, both included, in the format of the
 * granularity: 'YYYY-WW' for a week, 'YYYY-MM' for a month, 'YYYY-Q' for a quarter and 'YYYY' for a year.
 *
 * The type allows a range with one of them only, but a range open on one side is not supported yet:
 * a command with such a filter fails as a command with an invalid filter format does.
 *
 * The `enableAbsoluteDateFilterGranularity` setting allows creating the filter and setting it by a command.
 * A command that sets it without the setting fails as a command with an invalid date filter granularity
 * does. An event has the filter whenever the insight or dashboard has it, so an application that never
 * creates the filter never receives it.
 *
 * @public
 */
export interface IAbsoluteGranularityDateFilter {
    absoluteGranularityDateFilter: {
        /**
         * Date data set of the filter. Without it, the filter is the common date filter of a dashboard.
         * Analytical Designer requires it.
         */
        dataSet?: ObjQualifier;
        /**
         * Granularity of the periods in 'from' and 'to': `GDC.time.week`, `GDC.time.month`,
         * `GDC.time.quarter` or `GDC.time.year`.
         */
        granularity: DatePeriodGranularity;
        /**
         * How the filter treats empty date values. Present in an event only when the filter says so.
         * A command without it sets a filter that does not say.
         */
        emptyValueHandling?: EmptyValues;
    } & DatePeriodRange;
    /**
     * Configures the visibility mode of the date filter.
     *
     * @alpha
     */
    mode?: DashboardDateFilterConfigMode;
    /**
     * Local identifier of the date filter.
     *
     * @alpha
     */
    localIdentifier?: string;
}

/**
 * Date filter that references a period, a date range parameter. The backend resolves the range of the
 * period at every execution.
 *
 * @remarks
 * Dashboards and Analytical Designer accept it in the `setFilterContext` command and send it in the
 * `filterContextChanged` event. In the filters of `drillToUrlResolved`, a dashboard sends the days the
 * period covers instead, and sends this filter only when it does not know them.
 *
 * A dashboard rejects a command that sets a period it does not hold when the workspace does not have the
 * period, when its date filter does not list the period (a granularity the dashboard hides, or a period
 * shorter than a day), and, with the `enableDateRangeParameters` setting off, for any period. With the
 * setting on, it applies any period when it could not load the periods of the workspace. An event has the
 * period whenever the dashboard or the insight has it, also with the setting off.
 *
 * @public
 */
export interface IParameterizedDateFilter {
    parameterizedDateFilter: {
        /**
         * Date data set of the filter. Without it, the filter is the common date filter of a dashboard.
         * Analytical Designer requires it.
         */
        dataSet?: ObjQualifier;
        /**
         * The date range parameter that holds the period, referenced by its identifier. URI references
         * are not supported.
         */
        parameter: IObjIdentifierQualifier;
        /**
         * How to treat empty date values.
         */
        emptyValueHandling?: EmptyValues;
    };
    /**
     * Configures the visibility mode of the date filter.
     *
     * @alpha
     */
    mode?: DashboardDateFilterConfigMode;
    /**
     * Local identifier of the date filter.
     *
     * @alpha
     */
    localIdentifier?: string;
}

/**
 * @public
 */
export interface IRelativeDateFilter {
    relativeDateFilter: {
        // dataSet is required in AD only
        dataSet?: ObjQualifier;
        granularity: string;
        from: number;
        to: number;
        boundedFilter?: IUpperBoundedFilter | ILowerBoundedFilter;
        /**
         * How the filter treats empty date values. Present in an event only when the filter says so.
         * A command without it sets a filter that does not say.
         */
        emptyValueHandling?: EmptyValues;
    };
    /**
     * Configures the visibility mode of the date filter.
     *
     * @alpha
     */
    mode?: DashboardDateFilterConfigMode;
    /**
     * Local identifier of the date filter.
     *
     * @alpha
     */
    localIdentifier?: string;
}

/**
 * @public
 */
export interface IArbitraryAttributeFilterItem extends IAttributeFilterConfig {
    arbitraryAttributeFilter: {
        displayForm: IObjIdentifierQualifier;
        values: string[];
        negativeSelection?: boolean;
    };
}

/**
 * @public
 */
export interface IMatchAttributeFilterItem extends IAttributeFilterConfig {
    matchAttributeFilter: {
        displayForm: IObjIdentifierQualifier;
        operator: "contains" | "startsWith" | "endsWith";
        literal: string;
        caseSensitive?: boolean;
        negativeSelection?: boolean;
    };
}

/**
 * @public
 */
export interface IRankingFilter {
    rankingFilter: {
        measure: ILocalIdentifierQualifier;
        attributes?: ILocalIdentifierQualifier[];
        operator: RankingFilterOperator;
        value: number;
        strictLimitOfRows?: boolean;
    };
}

/**
 * Measure value (numeric) filter exchanged via the postMessage embedding API.
 *
 * @remarks
 * Used by KD/AD embedding to set, change or clear measure value filter conditions on a dashboard.
 * Dashboards apply the condition only to an existing MVF — embedded clients cannot add new MVFs
 * via postMessage. The measure is identified by a catalog identifier (Tiger backend; URI
 * references are not supported). When the dashboard holds multiple MVFs for the same metric,
 * `localIdentifier` disambiguates which one is targeted; without it the dashboard matches by
 * metric only and silently ignores the change if more than one filter exists for that metric.
 * Conditions are OR-ed; an empty array (or omitted property) clears the filter. `dimensionality`
 * can define the dashboard-level granularity for the MVF; an empty array clears it.
 *
 * `treatNullValuesAs` is a filter-level convenience: when set, NULL metric values are treated as
 * the given number for every condition that does not define its own `treatNullValuesAs`. The
 * underlying model represents this per condition, so the value is folded into the conditions when
 * the command is translated.
 *
 * @public
 */
export interface IMeasureValueFilter {
    measureValueFilter: {
        measure: IObjIdentifierQualifier;
        localIdentifier?: string;
        conditions?: MeasureValueFilterCondition[];
        dimensionality?: ObjQualifier[];
        treatNullValuesAs?: number;
    };
}

/**
 * @public
 */
export type AttributeFilterItem =
    | IPositiveAttributeFilter
    | INegativeAttributeFilter
    | IArbitraryAttributeFilterItem
    | IMatchAttributeFilterItem;

/**
 * @remarks
 * Does not cover the absolute date filter with granularity and the date filter with a period.
 * {@link DateFilterItemOfAnyType} covers all date filters.
 *
 * @public
 */
export type DateFilterItem = IAbsoluteDateFilter | IRelativeDateFilter;

/**
 * Date filter item of any type, including the absolute date filter with granularity and the date filter
 * with a period.
 *
 * @alpha
 */
export type DateFilterItemOfAnyType =
    | DateFilterItem
    | IAbsoluteGranularityDateFilter
    | IParameterizedDateFilter;

/**
 * @public
 */
export type FilterItem =
    | DateFilterItem
    | IAbsoluteGranularityDateFilter
    | IParameterizedDateFilter
    | AttributeFilterItem
    | IRankingFilter
    | IMeasureValueFilter;

/**
 * @public
 */
export type AttributeFilterItemSelectionMode = "single" | "multi";

/**
 * @public
 */
export interface IRemoveDateFilterItem {
    dataSet: ObjQualifier;
}

/**
 * @public
 */
export interface IRemoveAttributeFilterItem {
    displayForm: ObjQualifier;
}

/**
 * @public
 */
export interface IRemoveRankingFilterItem {
    removeRankingFilter: unknown;
}

/**
 * Removes the conditions of a measure value filter on the dashboard, identified by its target
 * catalog metric identifier (Tiger backend; URI references are not supported). When the dashboard
 * holds multiple MVFs for the same metric, `localIdentifier` disambiguates which one is targeted.
 *
 * @public
 */
export interface IRemoveMeasureValueFilterItem {
    removeMeasureValueFilter: {
        measure: IObjIdentifierQualifier;
        localIdentifier?: string;
    };
}

/**
 * @public
 */
export type RemoveFilterItem =
    | IRemoveDateFilterItem
    | IRemoveAttributeFilterItem
    | IRemoveRankingFilterItem
    | IRemoveMeasureValueFilterItem;

/**
 * @remarks
 * Does not cover the absolute date filter with granularity and the date filter with a period,
 * {@link isDateFilterOfAnyType} does.
 *
 * @public
 */
export function isDateFilter(filter: unknown): filter is DateFilterItem {
    return !_isEmpty(filter) && (isRelativeDateFilter(filter) || isAbsoluteDateFilter(filter));
}

/**
 * Type guard checking whether the provided object is a date filter item of any type.
 *
 * @alpha
 */
export function isDateFilterOfAnyType(filter: unknown): filter is DateFilterItemOfAnyType {
    return (
        isDateFilter(filter) || isAbsoluteGranularityDateFilter(filter) || isParameterizedDateFilter(filter)
    );
}

/**
 * Type guard checking whether the provided object is a date filter item with a period.
 *
 * @alpha
 */
export function isParameterizedDateFilter(filter: unknown): filter is IParameterizedDateFilter {
    return (
        typeof filter === "object" &&
        filter !== null &&
        "parameterizedDateFilter" in filter &&
        typeof filter.parameterizedDateFilter === "object" &&
        filter.parameterizedDateFilter !== null
    );
}

/**
 * @public
 */
export function isRelativeDateFilter(filter: unknown): filter is IRelativeDateFilter {
    return !_isEmpty(filter) && (filter as IRelativeDateFilter).relativeDateFilter !== undefined;
}

/**
 * @public
 */
export function isAbsoluteDateFilter(filter: unknown): filter is IAbsoluteDateFilter {
    return !_isEmpty(filter) && (filter as IAbsoluteDateFilter).absoluteDateFilter !== undefined;
}

/**
 * Type guard checking whether the provided object is an absolute date filter with granularity.
 *
 * @remarks
 * An object whose `absoluteGranularityDateFilter` is null or empty is not the filter.
 *
 * @public
 */
export function isAbsoluteGranularityDateFilter(filter: unknown): filter is IAbsoluteGranularityDateFilter {
    // a null or empty body is no filter: the body is read right after the guard
    return (
        !_isEmpty(filter) &&
        !_isEmpty((filter as IAbsoluteGranularityDateFilter).absoluteGranularityDateFilter)
    );
}

/**
 * @public
 */
export function isAttributeFilter(filter: unknown): filter is AttributeFilterItem {
    return (
        !_isEmpty(filter) &&
        (isPositiveAttributeFilter(filter) ||
            isNegativeAttributeFilter(filter) ||
            isArbitraryAttributeFilterItem(filter) ||
            isMatchAttributeFilterItem(filter))
    );
}

/**
 * @public
 */
export function isPositiveAttributeFilter(filter: unknown): filter is IPositiveAttributeFilter {
    return !_isEmpty(filter) && (filter as IPositiveAttributeFilter).positiveAttributeFilter !== undefined;
}

/**
 * @public
 */
export function isNegativeAttributeFilter(filter: unknown): filter is INegativeAttributeFilter {
    return !_isEmpty(filter) && (filter as INegativeAttributeFilter).negativeAttributeFilter !== undefined;
}

/**
 * @public
 */
export function isRankingFilter(filter: unknown): filter is IRankingFilter {
    return !_isEmpty(filter) && (filter as IRankingFilter).rankingFilter !== undefined;
}

/**
 * @public
 */
export function isMeasureValueFilter(filter: unknown): filter is IMeasureValueFilter {
    return !_isEmpty(filter) && (filter as IMeasureValueFilter).measureValueFilter !== undefined;
}

/**
 * @public
 */
export function isArbitraryAttributeFilterItem(filter: unknown): filter is IArbitraryAttributeFilterItem {
    return (
        !_isEmpty(filter) && (filter as IArbitraryAttributeFilterItem).arbitraryAttributeFilter !== undefined
    );
}

/**
 * @public
 */
export function isMatchAttributeFilterItem(filter: unknown): filter is IMatchAttributeFilterItem {
    return !_isEmpty(filter) && (filter as IMatchAttributeFilterItem).matchAttributeFilter !== undefined;
}

/**
 * The filter context content that is used to exchange the filter context
 * between AD, KD embedded page and parent application
 * @public
 */
export interface IFilterContextContent {
    // array of date or attribute filter items
    filters: FilterItem[];
}

/**
 * The remove filter context content that is used to exchange the filter context
 * between AD, KD embedded page and parent application
 * @public
 */
export interface IRemoveFilterContextContent {
    // array of date or attribute filter items
    filters: RemoveFilterItem[];
}

/**
 * @public
 */
export function isRemoveDateFilter(filter: unknown): filter is IRemoveDateFilterItem {
    return !_isEmpty(filter) && (filter as IRemoveDateFilterItem).dataSet !== undefined;
}

/**
 * @public
 */
export function isRemoveAttributeFilter(filter: unknown): filter is IRemoveAttributeFilterItem {
    return !_isEmpty(filter) && (filter as IRemoveAttributeFilterItem).displayForm !== undefined;
}

/**
 * @public
 */
export function isRemoveRankingFilter(filter: unknown): filter is IRemoveRankingFilterItem {
    return !_isEmpty(filter) && (filter as IRemoveRankingFilterItem).removeRankingFilter !== undefined;
}

/**
 * @public
 */
export function isRemoveMeasureValueFilter(filter: unknown): filter is IRemoveMeasureValueFilterItem {
    return (
        !_isEmpty(filter) && (filter as IRemoveMeasureValueFilterItem).removeMeasureValueFilter !== undefined
    );
}

/**
 * @public
 */
export type AllTimeType = "allTime";

/**
 * @public
 */
export type AbsoluteType = "absolute";

/**
 * @public
 */
export type RelativeType = "relative";

/**
 * @public
 */
export type DateString = string;

/**
 * @public
 */
export type DateFilterGranularity =
    | "GDC.time.second"
    | "GDC.time.minute"
    | "GDC.time.hour"
    | "GDC.time.date"
    | "GDC.time.week_us"
    | "GDC.time.month"
    | "GDC.time.quarter"
    | "GDC.time.year"
    | "GDC.time.fiscal_month"
    | "GDC.time.fiscal_quarter"
    | "GDC.time.fiscal_year";

/**
 * @public
 */
export interface IDashboardAllTimeDateFilter {
    dateFilter: { type: AllTimeType };
}

/**
 * @public
 */
export interface IDashboardAbsoluteDateFilter {
    dateFilter: {
        type: AbsoluteType;
        granularity: DateFilterGranularity;
        from: DateString;
        to: DateString;
    };
}

/**
 * @public
 */
export interface IDashboardRelativeDateFilter {
    dateFilter: {
        type: RelativeType;
        granularity: DateFilterGranularity;
        from: number;
        to: number;
    };
}

/**
 * @public
 */
export type DashboardDateFilter =
    | IDashboardAllTimeDateFilter
    | IDashboardAbsoluteDateFilter
    | IDashboardRelativeDateFilter;

/**
 * @public
 */
export function isDashboardDateFilter(filter: unknown): filter is DashboardDateFilter {
    return !_isEmpty(filter) && (filter as DashboardDateFilter).dateFilter !== undefined;
}

/**
 * @public
 */
export function isDashboardAllTimeDateFilter(filter: unknown): filter is IDashboardAllTimeDateFilter {
    return !_isEmpty(filter) && (filter as IDashboardAllTimeDateFilter).dateFilter?.type === "allTime";
}

/**
 * @public
 */
export function isDashboardAbsoluteDateFilter(filter: unknown): filter is IDashboardAbsoluteDateFilter {
    return !_isEmpty(filter) && (filter as IDashboardAbsoluteDateFilter).dateFilter?.type === "absolute";
}

/**
 * @public
 */
export function isDashboardRelativeDateFilter(filter: unknown): filter is IDashboardRelativeDateFilter {
    return !_isEmpty(filter) && (filter as IDashboardRelativeDateFilter).dateFilter?.type === "relative";
}

/**
 * @public
 */
export interface IDashboardAttributeFilter {
    attributeFilter: {
        displayForm: string;
        negativeSelection: boolean;
        attributeElements: string[];
    };
}

/**
 * @public
 */
export function isDashboardAttributeFilter(filter: unknown): filter is IDashboardAttributeFilter {
    return !_isEmpty(filter) && (filter as IDashboardAttributeFilter).attributeFilter !== undefined;
}

/**
 * Arbitrary attribute filter for embedded dashboards.
 * Filters by free-text values rather than element selection.
 * @public
 */
export interface IDashboardArbitraryAttributeFilter {
    arbitraryAttributeFilter: {
        displayForm: string;
        negativeSelection: boolean;
        values: Array<string | null>;
    };
}

/**
 * @public
 */
export function isDashboardArbitraryAttributeFilter(
    filter: unknown,
): filter is IDashboardArbitraryAttributeFilter {
    return (
        !_isEmpty(filter) &&
        (filter as IDashboardArbitraryAttributeFilter).arbitraryAttributeFilter !== undefined
    );
}

/**
 * Match attribute filter for embedded dashboards.
 * Filters by pattern matching on attribute values.
 * @public
 */
export interface IDashboardMatchAttributeFilter {
    matchAttributeFilter: {
        displayForm: string;
        negativeSelection: boolean;
        operator: "contains" | "startsWith" | "endsWith";
        literal: string;
    };
}

/**
 * @public
 */
export function isDashboardMatchAttributeFilter(filter: unknown): filter is IDashboardMatchAttributeFilter {
    return !_isEmpty(filter) && (filter as IDashboardMatchAttributeFilter).matchAttributeFilter !== undefined;
}

/**
 * Union of text mode attribute filter types for embedded dashboards.
 * @public
 */
export type DashboardTextAttributeFilter =
    | IDashboardArbitraryAttributeFilter
    | IDashboardMatchAttributeFilter;

/**
 * @public
 */
export interface IResolvedAttributeFilterValues {
    [elementRef: string]: string | undefined; // restricted elements values cant be resolved
}

/**
 * First and last day of a date filter.
 *
 * @remarks
 * An absolute date filter with granularity resolves to the first day of its `from` period and the last day
 * of its `to` period, in the `yyyy-MM-dd` format. When its range is open on one side, the missing day is
 * an empty string.
 *
 * @public
 */
export interface IResolvedDateFilterValue {
    from: string;
    to: string;
}

/**
 * @public
 */
export type ResolvedDateFilterValues = IResolvedDateFilterValue[];

/**
 * Resolved values for all resolvable filters
 * @public
 */
export interface IResolvedFilterValues {
    dateFilters: ResolvedDateFilterValues;
    attributeFilters: {
        [filterStringRef: string]: IResolvedAttributeFilterValues;
    };
}
