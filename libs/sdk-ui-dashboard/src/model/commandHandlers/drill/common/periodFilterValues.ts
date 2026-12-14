// (C) 2026 GoodData Corporation

import {
    type IAbsoluteDateFilter,
    type IAbsoluteGranularityDateFilter,
    type IDateRangeParameterMetadataObject,
    type IParameterizedDateFilter,
    type WeekStart,
    areObjRefsEqual,
    isAbsoluteDateFilter,
    isAbsoluteGranularityDateFilter,
    isDatePeriodGranularity,
    isValidDatePeriodRange,
    toDatePeriodRange,
} from "@gooddata/sdk-model";

import { periodLiteralToFirstDay, periodLiteralToLastDay } from "./periodDays.js";

/**
 * The filter whose values stand for a period when the filter values of a drill to URL are resolved: the
 * range of the period as the dashboard loaded it, as a range of whole periods or of days, on the data set of
 * the filter. The open side of a range resolves to an empty day.
 *
 * @remarks
 * A period that is not loaded (deleted, or the periods are off), has no valid range, or is shorter than a day
 * is returned as it is; its values are not resolved.
 */
export function toPeriodRangeFilter(
    filter: IParameterizedDateFilter,
    periods: readonly IDateRangeParameterMetadataObject[],
): IParameterizedDateFilter | IAbsoluteGranularityDateFilter | IAbsoluteDateFilter {
    const { dataSet, parameter } = filter.parameterizedDateFilter;
    const period = periods.find(({ ref }) => areObjRefsEqual(ref, parameter));
    if (!period) {
        return filter;
    }

    const { granularity, from, to } = period.definition.defaultValue;
    if (!isValidDatePeriodRange(granularity, from, to)) {
        return filter;
    }
    if (isDatePeriodGranularity(granularity)) {
        return {
            absoluteGranularityDateFilter: { dataSet, granularity, ...toDatePeriodRange(from, to) },
        };
    }
    if (granularity === "GDC.time.date") {
        return { absoluteDateFilter: { dataSet, from: from ?? "", to: to ?? "" } };
    }

    return filter;
}

/**
 * The absolute date filter of the days a period covers, as the dashboard loaded the period, on the data set
 * of the filter, for a drill to URL, which passes dates rather than the reference to the period.
 *
 * @remarks
 * A period whose days are not known is returned as it is: one that is not loaded, has an end left open,
 * or is shorter than a day.
 */
export function toPeriodDaysFilter(
    filter: IParameterizedDateFilter,
    periods: readonly IDateRangeParameterMetadataObject[],
    weekStart: WeekStart,
): IParameterizedDateFilter | IAbsoluteDateFilter {
    const days = toDays(toPeriodRangeFilter(filter, periods), weekStart);
    if (!days) {
        return filter;
    }

    const { dataSet, localIdentifier, emptyValueHandling } = filter.parameterizedDateFilter;
    return {
        absoluteDateFilter: {
            dataSet,
            ...days,
            ...(localIdentifier === undefined ? {} : { localIdentifier }),
            ...(emptyValueHandling === undefined ? {} : { emptyValueHandling }),
        },
    };
}

function toDays(range: ReturnType<typeof toPeriodRangeFilter>, weekStart: WeekStart) {
    if (isAbsoluteDateFilter(range)) {
        const { from, to } = range.absoluteDateFilter;
        return from && to ? { from, to } : undefined;
    }
    if (isAbsoluteGranularityDateFilter(range)) {
        const { granularity, from, to } = range.absoluteGranularityDateFilter;
        const firstDay = periodLiteralToFirstDay(granularity, from, weekStart);
        const lastDay = periodLiteralToLastDay(granularity, to, weekStart);
        return firstDay && lastDay ? { from: firstDay, to: lastDay } : undefined;
    }

    return undefined;
}
