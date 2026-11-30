// (C) 2025-2026 GoodData Corporation

import { useIntl } from "react-intl";

import { type WeekStart } from "@gooddata/sdk-model";
import { useIdPrefixed } from "@gooddata/sdk-ui-kit";

import { AllTimeFilterSection } from "../AllTime/AllTimeFilterSection.js";
import {
    type DateFilterOption,
    type DateFilterRelativeOptionGroup,
    type IDateFilterOptionsByType,
    type IUiPeriodPreset,
} from "../interfaces/index.js";
import { OtherPresetsSection } from "../Other/OtherPresetsSection.js";
import { type CalendarTabType } from "../utils/presetFilterUtils.js";

import { AbsolutePresetFilterItems } from "./AbsolutePresetFilterItems.js";
import { CalendarTypeTabs } from "./CalendarTypeTabs.js";
import { RelativePresetFilterItems } from "./RelativePresetFilterItems.js";

const ITEM_CLASS_MOBILE = "gd-date-filter-item-mobile";

interface IDateFilterBodyContentFilteredProps {
    filterOptions: IDateFilterOptionsByType;
    selectedFilterOption: DateFilterOption;
    isMobile: boolean;
    dateFormat: string;
    onSelectedFilterOptionChange: (option: DateFilterOption) => void;
    showTabs: boolean;
    selectedTab: CalendarTabType;
    onTabSelect: (tab: CalendarTabType) => void;
    filteredRelativePreset: DateFilterRelativeOptionGroup | undefined;
    filteredPeriodPreset: readonly IUiPeriodPreset[];
    weekStart: WeekStart;
    /**
     * Enables empty date values UI (e.g. “Other → Empty values” preset, empty-values handling controls).
     *
     * @alpha
     */
    enableEmptyDateValues?: boolean;
}

/**
 * Filtered version of DateFilterBodyContent that excludes absoluteForm and relativeForm sections.
 * These form sections are now rendered separately as buttons in DateFilterFormButtons.
 */
export function DateFilterBodyContentFiltered({
    filterOptions,
    selectedFilterOption,
    isMobile,
    dateFormat,
    onSelectedFilterOptionChange,
    showTabs,
    selectedTab,
    onTabSelect,
    filteredRelativePreset,
    filteredPeriodPreset,
    weekStart,
    enableEmptyDateValues,
}: IDateFilterBodyContentFilteredProps) {
    const intl = useIntl();
    const listboxLabel = intl.formatMessage({ id: "dateFilterDropdown.label" });
    const tabsIdBase = useIdPrefixed("calendar-tabs");
    const tabIds = {
        standard: `${tabsIdBase}-standard-tab`,
        fiscal: `${tabsIdBase}-fiscal-tab`,
    };
    const panelId = `${tabsIdBase}-panel`;
    const activeTabId = selectedTab === "fiscal" ? tabIds.fiscal : tabIds.standard;

    // When the selected option is not visible (e.g. custom form or preset from the other tab),
    // the first listbox item (AllTime) needs tabIndex={0} so the list is keyboard-reachable.
    // Note: relies on AllTime being the first rendered item in the listbox.
    const selectedId = selectedFilterOption.localIdentifier;
    const isSelectedInVisibleList =
        selectedId === filterOptions.allTime?.localIdentifier ||
        selectedId === filterOptions.emptyValues?.localIdentifier ||
        filterOptions.absolutePreset?.some((p) => p.localIdentifier === selectedId) ||
        Object.values(filteredRelativePreset ?? {}).some((items) =>
            items?.some((p) => p.localIdentifier === selectedId),
        ) ||
        filteredPeriodPreset.some((p) => p.localIdentifier === selectedId);

    const listContent = (
        <>
            <AllTimeFilterSection
                filterOptions={filterOptions}
                selectedFilterOption={selectedFilterOption}
                onSelectedFilterOptionChange={onSelectedFilterOptionChange}
                isMobile={isMobile}
                isFocusFallback={!isSelectedInVisibleList}
            />
            {filterOptions.absolutePreset && filterOptions.absolutePreset.length > 0 ? (
                <AbsolutePresetFilterItems
                    dateFormat={dateFormat}
                    filterOptions={filterOptions.absolutePreset}
                    selectedFilterOption={selectedFilterOption}
                    onSelectedFilterOptionChange={onSelectedFilterOptionChange}
                    className={isMobile ? ITEM_CLASS_MOBILE : undefined}
                />
            ) : null}
            {filteredRelativePreset || filteredPeriodPreset.length > 0 ? (
                <RelativePresetFilterItems
                    dateFormat={dateFormat}
                    weekStart={weekStart}
                    filterOption={filteredRelativePreset ?? {}}
                    periodPreset={filteredPeriodPreset}
                    selectedFilterOption={selectedFilterOption}
                    onSelectedFilterOptionChange={onSelectedFilterOptionChange}
                    className={isMobile ? ITEM_CLASS_MOBILE : undefined}
                />
            ) : null}
            <OtherPresetsSection
                filterOptions={filterOptions}
                selectedFilterOption={selectedFilterOption}
                onSelectedFilterOptionChange={onSelectedFilterOptionChange}
                isMobile={isMobile}
                enableEmptyDateValues={enableEmptyDateValues ?? false}
            />
        </>
    );

    return (
        <>
            {showTabs ? (
                <CalendarTypeTabs
                    selectedTab={selectedTab}
                    onTabSelect={onTabSelect}
                    isMobile={isMobile}
                    tabIds={tabIds}
                    panelId={panelId}
                />
            ) : null}
            {showTabs ? (
                <div role="tabpanel" id={panelId} aria-labelledby={activeTabId}>
                    <div role="listbox" aria-label={listboxLabel}>
                        {listContent}
                    </div>
                </div>
            ) : (
                <div role="listbox" aria-label={listboxLabel}>
                    {listContent}
                </div>
            )}
        </>
    );
}
