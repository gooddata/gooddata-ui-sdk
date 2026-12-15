// (C) 2007-2026 GoodData Corporation

import {
    type DateFilterGranularity,
    type DatePeriodGranularity,
    type DateString,
    type EmptyValues,
    type WeekStart,
} from "@gooddata/sdk-model";

import {
    DAY_END_TIME,
    DAY_END_TIME_WITH_SECONDS,
    DAY_START_TIME,
    DAY_START_TIME_WITH_SECONDS,
    platformDateFormat,
    platformDateTimeFormat,
    platformDateTimeFormatWithSeconds,
} from "../constants/Platform.js";
import { type IDateRange } from "../DateRangePicker/types.js";
import {
    type DateFilterOption,
    type IUiAbsoluteDateFilterForm,
    type IUiAbsoluteGranularityDateFilterForm,
    isUiAbsoluteGranularityDateFilterForm,
} from "../interfaces/index.js";
import { type IPeriodRange } from "../PeriodRangePicker/types.js";
import {
    convertDateToPlatformDateString,
    convertPlatformDateStringToDate,
    hasPlatformTime,
    normalizePlatformTime,
    splitPlatformDateTime,
} from "../utils/DateConversions.js";
import { periodLiteralToFirstDay, periodLiteralToLastDay } from "../utils/periodLiterals.js";

export const dateRangeToDateFilterValue = (
    range: IDateRange,
    localIdentifier: string,
    isTimeForAbsoluteRangeEnabled: boolean,
    emptyValueHandling?: EmptyValues,
    isSecondsForAbsoluteRangeEnabled = false,
): IUiAbsoluteDateFilterForm => {
    const timeFormat = isSecondsForAbsoluteRangeEnabled
        ? platformDateTimeFormatWithSeconds
        : platformDateTimeFormat;
    const parsingFormat = isTimeForAbsoluteRangeEnabled ? timeFormat : platformDateFormat;

    return {
        from: convertDateToPlatformDateString(range.from, parsingFormat) ?? undefined,
        to: convertDateToPlatformDateString(range.to, parsingFormat) ?? undefined,
        localIdentifier,
        type: "absoluteForm",
        name: "",
        visible: true,
        ...(emptyValueHandling ? { emptyValueHandling } : {}),
    };
};

export const dateFilterValueToDateRange = (
    value: IUiAbsoluteDateFilterForm,
    isTimeForAbsoluteRangeEnabled = false,
    isSecondsForAbsoluteRangeEnabled = false,
): IDateRange => {
    const isFromTimeDefined = hasPlatformTime(value.from);
    const isToTimeDefined = hasPlatformTime(value.to);

    const from = value ? (convertPlatformDateStringToDate(value.from) ?? undefined) : undefined;
    const to = value ? (convertPlatformDateStringToDate(value.to) ?? undefined) : undefined;

    if (from && !isFromTimeDefined && isTimeForAbsoluteRangeEnabled) {
        from.setHours(0);
        from.setMinutes(0);
        from.setSeconds(0);
    }

    if (to && !isToTimeDefined && isTimeForAbsoluteRangeEnabled) {
        to.setHours(23);
        to.setMinutes(59);
        to.setSeconds(isSecondsForAbsoluteRangeEnabled ? 59 : 0);
    }
    return { from, to };
};

/**
 * An option of the absolute form: days, or whole periods of a granularity.
 *
 * @internal
 */
export type AbsoluteFormOption = IUiAbsoluteDateFilterForm | IUiAbsoluteGranularityDateFilterForm;

/**
 * The granularity tab of a period granularity. The configuration lists the week as the US week.
 */
export const datePeriodGranularityToTab = (granularity: DatePeriodGranularity): DateFilterGranularity =>
    granularity === "GDC.time.week" ? "GDC.time.week_us" : granularity;

/**
 * The period granularity of a granularity tab, undefined for the day and any other tab.
 */
export const tabToDatePeriodGranularity = (tab: DateFilterGranularity): DatePeriodGranularity | undefined => {
    switch (tab) {
        case "GDC.time.week_us":
            return "GDC.time.week";
        case "GDC.time.month":
        case "GDC.time.quarter":
        case "GDC.time.year":
            return tab;
        default:
            return undefined;
    }
};

/**
 * The granularity tab of an absolute form option. Days are on the day tab.
 */
export const getAbsoluteFormTab = (option: AbsoluteFormOption): DateFilterGranularity =>
    isUiAbsoluteGranularityDateFilterForm(option)
        ? datePeriodGranularityToTab(option.granularity)
        : "GDC.time.date";

/**
 * The empty option of the tab: days for the day tab, whole periods for the others. The identity and the
 * handling of empty values are kept.
 */
export const switchAbsoluteFormTab = (
    option: AbsoluteFormOption,
    tab: DateFilterGranularity,
): AbsoluteFormOption => {
    const { localIdentifier, name, visible, emptyValueHandling } = option;
    const common = { localIdentifier, name, visible, ...(emptyValueHandling ? { emptyValueHandling } : {}) };
    const granularity = tabToDatePeriodGranularity(tab);

    return granularity
        ? { ...common, type: "absoluteGranularityForm", granularity }
        : { ...common, type: "absoluteForm" };
};

/**
 * The option an absolute form opens with when no static range is selected.
 * With the granularity tabs shown, the day tab starts empty like the other tabs.
 */
export const getInitialAbsoluteFormOption = ({
    absoluteForm,
    granularityTabsShown,
}: {
    absoluteForm: IUiAbsoluteDateFilterForm;
    granularityTabsShown: boolean;
}): AbsoluteFormOption =>
    granularityTabsShown ? switchAbsoluteFormTab(absoluteForm, "GDC.time.date") : absoluteForm;

