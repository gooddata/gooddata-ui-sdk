// (C) 2026 GoodData Corporation

import { type MessageDescriptor } from "react-intl";

import { type DeclarativeDateGranularity } from "@gooddata/sdk-model";

import { fiscalCalendarGroupMessages, getFiscalCalendarGranularityMessage } from "./messages.js";

/**
 * How a granularity numbers its values, which decides what its preview shows:
 * the year itself, a value that carries its year (chronological), or the range of values that repeat
 * within the parent period (cyclical).
 *
 * @internal
 */
export type FiscalCalendarGranularityKind = "year" | "chronological" | "cyclical";

/**
 * One granularity row of the calendar dialog.
 *
 * @internal
 */
export interface IFiscalCalendarGranularityRow {
    granularity: DeclarativeDateGranularity;
    group: "year" | "semester" | "quarter" | "period" | "week" | "day";
    title: MessageDescriptor;
    defaultPrefix: string;
    kind: FiscalCalendarGranularityKind;
    /** Highest value of a cyclical granularity, e.g. 52 for week of year. */
    lastValue?: number;
    /** A calendar cannot exist without it: the row has no checkbox and is always saved. */
    isRequired?: boolean;
}

/**
 * Example of the labels a granularity gets with the given prefix: "Y2026" for the year, "Q1 2026" for
 * a chronological granularity, "YQ1–YQ4" for a cyclical one. The year shown is the current one unless
 * another is given.
 *
 * @internal
 */
export function getFiscalCalendarGranularityPreview(
    row: IFiscalCalendarGranularityRow,
    prefix: string,
    year: number = new Date().getFullYear(),
): string {
    switch (row.kind) {
        case "year":
            return `${prefix}${year}`;
        case "chronological":
            return `${prefix}1 ${year}`;
        case "cyclical":
            return `${prefix}1–${prefix}${row.lastValue}`;
    }
}

// The design shows 11 rows; the "of year" and "day of …" rows follow the same scheme, pending design confirmation.
/**
 * All granularity rows of a fiscal calendar, in the order the dialog lists them.
 *
 * @internal
 */
