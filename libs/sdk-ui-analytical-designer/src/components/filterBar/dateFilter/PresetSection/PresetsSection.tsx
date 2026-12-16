// (C) 2022-2026 GoodData Corporation

import { useMemo, useState } from "react";

import { FormattedMessage } from "react-intl";

import {
    type IActiveCalendars,
    type WeekStart,
    areObjRefsEqual,
    isAbsoluteDateFilterForm,
    isRelativeDateFilterForm,
} from "@gooddata/sdk-model";
import {
    type CalendarTabType,
    DateFilterHelpers,
    type DateFilterOption,
    type DateFilterRelativeOptionGroup,
    type IFiscalTabsConfig,
    type IUiPeriodPreset,
    type IUiRelativeDateFilterForm,
    ensureCompatibleGranularity,
    filterFiscalPresets,
    filterStandardPresets,
    getDefaultCalendarTab,
    getFilteredGranularities,
    getFiscalTabsConfig,
    isUiAbsoluteGranularityDateFilterForm,
    isUiPeriodPreset,
} from "@gooddata/sdk-ui-filters";
import { getInitialAbsoluteFormOption } from "@gooddata/sdk-ui-filters/internal";

import { type IDecoratedDateDataset } from "../../../../models/decorated_date_dataset.js";
import { type IDateDatasetRefWithGranularities } from "../../../../typings/datasets.js";
import { DisableableFilterWrapper } from "../AdditionalFiltersSection/DisableableFilterWrapper.js";
import { type IDateFilterOption, buildPeriodDateFilterOptionFromPreset } from "../dateFilterOptionFactory.js";

import { getAbsoluteGranularities } from "./absoluteGranularities.js";
import { DatePresetsDropdown } from "./DatePresetsDropdown.js";
import { ExcludeCurrentPeriod } from "./ExcludeCurrentPeriod.js";
import { RelativeDateRange } from "./RelativeDateRange.js";
import { StaticDateRange } from "./StaticDateRange.js";
import {
    useResetPeriodWhenUnsupportedByDateDataset,
    useResetPresetWhenUnsupportedOneIsSelected,
    useResetRelativeRangeWhenUnsupportedOneIsSelected,
    useShowHiddenWeeksAsDays,
    useSupportedDateFilterPresets,
} from "./supportedPresetsHook.js";

/**
 * Filter presets based on which calendars are enabled (not by selected tab).
 * Used for the dropdown which handles tab-based filtering internally.
 */
function getFilteredCalendarPresets(
    presets: DateFilterRelativeOptionGroup,
    config: IFiscalTabsConfig,
): DateFilterRelativeOptionGroup {
    if (config.hasFiscal && !config.hasStandard) {
        return filterFiscalPresets(presets);
    }
    if (!config.hasFiscal && config.hasStandard) {
        return filterStandardPresets(presets);
    }
    return presets;
}

const isStaticPeriodOption = (option: DateFilterOption) =>
    isAbsoluteDateFilterForm(option) || isUiAbsoluteGranularityDateFilterForm(option);

export interface IPresetsSectionProps {
    filter: IDateFilterOption;
    /** the local identifier saved with the stored filter's period, which as-code keys the filter by */
    storedPeriodLocalIdentifier?: string;
    onChange: (filter: IDateFilterOption) => void;
    /**
     * Called after `onChange` for a change the user made, not for the automatic reset of a period the
     * date dataset does not support.
     */
    onEdit?: () => void;
    relativeDateFilterPresets: DateFilterRelativeOptionGroup;
    /** the periods (DATE_RANGE parameters) to offer; the list narrows them like the presets */
    periodPresets: readonly IUiPeriodPreset[];
    dateDataset: IDecoratedDateDataset;
    dateDatasetRefsWithGranularities: IDateDatasetRefWithGranularities[];
    dateFormat: string;
    isTimeForAbsoluteRangeEnabled: boolean;
    isSecondsForAbsoluteRangeEnabled?: boolean;
    isSecondsGranularityEnabled?: boolean;
    weekStart?: WeekStart;
    submitForm: () => void;
    isDisabled?: boolean;
    activeCalendars?: IActiveCalendars;
    /**
     * Offers whole weeks, months, quarters and years in the static period (the
     * `enableAbsoluteDateFilterGranularity` setting). A filter that already has them keeps them without it.
     */
    isAbsoluteGranularityEnabled?: boolean;
    /** Offers whole weeks too; without it, stored whole weeks show as days. */
    isAbsoluteWeekEnabled?: boolean;
    /** reports whether the fields of the static period's period picker form a range that can be applied */
    onPeriodRangeValidityChange?: (isValid: boolean) => void;
}