/**
 * Whether the option holds whole weeks while the week tab is not offered.
 */
export const isHiddenWeekOption = (
    option: DateFilterOption | undefined,
    availableGranularities: DateFilterGranularity[],
): option is IUiAbsoluteGranularityDateFilterForm =>
    isUiAbsoluteGranularityDateFilterForm(option) &&
    option.granularity === "GDC.time.week" &&
    availableGranularities.includes("GDC.time.date") &&
    !availableGranularities.includes("GDC.time.week_us");

/**
 * How whole periods turn into days.
 *
 * @internal
 */
export interface IAbsoluteGranularityToDaysOptions {
    /** Which day a week starts on, Sunday by default. */
    weekStart?: WeekStart;
    /** Whether the days carry the start and end time of day, as days picked in the form do. */
    isTimeForAbsoluteRangeEnabled?: boolean;
    /** Whether those times carry seconds. */
    isSecondsForAbsoluteRangeEnabled?: boolean;
}

/**
 * The days covered by whole periods: from the first day of the first period to the last day of the last one,
 * stored as days picked in the form are. The identity and the handling of empty values are kept.
 */
export const absoluteGranularityFormToDays = (
    option: IUiAbsoluteGranularityDateFilterForm,
    {
        weekStart = "Sunday",
        isTimeForAbsoluteRangeEnabled = false,
        isSecondsForAbsoluteRangeEnabled = false,
    }: IAbsoluteGranularityToDaysOptions = {},
): IUiAbsoluteDateFilterForm => {
    const { localIdentifier, name, visible, emptyValueHandling, granularity } = option;
    return {
        ...periodRangeToDateFilterValue({
            range: {
                from: periodLiteralToFirstDay(granularity, option.from, weekStart),
                to: periodLiteralToLastDay(granularity, option.to, weekStart),
            },
            localIdentifier,
            isTimeForAbsoluteRangeEnabled,
            emptyValueHandling,
            isSecondsForAbsoluteRangeEnabled,
        }),
        name,
        visible,
    };
};

/**
 * The option of whole periods selected in a period picker.
 */
export const periodRangeToAbsoluteGranularityForm = (
    { from, to }: IPeriodRange,
    granularity: DatePeriodGranularity,
    localIdentifier: string,
    emptyValueHandling?: EmptyValues,
): IUiAbsoluteGranularityDateFilterForm => ({
    type: "absoluteGranularityForm",
    localIdentifier,
    name: "",
    visible: true,
    granularity,
    from,
    to,
    ...(emptyValueHandling ? { emptyValueHandling } : {}),
});

/**
 * The range of the period picker. With `withTime`, days keep their time; a day without one gets the picker's
 * start or end of the day.
 */
export const dateFilterValueToPeriodRange = (
    value: AbsoluteFormOption,
    withTime?: { isSecondsEnabled: boolean },
): IPeriodRange => {
    if (isUiAbsoluteGranularityDateFilterForm(value)) {
        return { from: value.from, to: value.to };
    }

    // The day is read as before (it accepts "2026-3-8" too). The time stays a string, so a time missing in the
    // browser's timezone (a DST gap) is not shifted.
    const toPeriodEdge = (edge: DateString | undefined): DateString | undefined => {
        if (!edge) {
            return undefined;
        }
        const { date, time } = splitPlatformDateTime(edge);
        const day = convertDateToPlatformDateString(
            convertPlatformDateStringToDate(date),
            platformDateFormat,
        );
        if (!day) {
            return undefined;
        }
        const periodTime = withTime ? normalizePlatformTime(time, withTime.isSecondsEnabled) : undefined;
        return periodTime ? `${day} ${periodTime}` : day;
    };

    return { from: toPeriodEdge(value.from), to: toPeriodEdge(value.to) };
};

/**
 * @internal
 */
export interface IPeriodRangeToDateFilterValueOptions {
    range: IPeriodRange;
    localIdentifier: string;
    isTimeForAbsoluteRangeEnabled: boolean;
    emptyValueHandling?: EmptyValues;
    isSecondsForAbsoluteRangeEnabled?: boolean;
}

/**
 * Converts days selected in the period picker into an absolute date filter value, extending them to the
 * start/end of day when time-of-day is enabled and they carry no time of their own.
 */
export const periodRangeToDateFilterValue = ({
    range,
    localIdentifier,
    isTimeForAbsoluteRangeEnabled,
    emptyValueHandling,
    isSecondsForAbsoluteRangeEnabled = false,
}: IPeriodRangeToDateFilterValueOptions): IUiAbsoluteDateFilterForm => {
    // Days that already carry a time keep it.
    const withDayBoundaryTime = (date: DateString | undefined, time: string): DateString | undefined =>
        isTimeForAbsoluteRangeEnabled && date && !hasPlatformTime(date) ? `${date} ${time}` : date;

    return {
        from: withDayBoundaryTime(
            range.from,
            isSecondsForAbsoluteRangeEnabled ? DAY_START_TIME_WITH_SECONDS : DAY_START_TIME,
        ),
        to: withDayBoundaryTime(
            range.to,
            isSecondsForAbsoluteRangeEnabled ? DAY_END_TIME_WITH_SECONDS : DAY_END_TIME,
        ),
        localIdentifier,
        type: "absoluteForm",
        name: "",
        visible: true,
        ...(emptyValueHandling ? { emptyValueHandling } : {}),
    };
};
