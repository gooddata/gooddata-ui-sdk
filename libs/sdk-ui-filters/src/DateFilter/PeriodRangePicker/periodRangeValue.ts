// (C) 2026 GoodData Corporation

import { format, isValid, parse } from "date-fns";

import { platformDateFnsFormat } from "../constants/Platform.js";
import { dateToPeriodLiteral, periodLiteralToFirstDate } from "../utils/periodLiterals.js";
import { type StaticPeriodGranularity, resolvePeriodBoundary } from "../utils/StaticPeriodConversions.js";

import { type PeriodRangeSide } from "./periodRangePickerAccessibility.js";
import {
    type IPeriodRange,
    type IPeriodRangePickerProps,
    type PeriodRangePickerGranularity,
} from "./types.js";

export type WeekStartSetting = NonNullable<IPeriodRangePickerProps["weekStart"]>;

// The day boundaries are resolved with the week of the configured week start.
const toStaticPeriodGranularity = (granularity: PeriodRangePickerGranularity): StaticPeriodGranularity =>
    granularity === "GDC.time.week" ? "GDC.time.week_us" : granularity;

function parsePeriodBoundary(
    value: string | undefined,
    granularity: PeriodRangePickerGranularity,
    weekStart: WeekStartSetting,
): Date | null {
    if (!value) {
        return null;
    }
    if (granularity !== "GDC.time.date") {
        return periodLiteralToFirstDate(granularity, value, weekStart) ?? null;
    }
    const date = parse(value, platformDateFnsFormat, new Date());
    // date-fns returns an Invalid Date rather than throwing; handing that to rc-picker renders a
    // broken field instead of an empty one.
    return isValid(date) ? date : null;
}

/**
 * Parses each side of the range independently, so a range with only one side filled still hands
 * rc-picker the side it does have.
 *
 * @remarks
 * Collapsing a half-filled range to `null` would blank BOTH fields: rc-picker maps a `null` value to
 * its `EMPTY_VALUE` and `useCalendarValue`'s effect then resets the rendered calendar value to `[]`.
 * A `[Date, null]` tuple is kept verbatim and clears only the field whose entry is `null`.
 */
export function parseRangeValue(
    range: IPeriodRange,
    granularity: PeriodRangePickerGranularity,
    weekStart: WeekStartSetting,
): [Date | null, Date | null] {
    return [
        parsePeriodBoundary(range.from, granularity, weekStart),
        parsePeriodBoundary(range.to, granularity, weekStart),
    ];
}

/**
 * Expands a picked date to the first or last day of its period.
 */
export function resolveSelectedBoundary(
    granularity: PeriodRangePickerGranularity,
    date: Date,
    side: PeriodRangeSide,
    weekStart: WeekStartSetting,
): string {
    return resolvePeriodBoundary(
        toStaticPeriodGranularity(granularity),
        format(date, platformDateFnsFormat),
        side,
        weekStart,
    );
}

/**
 * The value the picker reports for one side: the day for the "GDC.time.date" granularity, the period literal
 * for the others.
 */
export function toRangeEdge(
    granularity: PeriodRangePickerGranularity,
    date: Date,
    side: PeriodRangeSide,
    weekStart: WeekStartSetting,
): string {
    return granularity === "GDC.time.date"
        ? resolveSelectedBoundary(granularity, date, side, weekStart)
        : dateToPeriodLiteral(granularity, date, weekStart);
}

/**
 * Whether the start period comes after the end period. Compares the periods' first days, because a date
 * picked from the grid can fall anywhere in its period, while a typed one is the period's first day.
 */
export function isPeriodOrderReversed(
    granularity: PeriodRangePickerGranularity,
    start: Date,
    end: Date,
    weekStart: WeekStartSetting,
): boolean {
    return (
        resolveSelectedBoundary(granularity, start, "start", weekStart) >
        resolveSelectedBoundary(granularity, end, "start", weekStart)
    );
}
