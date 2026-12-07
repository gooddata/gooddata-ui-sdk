// (C) 2026 GoodData Corporation

import { type JsonApiAttributeOutAttributesGranularityEnum as BackendGranularity } from "@gooddata/api-client-tiger";
import { DATE_FORMAT_OVERRIDE_GRANULARITIES, type DateFormatOverrideGranularity } from "@gooddata/sdk-model";
import { ICU_FIELD_LETTERS, type IIcuPatternField, tokenizeIcuPattern } from "@gooddata/sdk-model/internal";

import { isKnownTigerGranularity } from "../convertors/fromBackend/dateGranularityConversions.js";

/**
 * An error found in the content of the DATE_FORMAT_OVERRIDE setting.
 *
 * @alpha
 */
export interface IDateFormatOverrideError {
    /**
     * The granularity key of the `formats` map, as written.
     */
    granularity: string;
    /**
     * Why the key or its pattern is wrong.
     */
    message: string;
    /**
     * What the error is about: the granularity key, the whole pattern, a field of the pattern,
     * or the width of a field.
     */
    kind: "key" | "pattern" | "field" | "fieldWidth";
    /**
     * 1-based position in the pattern, when the error is about one place of it.
     */
    position?: number;
    /**
     * The pattern field the error is about, such as "yyyy".
     */
    token?: string;
}

/**
 * Maximum length of one custom date pattern.
 *
 * @alpha
 */
export const MAX_DATE_FORMAT_PATTERN_LENGTH = 100;

const DATE_GRANULARITIES = [
    "YEAR",
    "QUARTER",
    "MONTH",
    "WEEK",
    "DAY",
] as const satisfies readonly DateFormatOverrideGranularity[];
const TIME_GRANULARITIES = [
    "HOUR",
    "MINUTE",
    "SECOND",
] as const satisfies readonly DateFormatOverrideGranularity[];
const CALENDAR_GRANULARITIES = [...DATE_GRANULARITIES, ...TIME_GRANULARITIES];

const NUMBER_GRANULARITIES = [
    "WEEK_OF_YEAR",
    "DAY_OF_WEEK",
    "DAY_OF_MONTH",
    "DAY_OF_YEAR",
    "MONTH_OF_YEAR",
    "QUARTER_OF_YEAR",
    "HOUR_OF_DAY",
    "MINUTE_OF_HOUR",
    "SECOND_OF_MINUTE",
] as const satisfies readonly DateFormatOverrideGranularity[];

const SUPPORTED_GRANULARITIES = DATE_FORMAT_OVERRIDE_GRANULARITIES satisfies readonly BackendGranularity[];

type NumberGranularity = (typeof NUMBER_GRANULARITIES)[number];
type SupportedGranularity = DateFormatOverrideGranularity;

const NUMBER_GRANULARITY_FIELDS: Record<NumberGranularity, string[]> = {
    WEEK_OF_YEAR: ["w"],
    DAY_OF_WEEK: ["E", "e", "c"],
    DAY_OF_MONTH: ["d"],
    DAY_OF_YEAR: ["D"],
    MONTH_OF_YEAR: ["M", "L", "Q", "q"],
    QUARTER_OF_YEAR: ["Q", "q"],
    HOUR_OF_DAY: ["H", "h", "K", "a"],
    MINUTE_OF_HOUR: ["m"],
    SECOND_OF_MINUTE: ["s"],
};

const UNIT_FIELDS: Record<SupportedGranularity, string[]> = {
    ...NUMBER_GRANULARITY_FIELDS,
    YEAR: ["y"],
    QUARTER: ["Q", "q"],
    MONTH: ["M", "L"],
    WEEK: ["w"],
    DAY: ["d", "D"],
    HOUR: ["H", "h", "K"],
    MINUTE: ["m"],
    SECOND: ["s"],
    MONTH_OF_YEAR: ["M", "L"],
    HOUR_OF_DAY: ["H", "h", "K"],
};

const MAX_FIELD_WIDTHS: Record<string, number> = Object.fromEntries(
    [
        "F",
        "dd",
        "ww",
        "hh",
        "HH",
        "KK",
        "mm",
        "ss",
        "DDD",
        "yyyy",
        "YYYY",
        "QQQQQ",
        "qqqqq",
        "MMMMM",
        "LLLLL",
        "aaaaa",
        "EEEEEE",
        "eeeeee",
        "cccccc",
        "AAAAAAAA",
    ].map((field) => [field[0], field.length]),
);

const TIME_FIELDS = ["H", "h", "k", "K", "m", "s", "A", "a"];
const ZONE_FIELDS = ["z", "Z", "O", "v", "V", "x", "X"];
const WEEK_FIELDS = ["w", "Y", "W"];
const WITHIN_MONTH_FIELDS = ["E", "e", "c", "F", "D", "d"];
const WITHIN_QUARTER_FIELDS = [...WITHIN_MONTH_FIELDS, "M", "L"];
const WITHIN_YEAR_FIELDS = [...WITHIN_QUARTER_FIELDS, "Q", "q"];
const FLEXIBLE_DAY_PERIOD_FIELDS = ["b", "B"];
const OTHER_CALENDAR_FIELDS = ["G", "U", "u", "r", "g"];

