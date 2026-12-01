// (C) 2026 GoodData Corporation

import { createContext } from "react";

import { defineMessages } from "react-intl";

import { type PeriodRangePickerGranularity } from "./types.js";

export type PeriodRangeSide = "start" | "end";

export type PeriodRangeFieldErrorKind = "empty" | "invalid" | "nonexistent" | "order" | undefined;

/**
 * What a field's own input reports about the text in it.
 */
export interface IPeriodRangeFieldState {
    hasParseError: boolean;
    /** Whether that unparsable text is a well-formed date that is not on the calendar, such as 2/29/2026. */
    isNonexistentDate: boolean;
    isBlank: boolean;
}

// Registered through `defineMessages` rather than written as bare literals so the formatjs extractor
// can see them: the ids below are read through dynamic lookups by granularity and side, which the
// extractor cannot follow.
const messages = defineMessages({
    emptyStartDate: { id: "filters.staticPeriod.errors.emptyStartDate" },
    emptyEndDate: { id: "filters.staticPeriod.errors.emptyEndDate" },
    invalidStartDate: { id: "filters.staticPeriod.errors.invalidStartDate" },
    invalidEndDate: { id: "filters.staticPeriod.errors.invalidEndDate" },
    nonexistentStartDate: { id: "filters.staticPeriod.errors.nonexistentStartDate" },
    nonexistentEndDate: { id: "filters.staticPeriod.errors.nonexistentEndDate" },
    emptyStartWeek: { id: "filters.staticPeriod.errors.emptyStartWeek" },
    emptyEndWeek: { id: "filters.staticPeriod.errors.emptyEndWeek" },
    invalidStartWeekWithExample: { id: "filters.staticPeriod.errors.invalidStartWeekWithExample" },
    invalidEndWeekWithExample: { id: "filters.staticPeriod.errors.invalidEndWeekWithExample" },
    emptyStartMonth: { id: "filters.staticPeriod.errors.emptyStartMonth" },
    emptyEndMonth: { id: "filters.staticPeriod.errors.emptyEndMonth" },
    invalidStartMonthWithExample: { id: "filters.staticPeriod.errors.invalidStartMonthWithExample" },
    invalidEndMonthWithExample: { id: "filters.staticPeriod.errors.invalidEndMonthWithExample" },
    emptyStartQuarter: { id: "filters.staticPeriod.errors.emptyStartQuarter" },
    emptyEndQuarter: { id: "filters.staticPeriod.errors.emptyEndQuarter" },
    invalidStartQuarterWithExample: { id: "filters.staticPeriod.errors.invalidStartQuarterWithExample" },
    invalidEndQuarterWithExample: { id: "filters.staticPeriod.errors.invalidEndQuarterWithExample" },
    emptyStartYear: { id: "filters.staticPeriod.errors.emptyStartYear" },
    emptyEndYear: { id: "filters.staticPeriod.errors.emptyEndYear" },
    invalidStartYearWithExample: { id: "filters.staticPeriod.errors.invalidStartYearWithExample" },
    invalidEndYearWithExample: { id: "filters.staticPeriod.errors.invalidEndYearWithExample" },
    endPeriodBeforeStartPeriod: { id: "filters.staticPeriod.errors.endPeriodBeforeStartPeriod" },
});

// Granularities whose format hint, and with it the invalid-format message, shows no worked example.
const GRANULARITIES_WITHOUT_HINT_EXAMPLE = [
    "GDC.time.date",
] as const satisfies readonly PeriodRangePickerGranularity[];

type GranularityWithoutHintExample = (typeof GRANULARITIES_WITHOUT_HINT_EXAMPLE)[number];
type GranularityWithHintExample = Exclude<PeriodRangePickerGranularity, GranularityWithoutHintExample>;

export function granularityHasHintExample(
    granularity: PeriodRangePickerGranularity,
): granularity is GranularityWithHintExample {
    return !(GRANULARITIES_WITHOUT_HINT_EXAMPLE as readonly PeriodRangePickerGranularity[]).includes(
        granularity,
    );
}

type MessageIdPair = Record<PeriodRangeSide, string>;

/**
 * Maps each granularity to the start/end message id pair shown for its empty field, so each message names the
 * field the same way its label does. Kept as a `Record` (rather than an if/else chain) so TypeScript enforces
 * completeness: adding a new granularity without adding it here is a compile error.
 */
export const EMPTY_MESSAGE_IDS: Record<PeriodRangePickerGranularity, MessageIdPair> = {
    "GDC.time.date": { start: messages.emptyStartDate.id, end: messages.emptyEndDate.id },
    "GDC.time.week": { start: messages.emptyStartWeek.id, end: messages.emptyEndWeek.id },
    "GDC.time.month": { start: messages.emptyStartMonth.id, end: messages.emptyEndMonth.id },
    "GDC.time.quarter": { start: messages.emptyStartQuarter.id, end: messages.emptyEndQuarter.id },
    "GDC.time.year": { start: messages.emptyStartYear.id, end: messages.emptyEndYear.id },
};

