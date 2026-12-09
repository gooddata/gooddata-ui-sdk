// (C) 2020-2026 GoodData Corporation

import { invariant } from "ts-invariant";

import { type DateAttributeGranularity } from "@gooddata/sdk-model";

import { parseDateValue, serializeDateValue } from "./dateValueParser.js";
import { formatFiscalOrdinalValue } from "./fiscalOrdinalFormatter.js";
import { type DateFormatter, type DateParseFormatter, type DateStringifier } from "./types.js";

/**
 * Creates a function that takes a string date attribute value, granularity, locale and formatting pattern
 * and returns a formatted date string.
 * @param dateFormatter - function to use to format Date values to a string
 * @public
 */
export function createDateValueFormatter(dateFormatter: DateFormatter): DateParseFormatter {
    return (value, granularity, locale, pattern, timezone) => {
        if (value === null) {
            return "";
        }
        // Fiscal values are printed from their numeric parts, never via a calendar date: a custom fiscal
        // calendar defines its own period counts (e.g. the 13th month), which no Gregorian date has. Using
        // one path for every fiscal value keeps all the periods of a calendar formatted the same way. Patterns
        // that need a real date (e.g. month names) are not handled there and fall through to the date path.
        const fiscal = formatFiscalOrdinalValue(value, granularity, pattern);
        if (fiscal !== undefined) {
            return fiscal;
        }
        const parsed = parseDateValue(value, granularity);
        // Some backend values cannot be represented as a Date and parse to an Invalid Date — e.g. the inclusive
        // upper bound / leap value of a generic granularity (second-of-minute 60, minute-of-day 1440,
        // second-of-day 86400). Show the raw value instead of letting date-fns throw so the result never fails.
        if (Number.isNaN(parsed.getTime())) {
            return value;
        }
        return dateFormatter(parsed, granularity, locale, pattern, timezone);
    };
}

/**
 * Fallback patterns that print the date part in the same order for every locale. The default patterns of
 * these granularities use the en-US order M/d/y, which a reader of another locale reads as d/M/y.
 */
const DEFAULT_PATTERN_FALLBACKS: Partial<Record<DateAttributeGranularity, string>> = {
    "GDC.time.date": "y-MM-dd",
    "GDC.time.hour": "y-MM-dd, h a",
    "GDC.time.minute": "y-MM-dd, h:mm a",
    "GDC.time.second": "y-MM-dd, h:mm:ss a",
};

/**
 * What a guarded date value formatter shows when the format of the values cannot be applied.
 *
 * @remarks
 * - "rawValue" shows the values as they come from the backend.
 * - "defaultPattern" formats the values by the default pattern of their granularity. Dates are printed
 *   as y-MM-dd, so that the order of the month and the day is clear in every locale.
 *
 * @internal
 */
export type DateValueFormatFallback = "rawValue" | "defaultPattern";

/**
 * Wraps a date value formatter so that a format that cannot be applied does not fail the whole result.
 *
 * @remarks
 * A custom date format of a date attribute or the format of a computed attribute, written by its author,
 * can hold a pattern that the formatter cannot render. Date attributes then use the "defaultPattern"
 * fallback and computed attributes use the "rawValue" fallback.
 *
 * The failure depends on the format only, so once it fails, the remaining values use the fallback without
 * the format and the warning is logged only once.
 *
 * @param formatter - formatter of the date values, all of them with the same format
 * @param attribute - identifier of the attribute the values belong to, for the warning
 * @param fallback - what to show when the format cannot be applied
 * @internal
 */
export function guardDateValueFormatter(
    formatter: DateParseFormatter,
    attribute: string,
    fallback: DateValueFormatFallback,
): DateParseFormatter {
    let failed = false;

    return (value, granularity, locale, pattern, timezone) => {
        if (!failed) {
            try {
                return formatter(value, granularity, locale, pattern, timezone);
            } catch (error) {
                failed = true;
                const shown = fallback === "rawValue" ? "showing raw values" : "using the default pattern";
                invariant.warn(
                    `Unable to format values of the "${attribute}" attribute by the "${pattern}" pattern, ${shown}.`,
                    error,
                );
            }
        }

        return fallback === "rawValue"
            ? (value ?? "")
            : formatter(value, granularity, locale, DEFAULT_PATTERN_FALLBACKS[granularity], timezone);
    };
}

/**
 * Creates a function that takes a Date object, granularity, locale and timezone
 * and returns a formatted date string
 *
 * @remarks
 * The UTC fields of the Date are serialized: a Date created from the normalized value of a date attribute
 * element (see {@link createDateValueNormalizer}) serializes back to the backend value of the element in
 * every browser timezone. The locale and the timezone do not take part in the serialization.
 *
 * @public
 */
export function createDateValueStringifier(): DateStringifier {
    return (value, granularity) => {
        return serializeDateValue(value, granularity);
    };
}

/**
 * Creates a function that takes a string date attribute value, granularity, locale and formatting pattern
 * and returns a formatted date string. If the value is null, it returns " - ". This method is used for
 * formatting missing date values in the forecast.
 * @param dateFormatter - function to use to format Date values to a string
 * @internal
 */
export function createForecastDateValueFormatter(dateFormatter: DateFormatter): DateParseFormatter {
    const base = createDateValueFormatter(dateFormatter);
    return (value, granularity, locale, pattern, timezone) => {
        if (value === null) {
            return " - ";
        }
        return base(value, granularity, locale, pattern, timezone);
    };
}
