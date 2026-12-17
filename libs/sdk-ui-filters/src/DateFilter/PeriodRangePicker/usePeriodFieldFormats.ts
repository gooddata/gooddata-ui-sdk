// (C) 2026 GoodData Corporation

import { useMemo } from "react";

import { useIntl } from "react-intl";

import { type ILocale } from "@gooddata/sdk-ui";

import { getWeekStartDateFnsLocale } from "../utils/weekStartDateFnsLocale.js";

import { toDisplayDateFormat } from "./displayDateFormat.js";
import { isNonexistentDate } from "./nonexistentDate.js";
import { GRANULARITY_TO_DISPLAY_FORMAT, GRANULARITY_TO_FIELD_FORMATS } from "./periodFieldFormats.js";
import { type WeekStartSetting } from "./periodRangeValue.js";
import { DATE_FNS_PICKER_FORMATS, type PickerLocale, getPickerLocale } from "./pickerLocale.js";
import { type PeriodRangePickerGranularity } from "./types.js";

interface IUsePeriodFieldFormatsParams {
    granularity: PeriodRangePickerGranularity;
    dateFormat: string | undefined;
    weekStart: WeekStartSetting;
}

export interface IPeriodFieldFormats {
    /** The format to type, spelled as the hint shows it. */
    displayFormat: string;
    /** The formats the fields parse with, or undefined when the locale sets them. */
    fieldFormats: string[] | undefined;
    locale: PickerLocale;
    /** Whether a field's text is a date that does not exist; set for Day fields only. */
    checkNonexistentDate: ((text: string) => boolean) | undefined;
}

/**
 * Resolves the formats and the locale the period range picker's fields parse and show their periods with.
 */
export function usePeriodFieldFormats({
    granularity,
    dateFormat,
    weekStart,
}: IUsePeriodFieldFormatsParams): IPeriodFieldFormats {
    const intl = useIntl();

    // When no per-workspace dateFormat is set, fall back to the same format the picker itself uses by
    // default, so the hint text always matches what the picker actually expects. Once time granularity is
    // supported, this fallback will need to switch too. Day shows the account's pattern in its display
    // spelling, the other granularities a fixed one.
    const dayFieldFormat = dateFormat ?? DATE_FNS_PICKER_FORMATS.fieldDateFormat;
    const displayFormat: string =
        granularity === "GDC.time.date"
            ? toDisplayDateFormat(dayFieldFormat)
            : GRANULARITY_TO_DISPLAY_FORMAT[granularity];

    // Day is left to the locale, which already carries the account's own date format.
    const fieldFormats =
        granularity === "GDC.time.date" ? undefined : GRANULARITY_TO_FIELD_FORMATS[granularity];

    // Independent of the `locale` useMemo below - also needed for the nonexistent-date check below.
    const weekStartLocaleKey = useMemo(
        () => getWeekStartDateFnsLocale(intl.locale, weekStart),
        [intl.locale, weekStart],
    );

    // Day fields only, as they hold calendar dates; same format and locale the field parses with.
    const checkNonexistentDate = useMemo(
        () =>
            granularity === "GDC.time.date"
                ? (text: string) => isNonexistentDate(text, dayFieldFormat, weekStartLocaleKey)
                : undefined,
        [granularity, dayFieldFormat, weekStartLocaleKey],
    );

    // weekStart and dateFormat are workspace settings independent of display language, so Week/Day override the
    // locale's own defaults for them (see weekStartDateFnsLocale.ts); Month/Quarter/Year need no override.
    const locale = useMemo((): PickerLocale => {
        const baseLocale = getPickerLocale(intl.locale as ILocale);
        if (granularity !== "GDC.time.date" && granularity !== "GDC.time.week") {
            return baseLocale;
        }
        return dateFormat && granularity === "GDC.time.date"
            ? { ...baseLocale, locale: weekStartLocaleKey, fieldDateFormat: dateFormat }
            : { ...baseLocale, locale: weekStartLocaleKey };
    }, [intl.locale, granularity, weekStartLocaleKey, dateFormat]);

    return { displayFormat, fieldFormats, locale, checkNonexistentDate };
}