export const FISCAL_CALENDAR_GRANULARITY_ROWS: IFiscalCalendarGranularityRow[] = [
    {
        granularity: "FISCAL_YEAR",
        group: "year",
        title: getFiscalCalendarGranularityMessage("FISCAL_YEAR"),
        defaultPrefix: "Y",
        kind: "year",
        isRequired: true,
    },
    {
        granularity: "FISCAL_SEMESTER",
        group: "semester",
        title: getFiscalCalendarGranularityMessage("FISCAL_SEMESTER"),
        defaultPrefix: "S",
        kind: "chronological",
    },
    {
        granularity: "FISCAL_SEMESTER_OF_FISCAL_YEAR",
        group: "semester",
        title: getFiscalCalendarGranularityMessage("FISCAL_SEMESTER_OF_FISCAL_YEAR"),
        defaultPrefix: "YS",
        kind: "cyclical",
        lastValue: 2,
    },
    {
        granularity: "FISCAL_QUARTER",
        group: "quarter",
        title: getFiscalCalendarGranularityMessage("FISCAL_QUARTER"),
        defaultPrefix: "Q",
        kind: "chronological",
    },
    {
        granularity: "FISCAL_QUARTER_OF_FISCAL_SEMESTER",
        group: "quarter",
        title: getFiscalCalendarGranularityMessage("FISCAL_QUARTER_OF_FISCAL_SEMESTER"),
        defaultPrefix: "SQ",
        kind: "cyclical",
        lastValue: 2,
    },
    {
        granularity: "FISCAL_QUARTER_OF_FISCAL_YEAR",
        group: "quarter",
        title: getFiscalCalendarGranularityMessage("FISCAL_QUARTER_OF_FISCAL_YEAR"),
        defaultPrefix: "YQ",
        kind: "cyclical",
        lastValue: 4,
    },
    {
        granularity: "FISCAL_MONTH",
        group: "period",
        title: getFiscalCalendarGranularityMessage("FISCAL_MONTH"),
        defaultPrefix: "P",
        kind: "chronological",
    },
    {
        granularity: "FISCAL_MONTH_OF_FISCAL_QUARTER",
        group: "period",
        title: getFiscalCalendarGranularityMessage("FISCAL_MONTH_OF_FISCAL_QUARTER"),
        defaultPrefix: "QP",
        kind: "cyclical",
        lastValue: 3,
    },
    {
        granularity: "FISCAL_MONTH_OF_FISCAL_SEMESTER",
        group: "period",
        title: getFiscalCalendarGranularityMessage("FISCAL_MONTH_OF_FISCAL_SEMESTER"),
        defaultPrefix: "SP",
        kind: "cyclical",
        lastValue: 6,
    },
    {
        granularity: "FISCAL_MONTH_OF_FISCAL_YEAR",
        group: "period",
        title: getFiscalCalendarGranularityMessage("FISCAL_MONTH_OF_FISCAL_YEAR"),
        defaultPrefix: "YP",
        kind: "cyclical",
        lastValue: 12,
    },
    {
        granularity: "FISCAL_WEEK",
        group: "week",
        title: getFiscalCalendarGranularityMessage("FISCAL_WEEK"),
        defaultPrefix: "W",
        kind: "chronological",
    },
    {
        granularity: "FISCAL_WEEK_OF_FISCAL_MONTH",
        group: "week",
        title: getFiscalCalendarGranularityMessage("FISCAL_WEEK_OF_FISCAL_MONTH"),
        defaultPrefix: "PW",
        kind: "cyclical",
        lastValue: 5,
    },
    {
        granularity: "FISCAL_WEEK_OF_FISCAL_QUARTER",
        group: "week",
        title: getFiscalCalendarGranularityMessage("FISCAL_WEEK_OF_FISCAL_QUARTER"),
        defaultPrefix: "QW",
        kind: "cyclical",
        lastValue: 13,
    },
    {
        granularity: "FISCAL_WEEK_OF_FISCAL_SEMESTER",
        group: "week",
        title: getFiscalCalendarGranularityMessage("FISCAL_WEEK_OF_FISCAL_SEMESTER"),
        defaultPrefix: "SW",
        kind: "cyclical",
        lastValue: 26,
    },
    {
        granularity: "FISCAL_WEEK_OF_FISCAL_YEAR",
        group: "week",
        title: getFiscalCalendarGranularityMessage("FISCAL_WEEK_OF_FISCAL_YEAR"),
        defaultPrefix: "YW",
        kind: "cyclical",
        lastValue: 52,
    },
    {
        granularity: "FISCAL_DAY_OF_FISCAL_WEEK",
        group: "day",
        title: getFiscalCalendarGranularityMessage("FISCAL_DAY_OF_FISCAL_WEEK"),
        defaultPrefix: "WD",
        kind: "cyclical",
        lastValue: 7,
    },
    {
        granularity: "FISCAL_DAY_OF_FISCAL_MONTH",
        group: "day",
        title: getFiscalCalendarGranularityMessage("FISCAL_DAY_OF_FISCAL_MONTH"),
        defaultPrefix: "PD",
        kind: "cyclical",
        lastValue: 35,
    },
    {
        granularity: "FISCAL_DAY_OF_FISCAL_QUARTER",
        group: "day",
        title: getFiscalCalendarGranularityMessage("FISCAL_DAY_OF_FISCAL_QUARTER"),
        defaultPrefix: "QD",
        kind: "cyclical",
        lastValue: 91,
    },
    {
        granularity: "FISCAL_DAY_OF_FISCAL_SEMESTER",
        group: "day",
        title: getFiscalCalendarGranularityMessage("FISCAL_DAY_OF_FISCAL_SEMESTER"),
        defaultPrefix: "SD",
        kind: "cyclical",
        lastValue: 182,
    },
    {
        granularity: "FISCAL_DAY_OF_FISCAL_YEAR",
        group: "day",
        title: getFiscalCalendarGranularityMessage("FISCAL_DAY_OF_FISCAL_YEAR"),
        defaultPrefix: "YD",
        kind: "cyclical",
        lastValue: 364,
    },
];

export const FISCAL_CALENDAR_GROUP_TITLES: Record<IFiscalCalendarGranularityRow["group"], MessageDescriptor> =
    fiscalCalendarGroupMessages;
