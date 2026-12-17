// (C) 2026 GoodData Corporation

import { useEffect, useMemo } from "react";

import { format } from "date-fns";
import { useIntl } from "react-intl";

import { useDebouncedState } from "@gooddata/sdk-ui";

import {
    DEFAULT_DATE_FORMAT,
    TIME_FORMAT_WITH_SECONDS_WITH_SEPARATOR,
    TIME_FORMAT_WITH_SEPARATOR,
    platformDateFnsFormat,
} from "../constants/Platform.js";
import { formatAbsoluteDateRange } from "../utils/FormattingUtils.js";

import { type WeekStartSetting, resolveSelectedBoundary } from "./periodRangeValue.js";
import { type PeriodRangePickerGranularity } from "./types.js";
import { type IPeriodRangeTimes } from "./usePeriodRangeTimes.js";

// How long typing has to stop before the resolved range is announced.
export const PREVIEW_ANNOUNCEMENT_DELAY = 1000;

interface IUsePeriodRangePreviewParams {
    granularity: PeriodRangePickerGranularity;
    weekStart: WeekStartSetting;
    dateFormat: string | undefined;
    isTimeMode: boolean;
    isSecondsEnabled: boolean;
    liveValue: [Date | null, Date | null];
    isRangeValid: boolean;
    isDateOrderError: boolean;
    isTimeOrderError: boolean;
    isTimeBeingTyped: boolean;
    isTimeOrderReversed: IPeriodRangeTimes["isTimeOrderReversed"];
    times: IPeriodRangeTimes["times"];
    reportedTimes: IPeriodRangeTimes["reportedTimes"];
}

export interface IPeriodRangePreview {
    /** The days the range covers, or undefined when there is no valid range to show. */
    previewText: string | undefined;
    /** The preview text, held back until typing stops. */
    previewAnnouncement: string | null;
}

/**
 * Spells out which days the range in the period range picker's fields covers.
 */
export function usePeriodRangePreview({
    granularity,
    weekStart,
    dateFormat,
    isTimeMode,
    isSecondsEnabled,
    liveValue,
    isRangeValid,
    isDateOrderError,
    isTimeOrderError,
    isTimeBeingTyped,
    isTimeOrderReversed,
    times,
    reportedTimes,
}: IUsePeriodRangePreviewParams): IPeriodRangePreview {
    const intl = useIntl();

    // Day fields already spell out exact days, so a preview would just repeat them, unless their times are in
    // fields of their own. Every other granularity shows a period token that hides which days it covers.
    const showRangePreview = granularity !== "GDC.time.date" || isTimeMode;

    // Derived from `liveValue`, not from the committed `range` prop: after the first calendar cell click the
    // committed range is still the previous one while the field already shows the new period, so a preview
    // sourced from it would contradict the fields on screen. It carries period anchors, hence the same
    // per-side boundary expansion the blur commit does.
    //
    // Undefined when there is no valid range to show, which hides the preview row.
    //
    // `liveValue` only holds the last successfully parsed dates, so a blank or unparsable field leaves stale
    // ones behind. Without the validity guard the preview would contradict the error shown right above it;
    // reversed ends are excluded for the same reason, since that range can never be applied.
    const previewRange = useMemo(() => {
        const [start, end] = liveValue;
        // While the time being typed reverses the range, the preview keeps the times the range was reported with.
        const previewTimes = isTimeOrderError && isTimeBeingTyped ? reportedTimes : times;
        if (
            !isRangeValid ||
            isDateOrderError ||
            isTimeOrderReversed(liveValue, previewTimes) ||
            !start ||
            !end
        ) {
            return undefined;
        }
        // Formatted like the filter button's own title, so it falls back to the same format that does.
        const previewDateFormat = dateFormat ?? DEFAULT_DATE_FORMAT;
        if (isTimeMode) {
            return formatAbsoluteDateRange(
                `${format(start, platformDateFnsFormat)} ${previewTimes.start}`,
                `${format(end, platformDateFnsFormat)} ${previewTimes.end}`,
                previewDateFormat +
                    (isSecondsEnabled ? TIME_FORMAT_WITH_SECONDS_WITH_SEPARATOR : TIME_FORMAT_WITH_SEPARATOR),
            );
        }
        return formatAbsoluteDateRange(
            resolveSelectedBoundary(granularity, start, "start", weekStart),
            resolveSelectedBoundary(granularity, end, "end", weekStart),
            previewDateFormat,
        );
    }, [
        isRangeValid,
        isDateOrderError,
        isTimeOrderError,
        isTimeBeingTyped,
        isTimeOrderReversed,
        liveValue,
        isTimeMode,
        times,
        reportedTimes,
        isSecondsEnabled,
        granularity,
        weekStart,
        dateFormat,
    ]);

    const previewText = useMemo(
        () =>
            showRangePreview && previewRange !== undefined
                ? intl.formatMessage({ id: "filters.staticPeriod.rangePreview" }, { range: previewRange })
                : undefined,
        [showRangePreview, previewRange, intl],
    );

    // Announced from its own region rather than from the preview, which changes on every keystroke and would
    // be read over the characters still being typed. Debouncing holds the announcement until typing stops.
    const [, setPreviewAnnouncement, previewAnnouncement] = useDebouncedState<string | null>(
        null,
        PREVIEW_ANNOUNCEMENT_DELAY,
    );

    useEffect(() => {
        setPreviewAnnouncement(previewText ?? null);
    }, [previewText, setPreviewAnnouncement]);

    return { previewText, previewAnnouncement };
}
