// (C) 2022-2026 GoodData Corporation

import {
    type DateFilterGranularity,
    type IDateRangeParameterPeriod,
    isAbsoluteDateFilterForm,
    isAllTimeDateFilterOption,
    isRelativeDateFilterPreset,
} from "@gooddata/sdk-model";
import { type OverTimeComparisonType, OverTimeComparisonTypes } from "@gooddata/sdk-ui";
import {
    type DateFilterOption,
    type IUiAbsoluteDateFilterForm,
    type IUiAbsoluteGranularityDateFilterForm,
    type IUiPeriodPreset,
    type IUiRelativeDateFilterForm,
    isUiAbsoluteGranularityDateFilterForm,
    isUiRelativeDateFilterForm,
} from "@gooddata/sdk-ui-filters";

import { ALL_TIME } from "../../../constants/presets.js";
import { periodGranularityToGranularity } from "../../../models/granularity.js";
import { type UncomparablePeriod, getUncomparablePeriod } from "../../../models/period.js";
import {
    type IAbsoluteGranularityDateFilterConfig,
    type IDateFilterConfig,
    type IParameterizedDateFilterConfig,
    isAbsoluteGranularityDateFilterConfig,
} from "../../../store/filter_bar/filter_bar_types.js";

import { ALL_TIME_FILTER_OPTION } from "./defaultFilterOptions.js";
import { findRelativePresetByValue } from "./presets.js";

export interface IDateFilterOption {
    filterOption: DateFilterOption;
    excludeCurrentPeriod: boolean;
    isTimeForAbsoluteRangeEnabled?: boolean;
    /**
     * The period (a DATE_RANGE parameter) the filter references. `filterOption` is then All time, which no
     * other option is; picking another option drops the period.
     */
    period?: IDateFilterOptionPeriod;
}

export interface IDateFilterOptionPeriod {
    config: IParameterizedDateFilterConfig;
    /** the period's title, or its id when the catalog does not have the period */
    title: string;
    /** the period's range, none when the catalog does not have the period */
    range?: IDateRangeParameterPeriod;
}

/** The option is All time, not a period, which is All time underneath. */
export const isAllTimeOption = ({ filterOption, period }: IDateFilterOption): boolean =>
    !period && isAllTimeDateFilterOption(filterOption);

/**
 * The option's filter always stores its empty date values mode itself: a filter with a period and a filter
 * on whole periods of a granularity are new and have no legacy shape of the mode. Such a filter keeps
 * "include" with the `enableImprovedMetricDateFilter` setting on or off.
 */
export const isOptionStoringEmptyValuesMode = ({ filterOption, period }: IDateFilterOption): boolean =>
    !!period || isUiAbsoluteGranularityDateFilterForm(filterOption);

/**
 * The option of a filter with a period. The option picked from the list of periods and the option of the stored
 * filter are equal when they have the same period, so both take the title and the range from the catalog.
 */
export const buildPeriodDateFilterOption = (
    config: IParameterizedDateFilterConfig,
    title: string,
    range: IDateRangeParameterPeriod | undefined,
): IDateFilterOption => ({
    filterOption: ALL_TIME_FILTER_OPTION,
    excludeCurrentPeriod: false,
    period: { config, title, ...(range ? { range } : {}) },
});

/** The option of a period picked from the list of periods, in the filter with the given local identifier. */
export const buildPeriodDateFilterOptionFromPreset = (
    { parameter, period, name }: IUiPeriodPreset,
    localIdentifier?: string,
): IDateFilterOption =>
    buildPeriodDateFilterOption(
        {
            type: "parameterized",
            parameterRef: parameter,
            ...(period ? { granularity: periodGranularityToGranularity(period.granularity) } : {}),
            ...(localIdentifier ? { localIdentifier } : {}),
        },
        name,
        period,
    );

/** Why a comparison over time does not work with a date filter; All time has no previous period to compare to. */
export type UncomparableDateFilter = "allTime" | UncomparablePeriod;

/** Why each comparison over time does not work with a date filter, undefined for a comparison that works. */
export type UncomparableDateFilters = Partial<Record<OverTimeComparisonType, UncomparableDateFilter>>;

/** Why the comparison does not work with the option, or undefined when it works. */
export const getUncomparableDateFilter = (
    option: IDateFilterOption,
    comparisonType: OverTimeComparisonType,
): UncomparableDateFilter | undefined => {
    if (comparisonType === OverTimeComparisonTypes.NOTHING) {
        return undefined;
    }
    if (option.period) {
        return getUncomparablePeriod(option.period.range, comparisonType);
    }
    return isAllTimeOption(option) ? "allTime" : undefined;
};

/** Why each comparison over time does not work with the option. */
export const getUncomparableDateFilters = (option: IDateFilterOption): UncomparableDateFilters => ({
    [OverTimeComparisonTypes.PREVIOUS_PERIOD]: getUncomparableDateFilter(
        option,
        OverTimeComparisonTypes.PREVIOUS_PERIOD,
    ),
    [OverTimeComparisonTypes.SAME_PERIOD_PREVIOUS_YEAR]: getUncomparableDateFilter(
        option,
        OverTimeComparisonTypes.SAME_PERIOD_PREVIOUS_YEAR,
    ),
});

const virtualPresetBase = {
    name: "",
    visible: true,
};

const buildAllTimeOption = (): IDateFilterOption => {
    return {
        filterOption: ALL_TIME_FILTER_OPTION,
        excludeCurrentPeriod: false,
    };
};