const WITHIN_PERIOD = "it changes within the period, so it would show only the start of the period";

const quoteAll = (texts: string[], separator: string) => texts.map((text) => `'${text}'`).join(separator);

type FieldRule = (field: IIcuPatternField, granularity: SupportedGranularity) => string | undefined;

const isOneOf = <T extends DateFormatOverrideGranularity>(
    granularities: readonly T[],
    key: string,
): key is T => (granularities as readonly string[]).includes(key);

const reject =
    (letters: string[], granularities: readonly SupportedGranularity[], reason: string): FieldRule =>
    (field, granularity) =>
        letters.includes(field.letter) && granularities.includes(granularity) ? reason : undefined;

const allowOnly =
    (allowed: Partial<Record<SupportedGranularity, string[]>>, reason: string): FieldRule =>
    (field, granularity) => {
        const letters = allowed[granularity];
        return letters && !letters.includes(field.letter)
            ? `${reason}, allowed: ${[...letters].sort().join(", ")}`
            : undefined;
    };

/**
 * The backend rules. The first rule that applies to a field gives its reason.
 */
const API_FIELD_RULES: FieldRule[] = [
    (field) =>
        (field.letter === "e" || field.letter === "c") && field.count <= 2
            ? "a numeric weekday depends on the week start, use 'E' or 'ccc' for its name"
            : undefined,
    reject(
        OTHER_CALENDAR_FIELDS,
        SUPPORTED_GRANULARITIES,
        "eras, cyclic or extended years and Julian days are not supported",
    ),
    reject(
        FLEXIBLE_DAY_PERIOD_FIELDS,
        SUPPORTED_GRANULARITIES,
        "each client splits the day into its own periods, so the same time would read differently, use 'a'",
    ),
    reject(
        WEEK_FIELDS,
        CALENDAR_GRANULARITIES.filter((granularity) => granularity !== "WEEK"),
        "a client would count the week with its own week start, use the WEEK granularity",
    ),
    reject(
        ZONE_FIELDS,
        SUPPORTED_GRANULARITIES,
        "the value may not be in the workspace time zone, so the zone shown could be wrong",
    ),
    reject(TIME_FIELDS, DATE_GRANULARITIES, "a date has no time of day"),
    reject(WITHIN_YEAR_FIELDS, ["YEAR"], WITHIN_PERIOD),
    reject(WITHIN_QUARTER_FIELDS, ["QUARTER"], WITHIN_PERIOD),
    reject(WITHIN_MONTH_FIELDS, ["MONTH"], WITHIN_PERIOD),
    reject(["k"], [...TIME_GRANULARITIES, "HOUR_OF_DAY"], "it prints midnight as 24, use 'H'"),
    reject(["S"], CALENDAR_GRANULARITIES, "the values have no fractions of a second"),
    reject(["l"], CALENDAR_GRANULARITIES, "it is deprecated and prints nothing"),
    allowOnly(
        { WEEK: ["w", "Y"] },
        "a week shows only its number and year, its days depend on the week start",
    ),
    allowOnly(NUMBER_GRANULARITY_FIELDS, "the value is a bare number"),
];

const tooWide = (field: IIcuPatternField): string | undefined => {
    const maxWidth = MAX_FIELD_WIDTHS[field.letter];
    return maxWidth !== undefined && field.count > maxWidth
        ? `'${field.letter}' takes at most ${maxWidth} letters`
        : undefined;
};

/**
 * The widths of each letter that the editor allows. The exporter prints other widths differently.
 */
const EDITOR_FIELD_WIDTHS: Record<string, number[]> = {
    y: [1, 2, 3, 4],
    Y: [1, 4],
    w: [1, 2],
    Q: [1, 2],
    q: [1, 2],
    M: [1, 2, 3, 4],
    L: [1, 2, 3, 4],
    d: [1, 2],
    D: [1, 2, 3],
    E: [1, 2, 3, 4, 5, 6],
    c: [3, 4, 5, 6],
    a: [1, 2],
    h: [1, 2],
    H: [1, 2],
    m: [1, 2],
    s: [1, 2],
};

const editorRule = (field: IIcuPatternField): string | undefined => {
    const widths = EDITOR_FIELD_WIDTHS[field.letter];
    if (!widths) {
        return "it is not supported in the editor, some clients can't render it the same way";
    }
    return widths.includes(field.count)
        ? undefined
        : `'${field.letter}' is supported in the editor only as ${quoteAll(
              widths.map((width) => field.letter.repeat(width)),
              ", ",
          )}`;
};

type PatternRule = (
    written: Set<string>,
    accepted: Set<string>,
    granularity: SupportedGranularity,
) => string | undefined;

