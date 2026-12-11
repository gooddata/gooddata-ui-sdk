// (C) 2026 GoodData Corporation

import { type ReactNode, createContext } from "react";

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
    invalidStartWeek: { id: "filters.staticPeriod.errors.invalidStartWeek" },
    invalidEndWeek: { id: "filters.staticPeriod.errors.invalidEndWeek" },
    emptyStartMonth: { id: "filters.staticPeriod.errors.emptyStartMonth" },
    emptyEndMonth: { id: "filters.staticPeriod.errors.emptyEndMonth" },
    invalidStartMonth: { id: "filters.staticPeriod.errors.invalidStartMonth" },
    invalidEndMonth: { id: "filters.staticPeriod.errors.invalidEndMonth" },
    emptyStartQuarter: { id: "filters.staticPeriod.errors.emptyStartQuarter" },
    emptyEndQuarter: { id: "filters.staticPeriod.errors.emptyEndQuarter" },
    invalidStartQuarter: { id: "filters.staticPeriod.errors.invalidStartQuarter" },
    invalidEndQuarter: { id: "filters.staticPeriod.errors.invalidEndQuarter" },
    emptyStartYear: { id: "filters.staticPeriod.errors.emptyStartYear" },
    emptyEndYear: { id: "filters.staticPeriod.errors.emptyEndYear" },
    invalidStartYear: { id: "filters.staticPeriod.errors.invalidStartYear" },
    invalidEndYear: { id: "filters.staticPeriod.errors.invalidEndYear" },
    endPeriodBeforeStartPeriod: { id: "filters.staticPeriod.errors.endPeriodBeforeStartPeriod" },
});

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
 * Maps each granularity to the start/end message id pair shown for its unparseable field, which names the
 * format to type.
 */
export const INVALID_MESSAGE_IDS: Record<PeriodRangePickerGranularity, MessageIdPair> = {
    "GDC.time.date": { start: messages.invalidStartDate.id, end: messages.invalidEndDate.id },
    "GDC.time.week": { start: messages.invalidStartWeek.id, end: messages.invalidEndWeek.id },
    "GDC.time.month": { start: messages.invalidStartMonth.id, end: messages.invalidEndMonth.id },
    "GDC.time.quarter": { start: messages.invalidStartQuarter.id, end: messages.invalidEndQuarter.id },
    "GDC.time.year": { start: messages.invalidStartYear.id, end: messages.invalidEndYear.id },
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
    /** Invoked on each edit the user types into a field. */
    onFieldTyped: (side: PeriodRangeSide) => void;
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
    /**
     * Renders the time field of a side right after its date field, so that it follows the date in the tab and
     * reading order, as it does on screen.
     */
    renderTimeField?: (side: PeriodRangeSide) => ReactNode;
}

/**
 * Resolves the error a field shows.
 *
 * @remarks
 * An empty or unparsable field shows its error only once it has been checked - when the user left it or
 * pressed Enter in it - never while it is still being typed into. Until then it shows no order error either,
 * as that would come from the last date the field parsed, not from its current text.
 *
 * Typing into a field hides its error until the field is checked again, also an error shown before, so the user
 * can fix the value without the error on screen. The order error waits too, as a half-typed date such as 1/1/2
 * (year 2) can land before the other field's date.
 */
export function resolveFieldErrorKind({
    hasParseError,
    isNonexistentDate,
    isEmpty,
    isChecked,
    isTyping,
    isDateOrderError,
}: {
    hasParseError: boolean;
    isNonexistentDate: boolean;
    isEmpty: boolean;
    isChecked: boolean;
    isTyping: boolean;
    isDateOrderError: boolean;
}): PeriodRangeFieldErrorKind {
    if (hasParseError || isEmpty) {
        if (!isChecked || isTyping) {
            return undefined;
        }
        if (!hasParseError) {
            return "empty";
        }
        return isNonexistentDate ? "nonexistent" : "invalid";
    }
    if (isDateOrderError && !isTyping) {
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