const isRelativeFilter = (dateFilterValue: IDateFilterConfig) =>
    dateFilterValue.type === "relative" ||
    (typeof dateFilterValue.interval[0] === "number" && typeof dateFilterValue.interval[1] === "number");

// whole periods are a second shape of the static period, so their option has the static period's identifier
const buildAbsoluteGranularityOption = ({
    granularity,
    from,
    to,
}: IAbsoluteGranularityDateFilterConfig): IDateFilterOption => {
    const filterOption: IUiAbsoluteGranularityDateFilterForm = {
        ...virtualPresetBase,
        localIdentifier: "ABSOLUTE_FORM",
        type: "absoluteGranularityForm",
        granularity,
        ...(from === undefined ? {} : { from }),
        ...(to === undefined ? {} : { to }),
    };
    return { filterOption, excludeCurrentPeriod: false };
};

const reconstructFormForStoredFilter = (
    dateFilterValue: IDateFilterConfig,
): IDateFilterOption | undefined => {
    if (dateFilterValue.type === "absolute") {
        const filterOption: IUiAbsoluteDateFilterForm = {
            ...virtualPresetBase,
            localIdentifier: "ABSOLUTE_FORM",
            from: dateFilterValue.interval[0] as string,
            to: dateFilterValue.interval[1] as string,
            type: "absoluteForm",
        };

        return {
            filterOption,
            excludeCurrentPeriod: false,
        };
    }
    if (isRelativeFilter(dateFilterValue)) {
        const filterOption: IUiRelativeDateFilterForm = {
            ...virtualPresetBase,
            localIdentifier: "RELATIVE_FORM",
            from: dateFilterValue.interval[0] as number,
            to: dateFilterValue.interval[1] as number,
            granularity: dateFilterValue.granularity as DateFilterGranularity,
            type: "relativeForm",
        };
        return { filterOption, excludeCurrentPeriod: false };
    }
    // Return undefined to maintain original functionality
    return undefined;
};

/**
 * Tries to match a preset or a form with the provided value. Prioritizes preset over form.
 * @param dateFilterValue - Value to match against.
 */
export const matchDateFilterValueToDateFilterOption = (
    dateFilterValue: IDateFilterConfig | IAbsoluteGranularityDateFilterConfig,
): IDateFilterOption | undefined => {
    if (isAbsoluteGranularityDateFilterConfig(dateFilterValue)) {
        return buildAbsoluteGranularityOption(dateFilterValue);
    }
    // no value means All Time, create virtual preset for it
    if (!dateFilterValue || dateFilterValue.name === ALL_TIME) {
        return buildAllTimeOption();
    }
    // try matching the filter as is against presets
    const matchingFilter = findRelativePresetByValue(dateFilterValue);
    if (matchingFilter) {
        return { filterOption: matchingFilter, excludeCurrentPeriod: false };
    }
    // try matching the filter with excludeCurrentPeriod === true against presets
    if (isRelativeFilter(dateFilterValue) && dateFilterValue.interval[1] === -1) {
        const filterToMatch: IDateFilterConfig = {
            ...dateFilterValue,
            // interval is always number at this step, move "from" by 1 and set "to" from -1 to 0
            //  to include "this" period and replicate how the preset would look without excluded period
            interval: [(dateFilterValue.interval[0] as number) + 1, 0],
        };
        const matchingFilter = findRelativePresetByValue(filterToMatch);
        if (matchingFilter) {
            return { filterOption: matchingFilter, excludeCurrentPeriod: true };
        }
    }
    // the stored filter must be a form with custom values (absolute or relative)
    return reconstructFormForStoredFilter(dateFilterValue);
};

/**
 * Whole periods picked for a filter that is stored with whole periods are still that stored filter, so they
 * keep its local identifier. The picker's option has no place for it.
 *
 * @param picked - the config or metric interval built from the picked option
 * @param stored - the config or metric interval the filter had before
 */
export const withStoredLocalIdentifier = <T>(picked: T, stored: unknown): T =>
    isAbsoluteGranularityDateFilterConfig(picked) &&
    isAbsoluteGranularityDateFilterConfig(stored) &&
    stored.localIdentifier
        ? { ...picked, localIdentifier: stored.localIdentifier }
        : picked;

export const buildDateFilterValueFromDateFilterOption = (
    option: DateFilterOption,
): IDateFilterConfig | IAbsoluteGranularityDateFilterConfig | undefined => {
    if (isUiAbsoluteGranularityDateFilterForm(option)) {
        const { granularity, from, to } = option;
        return {
            type: "absoluteGranularity",
            granularity,
            ...(from === undefined ? {} : { from }),
            ...(to === undefined ? {} : { to }),
        };
    }
    if (isAllTimeDateFilterOption(option)) {
        return {
            name: ALL_TIME,
            interval: undefined,
            granularity: undefined,
        };
    }
    if (isAbsoluteDateFilterForm(option)) {
        return {
            type: "absolute",
            granularity: "GDC.time.date",
            interval: [option.from, option.to],
        };
    }
    if (isUiRelativeDateFilterForm(option) || isRelativeDateFilterPreset(option)) {
        return {
            type: "relative",
            granularity: option.granularity,
            interval: [option.from, option.to],
            name: option.name || option.localIdentifier,
            ...(option.boundedFilter ? { boundedFilter: option.boundedFilter } : {}),
        };
    }
    // Return undefined to maintain original functionality
    return undefined;
};
