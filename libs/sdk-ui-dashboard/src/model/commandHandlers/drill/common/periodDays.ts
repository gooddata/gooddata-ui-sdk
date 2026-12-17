// (C) 2026 GoodData Corporation

import {
    addDays,
    addWeeks,
    endOfMonth,
    endOfQuarter,
    endOfYear,
    format,
    isValid,
    parse,
    startOfISOWeek,
} from "date-fns";
import { invariant } from "ts-invariant";

import {
    type DatePeriodGranularity,
    type DatePeriodLiteral,
    type DateString,
    type WeekStart,
    isValidDatePeriodLiteral,
} from "@gooddata/sdk-model";

// TODO INE: this is a copy of the period arithmetic of the date filter in @gooddata/sdk-ui-filters
// (DateFilter/utils/periodLiterals.ts), kept here so that the headless model does not load the filter
// components. Both are to be replaced by a backend call that resolves a period to its exact days, which
// also covers fiscal calendars; its SPI method is not designed yet.

export const DAY_FORMAT = "yyyy-MM-dd";

const LITERAL_FORMATS: Record<Exclude<DatePeriodGranularity, "GDC.time.week">, string> = {
    "GDC.time.month": "yyyy-MM",
    "GDC.time.quarter": "yyyy-Q",
    "GDC.time.year": "yyyy",
};

// A week starting on Sunday is the ISO-8601 week of its Monday shifted one day earlier.
const weekStartShift = (weekStart: WeekStart) => (weekStart === "Monday" ? 0 : 1);

/**
 * The first day of the period as yyyy-MM-dd, undefined for a literal that is not valid. Only the days
 * of a week depend on the week start, and a week fails without it.
 */
export function periodLiteralToFirstDay(
    granularity: DatePeriodGranularity,
    literal: DatePeriodLiteral | undefined,
    weekStart: WeekStart | undefined,
): DateString | undefined {
    const date = periodLiteralToFirstDate(granularity, literal, weekStart);
    return date ? format(date, DAY_FORMAT) : undefined;
}

/**
 * The last day of the period as yyyy-MM-dd, undefined for a literal that is not valid. Only the days
 * of a week depend on the week start, and a week fails without it.
 */
export function periodLiteralToLastDay(
    granularity: DatePeriodGranularity,
    literal: DatePeriodLiteral | undefined,
    weekStart: WeekStart | undefined,
): DateString | undefined {
    const first = periodLiteralToFirstDate(granularity, literal, weekStart);
    return first ? format(lastDateOfPeriod(granularity, first), DAY_FORMAT) : undefined;
}

/**
 * The literal of the period that contains the day.
 */
export function dateToPeriodLiteral(
    granularity: DatePeriodGranularity,
    date: Date,
    weekStart: WeekStart,
): DatePeriodLiteral {
    if (granularity === "GDC.time.week") {
        return format(addDays(date, weekStartShift(weekStart)), "RRRR-II");
    }

    return format(date, LITERAL_FORMATS[granularity]);
}

function periodLiteralToFirstDate(
    granularity: DatePeriodGranularity,
    literal: DatePeriodLiteral | undefined,
    weekStart: WeekStart | undefined,
): Date | undefined {
    if (!literal || !isValidDatePeriodLiteral(granularity, literal)) {
        return undefined;
    }

    if (granularity === "GDC.time.week") {
        invariant(weekStart, "weekStart needs to be provided for a filter with whole weeks");
        const [year, week] = literal.split("-").map(Number);
        // January 4th is always in the first ISO-8601 week of its year.
        const firstWeek = startOfISOWeek(new Date(year, 0, 4));
        return addDays(addWeeks(firstWeek, week - 1), -weekStartShift(weekStart));
    }

    const date = parse(literal, LITERAL_FORMATS[granularity], new Date());
    return isValid(date) ? date : undefined;
}

function lastDateOfPeriod(granularity: DatePeriodGranularity, first: Date): Date {
    switch (granularity) {
        case "GDC.time.week":
            return addDays(first, 6);
        case "GDC.time.month":
            return endOfMonth(first);
        case "GDC.time.quarter":
            return endOfQuarter(first);
        case "GDC.time.year":
            return endOfYear(first);
    }
}
