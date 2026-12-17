// (C) 2026 GoodData Corporation

import { useCallback } from "react";

import { useDebounce } from "@gooddata/sdk-ui";

import { type PeriodRangeSide } from "./periodRangePickerAccessibility.js";
import { type WeekStartSetting, isPeriodOrderReversed, toRangeEdge } from "./periodRangeValue.js";
import { type IPeriodRange, type PeriodRangePickerGranularity } from "./types.js";
import { type IPeriodRangeFields } from "./usePeriodRangeFields.js";
import { type IPeriodRangeTimes } from "./usePeriodRangeTimes.js";

interface IUsePeriodRangeCommitParams {
    granularity: PeriodRangePickerGranularity;
    weekStart: WeekStartSetting;
    ignoreEnter: boolean;
    submitForm: () => void;
    fields: IPeriodRangeFields;
    rangeTimes: IPeriodRangeTimes;
}

export interface IPeriodRangeCommit {
    handleEnterCommit: (side: PeriodRangeSide) => void;
    handleTimeEnter: () => void;
    handleEscapeCommit: (side: PeriodRangeSide) => void;
    handleChange: (dates: [Date | null, Date | null] | null) => void;
}

/**
 * Commits and applies the range of the period range picker on Enter, Escape and a change from rc-picker.
 */
export function usePeriodRangeCommit({
    granularity,
    weekStart,
    ignoreEnter,
    submitForm,
    fields,
    rangeTimes,
}: IUsePeriodRangeCommitParams): IPeriodRangeCommit {
    const { resolveSideValue, commitField, liveValueRef } = fields;
    const { range, onRangeChange, timesRef, isTimeOrderReversed, hasInvalidTime } = rangeTimes;
    const debouncedSubmitForm = useDebounce(submitForm, 0);

    // The range Enter applies, or undefined while a side is empty or unparsable, the range is reversed or a time
    // field holds no time.
    const resolveApplicableRange = useCallback((): IPeriodRange | undefined => {
        const from = resolveSideValue("start");
        const to = resolveSideValue("end");
        const [start, end] = liveValueRef.current;
        if (
            from === undefined ||
            to === undefined ||
            (start && end && isPeriodOrderReversed(granularity, start, end, weekStart)) ||
            isTimeOrderReversed(liveValueRef.current, timesRef.current) ||
            hasInvalidTime()
        ) {
            return undefined;
        }
        return { from, to };
    }, [
        resolveSideValue,
        liveValueRef,
        granularity,
        weekStart,
        isTimeOrderReversed,
        timesRef,
        hasInvalidTime,
    ]);

    // Enter applies the whole range immediately unless `ignoreEnter` is set. With `ignoreEnter`, while either side is
    // empty or unparsable, the periods are reversed or a time field holds no time, it applies nothing and commits only
    // its own field, the way blur does.
    // Reads the refs rather than state because it runs from a DOM handler.
    const handleEnterCommit = useCallback(
        (side: PeriodRangeSide) => {
            if (ignoreEnter) {
                commitField(side);
                return;
            }

            const applicable = resolveApplicableRange();
            if (!applicable) {
                commitField(side);
                return;
            }

            onRangeChange(applicable);
            debouncedSubmitForm();
        },
        [ignoreEnter, resolveApplicableRange, commitField, onRangeChange, debouncedSubmitForm],
    );

    // Enter in a time field applies a complete, valid range, as in a date field, unless `ignoreEnter` is set. The
    // field reports its time just before (onCommit). A missing or unparsable date gets its error shown instead.
    const handleTimeEnter = useCallback(() => {
        if (ignoreEnter) {
            return;
        }
        if (resolveSideValue("start") === undefined) {
            commitField("start");
        }
        if (resolveSideValue("end") === undefined) {
            commitField("end");
        }
        const applicable = resolveApplicableRange();
        if (!applicable) {
            return;
        }
        onRangeChange(applicable);
        debouncedSubmitForm();
    }, [
        ignoreEnter,
        resolveSideValue,
        commitField,
        resolveApplicableRange,
        onRangeChange,
        debouncedSubmitForm,
    ]);

    // rc-picker resets every value not committed yet when Escape closes the calendar, so a valid typed value is
    // committed first, as blur would. Unparsable text is not committed, as on blur.
    const handleEscapeCommit = useCallback(
        (side: PeriodRangeSide) => {
            const rangeKey = side === "start" ? "from" : "to";
            const sideValue = resolveSideValue(side);
            if (sideValue !== undefined && sideValue !== range[rangeKey]) {
                onRangeChange({ ...range, [rangeKey]: sideValue });
            }
        },
        [range, onRangeChange, resolveSideValue],
    );

    const handleChange = useCallback(
        (dates: [Date | null, Date | null] | null) => {
            if (!dates?.[0] || !dates[1]) {
                // A partial range reaches onChange once `allowEmpty` lets it past rc-picker's
                // validateEmptyDateRange. rc-picker then resets both fields to `range`, so a side filled
                // without being left yet (End picked after Start was visited) is committed here, the way
                // blur would. An empty side is left as it is: the blur handler owns clearing a side, and
                // wiping it would discard the value blur had just committed.
                const from = dates?.[0] ? resolveSideValue("start") : undefined;
                const to = dates?.[1] ? resolveSideValue("end") : undefined;
                if ((from !== undefined && from !== range.from) || (to !== undefined && to !== range.to)) {
                    onRangeChange({ from: from ?? range.from, to: to ?? range.to });
                }
                return;
            }
            onRangeChange({
                from: toRangeEdge(granularity, dates[0], "start", weekStart),
                to: toRangeEdge(granularity, dates[1], "end", weekStart),
            });
        },
        [granularity, weekStart, range, onRangeChange, resolveSideValue],
    );

    return { handleEnterCommit, handleTimeEnter, handleEscapeCommit, handleChange };
}
