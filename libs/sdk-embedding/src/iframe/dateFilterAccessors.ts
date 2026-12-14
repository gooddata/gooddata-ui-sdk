// (C) 2026 GoodData Corporation

import { type EmptyValues } from "@gooddata/sdk-model";

import {
    type DateFilterItem,
    type IAbsoluteGranularityDateFilter,
    type IParameterizedDateFilter,
} from "./EmbeddedGdc.js";
import { type ObjQualifier, type VisualizationObjectDateFilter } from "./legacyTypes.js";

/**
 * The values that the date filters keep under the same names, whatever their kind.
 */
interface IDateFilterBody {
    dataSet?: ObjQualifier;
    from?: string | number;
    to?: string | number;
    granularity?: string;
    localIdentifier?: string;
    emptyValueHandling?: EmptyValues;
}

function dateFilterBody(
    filter:
        | DateFilterItem
        | IAbsoluteGranularityDateFilter
        | IParameterizedDateFilter
        | VisualizationObjectDateFilter,
): IDateFilterBody {
    if ("absoluteDateFilter" in filter) {
        return filter.absoluteDateFilter;
    }
    if ("relativeDateFilter" in filter) {
        return filter.relativeDateFilter;
    }
    if ("absoluteGranularityDateFilter" in filter) {
        return filter.absoluteGranularityDateFilter;
    }
    if ("parameterizedDateFilter" in filter) {
        return filter.parameterizedDateFilter;
    }
    return {};
}

/**
 * Gets the date data set of a date filter.
 *
 * @remarks
 * Works with the absolute and relative date filters, the absolute date filter with granularity and the date
 * filter with a period, both as the filter items of the `setFilterContext` command and the
 * `filterContextChanged` event ({@link DateFilterItem}, {@link IAbsoluteGranularityDateFilter},
 * {@link IParameterizedDateFilter}) and as the date filters of a visualization in the `visualizationSaved`
 * and `drill` events ({@link VisualizationObjectDateFilter}).
 *
 * @param filter - date filter to work with
 * @returns the date data set; undefined for the common date filter of a dashboard, which has none
 * @public
 */
export function dateFilterDataSet(
    filter:
        | DateFilterItem
        | IAbsoluteGranularityDateFilter
        | IParameterizedDateFilter
        | VisualizationObjectDateFilter,
): ObjQualifier | undefined {
    return dateFilterBody(filter).dataSet;
}

/**
 * Gets the start of the range of a date filter.
 *
 * @remarks
 * Works with the filters described in {@link dateFilterDataSet}. What the start is depends on the kind of the
 * filter:
 *
 * - absolute date filter: the first day as a string, 'YYYY-MM-DD', with a time when the filter has one
 * - relative date filter: the number of periods of the granularity from the current one, negative in the past
 * - absolute date filter with granularity: the first period as a string in the format of the granularity,
 *   see {@link IAbsoluteGranularityDateFilter}
 * - date filter with a period: undefined. The filter carries the period, the backend resolves its range.
 *
 * @param filter - date filter to work with
 * @returns the start of the range; undefined when the filter has none
 * @public
 */
export function dateFilterFrom(
    filter:
        | DateFilterItem
        | IAbsoluteGranularityDateFilter
        | IParameterizedDateFilter
        | VisualizationObjectDateFilter,
): string | number | undefined {
    return dateFilterBody(filter).from;
}

/**
 * Gets the end of the range of a date filter.
 *
 * @remarks
 * Works with the filters described in {@link dateFilterDataSet}. What the end is depends on the kind of the
 * filter, as described in {@link dateFilterFrom}.
 *
 * @param filter - date filter to work with
 * @returns the end of the range; undefined when the filter has none
 * @public
 */
export function dateFilterTo(
    filter:
        | DateFilterItem
        | IAbsoluteGranularityDateFilter
        | IParameterizedDateFilter
        | VisualizationObjectDateFilter,
): string | number | undefined {
    return dateFilterBody(filter).to;
}

/**
 * Gets the granularity of a date filter.
 *
 * @remarks
 * Works with the filters described in {@link dateFilterDataSet}.
 *
 * - relative date filter: the granularity of its periods, `ALL_TIME_GRANULARITY` for the filter of all time
 * - absolute date filter with granularity: the granularity of the periods in its range
 * - absolute date filter: undefined. The filter does not carry a granularity, its range is of days, or of
 *   times when 'from' and 'to' have a time.
 * - date filter with a period: undefined. The granularity belongs to the period.
 *
 * @param filter - date filter to work with
 * @returns the granularity; undefined for an absolute date filter and a date filter with a period
 * @public
 */
export function dateFilterGranularity(
    filter:
        | DateFilterItem
        | IAbsoluteGranularityDateFilter
        | IParameterizedDateFilter
        | VisualizationObjectDateFilter,
): string | undefined {
    return dateFilterBody(filter).granularity;
}

/**
 * Gets the local identifier of a date filter.
 *
 * @remarks
 * Works with the filters described in {@link dateFilterDataSet}. A filter item keeps the local identifier
 * next to its body, the absolute date filter with granularity and the date filter with a period of
 * a visualization keep it inside the body; this function reads both. The absolute and relative date filters
 * of a visualization have none.
 *
 * @param filter - date filter to work with
 * @returns the local identifier; undefined when the filter has none
 * @public
 */
export function dateFilterLocalIdentifier(
    filter:
        | DateFilterItem
        | IAbsoluteGranularityDateFilter
        | IParameterizedDateFilter
        | VisualizationObjectDateFilter,
): string | undefined {
    const itemLocalIdentifier = "localIdentifier" in filter ? filter.localIdentifier : undefined;
    return itemLocalIdentifier ?? dateFilterBody(filter).localIdentifier;
}

/**
 * Gets how a date filter treats empty date values.
 *
 * @remarks
 * Works with the filters described in {@link dateFilterDataSet}. Only the absolute date filter with
 * granularity and the date filter with a period carry the value, as filter items
 * ({@link IAbsoluteGranularityDateFilter}, {@link IParameterizedDateFilter}) and as the filters of
 * a visualization ({@link IVisualizationObjectAbsoluteGranularityDateFilter},
 * {@link IVisualizationObjectParameterizedDateFilter}), and only when the filter says so. The absolute and
 * relative date filters have none.
 *
 * @param filter - date filter to work with
 * @returns how the filter treats empty date values; undefined when the filter does not say
 * @public
 */
export function dateFilterEmptyValueHandling(
    filter:
        | DateFilterItem
        | IAbsoluteGranularityDateFilter
        | IParameterizedDateFilter
        | VisualizationObjectDateFilter,
): EmptyValues | undefined {
    return dateFilterBody(filter).emptyValueHandling;
}
