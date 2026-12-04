// (C) 2022-2026 GoodData Corporation

import { useEffect, useMemo } from "react";

import {
    type DateFilterGranularity,
    type IRelativeDateFilterPreset,
    areObjRefsEqual,
    isDateFilterGranularity,
} from "@gooddata/sdk-model";
import {
    type DateFilterOption,
    type DateFilterRelativeOptionGroup,
    type IAbsoluteGranularityToDaysOptions,
    ensureCompatibleAbsoluteGranularity,
    isUiAbsoluteGranularityDateFilterForm,
    isUiRelativeDateFilterForm,
} from "@gooddata/sdk-ui-filters";
import { _omit } from "@gooddata/util";

import { type IDecoratedDateDataset } from "../../../../models/decorated_date_dataset.js";
import { periodGranularityToGranularity } from "../../../../models/granularity.js";
import { type IDateDatasetRefWithGranularities } from "../../../../typings/datasets.js";
import { type IDateFilterOption } from "../dateFilterOptionFactory.js";
import { ALL_TIME_FILTER_OPTION, RELATIVE_PERIOD_FILTER_OPTION } from "../defaultFilterOptions.js";

/**
 * Hook returns memoized DateFilterRelativeOptionGroup created by filtering out unsupported granularities from the provided `allRelativeDateFilterPresets`.
 * The granularities are taken from `dateDatasetRefsWithGranularities` based on the currently selected date dataset.
 *
 * Hook also returns a list of chronological granularities supported by the currently selected date dataset.
 *
 * @param allRelativeDateFilterPresets -
 * @param selectedDateDataset -
 * @param dateDatasetRefsWithGranularities -
 * @param isSecondsGranularityEnabled - whether the seconds granularity is supported
 */
export const useSupportedDateFilterPresets = (
    allRelativeDateFilterPresets: DateFilterRelativeOptionGroup,
    selectedDateDataset: IDecoratedDateDataset,
    dateDatasetRefsWithGranularities: IDateDatasetRefWithGranularities[],
    isSecondsGranularityEnabled: boolean,
) => {
    return useMemo((): {
        supportedDateFilterPresets: DateFilterRelativeOptionGroup;
        supportedChronologicalGranularities: DateFilterGranularity[];
    } => {
        const currentDatasetGranularities =
            dateDatasetRefsWithGranularities.find(({ ref }) => areObjRefsEqual(ref, selectedDateDataset?.ref))
                ?.attributes || [];

        // When the enableSecondGranularities flag is off, second precision must not surface anywhere in the
        // UI even if the dataset still exposes GDC.time.second — mirroring the absolute-range gate and the
        // Dashboard app. Treat it as unsupported so it is dropped from both the presets and the granularities.
        const flagGatedGranularities = isSecondsGranularityEnabled ? [] : ["GDC.time.second"];

        const missingGranularities = Object.keys(allRelativeDateFilterPresets)
            .filter(
                (granularity) =>
                    !currentDatasetGranularities.some(
                        (attributeGranularity) => attributeGranularity.dateType === granularity,
                    ),
            )
            .concat(flagGatedGranularities);
        const supportedChronologicalGranularities = currentDatasetGranularities
            .map((attributeGranularity) => attributeGranularity.dateType)
            .filter(isDateFilterGranularity) // choose only chronological granularities compatible with SDK
            .filter((granularity) => !missingGranularities.includes(granularity));

        return {
            supportedDateFilterPresets: _omit(allRelativeDateFilterPresets, missingGranularities),
            supportedChronologicalGranularities,
        };
    }, [
        selectedDateDataset,
        dateDatasetRefsWithGranularities,
        allRelativeDateFilterPresets,
        isSecondsGranularityEnabled,
    ]);
};

const defaultPreset: IDateFilterOption = {
    filterOption: ALL_TIME_FILTER_OPTION,
    excludeCurrentPeriod: false,
};

const isSupportedPresetSelected = (
    filter: DateFilterOption,
    dateFilterPresets: DateFilterRelativeOptionGroup,
) => {
    const flatPresets: IRelativeDateFilterPreset[] = Object.values(dateFilterPresets).flat();
    const isSupportedPresetSelected = flatPresets.some(
        (preset) => preset.localIdentifier === filter.localIdentifier,
    );
    return isSupportedPresetSelected || filter.type !== "relativePreset";
};

/**
 * Hook calls `resetCallback` function with default preset object when provided `selectedFilter` is relative
 *  preset, but it is not amongst the `supportedDateFilterPresets`.
 *
 * @param selectedFilter -
 * @param supportedDateFilterPresets -
 * @param resetCallback -
 */