/**
 * Maps each granularity to the start/end message id pair shown for its unparseable field. Split by whether the
 * granularity's format hint shows a worked example, so a granularity that gains or loses the example without
 * its messages following is a compile error.
 */
export const INVALID_MESSAGE_IDS_WITH_EXAMPLE: Record<GranularityWithHintExample, MessageIdPair> = {
    "GDC.time.week": {
        start: messages.invalidStartWeekWithExample.id,
        end: messages.invalidEndWeekWithExample.id,
    },
    "GDC.time.month": {
        start: messages.invalidStartMonthWithExample.id,
        end: messages.invalidEndMonthWithExample.id,
    },
    "GDC.time.quarter": {
        start: messages.invalidStartQuarterWithExample.id,
        end: messages.invalidEndQuarterWithExample.id,
    },
    "GDC.time.year": {
        start: messages.invalidStartYearWithExample.id,
        end: messages.invalidEndYearWithExample.id,
    },
};

export const INVALID_MESSAGE_IDS_WITHOUT_EXAMPLE: Record<GranularityWithoutHintExample, MessageIdPair> = {
    "GDC.time.date": { start: messages.invalidStartDate.id, end: messages.invalidEndDate.id },
};

/** The start/end message id pair for a Day field holding a date that does not exist, such as 2/29/2026. */
export const NONEXISTENT_DATE_MESSAGE_IDS: MessageIdPair = {
    start: messages.nonexistentStartDate.id,
    end: messages.nonexistentEndDate.id,
};

/**
 * The order error concerns both fields at once, so one message that names no unit serves every granularity
 * and either side.
 */
export const ORDER_ERROR_MESSAGE_ID = messages.endPeriodBeforeStartPeriod.id;

export interface IPeriodRangeFieldAccessibility {
    label: string;
    errorKind: PeriodRangeFieldErrorKind;
    errorId: string;
    hintId: string;
}

export interface IPeriodRangeAccessibility {
    start: IPeriodRangeFieldAccessibility;
    end: IPeriodRangeFieldAccessibility;
    onFieldStateChange: (side: PeriodRangeSide, state: IPeriodRangeFieldState) => void;
    /** Whether a field's text is a date that does not exist; set for Day fields only. */
    isNonexistentDate?: (text: string) => boolean;
    /** Invoked when the user's own edit leaves a field's text empty. */
    onFieldCleared: (side: PeriodRangeSide) => void;
    isCalendarOpen: boolean;
    onRequestOpen: () => void;
    /** Invoked on an Enter keydown in a field, unless `ignoreEnter` is set. */
    onEnterCommit: (side: PeriodRangeSide) => void;
    /** Invoked on an Escape keydown in a field while the calendar is open, before rc-picker handles it. */
    onEscapeCommit: (side: PeriodRangeSide) => void;
    /**
     * Whether Enter does nothing. True in ALL_AT_ONCE mode (`withoutApply`), where there is no Apply button
     * for Enter to stand in for.
     */
    ignoreEnter: boolean;
}

/**
 * Resolves the error a field shows.
 *
 * @remarks
 * An empty or unparsable field shows its error only once it has been checked - when the user left it or
 * pressed Enter in it - never while it is still being typed into. Until then it shows no order error either,
 * as that would come from the last date the field parsed, not from its current text.
 */
export function resolveFieldErrorKind({
    hasParseError,
    isNonexistentDate,
    isEmpty,
    isChecked,
    isDateOrderError,
}: {
    hasParseError: boolean;
    isNonexistentDate: boolean;
    isEmpty: boolean;
    isChecked: boolean;
    isDateOrderError: boolean;
}): PeriodRangeFieldErrorKind {
    if (hasParseError || isEmpty) {
        if (!isChecked) {
            return undefined;
        }
        if (!hasParseError) {
            return "empty";
        }
        return isNonexistentDate ? "nonexistent" : "invalid";
    }
    if (isDateOrderError) {
        return "order";
    }
    return undefined;
}

/**
 * Whether a given error kind should block Apply/submission.
 */
export function isBlockingFieldError(kind: PeriodRangeFieldErrorKind): boolean {
    return kind === "empty" || kind === "invalid" || kind === "nonexistent" || kind === "order";
}

/**
 * Bridges accessibility state computed in `PeriodRangePickerImpl` down to `AccessibleFieldInput`, which rc-picker
 * mounts several component layers deeper (via `DateFnsRangePicker`'s `components.input`) than a prop could reach.
 */
export const PeriodRangeAccessibilityContext = createContext<IPeriodRangeAccessibility | undefined>(
    undefined,
);
