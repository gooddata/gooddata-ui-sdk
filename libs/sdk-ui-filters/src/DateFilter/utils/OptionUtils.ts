// (C) 2019-2026 GoodData Corporation

import {
    type DateFilterGranularity,
    type IAbsoluteDateFilterPreset,
    type IDateFilterOption,
    type IRelativeDateFilterPreset,
    isAbsoluteDateFilterForm,
    isDatePeriodGranularity,
    isRelativeDateFilterPreset,
} from "@gooddata/sdk-model";
import { _isEmpty } from "@gooddata/util";

import { datePeriodGranularityToTab } from "../AbsoluteDateFilterForm/conversions.js";
import {
    type DateFilterOption,
    type DateFilterRelativeOptionGroup,
    type IDateFilterOptionsByType,
    type IUiPeriodPreset,
    isUiAbsoluteGranularityDateFilterForm,
    isUiPeriodPreset,
    isUiRelativeDateFilterForm,
} from "../interfaces/index.js";

/**
 * The preset group a period is listed in, undefined for a period shorter than a day, which is not listed.
 */
export function getPeriodPresetGroup({ period }: IUiPeriodPreset): DateFilterGranularity | undefined {
    const granularity = period?.granularity;
    if (granularity === "GDC.time.date") {
        return granularity;
    }
    return isDatePeriodGranularity(granularity) ? datePeriodGranularityToTab(granularity) : undefined;
}

export function getDateFilterOptionGranularity(
    dateFilterOption: DateFilterOption,
): DateFilterGranularity | undefined {
    if (
        isUiRelativeDateFilterForm(dateFilterOption) ||
        isRelativeDateFilterPreset(dateFilterOption) ||
        isAbsoluteDateFilterForm(dateFilterOption)
    ) {
        return dateFilterOption.granularity;
    }
    if (isUiAbsoluteGranularityDateFilterForm(dateFilterOption)) {
        return datePeriodGranularityToTab(dateFilterOption.granularity);
    }
    if (isUiPeriodPreset(dateFilterOption)) {
        return getPeriodPresetGroup(dateFilterOption);
    }
    return undefined;
}

function isDateFilterOptionVisible(option: IDateFilterOption) {
    return option?.visible;
}

function pickDateFilterOptionIfVisible<T extends IDateFilterOption>(option: T | undefined): T | undefined {
    return option && isDateFilterOptionVisible(option) ? option : undefined;
}

function filterVisibleRelativePresets(
    relativePreset: DateFilterRelativeOptionGroup,
): DateFilterRelativeOptionGroup {
    return (Object.keys(relativePreset) as DateFilterGranularity[]).reduce(
        (
            filtered: { [key in DateFilterGranularity]?: IRelativeDateFilterPreset[] },
            granularity: DateFilterGranularity,
        ) => {
            const presetsOfGranularity: IRelativeDateFilterPreset[] = relativePreset[granularity] ?? [];
            const visiblePresetsOfGranularity = presetsOfGranularity.filter(isDateFilterOptionVisible);

            if (visiblePresetsOfGranularity.length) {
                filtered[granularity] = visiblePresetsOfGranularity;
            }

            return filtered;
        },
        {},
    ) as DateFilterRelativeOptionGroup;
}

export function removeEmptyKeysFromDateFilterOptions({
    absoluteForm,
    absolutePreset,
    allTime,
    emptyValues,
    relativeForm,
    relativePreset,
    periodPreset,
}: IDateFilterOptionsByType): IDateFilterOptionsByType {
    return {
        ...(allTime && { allTime }),
        ...(emptyValues && { emptyValues }),
        ...(absoluteForm && { absoluteForm }),
        ...(!_isEmpty(absolutePreset) && { absolutePreset }),
        ...(relativeForm && { relativeForm }),
        ...(!_isEmpty(relativePreset) && { relativePreset }),
        ...(!_isEmpty(periodPreset) && { periodPreset }),
    };
}

/**
 * Returns dateFilterOptions with only items that have visible set to true.
 *
 * @param dateFilterOptions - options to filter
 * @public
 */
export function filterVisibleDateFilterOptions(
    dateFilterOptions: IDateFilterOptionsByType,
): IDateFilterOptionsByType {
    const allTime = pickDateFilterOptionIfVisible(dateFilterOptions.allTime);

    const emptyValues = pickDateFilterOptionIfVisible(dateFilterOptions.emptyValues);

    const absoluteForm = pickDateFilterOptionIfVisible(dateFilterOptions.absoluteForm);

    const relativeForm = pickDateFilterOptionIfVisible(dateFilterOptions.relativeForm);

    const absolutePreset = dateFilterOptions.absolutePreset?.filter(isDateFilterOptionVisible);

    const relativePreset =
        dateFilterOptions.relativePreset && filterVisibleRelativePresets(dateFilterOptions.relativePreset);

    const periodPreset = dateFilterOptions.periodPreset?.filter(isDateFilterOptionVisible);

    return removeEmptyKeysFromDateFilterOptions({
        allTime,
        emptyValues,
        absoluteForm,
        absolutePreset,
        relativeForm,
        relativePreset,
        periodPreset,
    });
}

function sanitizePreset<T extends IAbsoluteDateFilterPreset | IRelativeDateFilterPreset>(option: T): T {
    if (option.from > option.to) {
        return {
            ...option,
            from: option.to,
            to: option.from,
        };
    }

    return option;
}

function sanitizeRelativePresets(
    relativePreset: DateFilterRelativeOptionGroup,
): DateFilterRelativeOptionGroup {
    return (Object.keys(relativePreset) as DateFilterGranularity[]).reduce(
        (
            filtered: { [key in DateFilterGranularity]?: IRelativeDateFilterPreset[] },
            granularity: DateFilterGranularity,
        ) => {
            const presetsOfGranularity: IRelativeDateFilterPreset[] = relativePreset[granularity] ?? [];
            filtered[granularity] = presetsOfGranularity.map(sanitizePreset);

            return filtered;
        },
        {},
    ) as DateFilterRelativeOptionGroup;
}

/**
 * Returns dateFilterOptions with all the presets sanitized, i.e. having `from <= to`.
 * @param dateFilterOptions - options to sanitize
 */
export function sanitizePresetIntervals(
    dateFilterOptions: IDateFilterOptionsByType,
): IDateFilterOptionsByType {
    const absolutePreset = dateFilterOptions.absolutePreset?.map(sanitizePreset);

    const relativePreset =
        dateFilterOptions.relativePreset && sanitizeRelativePresets(dateFilterOptions.relativePreset);

    return removeEmptyKeysFromDateFilterOptions({
        ...dateFilterOptions,
        absolutePreset,
        relativePreset,
    });
}
