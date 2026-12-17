// (C) 2026 GoodData Corporation

import { TZDate } from "@date-fns/tz";
import { format, parse } from "date-fns";

import {
    type DateString,
    type IAbsoluteDateFilter,
    type IAbsoluteGranularityDateFilter,
    type IDateRangeParameterMetadataObject,
    type IParameterizedDateFilter,
    type WeekStart,
    areObjRefsEqual,
    compareDatePeriodLiterals,
    isAbsoluteDateFilter,
    isAbsoluteGranularityDateFilter,
    isDatePeriodGranularity,
    isValidDatePeriodLiteral,
    isValidDatePeriodRange,
    toDatePeriodRange,
} from "@gooddata/sdk-model";

import {
    DAY_FORMAT,
    dateToPeriodLiteral,
    periodLiteralToFirstDay,
    periodLiteralToLastDay,
} from "./periodDays.js";

/**
 * The day the executions of the dashboard compute their data for, as the backend reads it: the date written in
 * the execution timestamp, in the offset of the timestamp, or today in the time zone of the executions.
 * Undefined when the timestamp is not valid or the browser does not know the time zone.
 */
export function executionDay(
    executionTimestamp: string | undefined,
    timezone: string,
    now: Date,
): DateString | undefined {
    if (executionTimestamp !== undefined) {
        // an ISO-8601 timestamp starts with its date
        const day = executionTimestamp.slice(0, 10);
        return isValidDatePeriodLiteral("GDC.time.date", day) ? day : undefined;
    }

    const today = new TZDate(now, timezone);
    // a time zone that the browser does not know makes the date invalid
    return Number.isNaN(today.getTime()) ? undefined : format(today, DAY_FORMAT);
}

/**
 * The period with the end the backend gives a range without one: the period of the execution day, unless the
 * range has no start or starts later.
 *
 * @remarks
 * A period shorter than a day keeps its open end, as does one whose start is not valid or when the execution day
 * is not known, so that its days stay unknown. A known day is a valid one, as {@link executionDay} gives it.
 */
export function withOpenEndAt(
    period: IDateRangeParameterMetadataObject,
    weekStart: WeekStart,
    day: DateString | undefined,
): IDateRangeParameterMetadataObject {
    const { defaultValue } = period.definition;
    const { granularity, from, to } = defaultValue;
    if (to !== undefined || from === undefined || day === undefined) {
        return period;
    }
    if (!isDatePeriodGranularity(granularity) && granularity !== "GDC.time.date") {
        return period;
    }

    const current =
        granularity === "GDC.time.date"
            ? day
            : dateToPeriodLiteral(granularity, parse(day, DAY_FORMAT, new Date()), weekStart);
    if (
        !isValidDatePeriodRange(granularity, from, to) ||
        compareDatePeriodLiterals(granularity, from, current) > 0
    ) {
        return period;
    }

    return {
        ...period,
        definition: { ...period.definition, defaultValue: { ...defaultValue, to: current } },
    };
}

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
