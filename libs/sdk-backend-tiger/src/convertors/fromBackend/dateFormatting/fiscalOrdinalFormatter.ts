// (C) 2026 GoodData Corporation

import { type DateAttributeGranularity } from "@gooddata/sdk-model";
import { tokenizeIcuPattern } from "@gooddata/sdk-model/internal";

/**
 * Custom fiscal calendars define their own period counts, so a fiscal value can carry an ordinal that no
 * Gregorian date has (e.g. the 13th fiscal month "2023-13" or the 5th fiscal quarter "2023-5"). Such values
 * parse to an Invalid Date, so they are rendered here directly from their numeric parts.
 */
interface IFiscalOrdinalGranularity {
    /** ICU pattern letters that print the ordinal of the granularity. */
    ordinalLetters: string;
    /** Pattern used when the backend sends none; same as the default pattern of the granularity. */
    defaultPattern: string;
}

const FISCAL_ORDINAL_GRANULARITIES: {
    [granularity in DateAttributeGranularity]?: IFiscalOrdinalGranularity;
} = {
    "GDC.time.fiscal_month": { ordinalLetters: "ML", defaultPattern: "'P'M/y" },
    "GDC.time.fiscal_quarter": { ordinalLetters: "Qq", defaultPattern: "'Q'Q y" },
};

const FISCAL_VALUE = /^(\d{1,4})-(\d{1,3})$/;
const YEAR_LETTERS = "yYu";

const unquote = (literal: string): string => literal.replace(/''|'/g, (match) => (match === "''" ? "'" : ""));

/**
 * Formats a fiscal value whose ordinal is out of the range of a calendar date by the pattern, printing
 * the ordinal and the year as numbers.
 *
 * @returns the formatted value, or undefined when the granularity is not an ordinal fiscal one, the value is
 *  not "YYYY-N" or the pattern holds a field that cannot be printed from a year and an ordinal (e.g. month
 *  names)
 */
export function formatFiscalOrdinalValue(
    value: string,
    granularity: DateAttributeGranularity,
    pattern?: string,
): string | undefined {
    const config = FISCAL_ORDINAL_GRANULARITIES[granularity];
    const match = config && FISCAL_VALUE.exec(value);
    if (!config || !match) {
        return undefined;
    }
    const [, year, ordinal] = match;
    const { tokens, unclosedQuoteAt } = tokenizeIcuPattern(pattern ?? config.defaultPattern);
    if (unclosedQuoteAt !== undefined) {
        return undefined;
    }

    let result = "";
    for (const token of tokens) {
        if (token.type === "literal") {
            result += unquote(token.source);
        } else if (config.ordinalLetters.includes(token.letter) && token.count <= 2) {
            result += String(Number(ordinal)).padStart(token.count, "0");
        } else if (YEAR_LETTERS.includes(token.letter)) {
            // ICU "yy" / "YY" is the two-digit year; "u" (extended year) is never truncated, its count is
            // only a minimum width
            result +=
                token.count === 2 && token.letter !== "u" ? year.slice(-2) : year.padStart(token.count, "0");
        } else {
            return undefined;
        }
    }
    return result;
}
