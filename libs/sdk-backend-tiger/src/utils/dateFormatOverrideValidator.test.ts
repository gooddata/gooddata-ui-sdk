// (C) 2026 GoodData Corporation

import { describe, expect, it } from "vitest";

import {
    MAX_DATE_FORMAT_PATTERN_LENGTH,
    formatDateFormatOverrideErrors,
    validateDateFormatOverride,
} from "./dateFormatOverrideValidator.js";

const NOT_ALLOWED = "is not allowed";
const WEEK_START = "a client would count the week with its own week start";
const WITHIN_PERIOD = "it changes within the period";
const OTHER_CALENDAR = "eras, cyclic or extended years and Julian days are not supported";
const DAY_PERIOD = "each client splits the day into its own periods";
const NO_TIME = "a date has no time of day";
const ZONE = "the value may not be in the workspace time zone, so the zone shown could be wrong";
const EDITOR = "it is not supported in the editor";

const messages = (granularity: string, pattern: unknown) =>
    validateDateFormatOverride({ [granularity]: pattern }).map((error) => error.message);

describe("validateDateFormatOverride", () => {
    it.each([
        ["DAY", "yyyy-MM-dd"],
        ["DAY", "EEEE, dd.MM.yyyy"],
        ["DAY", "y'年'M'月'd'日'"],
        ["DAY", "d 'o''clock' ''"],
        ["DAY", "D/yyyy"],
        ["DAY", "dd.MM.yy ccc"],
        ["WEEK", "'W'w/YYYY"],
        ["WEEK", "ww/Y"],
        ["WEEK", "w"],
        ["YEAR", "'FY' yyyy"],
        ["QUARTER", "'Q'Q yy"],
        ["MONTH", "LLLL y"],
        ["MONTH", "MMMM yyyy"],
        ["HOUR", "dd EEE H"],
        ["HOUR", "dd.MM. h a"],
        ["MINUTE", "yyyy-MM-dd HH:mm"],
        ["SECOND", "yyyy-MM-dd hh:mm:ss a"],
        ["WEEK_OF_YEAR", "'W'ww"],
        ["DAY_OF_WEEK", "EEEE"],
        ["DAY_OF_WEEK", "cccc"],
        ["DAY_OF_MONTH", "dd"],
        ["DAY_OF_YEAR", "DDD"],
        ["MONTH_OF_YEAR", "MMMM"],
        ["MONTH_OF_YEAR", "QQ MM"],
        ["QUARTER_OF_YEAR", "qq"],
        ["HOUR_OF_DAY", "h a"],
        ["HOUR_OF_DAY", "HH"],
        ["MINUTE_OF_HOUR", "mm"],
        ["SECOND_OF_MINUTE", "ss"],
    ])("should accept %s: %s", (granularity, pattern) => {
        expect(validateDateFormatOverride({ [granularity]: pattern })).toEqual([]);
    });

    it("should accept an empty map", () => {
        expect(validateDateFormatOverride({})).toEqual([]);
    });

    it("should accept a pattern of exactly the maximum length", () => {
        expect(
            validateDateFormatOverride({ DAY: `d${" ".repeat(MAX_DATE_FORMAT_PATTERN_LENGTH - 1)}` }),
        ).toEqual([]);
    });

    it.each([
        ["DAY", "dd j", "'j' at position 4 is not an ICU date field"],
        ["DAY", "tt", "'tt' at position 1 is not an ICU date field"],
        ["DAY", "'open d", "unclosed quote at position 1"],
        ["DAY", " ", "the pattern must not be blank"],
        ["DAY", "d".repeat(MAX_DATE_FORMAT_PATTERN_LENGTH + 1), "the pattern is longer than 100 characters"],
        ["DAY", 12, "the pattern must be a string"],
        ["WEEK", "'Week of' d MMM yyyy", `'d' at position 11 ${NOT_ALLOWED}, a week shows`],
        ["WEEK", "EEE w", `'EEE' at position 1 ${NOT_ALLOWED}, a week shows`],
        ["DAY", "dd.MM.yyyy ('W'ww)", `'ww' at position 16 ${NOT_ALLOWED}, ${WEEK_START}`],
        ["DAY", "YYYY-MM-dd", `'YYYY' at position 1 ${NOT_ALLOWED}, ${WEEK_START}`],
        ["HOUR", "W HH", `'W' at position 1 ${NOT_ALLOWED}, ${WEEK_START}`],
        ["YEAR", "w/YYYY", `'w' at position 1 ${NOT_ALLOWED}, ${WEEK_START}`],
        ["DAY", "dd e", `'e' at position 4 ${NOT_ALLOWED}, a numeric weekday`],
        ["DAY_OF_WEEK", "cc", `'cc' at position 1 ${NOT_ALLOWED}, a numeric weekday`],
        ["DAY_OF_YEAR", "d", `'d' at position 1 ${NOT_ALLOWED}, the value is a bare number`],
        ["QUARTER_OF_YEAR", "M", "allowed: Q, q"],
        ["WEEK_OF_YEAR", "w Y", `'Y' at position 3 ${NOT_ALLOWED}`],
        ["HOUR_OF_DAY", "mm", `'mm' at position 1 ${NOT_ALLOWED}`],
        ["HOUR_OF_DAY", "kk", `'kk' at position 1 ${NOT_ALLOWED}, it prints midnight as 24`],
        ["MONTH", "EEEE, MMMM yyyy", `'EEEE' at position 1 ${NOT_ALLOWED}, ${WITHIN_PERIOD}`],
        ["QUARTER", "D", `'D' at position 1 ${NOT_ALLOWED}, ${WITHIN_PERIOD}`],
        ["MONTH", "dd.MM.yyyy", `'dd' at position 1 ${NOT_ALLOWED}, ${WITHIN_PERIOD}`],
        ["QUARTER", "MMM yyyy", `'MMM' at position 1 ${NOT_ALLOWED}, ${WITHIN_PERIOD}`],
        ["YEAR", "Q yyyy", `'Q' at position 1 ${NOT_ALLOWED}, ${WITHIN_PERIOD}`],
        ["YEAR", "G y", `'G' at position 1 ${NOT_ALLOWED}, ${OTHER_CALENDAR}`],
        ["DAY", "dd.MM.u", `'u' at position 7 ${NOT_ALLOWED}, ${OTHER_CALENDAR}`],
        ["DAY", "g", `'g' at position 1 ${NOT_ALLOWED}, ${OTHER_CALENDAR}`],
        ["HOUR", "h B", `'B' at position 3 ${NOT_ALLOWED}, ${DAY_PERIOD}`],
        ["DAY", "dd.mm.yyyy", `'mm' at position 4 ${NOT_ALLOWED}, ${NO_TIME}`],
        ["DAY", "dd.MM.yyyy z", `'z' at position 12 ${NOT_ALLOWED}, ${ZONE}`],
        ["SECOND", "HH:mm:ss XXX", `'XXX' at position 10 ${NOT_ALLOWED}, ${ZONE}`],
        ["HOUR", "dd.MM.yyyy kk:mm", `'kk' at position 12 ${NOT_ALLOWED}, it prints midnight as 24`],
        ["SECOND", "HH:mm:SS", `'SS' at position 7 ${NOT_ALLOWED}, the values have no fractions`],
        ["MINUTE", "HH:mm l", `'l' at position 7 ${NOT_ALLOWED}, it is deprecated and prints nothing`],
        ["HOUR", "dd.MM. hh:mm", "a 12-hour field ('h') needs 'a'"],
        ["YEAR", "'FY'", "the pattern needs 'y', otherwise different values look the same"],
        ["HOUR_OF_DAY", "a", "the pattern needs 'H' or 'K' or 'h'"],
        ["DAY", "ddd", "'d' takes at most 2 letters"],
        ["DAY", "yyyyy-MM-dd", "'y' takes at most 4 letters"],
    ])("should reject %s: %s with %s", (granularity, pattern, expected) => {
        expect(messages(granularity, pattern).join("; ")).toContain(expected);
    });

    it.each([
        ["QUARTER", "QQQQ y", "'QQQQ' at position 1"],
        ["QUARTER_OF_YEAR", "qqq", "'qqq' at position 1"],
        ["MONTH", "MMMMM yyyy", "'MMMMM' at position 1"],
        ["DAY", "D/yyyy F", `'F' at position 8 ${NOT_ALLOWED}, ${EDITOR}`],
        ["DAY_OF_WEEK", "eee", `'eee' at position 1 ${NOT_ALLOWED}, ${EDITOR}`],
        ["HOUR_OF_DAY", "K a", `'K' at position 1 ${NOT_ALLOWED}, ${EDITOR}`],
        ["WEEK", "w/YY", "'YY' at position 3"],
        ["HOUR", "dd.MM. H a", "'a' is supported in the editor only with the 12-hour field 'h'"],
    ])("should reject %s: %s, valid for the API, in the editor", (granularity, pattern, expected) => {
        expect(messages(granularity, pattern).join("; ")).toContain(expected);
    });

    it.each([
        ["FISCAL_MONTH", "'FISCAL_MONTH' can't have a custom format, fiscal granularities keep theirs"],
        ["DAY_OF_QUARTER", "'DAY_OF_QUARTER' can't have a custom format"],
        ["day", "'day' is not a granularity, use one of YEAR, QUARTER"],
        ["FISCAL_FOO", "'FISCAL_FOO' is not a granularity"],
    ])("should reject the %s key", (key, expected) => {
        expect(messages(key, "d").join("; ")).toContain(expected);
    });

    it("should return every error with its granularity, position and token", () => {
        const errors = validateDateFormatOverride({
            DAY: "dd j tt",
            DAY_OF_YEAR: "d",
            FISCAL_MONTH: "MM",
            MONTH: " ",
        });
        expect(errors).toEqual([
            {
                granularity: "DAY",
                message: "'j' at position 4 is not an ICU date field",
                kind: "field",
                position: 4,
                token: "j",
            },
            {
                granularity: "DAY",
                message: "'tt' at position 6 is not an ICU date field",
                kind: "field",
                position: 6,
                token: "tt",
            },
            expect.objectContaining({ granularity: "DAY_OF_YEAR", position: 1, token: "d" }),
            expect.objectContaining({
                granularity: "DAY_OF_YEAR",
                message: expect.stringContaining("needs 'D'"),
            }),
            expect.objectContaining({ granularity: "FISCAL_MONTH", kind: "key" }),
            { granularity: "MONTH", message: "the pattern must not be blank", kind: "pattern" },
        ]);
    });

    it("should not report the 12-hour rule for a rejected 'h'", () => {
        expect(messages("DAY", "dd h")).toEqual([`'h' at position 4 ${NOT_ALLOWED}, ${NO_TIME}`]);
    });

    it("should mark a field that is too wide", () => {
        expect(validateDateFormatOverride({ DAY: "ddd" })).toEqual([
            expect.objectContaining({ kind: "fieldWidth", token: "ddd" }),
        ]);
    });

    it("should not report the unit rule for a written but rejected unit field", () => {
        expect(messages("DAY", "ddd")).toEqual([
            `'ddd' at position 1 ${NOT_ALLOWED}, 'd' takes at most 2 letters`,
        ]);
    });
});

describe("formatDateFormatOverrideErrors", () => {
    it("should join the errors with the quote hint for a letter error", () => {
        expect(formatDateFormatOverrideErrors(validateDateFormatOverride({ DAY: "d W", MONTH: " " }))).toBe(
            `Invalid date format override: DAY: 'W' at position 3 ${NOT_ALLOWED}, ${WEEK_START}, use the WEEK granularity; MONTH: the pattern must not be blank. To print letters as text, put them in single quotes, for example 'W'.`,
        );
    });

    it("should leave out the quote hint for width errors", () => {
        expect(formatDateFormatOverrideErrors(validateDateFormatOverride({ DAY: "ddd" }))).toBe(
            `Invalid date format override: DAY: 'ddd' at position 1 ${NOT_ALLOWED}, 'd' takes at most 2 letters.`,
        );
    });

    it("should not prefix the errors of a key with the key", () => {
        expect(formatDateFormatOverrideErrors(validateDateFormatOverride({ FISCAL_MONTH: "MM" }))).toBe(
            "Invalid date format override: 'FISCAL_MONTH' can't have a custom format, fiscal granularities keep theirs.",
        );
    });
});
