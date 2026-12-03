// (C) 2026 GoodData Corporation

import {
    type DatePeriodGranularity,
    type DatePeriodLiteral,
    type DatePeriodRange,
    isValidDatePeriodLiteral,
    isValidDatePeriodRange,
} from "@gooddata/sdk-model";

import { describeValue } from "./describeValue.js";
import { CoreErrorCode, type IErrorContext, newError, updateErrorContext } from "./errors.js";

/**
 * YAML names of {@link DatePeriodGranularity}. A missing granularity, DAY, and the time
 * granularities stay on the absolute date filter; these four are the period filter.
 */
const YAML_PERIOD_GRANULARITIES = {
    WEEK: "GDC.time.week",
    MONTH: "GDC.time.month",
    QUARTER: "GDC.time.quarter",
    YEAR: "GDC.time.year",
} as const satisfies Record<string, DatePeriodGranularity>;

export type YamlPeriodGranularity = keyof typeof YAML_PERIOD_GRANULARITIES;

const DAY_OR_TIME_GRANULARITIES = new Set(["SECOND", "MINUTE", "HOUR", "DAY"]);

const PERIOD_LITERAL_HINTS: Record<YamlPeriodGranularity, string> = {
    WEEK: "an ISO week YYYY-WW, for example 2026-05",
    MONTH: "a month YYYY-MM, for example 2026-03",
    QUARTER: "a quarter YYYY-Q, for example 2026-1",
    YEAR: 'a year YYYY, for example "2026"',
};

const FULL_DATE = /^[0-9]{4}-[0-9]{2}-[0-9]{2}(?: [0-9]{2}(?::[0-9]{2}){0,2})?$/;

/** A day or datetime bound, as the existing absolute date filter writes it. */
export function isFullDateLiteral(value: unknown): value is string {
    return typeof value === "string" && FULL_DATE.test(value);
}

/** A granularity the absolute (day or datetime) filter still owns. */
export function isDayOrTimeYamlGranularity(value: unknown): boolean {
    return typeof value === "string" && DAY_OR_TIME_GRANULARITIES.has(value);
}

export function isYamlPeriodGranularity(value: unknown): value is YamlPeriodGranularity {
    return typeof value === "string" && Object.hasOwn(YAML_PERIOD_GRANULARITIES, value);
}

export function periodGranularityFromYaml(value: YamlPeriodGranularity): DatePeriodGranularity {
    return YAML_PERIOD_GRANULARITIES[value];
}

const YAML_NAME_BY_PERIOD: Record<DatePeriodGranularity, YamlPeriodGranularity> = {
    "GDC.time.week": "WEEK",
    "GDC.time.month": "MONTH",
    "GDC.time.quarter": "QUARTER",
    "GDC.time.year": "YEAR",
};

export function yamlPeriodGranularity(granularity: DatePeriodGranularity): YamlPeriodGranularity {
    return YAML_NAME_BY_PERIOD[granularity];
}

function fullDateHint(yamlGranularity: YamlPeriodGranularity): string {
    return `${PERIOD_LITERAL_HINTS[yamlGranularity]}. A full date is valid only for DAY: omit granularity or set DAY`;
}

function reject(
    value: unknown,
    granularity: string,
    hint: string,
    errorContext: IErrorContext | undefined,
): never {
    throw newError(
        CoreErrorCode.InvalidDatePeriodLiteral,
        [describeValue(value), granularity, hint],
        errorContext,
    );
}

/**
 * A year is a period literal only when quoted. YAML parses an unquoted `2026` as a number, which
 * would otherwise be read silently as the relative date filter, so it is refused instead.
 */
function assertYearsAreQuoted(
    yamlGranularity: YamlPeriodGranularity,
    from: unknown,
    to: unknown,
    errorContext: IErrorContext | undefined,
): void {
    for (const [edge, value] of [
        ["from", from],
        ["to", to],
    ] as const) {
        if (typeof value === "number" && Number.isInteger(value) && value >= 1000 && value <= 9999) {
            reject(
                value,
                yamlGranularity,
                yamlGranularity === "YEAR"
                    ? `a quoted year such as "${value}"`
                    : PERIOD_LITERAL_HINTS[yamlGranularity],
                updateErrorContext(errorContext, { path: [edge] }),
            );
        }
    }
}

