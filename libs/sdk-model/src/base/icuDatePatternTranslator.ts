// (C) 2026 GoodData Corporation

import { type DateAttributeGranularity } from "./dateGranularities.js";
import { ICU_FIELD_LETTERS, type IIcuPatternField, tokenizeIcuPattern } from "./icuPatternTokenizer.js";

const WEEK_GRANULARITIES: ReadonlySet<DateAttributeGranularity> = new Set([
    "GDC.time.week_us",
    "GDC.time.week_in_year",
]);

/**
 * ICU fields that date-fns has no token for, or renders with a different meaning.
 */
const UNSUPPORTED_LETTERS = new Set(["W", "F", "U", "r", "g", "l", "A", "v", "V", "b"]);

const ICU_ZONE_TO_DATE_FNS: Record<number, string> = { 1: "xx", 2: "xx", 3: "xx", 4: "OOOO", 5: "XXX" };

function translateField(
    { letter, count }: IIcuPatternField,
    granularity: DateAttributeGranularity,
): string | undefined {
    if (!ICU_FIELD_LETTERS.has(letter) || UNSUPPORTED_LETTERS.has(letter)) {
        return undefined;
    }
    // A numeric weekday counts from the week start, which differs between ICU and date-fns.
    if ((letter === "e" || letter === "c") && count <= 2) {
        return undefined;
    }
    // Execution sends ISO week numbers, so they are rendered as ISO weeks, whatever the locale.
    if (WEEK_GRANULARITIES.has(granularity) && letter === "w") {
        return "I".repeat(count);
    }
    if (WEEK_GRANULARITIES.has(granularity) && letter === "Y") {
        // date-fns has no two-digit ISO week-based year.
        return count === 2 ? undefined : "R".repeat(count);
    }
    // date-fns prints lowercase or dotted day periods for "aaa" and "aaaa", ICU prints "PM".
    if (letter === "a") {
        return count === 5 ? "aaaaa" : "a";
    }
    if (letter === "Z") {
        return ICU_ZONE_TO_DATE_FNS[count];
    }
    return letter.repeat(count);
}

/**
 * Options of the date-fns `format` function that a pattern from {@link translateIcuDatePattern} needs.
 *
 * @remarks
 * date-fns throws for `D`, `DD`, `YY` and `YYYY` unless the additional tokens are enabled. The week options
 * count weeks the same way as the backend: weeks start on Sunday and the week of January 1 is week 1.
 *
 * @internal
 */
export const ICU_DATE_PATTERN_FORMAT_OPTIONS = {
    useAdditionalDayOfYearTokens: true,
    useAdditionalWeekYearTokens: true,
    weekStartsOn: 0,
    firstWeekContainsDate: 1,
} as const;

/**
 * Translates an ICU date pattern into a date-fns pattern.
 *
 * @remarks
 * Fields with the same meaning in both libraries pass through unchanged. On week granularities, the
 * week number `w` and the week-based year `Y` become the ISO tokens `I` and `R`. The calendar year `y`
 * and quoted text are never changed.
 *
 * Format the result with {@link ICU_DATE_PATTERN_FORMAT_OPTIONS}, or date-fns throws for some fields.
 *
 * @param pattern - ICU date pattern, as the backend sends it
 * @param granularity - granularity of the formatted values
 * @returns the date-fns pattern, or undefined when the pattern holds a letter that is not an ICU field,
 *  a field date-fns can't render the ICU way, or a quote that is not closed
 * @internal
 */
export function translateIcuDatePattern(
    pattern: string,
    granularity: DateAttributeGranularity,
): string | undefined {
    const { tokens, unclosedQuoteAt } = tokenizeIcuPattern(pattern);
    if (unclosedQuoteAt !== undefined) {
        return undefined;
    }

    let translated = "";
    for (const token of tokens) {
        const part = token.type === "literal" ? token.source : translateField(token, granularity);
        if (part === undefined) {
            return undefined;
        }
        translated += part;
    }
    return translated;
}