export const useResetPresetWhenUnsupportedOneIsSelected = (
    selectedFilter: DateFilterOption,
    supportedDateFilterPresets: DateFilterRelativeOptionGroup,
    resetCallback: (filter: IDateFilterOption) => void,
) => {
    useEffect(() => {
        if (!isSupportedPresetSelected(selectedFilter, supportedDateFilterPresets)) {
            resetCallback(defaultPreset);
        }
    }, [selectedFilter, supportedDateFilterPresets, resetCallback]);
};

const defaultRelativeRange: IDateFilterOption = {
    filterOption: RELATIVE_PERIOD_FILTER_OPTION,
    excludeCurrentPeriod: false,
};

const isSupportedRelativeRangeSelected = (
    filter: DateFilterOption,
    supportedChronologicalGranularities: DateFilterGranularity[],
) => !isUiRelativeDateFilterForm(filter) || supportedChronologicalGranularities.includes(filter.granularity);

/**
 * Hook calls `resetCallback` function with default relative period option when provided `selectedFilter`
 *  is relative period option, but its granularity is not amongst `supportedChronologicalGranularities`.
 *
 * @param selectedFilter -
 * @param supportedChronologicalGranularities -
 * @param resetCallback -
 */
export const useResetRelativeRangeWhenUnsupportedOneIsSelected = (
    selectedFilter: DateFilterOption,
    supportedChronologicalGranularities: DateFilterGranularity[],
    resetCallback: (filter: IDateFilterOption) => void,
) => {
    useEffect(() => {
        if (!isSupportedRelativeRangeSelected(selectedFilter, supportedChronologicalGranularities)) {
            resetCallback(defaultRelativeRange);
        }
    }, [selectedFilter, supportedChronologicalGranularities, resetCallback]);
};

/**
 * Hook calls `resetCallback` with All time when `filter` keeps a period, or a range of whole weeks, months,
 *  quarters or years, whose granularity the selected date dataset does not have, as moving the date item in
 *  the buckets to such a dataset does. A period without a known
 *  granularity (the catalog does not have it) follows the dataset, and so does any period while the dataset's
 *  granularities are not known.
 *
 * @param filter -
 * @param selectedDateDataset -
 * @param dateDatasetRefsWithGranularities -
 * @param resetCallback -
 */
export const useResetPeriodWhenUnsupportedByDateDataset = (
    filter: IDateFilterOption,
    selectedDateDataset: IDecoratedDateDataset,
    dateDatasetRefsWithGranularities: IDateDatasetRefWithGranularities[],
    resetCallback: (filter: IDateFilterOption) => void,
) => {
    const { filterOption } = filter;
    const granularity =
        filter.period?.config.granularity ??
        (isUiAbsoluteGranularityDateFilterForm(filterOption)
            ? periodGranularityToGranularity(filterOption.granularity)
            : undefined);
    useEffect(() => {
        const datasetGranularities = dateDatasetRefsWithGranularities.find(({ ref }) =>
            areObjRefsEqual(ref, selectedDateDataset?.ref),
        )?.attributes;
        if (
            granularity &&
            datasetGranularities &&
            !datasetGranularities.some((attribute) => attribute.dateType === granularity)
        ) {
            resetCallback(defaultPreset);
        }
    }, [granularity, selectedDateDataset, dateDatasetRefsWithGranularities, resetCallback]);
};

/**
 * Hook calls `resetCallback` with the days that stored whole weeks cover while the week tab is hidden.
 *
 * @param filter -
 * @param absoluteGranularities - the granularity tabs of the static period
 * @param daysOptions - the week start and time of day the days are stored with
 * @param resetCallback -
 */
export const useShowHiddenWeeksAsDays = (
    filter: IDateFilterOption,
    absoluteGranularities: DateFilterGranularity[],
    daysOptions: IAbsoluteGranularityToDaysOptions,
    resetCallback: (filter: IDateFilterOption) => void,
) => {
    const { weekStart, isTimeForAbsoluteRangeEnabled, isSecondsForAbsoluteRangeEnabled } = daysOptions;
    useEffect(() => {
        const { filterOption } = filter;
        if (!isUiAbsoluteGranularityDateFilterForm(filterOption)) {
            return;
        }
        const days = ensureCompatibleAbsoluteGranularity(filterOption, absoluteGranularities, {
            weekStart,
            isTimeForAbsoluteRangeEnabled,
            isSecondsForAbsoluteRangeEnabled,
        });
        if (days !== filterOption) {
            resetCallback({ ...filter, filterOption: days });
        }
    }, [
        filter,
        absoluteGranularities,
        weekStart,
        isTimeForAbsoluteRangeEnabled,
        isSecondsForAbsoluteRangeEnabled,
        resetCallback,
    ]);
};
