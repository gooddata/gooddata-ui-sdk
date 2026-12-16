// (C) 2026 GoodData Corporation

import { type ReactNode } from "react";

import {
    type DatePeriodGranularity,
    type DatePeriodLiteral,
    type DateString,
    type WeekStart,
} from "@gooddata/sdk-model";

/**
 * Granularities {@link PeriodRangePicker} can render a picker for.
 * @alpha
 */
export type PeriodRangePickerGranularity = "GDC.time.date" | DatePeriodGranularity;

/**
 * An absolute range of the picker's granularity.
 *
 * @remarks
 * For the "GDC.time.date" granularity, 'from' and 'to' are days, with their time when
 * {@link IPeriodRangePickerProps.isTimeEnabled} is set. For the other granularities they are the first and last
 * period of that granularity.
 *
 * @alpha
 */
export interface IPeriodRange {
    from?: DateString | DatePeriodLiteral;
    to?: DateString | DatePeriodLiteral;
}

/**
 * @alpha
 */
export interface IPeriodRangePickerProps {
    granularity: PeriodRangePickerGranularity;
    range: IPeriodRange;
    onRangeChange: (newRange: IPeriodRange) => void;
    isMobile: boolean;
    /** Which day a week starts on; only relevant when `granularity` is `"GDC.time.week"` or `"GDC.time.date"`. Defaults to "Sunday". */
    weekStart?: WeekStart;
    /**
     * Makes Enter apply nothing: a date field only commits itself and closes the calendar, and a time field only
     * reports its time, as leaving either does. Otherwise Enter applies a complete, valid range through
     * `submitForm`, or commits the field it is pressed in. Defaults to `withoutApply`.
     */
    ignoreEnter?: boolean;
    /**
     * Makes Enter apply nothing, as `ignoreEnter` does.
     *
     * @deprecated Use `ignoreEnter`, which this sets when `ignoreEnter` is not given.
     */
    withoutApply?: boolean;
    submitForm: () => void;
    /**
     * Date format (date-fns tokens). Formats the input fields for the "GDC.time.date" granularity, and the
     * day-level range preview for all the others.
     */
    dateFormat?: string;
    /** Extra content rendered after the built-in format hint. */
    customRangeHint?: ReactNode;
    /**
     * Reports whether the picker's fields currently form a submittable range, even while a field is
     * empty or unparsable - unlike `onRangeChange`, which stays silent in that case. Pass a stable
     * callback (e.g. a `useState` setter), not one that changes identity every render.
     */
    onValidityChange?: (isValid: boolean) => void;
    /**
     * Renders the calendar in a layer of the document body, not inside the picker, so that a scrolling or
     * clipping ancestor of the picker does not cut it off. Defaults to false.
     */
    shouldOverlayDatePicker?: boolean;
    /**
     * Adds a start and an end time to the days of the "GDC.time.date" granularity. The days in `range` then
     * carry their time, "YYYY-MM-DD HH:mm", or "YYYY-MM-DD HH:mm:ss" with `isSecondsEnabled`. A day without a
     * time starts at 00:00 and ends at 23:59. Ignored for the other granularities. Defaults to false.
     */
    isTimeEnabled?: boolean;
    /** Adds seconds to the times of `isTimeEnabled`. Defaults to false. */
    isSecondsEnabled?: boolean;
}
