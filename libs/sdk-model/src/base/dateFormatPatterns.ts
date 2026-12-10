// (C) 2020-2026 GoodData Corporation

import { type DateAttributeGranularity } from "./dateGranularities.js";

/**
 * They should be identical to the ICU ones that backend sends in case of en-US locale.
 *
 * See https://date-fns.org/docs/format and https://www.unicode.org/reports/tr35/tr35-dates.html#Date_Field_Symbol_Table
 */
const DEFAULT_GRANULARITY_PATTERNS: Partial<Record<DateAttributeGranularity, string>> = {
    "GDC.time.second": "M/d/y, h:mm:ss a", // 01/31/2020 14:01:59 PM
    "GDC.time.second_in_minute": "s", // 0-59 (analogous to minute_in_hour "m")
    // minute_in_day (0-1439) / second_in_day (0-86399) are elapsed time since midnight; the backend usually
    // sends the pattern, these are the fallbacks — rendered as a clock time (the index is decomposed in
    // dateValueParser).
    "GDC.time.minute_in_day": "h:mm a", // 3:45 PM
    "GDC.time.second_in_day": "h:mm:ss a", // 3:45:30 PM
    "GDC.time.minute": "M/d/y, h:mm a", // 01/31/2020 14:01 PM
    "GDC.time.minute_in_hour": "m", // 1-59
    "GDC.time.hour": "M/d/y, h a", // 01/31/2020 14 PM
    "GDC.time.hour_in_day": "h a", // 1 PM
    "GDC.time.date": "M/d/y", // 1/31/2020
    "GDC.time.day_in_week": "ccc", // Mon-Sun
    "GDC.time.day_in_month": "d", // 1-31
    "GDC.time.day_in_year": "D", // 1-366
    "GDC.time.day_in_quarter": "D", // 1-92
    "GDC.time.week_us": "w/Y", // 5/2020
    "GDC.time.week_in_year": "w", // 5
    "GDC.time.month": "MMM y", // Jun 2020
    "GDC.time.fiscal_month": "'P'M/y", // P6/2020 (default prefix, backend sends actual prefix from settings)
    "GDC.time.month_in_year": "LLL", // Jan-Dec
    "GDC.time.quarter": "QQQ y", // Q1 2020
    "GDC.time.fiscal_quarter": "'Q'Q y", // Q1 2020 (default prefix, backend sends actual prefix from settings)
    "GDC.time.quarter_in_year": "qqq", // Q1-Q4
    "GDC.time.year": "y", // 2020
    "GDC.time.fiscal_year": "'FY'y", // FY2020 (default prefix, backend sends actual prefix from settings)
};

/**
 * The default patterns of these granularities use the en-US order M/d/y, which a reader of another locale
 * reads as d/M/y. These patterns print the date part in the same order for every locale.
 */
const LOCALE_NEUTRAL_PATTERNS: Partial<Record<DateAttributeGranularity, string>> = {
    "GDC.time.date": "y-MM-dd",
    "GDC.time.hour": "y-MM-dd, h a",
    "GDC.time.minute": "y-MM-dd, h:mm a",
    "GDC.time.second": "y-MM-dd, h:mm:ss a",
};

/**
 * Returns the ICU pattern that formats values of the granularity when the backend sends no pattern.
 *
 * @internal
 */
export function getDefaultIcuDatePattern(granularity: DateAttributeGranularity): string | undefined {
    return DEFAULT_GRANULARITY_PATTERNS[granularity];
}

/**
 * Returns the ICU pattern that prints the date part of the granularity in the same order for every locale.
 *
 * @remarks
 * Use it when the pattern of the values cannot be applied. Dates are printed as y-MM-dd, so that the order
 * of the month and the day is clear.
 *
 * @returns undefined when the default pattern of the granularity is already clear in every locale
 * @internal
 */
export function getFallbackIcuDatePattern(granularity: DateAttributeGranularity): string | undefined {
    return LOCALE_NEUTRAL_PATTERNS[granularity];
}

/**
 * Matches the timezone tokens of a date-fns pattern (x, X, O, z) and the quoted sections they must not be
 * matched in. Taken over from date-fns-tz, which renders these tokens.
 */
const TIME_ZONE_TOKENS_REGEXP = /([xXOz]+)|''|'(''|[^'])+('|$)/g;

/**
 * Tells whether a date-fns pattern contains timezone tokens outside of quoted literals, i.e. whether the
 * formatter needs a timezone to render it.
 *
 * @internal
 */
export function hasTimeZoneTokens(dateFnsPattern: string): boolean {
    return (dateFnsPattern.match(TIME_ZONE_TOKENS_REGEXP) ?? []).some((match) => match[0] !== "'");
}

/**
 * Removes the timezone tokens from a date-fns pattern, with the whitespace that separated them.
 *
 * @remarks
 * Use it when no timezone can be rendered: a value without a timezone or a timezone the browser does not
 * know. Showing no timezone is preferred to showing a wrong one.
 *
 * @internal
 */
export function stripTimeZoneTokens(dateFnsPattern: string): string {
    return dateFnsPattern
        .replace(TIME_ZONE_TOKENS_REGEXP, (match) => (match[0] === "'" ? match : ""))
        .replace(/\s{2,}/g, " ")
        .trim();
}
