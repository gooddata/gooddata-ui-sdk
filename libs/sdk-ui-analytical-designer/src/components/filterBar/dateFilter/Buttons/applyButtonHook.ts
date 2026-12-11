// (C) 2022-2026 GoodData Corporation

import moment from "moment";
import { type MessageDescriptor, defineMessages, useIntl } from "react-intl";

import { areObjRefsEqual, isAbsoluteDateFilterForm } from "@gooddata/sdk-model";
import { type OverTimeComparisonType, OverTimeComparisonTypes } from "@gooddata/sdk-ui";
import {
    DateFilterHelpers,
    type DateFilterOption,
    isAbsoluteDateFilterOption,
    isRelativeDateFilterOption,
    isUiAbsoluteGranularityDateFilterForm,
} from "@gooddata/sdk-ui-filters";
import { _isEmpty, _isEqual } from "@gooddata/util";

import { type IDecoratedDateDataset } from "../../../../models/decorated_date_dataset.js";
import {
    type EmptyDateValuesFilterMode,
    type IAttributeFilter,
} from "../../../../store/filter_bar/filter_bar_types.js";
import {
    type IDateFilterOption,
    type UncomparableDateFilter,
    getUncomparableDateFilter,
    isAllTimeOption,
} from "../dateFilterOptionFactory.js";

const APPLY_TOOLTIPS = defineMessages({
    previousPeriodAllTime: { id: "filter.compare.previous_period.all_time_not_supported" },
    samePeriodPreviousYearAllTime: { id: "filter.compare.same_period_previous_year.all_time_not_supported" },
    previousPeriodUnavailablePeriod: {
        id: "filter.compare.previous_period.unavailable_date_range_parameter_not_supported",
    },
    samePeriodPreviousYearUnavailablePeriod: {
        id: "filter.compare.same_period_previous_year.unavailable_date_range_parameter_not_supported",
    },
    previousPeriodOpenEndedPeriod: {
        id: "filter.compare.previous_period.open_ended_date_range_parameter_not_supported",
    },
});

/** What Apply tells when the selected date filter cannot have the selected comparison. */
const getUncomparableDateFilterApplyTooltip = (
    uncomparableDateFilter: UncomparableDateFilter,
    selectedTimeComparisonType: OverTimeComparisonType,
): MessageDescriptor => {
    const isPreviousPeriod = selectedTimeComparisonType === OverTimeComparisonTypes.PREVIOUS_PERIOD;
    switch (uncomparableDateFilter) {
        case "allTime":
            return isPreviousPeriod
                ? APPLY_TOOLTIPS.previousPeriodAllTime
                : APPLY_TOOLTIPS.samePeriodPreviousYearAllTime;
        case "unavailablePeriod":
            return isPreviousPeriod
                ? APPLY_TOOLTIPS.previousPeriodUnavailablePeriod
                : APPLY_TOOLTIPS.samePeriodPreviousYearUnavailablePeriod;
        case "openEndedPeriod":
            return APPLY_TOOLTIPS.previousPeriodOpenEndedPeriod;
    }
};

const areSameMeasuresSelected = (
    selectedComparisonMeasures: string[],
    originalComparisonMeasures: string[],
) => _isEqual(selectedComparisonMeasures.slice().sort(), originalComparisonMeasures.slice().sort());

/**
 * Include with a period works only as the date filter's own empty values handling; the legacy
 * representation supports it with All time alone.
 */
const isEmptyValuesIncludeInvalid = (
    option: IDateFilterOption,
    mode: EmptyDateValuesFilterMode | undefined,
    isIncludeWithPeriodAllowed: boolean,
) => mode === "include" && !isIncludeWithPeriodAllowed && !isAllTimeOption(option);

const isEndTimeAfterOrAtStartTime = (start: string, end: string) => moment(start) <= moment(end);

// Days use the shared validation, so AD and KD agree; a preset needs its ends in order.
const isValidAbsoluteDateRange = (selectedFilter: DateFilterOption) => {
    if (isAbsoluteDateFilterForm(selectedFilter)) {
        return _isEmpty(DateFilterHelpers.validateFilterOption(selectedFilter));
    }
    return (
        !isAbsoluteDateFilterOption(selectedFilter) ||
        (selectedFilter.from !== undefined &&
            selectedFilter.to !== undefined &&
            isEndTimeAfterOrAtStartTime(selectedFilter.from, selectedFilter.to))
    );
};

/**
 * Whole weeks, months, quarters or years need both ends, in the right order, as the shared date filter
 * requires of them. That holds also for the range the filter was stored with: a stored range open at one end
 * has to be completed before any other change to the filter can be applied. Any other option passes.
 *
 * @param selectedFilter - the option picked in the open picker
 */
export const isApplicableAbsoluteGranularityRange = (selectedFilter: DateFilterOption) =>
    !isUiAbsoluteGranularityDateFilterForm(selectedFilter) ||
    _isEmpty(DateFilterHelpers.validateFilterOption(selectedFilter));

const isValidFloatingDateRange = (selectedFilter: DateFilterOption) =>
    !isRelativeDateFilterOption(selectedFilter) ||
    (selectedFilter.from !== undefined && selectedFilter.to !== undefined);

/**
 * The mode as it is saved: include on All time is the default and is not stored, so it equals no mode.
 * Any other mode is stored as chosen, so choosing it is a change even when it matches the backend default.
 */
const getStoredEmptyDateValuesFilterMode = (
    mode: EmptyDateValuesFilterMode | undefined,
    option: IDateFilterOption,
): EmptyDateValuesFilterMode | undefined =>
    mode === "include" && isAllTimeOption(option) ? undefined : mode;