function assertPeriodEdges(
    granularity: DatePeriodGranularity,
    yamlGranularity: YamlPeriodGranularity,
    from: unknown,
    to: unknown,
    errorContext: IErrorContext | undefined,
): void {
    for (const [edge, value] of [
        ["from", from],
        ["to", to],
    ] as const) {
        if (value === undefined) {
            continue;
        }
        if (typeof value === "string" && isValidDatePeriodLiteral(granularity, value)) {
            continue;
        }
        const hint =
            typeof value === "string" && FULL_DATE.test(value)
                ? fullDateHint(yamlGranularity)
                : PERIOD_LITERAL_HINTS[yamlGranularity];
        reject(value, yamlGranularity, hint, updateErrorContext(errorContext, { path: [edge] }));
    }

    if (!isValidDatePeriodRange(granularity, from, to)) {
        reject(from, yamlGranularity, `it is after ${describeValue(to)}`, errorContext);
    }
}

export type AbsoluteGranularityEdges = {
    granularity: DatePeriodGranularity;
} & DatePeriodRange;

export function periodRange(edges: { from?: DatePeriodLiteral; to?: DatePeriodLiteral }): DatePeriodRange {
    if (edges.from !== undefined && edges.to !== undefined) {
        return { from: edges.from, to: edges.to };
    }
    if (edges.from !== undefined) {
        return { from: edges.from };
    }
    return { to: edges.to as DatePeriodLiteral };
}

/**
 * Reads a `date_filter` whose `from` and `to` are an absolute interval of periods.
 *
 * On WEEK, MONTH, QUARTER or YEAR the bounds are quoted period literals of that granularity. A full
 * date on those granularities is an invalid literal: a full date is valid only for DAY, which is
 * the absolute date filter, so this function returns undefined for it. A filter with numeric
 * bounds is not this filter either; an unquoted 4-digit year is refused so it is not misread.
 *
 * Any other granularity with a date string is refused, except that `fullDates: "absolute"` leaves
 * a full date range under WEEK_US or a fiscal granularity to the absolute date filter.
 *
 * @returns the absolute interval, or undefined when this filter is a day, datetime or numeric filter
 */
export function readAbsoluteGranularityDateFilter(
    filter: object,
    errorContext?: IErrorContext,
    options?: { fullDates?: "reject" | "absolute" },
): AbsoluteGranularityEdges | undefined {
    const { granularity, from, to } = filter as { granularity?: unknown; from?: unknown; to?: unknown };
    const stringEdge = typeof from === "string" || typeof to === "string";
    const numberEdge = typeof from === "number" || typeof to === "number";

    if (isYamlPeriodGranularity(granularity) && numberEdge) {
        assertYearsAreQuoted(granularity, from, to, errorContext);
    }

    if (!stringEdge) {
        return undefined;
    }

    if (numberEdge) {
        reject(
            from ?? to,
            String(granularity ?? "date"),
            "both bounds as quoted literals, or both as numbers",
            errorContext,
        );
    }

    if (isYamlPeriodGranularity(granularity)) {
        if (options?.fullDates === "absolute" && isFullDateRange(from, to)) {
            return undefined;
        }
        const period = periodGranularityFromYaml(granularity);
        assertPeriodEdges(period, granularity, from, to, errorContext);
        return {
            granularity: period,
            ...periodRange({
                ...(typeof from === "string" ? { from } : {}),
                ...(typeof to === "string" ? { to } : {}),
            }),
        };
    }

    if (
        options?.fullDates === "absolute" &&
        granularity !== undefined &&
        !isDayOrTimeYamlGranularity(granularity) &&
        isFullDateRange(from, to)
    ) {
        return undefined;
    }

    if (granularity !== undefined && !isDayOrTimeYamlGranularity(granularity)) {
        reject(
            from ?? to,
            String(granularity),
            "WEEK, MONTH, QUARTER or YEAR with a period literal, or DAY (or no granularity) with a full date",
            errorContext,
        );
    }

    // The day and datetime range has no open end.
    if (typeof from !== "string" || typeof to !== "string") {
        throw newError(
            CoreErrorCode.MissingRequiredKey,
            [typeof from === "string" ? "to" : "from"],
            errorContext,
        );
    }

    return undefined;
}

function isFullDateRange(from: unknown, to: unknown): boolean {
    return isFullDateLiteral(from) && isFullDateLiteral(to);
}

const SUB_DAY_GRANULARITIES = new Set(["SECOND", "MINUTE", "HOUR"]);

/**
 * The granularity a day or datetime range keeps in YAML: SECOND, MINUTE or HOUR. Any other one, including
 * the deprecated week, month, quarter or year that the range kept with full dates, leaves a range of days.
 */
export function subDayYamlGranularity(yamlGranularity: string | null): string | undefined {
    return yamlGranularity && SUB_DAY_GRANULARITIES.has(yamlGranularity) ? yamlGranularity : undefined;
}
