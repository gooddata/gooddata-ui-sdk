// (C) 2026 GoodData Corporation

import { type ReactNode, createContext } from "react";

import { type IntlShape, type MessageDescriptor, defineMessages } from "react-intl";

import { type PeriodGridKey } from "./periodGridNavigation.js";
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
    startTimeAfterEndTime: { id: "filters.staticPeriod.errors.startTimeAfterEndTime" },
    endTimeBeforeStartTime: { id: "filters.staticPeriod.errors.endTimeBeforeStartTime" },
    invalidStartTime: { id: "filters.staticPeriod.errors.invalidStartTime" },
    invalidEndTime: { id: "filters.staticPeriod.errors.invalidEndTime" },
    dateFrom: { id: "filters.staticPeriod.dateFrom" },
    dateTo: { id: "filters.staticPeriod.dateTo" },
    weekFrom: { id: "filters.staticPeriod.weekFrom" },
    weekTo: { id: "filters.staticPeriod.weekTo" },
    monthFrom: { id: "filters.staticPeriod.monthFrom" },
    monthTo: { id: "filters.staticPeriod.monthTo" },
    quarterFrom: { id: "filters.staticPeriod.quarterFrom" },
    quarterTo: { id: "filters.staticPeriod.quarterTo" },
    yearFrom: { id: "filters.staticPeriod.yearFrom" },
    yearTo: { id: "filters.staticPeriod.yearTo" },
});

type MessageIdPair = Record<PeriodRangeSide, string>;

/**
 * Maps each granularity to the start/end message id pair shown for its empty field, so each message names the
 * field the same way its label does. Kept as a `Record` (rather than an if/else chain) so TypeScript enforces
 * completeness: adding a new granularity without adding it here is a compile error.
 */
const EMPTY_MESSAGE_IDS: Record<PeriodRangePickerGranularity, MessageIdPair> = {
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
const INVALID_MESSAGE_IDS: Record<PeriodRangePickerGranularity, MessageIdPair> = {
    "GDC.time.date": { start: messages.invalidStartDate.id, end: messages.invalidEndDate.id },
    "GDC.time.week": { start: messages.invalidStartWeek.id, end: messages.invalidEndWeek.id },
    "GDC.time.month": { start: messages.invalidStartMonth.id, end: messages.invalidEndMonth.id },
    "GDC.time.quarter": { start: messages.invalidStartQuarter.id, end: messages.invalidEndQuarter.id },
    "GDC.time.year": { start: messages.invalidStartYear.id, end: messages.invalidEndYear.id },
};

/** The start/end message id pair for a Day field holding a date that does not exist, such as 2/29/2026. */
const NONEXISTENT_DATE_MESSAGE_IDS: MessageIdPair = {
    start: messages.nonexistentStartDate.id,
    end: messages.nonexistentEndDate.id,
};

/**
 * The order error concerns both fields at once, so one message that names no unit serves every granularity
 * and either side.
 */
const ORDER_ERROR_MESSAGE_ID = messages.endPeriodBeforeStartPeriod.id;

export const GRANULARITY_TO_FIELD_LABELS: Record<
    PeriodRangePickerGranularity,
    Record<PeriodRangeSide, MessageDescriptor>
> = {
    "GDC.time.date": { start: messages.dateFrom, end: messages.dateTo },
    "GDC.time.week": { start: messages.weekFrom, end: messages.weekTo },
    "GDC.time.month": { start: messages.monthFrom, end: messages.monthTo },
    "GDC.time.quarter": { start: messages.quarterFrom, end: messages.quarterTo },
    "GDC.time.year": { start: messages.yearFrom, end: messages.yearTo },
};

export interface IPeriodRangeFieldAccessibility {
    label: string;
    errorKind: PeriodRangeFieldErrorKind;
    /** The text of the error, present exactly when `errorKind` is. */
    errorMessage?: string;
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
    /** Invoked on an Enter keydown in a field. */
    onEnterCommit: (side: PeriodRangeSide) => void;
    /** Invoked on an Escape keydown in a field while the calendar is open, before rc-picker handles it. */
    onEscapeCommit: (side: PeriodRangeSide) => void;
    /**
     * Renders the time field of a side right after its date field, so that it follows the date in the tab and
     * reading order, as it does on screen.
     */
    renderTimeField?: (side: PeriodRangeSide) => ReactNode;
    /** Whether the fields are comboboxes whose calendar grid the keyboard moves through. False for weeks. */
    isGridNavigable: boolean;
    /** Whether the calendar shows a panel of another period type, which only navigates. */
    isNavigationPanel: boolean;
    /** The field the active cell belongs to, the focused one, and the cell's id. */
    activeCell?: { side: PeriodRangeSide; id: string };
    /** The id of the element holding the calendar panels. */
    panelsId: string;
    /** Sets the active cell to the field's period. */
    onActivateGrid: (side: PeriodRangeSide) => void;
    onMoveActiveCell: (key: PeriodGridKey) => void;
    /**
     * Picks the period of the active cell into the field. Returns false on the field's own period, which Enter
     * then handles as without an active cell.
     */
    onSelectActiveCell: (side: PeriodRangeSide) => boolean;
    onDeactivateGrid: () => void;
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
 * The error text under the date field of a side, or undefined when the field shows no error.
 */
export function getDateErrorMessage(
    intl: IntlShape,
    {
        side,
        kind,
        granularity,
        displayFormat,
    }: {
        side: PeriodRangeSide;
        kind: PeriodRangeFieldErrorKind;
        granularity: PeriodRangePickerGranularity;
        displayFormat: string;
    },
): string | undefined {
    switch (kind) {
        case undefined:
            return undefined;
        case "order":
            return intl.formatMessage({ id: ORDER_ERROR_MESSAGE_ID });
        case "empty":
            return intl.formatMessage({ id: EMPTY_MESSAGE_IDS[granularity][side] });
        case "nonexistent":
            return intl.formatMessage({ id: NONEXISTENT_DATE_MESSAGE_IDS[side] });
        case "invalid":
            return intl.formatMessage(
                { id: INVALID_MESSAGE_IDS[granularity][side] },
                { format: displayFormat },
            );
    }
}

/**
 * The error text under the time field of a side, or undefined when the field shows no error.
 */
export function getTimeErrorMessage(
    intl: IntlShape,
    {
        side,
        isInvalidTimeShown,
        hasTimeOrderError,
        isSecondsEnabled,
    }: {
        side: PeriodRangeSide;
        isInvalidTimeShown: boolean;
        hasTimeOrderError: boolean;
        isSecondsEnabled: boolean;
    },
): string | undefined {
    if (isInvalidTimeShown) {
        return intl.formatMessage(side === "start" ? messages.invalidStartTime : messages.invalidEndTime, {
            format: isSecondsEnabled ? "HH:MM:SS" : "HH:MM",
        });
    }
    if (!hasTimeOrderError) {
        return undefined;
    }
    return intl.formatMessage(
        side === "start" ? messages.startTimeAfterEndTime : messages.endTimeBeforeStartTime,
    );
}

/**
 * Bridges accessibility state computed in `PeriodRangePickerImpl` down to `AccessibleFieldInput`, which rc-picker
 * mounts several component layers deeper (via `DateFnsRangePicker`'s `components.input`) than a prop could reach.
 */
export const PeriodRangeAccessibilityContext = createContext<IPeriodRangeAccessibility | undefined>(
    undefined,
);
