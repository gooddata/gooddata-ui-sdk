// (C) 2026 GoodData Corporation

import { type RefObject, useCallback, useEffect, useMemo, useRef, useState } from "react";

import { isSameDay } from "date-fns";

import {
    DAY_END_TIME,
    DAY_END_TIME_WITH_SECONDS,
    DAY_START_TIME,
    DAY_START_TIME_WITH_SECONDS,
} from "../constants/Platform.js";
import { normalizePlatformTime, splitPlatformDateTime } from "../utils/DateConversions.js";

import { type PeriodRangeSide } from "./periodRangePickerAccessibility.js";
import { type IPeriodRange, type PeriodRangePickerGranularity } from "./types.js";

type PeriodRangeTimes = Record<PeriodRangeSide, string>;

const DAY_BOUNDARY_TIMES: PeriodRangeTimes = { start: DAY_START_TIME, end: DAY_END_TIME };
const DAY_BOUNDARY_TIMES_WITH_SECONDS: PeriodRangeTimes = {
    start: DAY_START_TIME_WITH_SECONDS,
    end: DAY_END_TIME_WITH_SECONDS,
};

// A cleared or half-typed time field holds no time of day.
const isTimeOfDay = (time: string) => normalizePlatformTime(time, true) !== undefined;

// A day of the range and its time, when the range carries times.
const splitDayAndTime = (
    edge: string | undefined,
    hasTime: boolean,
): [day: string | undefined, time: string | undefined] => {
    if (!hasTime || !edge) {
        return [edge, undefined];
    }
    const { date, time } = splitPlatformDateTime(edge);
    return [date, time];
};

interface IUsePeriodRangeTimesParams {
    granularity: PeriodRangePickerGranularity;
    range: IPeriodRange;
    onRangeChange: (range: IPeriodRange) => void;
    isTimeEnabled: boolean;
    isSecondsEnabled: boolean;
}

export interface IPeriodRangeTimes {
    /** Whether the days of the range have times, in time fields of their own. */
    isTimeMode: boolean;
    /** The days of the range, without their times. */
    range: IPeriodRange;
    /** Reports days, with the current times added in time mode. */
    onRangeChange: (days: IPeriodRange) => void;
    /** The times in the fields, including those still being typed. */
    times: PeriodRangeTimes;
    /** The times the range was last reported with. */
    reportedTimes: PeriodRangeTimes;
    /** The current times for the handlers of the fields, which can run before the last change is rendered. */
    timesRef: RefObject<PeriodRangeTimes>;
    /** The side of the time order error: the time edited last, or a date edited after it. */
    lastEditedTimeSide: PeriodRangeSide;
    /** Notes a date edited on a side, so a time order error it causes shows in that row. */
    noteDateEdit: (side: PeriodRangeSide) => void;
    /** Time fields typed into since the user last left them or pressed Enter in them. */
    typingTimes: Record<PeriodRangeSide, boolean>;
    /** Time fields left cleared or half-typed, which hold no time to report. */
    invalidTimes: Record<PeriodRangeSide, boolean>;
    /** Whether a time field holds no time now, for the handlers of the fields. */
    hasInvalidTime: () => boolean;
    /** Sets the time typed into the field of a side. */
    changeTime: (side: PeriodRangeSide, time: string) => void;
    /** Reports the time typed into the field of a side with the days already set, as leaving a date field does. */
    commitTime: (side: PeriodRangeSide) => void;
    /** Whether the range ends before it starts within a single day, by its times. */
    isTimeOrderReversed: (dates: [Date | null, Date | null], times: PeriodRangeTimes) => boolean;
}

/**
 * Splits the times off the days of the period range picker's range, and adds them back when the range changes.
 * Outside the time mode the range passes through as it is.
 */
