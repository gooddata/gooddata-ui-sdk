// (C) 2007-2026 GoodData Corporation

import { useRef } from "react";

import { defineMessage, useIntl } from "react-intl";

import { type IActiveCalendars, type WeekStart, areObjRefsEqual } from "@gooddata/sdk-model";
import { IntlWrapper } from "@gooddata/sdk-ui";
import {
    type CalendarTabType,
    type DateFilterOption,
    type DateFilterRelativeOptionGroup,
    type IUiPeriodPreset,
    getFilteredPresets,
    getFiscalTabsConfig,
} from "@gooddata/sdk-ui-filters";
import { CalendarTypeTabs, RelativePresetFilterItems } from "@gooddata/sdk-ui-filters/internal";
import { Dropdown } from "@gooddata/sdk-ui-kit";

import { periodGranularityToGranularity } from "../../../../models/granularity.js";
import { DROPDOWN_ALIGN_POINTS } from "../../../../utils/dropdown.js";
import { useDropdownHeight } from "../../../shared/DropdownWrapperHook.js";
import { type IDateFilterOptionPeriod } from "../dateFilterOptionFactory.js";
import {
    ALL_TIME_FILTER_OPTION,
    RELATIVE_PERIOD_FILTER_OPTION,
    STATIC_PERIOD_FILTER_OPTION,
} from "../defaultFilterOptions.js";

import { DatePresetDropdownItem } from "./DatePresetDropdownItem.js";
import { DatePresetsDropdownButton } from "./DatePresetsDropdownButton.js";

export interface IDatePresetsDropdownProps {
    selectedPreset: DateFilterOption;
    /** the period the filter references; no preset is selected then */
    selectedPeriod?: IDateFilterOptionPeriod;
    relativeDateFilterPresets: DateFilterRelativeOptionGroup;
    /** the periods to list, each in the group of the presets of its granularity when that group is listed */
    periodPresets: readonly IUiPeriodPreset[];
    weekStart?: WeekStart;
    onChange: (filter: DateFilterOption) => void;
    dateFormat: string;
    contextWindow?: Window;
    selectedTab?: CalendarTabType;
    onTabChange?: (tab: CalendarTabType) => void;
    activeCalendars?: IActiveCalendars;
}

interface IDatePresetsDropdownBodyProps extends IDatePresetsDropdownProps {
    buttonNode: HTMLElement;
    closeDropdown: () => void;
}

// matches no item: a selected period that is not listed selects nothing
const NO_SELECTED_PRESET: DateFilterOption = { ...ALL_TIME_FILTER_OPTION, localIdentifier: "" };

function DatePresetsDropdownBody({
    buttonNode,
    selectedPreset: selectedPresetProp,
    selectedPeriod,
    relativeDateFilterPresets,
    periodPresets,
    weekStart,
    onChange,
    closeDropdown,
    dateFormat,
    contextWindow = window,
    selectedTab,
    onTabChange,
    activeCalendars,
}: IDatePresetsDropdownBodyProps) {
    const intl = useIntl();
    const dialogHeight = useDropdownHeight(buttonNode, 100, 600, 0, 30, contextWindow);

    const fiscalTabsConfig = getFiscalTabsConfig(relativeDateFilterPresets, activeCalendars);

    const filteredPresets = getFilteredPresets(relativeDateFilterPresets, fiscalTabsConfig, selectedTab);
    // the presets are already narrowed to the date dataset's granularities and the calendar tab
    const listedPeriodPresets = periodPresets.filter(
        (preset) =>
            preset.period &&
            periodGranularityToGranularity(preset.period.granularity) in (filteredPresets ?? {}),
    );
    const selectedPreset = selectedPeriod
        ? (listedPeriodPresets.find((preset) =>
              areObjRefsEqual(preset.parameter, selectedPeriod.config.parameterRef),
          ) ?? NO_SELECTED_PRESET)
        : selectedPresetProp;

    const handleOnChange = (option: DateFilterOption) => {
        onChange(option);
        closeDropdown();
    };

    return (
        <div
            className="gd-extended-date-filter-body gd-date-filter-preset-dropdown s-date-presets-list"
            style={{ maxHeight: dialogHeight }}
        >
            {fiscalTabsConfig.showTabs && onTabChange ? (
                <CalendarTypeTabs selectedTab={selectedTab} onTabSelect={onTabChange} />
            ) : null}
            <DatePresetDropdownItem
                titleIntlKey="all_time"
                item={ALL_TIME_FILTER_OPTION}
                selectedItem={selectedPreset}
                onChange={handleOnChange}
            />
            <DatePresetDropdownItem
                titleIntlKey="static_period"
                item={STATIC_PERIOD_FILTER_OPTION}
                selectedItem={selectedPreset}
                onChange={handleOnChange}
            />
            <DatePresetDropdownItem
                titleIntlKey="floating_period"
                item={RELATIVE_PERIOD_FILTER_OPTION}
                selectedItem={selectedPreset}
                onChange={handleOnChange}
                tooltipSdkIntlKey={defineMessage({ id: "filters.floatingRange.tooltip" }).id}
            />
            <IntlWrapper locale={intl.locale}>
                <RelativePresetFilterItems
                    onSelectedFilterOptionChange={handleOnChange}
                    selectedFilterOption={selectedPreset}
                    filterOption={filteredPresets}
                    periodPreset={listedPeriodPresets}
                    dateFormat={dateFormat}
                    weekStart={weekStart}
                />
            </IntlWrapper>
        </div>
    );
}

export function DatePresetsDropdown(props: IDatePresetsDropdownProps) {
    const buttonRef = useRef<HTMLDivElement>(null);
    const { selectedPreset, selectedPeriod, dateFormat } = props;
    return (
        <Dropdown
            className="s-filter-date-preset-switch adi-date-preset-select-dropdown s-date-dataset-switch"
            renderButton={(props) => (
                <DatePresetsDropdownButton
                    {...props}
                    selectedPreset={selectedPreset}
                    selectedPeriod={selectedPeriod}
                    buttonWrapperRef={buttonRef}
                    dateFormat={dateFormat}
                />
            )}
            alignPoints={DROPDOWN_ALIGN_POINTS}
            closeOnParentScroll
            closeOnMouseDrag
            renderBody={({ closeDropdown }) => (
                <DatePresetsDropdownBody
                    {...props}
                    buttonNode={buttonRef.current}
                    closeDropdown={closeDropdown}
                />
            )}
        />
    );
}