const PATTERN_RULES: PatternRule[] = [
    (written, _accepted, granularity) => {
        const unitFields = [...UNIT_FIELDS[granularity]].sort();
        return unitFields.some((letter) => written.has(letter))
            ? undefined
            : `the pattern needs ${quoteAll(unitFields, " or ")}, otherwise different values look the same`;
    },
    (written, accepted) => {
        const twelveHour = ["h", "K"].filter((letter) => accepted.has(letter));
        return twelveHour.length > 0 && !written.has("a")
            ? `a 12-hour field (${quoteAll(twelveHour, ", ")}) needs 'a', otherwise 02:00 and 14:00 look the same`
            : undefined;
    },
    (written, accepted) =>
        accepted.has("a") && !written.has("h")
            ? "'a' is supported in the editor only with the 12-hour field 'h'"
            : undefined,
];

type FieldError = Pick<IDateFormatOverrideError, "message" | "kind">;

function fieldError(field: IIcuPatternField, granularity: SupportedGranularity): FieldError | undefined {
    const text = field.letter.repeat(field.count);
    const where = `'${text}' at position ${field.position}`;
    if (!ICU_FIELD_LETTERS.has(field.letter)) {
        return { message: `${where} is not an ICU date field`, kind: "field" };
    }
    const apiReason = API_FIELD_RULES.map((rule) => rule(field, granularity)).find(Boolean);
    if (apiReason) {
        return { message: `${where} is not allowed, ${apiReason}`, kind: "field" };
    }
    const widthReason = tooWide(field);
    if (widthReason) {
        return { message: `${where} is not allowed, ${widthReason}`, kind: "fieldWidth" };
    }
    const editorReason = editorRule(field);
    return editorReason ? { message: `${where} is not allowed, ${editorReason}`, kind: "field" } : undefined;
}

function patternErrors(pattern: string, granularity: SupportedGranularity): IDateFormatOverrideError[] {
    if (!pattern.trim()) {
        return [{ granularity, message: "the pattern must not be blank", kind: "pattern" }];
    }
    if (pattern.length > MAX_DATE_FORMAT_PATTERN_LENGTH) {
        return [
            {
                granularity,
                message: `the pattern is longer than ${MAX_DATE_FORMAT_PATTERN_LENGTH} characters`,
                kind: "pattern",
            },
        ];
    }

    const { fields, unclosedQuoteAt } = tokenizeIcuPattern(pattern);
    const errors: IDateFormatOverrideError[] = [];
    if (unclosedQuoteAt !== undefined) {
        errors.push({
            granularity,
            message: `unclosed quote at position ${unclosedQuoteAt}`,
            kind: "pattern",
            position: unclosedQuoteAt,
        });
    }

    const accepted = new Set<string>();
    for (const field of fields) {
        const error = fieldError(field, granularity);
        if (error) {
            errors.push({
                granularity,
                ...error,
                position: field.position,
                token: field.letter.repeat(field.count),
            });
        } else {
            accepted.add(field.letter);
        }
    }

    const written = new Set(fields.map((field) => field.letter));
    for (const rule of PATTERN_RULES) {
        const message = rule(written, accepted, granularity);
        if (message) {
            errors.push({ granularity, message, kind: "pattern" });
        }
    }
    return errors;
}

function entryErrors(key: string, pattern: unknown): IDateFormatOverrideError[] {
    if (!isKnownTigerGranularity(key)) {
        return [
            {
                granularity: key,
                message: `'${key}' is not a granularity, use one of ${SUPPORTED_GRANULARITIES.join(", ")}`,
                kind: "key",
            },
        ];
    }
    if (key.startsWith("FISCAL_")) {
        return [
            {
                granularity: key,
                message: `'${key}' can't have a custom format, fiscal granularities keep theirs`,
                kind: "key",
            },
        ];
    }
    if (!isOneOf(SUPPORTED_GRANULARITIES, key)) {
        return [{ granularity: key, message: `'${key}' can't have a custom format`, kind: "key" }];
    }
    if (typeof pattern !== "string") {
        return [{ granularity: key, message: "the pattern must be a string", kind: "pattern" }];
    }
    return patternErrors(pattern, key);
}

/**
 * Validates the `formats` map of the DATE_FORMAT_OVERRIDE setting, as the custom date format editor does.
 *
 * @remarks
 * Applies the rules of the backend, with the same reasons, and allows only the pattern fields that every
 * client renders the same way. A numeric weekday suggests 'ccc' instead of the backend's 'eee', which the
 * editor does not allow. Every error is returned, not only the first one.
 *
 * @param formats - the `formats` of an `IDateFormatOverrideSetting`, or unchecked input with any keys and values
 * @returns the errors; an empty array when the map is valid
 * @alpha
 */
export function validateDateFormatOverride(formats: Record<string, unknown>): IDateFormatOverrideError[] {
    return Object.entries(formats).flatMap(([key, pattern]) => entryErrors(key, pattern));
}

/**
 * Joins validation errors into one message, the same way as the backend does.
 *
 * @param errors - errors returned by {@link validateDateFormatOverride}
 * @alpha
 */
export function formatDateFormatOverrideErrors(errors: IDateFormatOverrideError[]): string {
    const letterHint = errors.some((error) => error.kind === "field")
        ? " To print letters as text, put them in single quotes, for example 'W'."
        : "";
    return `Invalid date format override: ${errors
        .map((error) => (error.kind === "key" ? error.message : `${error.granularity}: ${error.message}`))
        .join("; ")}.${letterHint}`;
}