export function usePeriodRangeTimes({
    granularity,
    range: rangeWithTime,
    onRangeChange: onRangeWithTimeChange,
    isTimeEnabled,
    isSecondsEnabled,
}: IUsePeriodRangeTimesParams): IPeriodRangeTimes {
    const isTimeMode = isTimeEnabled && granularity === "GDC.time.date";
    const [fromDay, fromTime] = splitDayAndTime(rangeWithTime.from, isTimeMode);
    const [toDay, toTime] = splitDayAndTime(rangeWithTime.to, isTimeMode);
    const range = useMemo<IPeriodRange>(() => ({ from: fromDay, to: toDay }), [fromDay, toDay]);

    // A day without a time covers the whole day.
    const boundaryTimes = isSecondsEnabled ? DAY_BOUNDARY_TIMES_WITH_SECONDS : DAY_BOUNDARY_TIMES;
    const rangeStartTime = normalizePlatformTime(fromTime, isSecondsEnabled) ?? boundaryTimes.start;
    const rangeEndTime = normalizePlatformTime(toTime, isSecondsEnabled) ?? boundaryTimes.end;
    const reportedTimes = useMemo<PeriodRangeTimes>(
        () => ({ start: rangeStartTime, end: rangeEndTime }),
        [rangeStartTime, rangeEndTime],
    );

    const [times, setTimes] = useState<PeriodRangeTimes>(reportedTimes);
    const timesRef = useRef(times);
    const [typingTimes, setTypingTimes] = useState<Record<PeriodRangeSide, boolean>>({
        start: false,
        end: false,
    });
    const typingTimesRef = useRef(typingTimes);
    const setTyping = useCallback((side: PeriodRangeSide, isTyping: boolean) => {
        typingTimesRef.current = { ...typingTimesRef.current, [side]: isTyping };
        setTypingTimes(typingTimesRef.current);
    }, []);

    // Follows the times handed down, e.g. of a range restored on going back to the tab. A side without a day, or
    // with its time still being typed, keeps the time in its field, with or without seconds as now available. A
    // field with no time keeps it until the range brings another time for that side.
    const lastRangeTimesRef = useRef(reportedTimes);
    useEffect(() => {
        const rangeTimes = { start: rangeStartTime, end: rangeEndTime };
        const keptTime = (side: PeriodRangeSide) =>
            normalizePlatformTime(timesRef.current[side], isSecondsEnabled) ?? timesRef.current[side];
        const keepsOwnTime = (side: PeriodRangeSide, day: string | undefined) =>
            day === undefined ||
            typingTimesRef.current[side] ||
            (!isTimeOfDay(timesRef.current[side]) && rangeTimes[side] === lastRangeTimesRef.current[side]);
        const start = keepsOwnTime("start", fromDay) ? keptTime("start") : rangeStartTime;
        const end = keepsOwnTime("end", toDay) ? keptTime("end") : rangeEndTime;
        lastRangeTimesRef.current = rangeTimes;
        timesRef.current = { start, end };
        setTimes((prev) => (prev.start === start && prev.end === end ? prev : timesRef.current));
    }, [fromDay, toDay, rangeStartTime, rangeEndTime, isSecondsEnabled]);
    const [lastEditedTimeSide, setLastEditedTimeSide] = useState<PeriodRangeSide>("end");
    const noteDateEdit = useCallback((side: PeriodRangeSide) => setLastEditedTimeSide(side), []);

    // A side with no time in its field is reported with the time the range has.
    const onRangeChange = useCallback(
        (days: IPeriodRange) => {
            const timeOf = (side: PeriodRangeSide) =>
                isTimeOfDay(timesRef.current[side]) ? timesRef.current[side] : reportedTimes[side];
            onRangeWithTimeChange(
                isTimeMode
                    ? {
                          from: days.from && `${days.from} ${timeOf("start")}`,
                          to: days.to && `${days.to} ${timeOf("end")}`,
                      }
                    : days,
            );
        },
        [isTimeMode, onRangeWithTimeChange, reportedTimes],
    );

    const changeTime = useCallback(
        (side: PeriodRangeSide, time: string) => {
            timesRef.current = {
                ...timesRef.current,
                [side]: normalizePlatformTime(time, isSecondsEnabled) ?? time,
            };
            setTimes(timesRef.current);
            setLastEditedTimeSide(side);
            setTyping(side, true);
        },
        [isSecondsEnabled, setTyping],
    );

    const commitTime = useCallback(
        (side: PeriodRangeSide) => {
            if (!typingTimesRef.current[side]) {
                return;
            }
            setTyping(side, false);
            if (isTimeOfDay(timesRef.current[side]) && (range.from !== undefined || range.to !== undefined)) {
                onRangeChange(range);
            }
        },
        [range, onRangeChange, setTyping],
    );

    const isTimeOrderReversed = useCallback(
        ([start, end]: [Date | null, Date | null], { start: startTime, end: endTime }: PeriodRangeTimes) => {
            if (!isTimeMode || !start || !end || !isSameDay(start, end)) {
                return false;
            }
            // Both padded to "HH:mm:ss", so they compare as the times they are.
            const startOfRange = normalizePlatformTime(startTime, true);
            const endOfRange = normalizePlatformTime(endTime, true);
            return !!startOfRange && !!endOfRange && startOfRange > endOfRange;
        },
        [isTimeMode],
    );

    const invalidTimes = useMemo(
        () => ({
            start: isTimeMode && !isTimeOfDay(times.start),
            end: isTimeMode && !isTimeOfDay(times.end),
        }),
        [isTimeMode, times],
    );
    const hasInvalidTime = useCallback(
        () => isTimeMode && (!isTimeOfDay(timesRef.current.start) || !isTimeOfDay(timesRef.current.end)),
        [isTimeMode],
    );

    return {
        isTimeMode,
        range,
        onRangeChange,
        times,
        reportedTimes,
        timesRef,
        lastEditedTimeSide,
        noteDateEdit,
        typingTimes,
        invalidTimes,
        hasInvalidTime,
        changeTime,
        commitTime,
        isTimeOrderReversed,
    };
}