const isDialogStateChanged = (
    selectedFilter: IDateFilterOption,
    originalFilter: IDateFilterOption,
    selectedDateDataset: IDecoratedDateDataset,
    originalDateDataset: IDecoratedDateDataset,
    selectedTimeComparisonType: OverTimeComparisonType,
    originalTimeComparisonType: OverTimeComparisonType,
    selectedComparisonMeasures: string[],
    originalComparisonMeasures: string[],
    additionalDateFilters: IAttributeFilter[],
    originalAdditionalDateFilters: IAttributeFilter[],
    selectedEmptyDateValuesFilterMode: EmptyDateValuesFilterMode | undefined,
    originalEmptyDateValuesFilterMode: EmptyDateValuesFilterMode | undefined,
) => {
    const isFilterSame = _isEqual(selectedFilter, originalFilter);
    const isComparisonTypeSame = selectedTimeComparisonType === originalTimeComparisonType;
    // originalDateDataset is undefined when component is removed from filter bar (when dragged to trash)
    const isSameDateDataset = areObjRefsEqual(selectedDateDataset.ref, originalDateDataset?.ref);
    const areComparisonMeasuresSame = areSameMeasuresSelected(
        selectedComparisonMeasures,
        originalComparisonMeasures,
    );
    const areAdditionalFiltersSame = _isEqual(additionalDateFilters, originalAdditionalDateFilters);
    const isEmptyDateValuesFilterModeSame =
        getStoredEmptyDateValuesFilterMode(selectedEmptyDateValuesFilterMode, selectedFilter) ===
        getStoredEmptyDateValuesFilterMode(originalEmptyDateValuesFilterMode, originalFilter);

    return (
        !isFilterSame ||
        !isComparisonTypeSame ||
        !isSameDateDataset ||
        !areComparisonMeasuresSame ||
        !areAdditionalFiltersSame ||
        !isEmptyDateValuesFilterModeSame
    );
};

export const useApplyButtonEnabled = (
    selectedFilter: IDateFilterOption,
    originalFilter: IDateFilterOption,
    selectedDateDataset: IDecoratedDateDataset,
    originalDateDataset: IDecoratedDateDataset,
    selectedTimeComparisonType: OverTimeComparisonType,
    originalTimeComparisonType: OverTimeComparisonType,
    selectedComparisonMeasures: string[],
    originalComparisonMeasures: string[],
    additionalDateFilters: IAttributeFilter[],
    originalAdditionalDateFilters: IAttributeFilter[],
    isValidDateDataset: boolean,
    selectedEmptyDateValuesFilterMode?: EmptyDateValuesFilterMode,
    originalEmptyDateValuesFilterMode?: EmptyDateValuesFilterMode,
    isIncludeWithPeriodAllowed = false,
) => {
    const { filterOption } = selectedFilter;
    const isSelectionDifferent = isDialogStateChanged(
        selectedFilter,
        originalFilter,
        selectedDateDataset,
        originalDateDataset,
        selectedTimeComparisonType,
        originalTimeComparisonType,
        selectedComparisonMeasures,
        originalComparisonMeasures,
        additionalDateFilters,
        originalAdditionalDateFilters,
        selectedEmptyDateValuesFilterMode,
        originalEmptyDateValuesFilterMode,
    );
    const ignoreTimeComparison = selectedTimeComparisonType === OverTimeComparisonTypes.NOTHING;
    const isUncomparableDateFilterCompared =
        getUncomparableDateFilter(selectedFilter, selectedTimeComparisonType) !== undefined;
    const isInvalidEmptyValuesInclude = isEmptyValuesIncludeInvalid(
        selectedFilter,
        selectedEmptyDateValuesFilterMode,
        isIncludeWithPeriodAllowed,
    );
    return (
        isSelectionDifferent &&
        isValidAbsoluteDateRange(filterOption) &&
        isApplicableAbsoluteGranularityRange(filterOption) &&
        isValidFloatingDateRange(filterOption) &&
        (ignoreTimeComparison || isValidDateDataset) &&
        !isUncomparableDateFilterCompared &&
        !isInvalidEmptyValuesInclude
    );
};

export const useDisabledApplyButtonTooltip = (
    selectedFilter: IDateFilterOption,
    selectedTimeComparisonType: OverTimeComparisonType,
    isValidDateDataset: boolean,
    selectedEmptyDateValuesFilterMode?: EmptyDateValuesFilterMode,
    isIncludeWithPeriodAllowed = false,
) => {
    const intl = useIntl();

    const ignoreTimeComparison = selectedTimeComparisonType === OverTimeComparisonTypes.NOTHING;
    const uncomparableDateFilter = getUncomparableDateFilter(selectedFilter, selectedTimeComparisonType);

    if (
        isEmptyValuesIncludeInvalid(
            selectedFilter,
            selectedEmptyDateValuesFilterMode,
            isIncludeWithPeriodAllowed,
        )
    ) {
        return intl.formatMessage({ id: "filter.date.empty_values.include.disabled_apply_tooltip" });
    }
    if (!isValidDateDataset && !ignoreTimeComparison) {
        return intl.formatMessage({ id: "filter.compare.type.dropdown.disabled_for_pop_apply" });
    }
    return uncomparableDateFilter
        ? intl.formatMessage(
              getUncomparableDateFilterApplyTooltip(uncomparableDateFilter, selectedTimeComparisonType),
          )
        : undefined;
};