export function PresetsSection({
    filter,
    storedPeriodLocalIdentifier,
    relativeDateFilterPresets,
    periodPresets,
    onChange,
    onEdit,
    dateDataset,
    dateDatasetRefsWithGranularities,
    dateFormat,
    isTimeForAbsoluteRangeEnabled,
    isSecondsForAbsoluteRangeEnabled,
    isSecondsGranularityEnabled = false,
    weekStart,
    submitForm,
    isDisabled,
    activeCalendars,
    isAbsoluteGranularityEnabled = false,
    isAbsoluteWeekEnabled = false,
    onPeriodRangeValidityChange,
}: IPresetsSectionProps) {
    const { filterOption: currentFilterOption } = filter;
    // The option the filter was opened with. The static or relative period picked after the other one or a
    // preset shows it again.
    const [openedOption] = useState(currentFilterOption);
    const { supportedDateFilterPresets, supportedChronologicalGranularities } = useSupportedDateFilterPresets(
        relativeDateFilterPresets,
        dateDataset,
        dateDatasetRefsWithGranularities,
        isSecondsGranularityEnabled,
    );

    const fiscalTabsConfig = getFiscalTabsConfig(supportedDateFilterPresets, activeCalendars);

    const enabledCalendarPresets = getFilteredCalendarPresets(supportedDateFilterPresets, fiscalTabsConfig);

    const onUserChange = (option: IDateFilterOption) => {
        onChange(option);
        onEdit?.();
    };

    // a period is a standard-calendar range, as getDefaultCalendarTab treats a period preset; the All time
    // option underneath it would open the default calendar's tab instead
    const [selectedTab, setSelectedTab] = useState<CalendarTabType>(() =>
        filter.period ? "standard" : getDefaultCalendarTab(activeCalendars, currentFilterOption),
    );

    const handleTabChange = (newTab: CalendarTabType) => {
        setSelectedTab(newTab);

        // If relative form is currently displayed, correct its granularity for the new tab
        if (isRelativeDateFilterForm(currentFilterOption)) {
            const isFiscal = fiscalTabsConfig.showTabs && newTab === "fiscal";
            const newFilteredGranularities = getFilteredGranularities(
                supportedChronologicalGranularities,
                fiscalTabsConfig,
                newTab,
            );

            const correctedOption = ensureCompatibleGranularity(
                currentFilterOption as IUiRelativeDateFilterForm,
                newFilteredGranularities,
                isFiscal,
            );

            if (correctedOption !== currentFilterOption) {
                onUserChange({ filterOption: correctedOption, excludeCurrentPeriod: false });
            }
        }
    };

    const filteredGranularities = getFilteredGranularities(
        supportedChronologicalGranularities,
        fiscalTabsConfig,
        selectedTab,
    );

    useResetPresetWhenUnsupportedOneIsSelected(currentFilterOption, enabledCalendarPresets, onChange);
    useResetPeriodWhenUnsupportedByDateDataset(
        filter,
        dateDataset,
        dateDatasetRefsWithGranularities,
        onChange,
    );
    useResetRelativeRangeWhenUnsupportedOneIsSelected(currentFilterOption, filteredGranularities, onChange);

    const absoluteGranularities = useMemo(
        () =>
            getAbsoluteGranularities(
                isAbsoluteGranularityEnabled,
                supportedChronologicalGranularities,
                isAbsoluteWeekEnabled,
            ),
        [isAbsoluteGranularityEnabled, supportedChronologicalGranularities, isAbsoluteWeekEnabled],
    );
    useShowHiddenWeeksAsDays(
        filter,
        absoluteGranularities,
        { weekStart, isTimeForAbsoluteRangeEnabled, isSecondsForAbsoluteRangeEnabled },
        onChange,
    );

    // the static period is days, or whole weeks, months, quarters or years
    const staticPeriodOption = isStaticPeriodOption(currentFilterOption) ? currentFilterOption : undefined;
    const displayFloatingRange = isRelativeDateFilterForm(currentFilterOption);
    const displayExcludePeriod = DateFilterHelpers.canExcludeCurrentPeriod(currentFilterOption);

    const onPresetValueChange = (updatedFilter: DateFilterOption, excludeCurrentPeriod = false) => {
        onUserChange({ filterOption: updatedFilter, excludeCurrentPeriod });
    };

    const onPresetSelectionChange = (newlySelectedPreset: DateFilterOption) => {
        if (isUiPeriodPreset(newlySelectedPreset)) {
            // any period picked keeps the stored local identifier, also after All time, which has none;
            // picking the saved period back is then no change
            if (!areObjRefsEqual(newlySelectedPreset.parameter, filter.period?.config.parameterRef)) {
                onUserChange(
                    buildPeriodDateFilterOptionFromPreset(newlySelectedPreset, storedPeriodLocalIdentifier),
                );
            }
            return;
        }
        // with a period, its All time base is not a choice the user made, so All time replaces the period too
        if (filter.period || newlySelectedPreset.localIdentifier !== currentFilterOption.localIdentifier) {
            // If switching to relative form, ensure granularity is compatible
            if (isRelativeDateFilterForm(newlySelectedPreset)) {
                const isFiscal = fiscalTabsConfig.showTabs && selectedTab === "fiscal";
                const correctedOption = ensureCompatibleGranularity(
                    (isRelativeDateFilterForm(openedOption)
                        ? openedOption
                        : newlySelectedPreset) as IUiRelativeDateFilterForm,
                    filteredGranularities,
                    isFiscal,
                );
                onUserChange({ filterOption: correctedOption, excludeCurrentPeriod: false });
            } else if (isStaticPeriodOption(newlySelectedPreset) && isStaticPeriodOption(openedOption)) {
                onUserChange({ filterOption: openedOption, excludeCurrentPeriod: false });
            } else if (isAbsoluteDateFilterForm(newlySelectedPreset)) {
                const initialOption = getInitialAbsoluteFormOption({
                    absoluteForm: newlySelectedPreset,
                    granularityTabsShown: absoluteGranularities.length > 0,
                });
                onUserChange({ filterOption: initialOption, excludeCurrentPeriod: false });
            } else {
                onUserChange({ filterOption: newlySelectedPreset, excludeCurrentPeriod: false });
            }
        }
    };

    const onExcludePeriodChange = (excludeCurrentPeriod: boolean) => {
        onPresetValueChange(currentFilterOption, excludeCurrentPeriod);
    };

    return (
        <DisableableFilterWrapper
            isDisabled={isDisabled}
            className={"section adi-date-dropdown adi-date-preset-select s-preset-section"}
        >
            <label htmlFor="preset-dropdown">
                <FormattedMessage id="filter.date.period" />
            </label>
            <DatePresetsDropdown
                relativeDateFilterPresets={enabledCalendarPresets}
                selectedPreset={currentFilterOption}
                selectedPeriod={filter.period}
                periodPresets={periodPresets}
                weekStart={weekStart}
                onChange={onPresetSelectionChange}
                dateFormat={dateFormat}
                selectedTab={selectedTab}
                onTabChange={handleTabChange}
                activeCalendars={activeCalendars}
            />
            {staticPeriodOption ? (
                <StaticDateRange
                    selectedFilter={staticPeriodOption}
                    onChange={onPresetValueChange}
                    dateFormat={dateFormat}
                    isTimeEnabled={isTimeForAbsoluteRangeEnabled}
                    isSecondsEnabled={isSecondsForAbsoluteRangeEnabled}
                    weekStart={weekStart}
                    submitForm={submitForm}
                    isGranularityEnabled={isAbsoluteGranularityEnabled}
                    availableGranularities={absoluteGranularities}
                    onPeriodRangeValidityChange={onPeriodRangeValidityChange}
                />
            ) : null}
            {displayFloatingRange ? (
                <RelativeDateRange
                    granularities={filteredGranularities}
                    selectedFilter={currentFilterOption}
                    onChange={onPresetValueChange}
                />
            ) : null}
            {displayExcludePeriod ? (
                <ExcludeCurrentPeriod selectedFilter={filter} onChange={onExcludePeriodChange} />
            ) : null}
        </DisableableFilterWrapper>
    );
}
