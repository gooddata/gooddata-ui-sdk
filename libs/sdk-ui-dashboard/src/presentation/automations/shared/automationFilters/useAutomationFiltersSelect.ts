// (C) 2025-2026 GoodData Corporation

import { useMemo, useState } from "react";

import {
    type FilterContextItem,
    type IAutomationMetadataObject,
    type IAutomationVisibleFilter,
    isExportDefinitionDashboardRequestPayload,
} from "@gooddata/sdk-model";

import { getAutomationExportParametersByTab } from "../../../../_staging/automation/index.js";
import type { IAutomationFiltersTab } from "../../../../model/store/filtering/types.js";
import { type ExtendedDashboardWidget } from "../../../../model/types/layoutTypes.js";
import { removeIgnoredWidgetFilters } from "../../../../model/utils/widgetFilters.js";
import { useAutomationsContext } from "../../contexts/AutomationsContext.js";

import {
    useAutomationVisibleFilters,
    useAutomationVisibleFiltersByTab,
} from "./hooks/useAutomationVisibleFilters.js";
import {
    getDefaultSelectedFiltersByTabForExistingAutomation,
    getDefaultSelectedFiltersByTabFromWidgetExports,
    useDefaultSelectedFiltersForExistingAutomation,
} from "./hooks/useDefaultSelectedFiltersForExistingAutomation.js";
import { useDefaultSelectedFiltersForNewAutomation } from "./hooks/useDefaultSelectedFiltersForNewAutomation.js";

/**
 * Edited automation filters structured by tab ID.
 * Used for storing user edits to filters when dashboard tabs are enabled.
 * @internal
 */
export type EditedFiltersByTab = Record<string, FilterContextItem[]>;

/**
 * Result from useAutomationFiltersSelect hook.
 * @internal
 */
export interface IUseAutomationFiltersSelect {
    editedAutomationFilters: FilterContextItem[];
    setEditedAutomationFilters: (filters: FilterContextItem[]) => void;
    storeFilters: boolean;
    setStoreFilters: (storeFilters: boolean) => void;
    availableFilters: FilterContextItem[] | undefined;
    availableFiltersAsVisibleFilters: IAutomationVisibleFilter[] | undefined;
    filtersForNewAutomation: FilterContextItem[];
    /**
     * The default selected filters the widget ignores, which the widget's filters leave out; empty
     * without a widget. The other widgets of a scheduled export still apply them.
     */
    filtersIgnoredByWidget: FilterContextItem[];
    /**
     * Filters for new automation structured per tab.
     * Only provided for whole dashboard automations when dashboard tabs feature is enabled
     * and there are multiple tabs. When provided, the component should render filters grouped by tab.
     * When undefined, the component should use the flat filter list.
     */
    filtersByTab: IAutomationFiltersTab[] | undefined;
    /**
     * Edited filters structured by tab ID.
     * This is the state that stores user edits to per-tab filters until save.
     * Only provided when filtersByTab is provided.
     */
    editedAutomationFiltersByTab: EditedFiltersByTab | undefined;
    /**
     * Setter for editedFiltersByTab state.
     */
    setEditedAutomationFiltersByTab: (filters: EditedFiltersByTab) => void;

    availableFiltersAsVisibleFiltersByTab: Record<string, IAutomationVisibleFilter[]> | undefined;
}

/**
 * Checks if automation has all-time date filters stored in flat structure.
 */
function hasAllTimeDateFiltersInFlatStructure(
    automationToEdit: IAutomationMetadataObject | undefined,
): boolean {
    return automationToEdit?.metadata?.visibleFilters?.some((f) => f.isAllTimeDateFilter) ?? false;
}

/**
 * Checks if automation has filters stored in export definitions (flat structure).
 */
function hasFiltersInExportDefinitions(automationToEdit: IAutomationMetadataObject | undefined): boolean {
    return (
        automationToEdit?.exportDefinitions?.some((exportDefinition) => {
            return !!exportDefinition.requestPayload.content.filters;
        }) ?? false
    );
}

/**
 * Checks if automation has all-time date filters stored per tab.
 */
function hasAllTimeDateFiltersPerTab(automationToEdit: IAutomationMetadataObject | undefined): boolean {
    if (!automationToEdit?.metadata?.visibleFiltersByTab) {
        return false;
    }
    return Object.values(automationToEdit.metadata.visibleFiltersByTab).some((tabFilters) =>
        tabFilters.some((f) => f.isAllTimeDateFilter),
    );
}

/**
 * Checks if automation has filters stored per tab in export definitions.
 */
function hasFiltersByTabInExportDefinitions(
    automationToEdit: IAutomationMetadataObject | undefined,
): boolean {
    return (
        automationToEdit?.exportDefinitions?.some((exportDefinition) => {
            return (
                isExportDefinitionDashboardRequestPayload(exportDefinition.requestPayload) &&
                !!exportDefinition.requestPayload.content.filtersByTab
            );
        }) ?? false
    );
}

/**
 * Determines if the automation has any stored filters (either flat or per-tab structure).
 */
function checkAreFiltersStored(automationToEdit: IAutomationMetadataObject | undefined): boolean {
    // Check old flat filters structure
    const hasSavedSomeAllTimeDateFilters = hasAllTimeDateFiltersInFlatStructure(automationToEdit);
    const hasSavedFiltersInExportDefinitions = hasFiltersInExportDefinitions(automationToEdit);

    // Check new per-tab filters structure
    const hasSavedSomeAllTimeDateFiltersPerTab = hasAllTimeDateFiltersPerTab(automationToEdit);
    const hasSavedFiltersByTabInExportDefinitions = hasFiltersByTabInExportDefinitions(automationToEdit);

    const hasSelectedFiltersInMetadata = !!(
        automationToEdit?.metadata?.selectedFilters ?? automationToEdit?.metadata?.selectedFiltersByTab
    );

    // Filters are stored if either old OR new structure has filters
    return (
        hasSelectedFiltersInMetadata ||
        hasSavedFiltersInExportDefinitions ||
        hasSavedSomeAllTimeDateFilters ||
        hasSavedFiltersByTabInExportDefinitions ||
        hasSavedSomeAllTimeDateFiltersPerTab
    );
}

/**
 * Whether the automation carries stored parameter overrides. The store-filters checkbox gates
 * parameters too, so a dashboard with parameters but no persistable filters must still open with the
 * box checked — otherwise the first toggle would drop the stored values. The field is present (even
 * as an empty per-tab map) only when persistence was on, so its presence is the signal.
 */
function checkAreParametersStored(automationToEdit: IAutomationMetadataObject | undefined): boolean {
    return getAutomationExportParametersByTab(automationToEdit) !== undefined;
}

/**
 * Hook to get data for AutomationFiltersSelect component.
 */
export const useAutomationFiltersSelect = ({
    widget,
    automationToEdit,
    storeFiltersByDefault = false,
    showsWidgetExportFiltersByTab = false,
}: {
    /**
     * Widget to edit automation for (if editing widget related automation).
     */
    widget?: ExtendedDashboardWidget;

    /**
     * Alert or scheduled export automation metadata object to edit.
     * If not provided, returned filters will be the default filters usable for the automation.
     */
    automationToEdit?: IAutomationMetadataObject;

    /**
     * Whether a new automation stores its filters. An automation to edit stores them when it has stored ones.
     */
    storeFiltersByDefault?: boolean;

    /**
     * Whether an automation without a dashboard export shows the stored filters of its widget exports on
     * the tabs of their widgets, when the filters are edited per tab.
     */
    showsWidgetExportFiltersByTab?: boolean;
}): IUseAutomationFiltersSelect => {
    const {
        availableFilters,
        automationFiltersByTab: allFiltersByTab,
        commonDateFilterId,
        isFilterRestricted,
        parameters: { enabled: parametersEnabled },
        defaultSelectedFilters,
        widgetLocalIdToTabIdMap: widgetTabMap,
    } = useAutomationsContext();
    const availableFiltersWithoutIgnoredWidgetFilters = useMemo(
        () => removeIgnoredWidgetFilters(availableFilters, widget),
        [availableFilters, widget],
    );

    const availableFiltersAsVisibleFilters = useAutomationVisibleFilters(
        availableFiltersWithoutIgnoredWidgetFilters,
    );

    const filtersForNewAutomation = useDefaultSelectedFiltersForNewAutomation(widget);
    const filtersIgnoredByWidget = useMemo(
        () => defaultSelectedFilters.filter((filter) => !filtersForNewAutomation.includes(filter)),
        [defaultSelectedFilters, filtersForNewAutomation],
    );
    const filtersForExistingAutomation = useDefaultSelectedFiltersForExistingAutomation(
        automationToEdit,
        availableFiltersAsVisibleFilters,
        widget,
    );

    // Get filters per tab - only applicable for whole dashboard automations (no widget)
    const availableFiltersByTab = useMemo(
        () =>
            allFiltersByTab.reduce<Record<string, FilterContextItem[]>>((acc, tab) => {
                acc[tab.tabId] = tab.availableFilters;
                return acc;
            }, {}),
        [allFiltersByTab],
    );

    const availableFiltersAsVisibleFiltersByTab = useAutomationVisibleFiltersByTab(availableFiltersByTab);

    // Only provide filtersPerTab for whole dashboard automations when there are multiple tabs
    const isDashboardAutomation = !widget;
    const hasMultipleTabs = allFiltersByTab.length > 1;
    const filtersByTab = isDashboardAutomation && hasMultipleTabs ? allFiltersByTab : undefined;

    const areFiltersOrParametersStored = useMemo(
        () =>
            checkAreFiltersStored(automationToEdit) ||
            (parametersEnabled && checkAreParametersStored(automationToEdit)),
        [automationToEdit, parametersEnabled],
    );

    // Store filters or not? (checkbox to use latest saved dashboard filters vs "freeze" filters state as is)
    const [storeFilters, setStoreFilters] = useState(
        automationToEdit
            ? areFiltersOrParametersStored
            : areFiltersOrParametersStored || storeFiltersByDefault,
    );

    const isDashboardAutomationWithoutStoredFilters = useMemo(() => {
        return !widget && !storeFilters;
    }, [widget, storeFilters]);

    // State of current automation filters to display (and potentially save).
    const [editedAutomationFilters, setEditedAutomationFilters] = useState<FilterContextItem[]>(
        automationToEdit && (!isDashboardAutomationWithoutStoredFilters || !automationToEdit.metadata?.widget)
            ? filtersForExistingAutomation
            : filtersForNewAutomation,
    );

    const filtersByTabForNewAutomation = getDefaultSelectedFiltersFromFiltersByTab(filtersByTab);
    const filtersByTabForExistingAutomation = useMemo((): EditedFiltersByTab | undefined => {
        if (!filtersByTab || !automationToEdit || isDashboardAutomationWithoutStoredFilters) {
            return undefined;
        }

        const filtersByTabForExistingAutomation = getDefaultSelectedFiltersByTabForExistingAutomation(
            automationToEdit,
            availableFiltersByTab,
            commonDateFilterId,
            isFilterRestricted,
        );

        if (filtersByTabForExistingAutomation) {
            return filtersByTabForExistingAutomation;
        }

        // Widget exports store the filters of their own tab; the other tabs start from their defaults.
        const widgetExportFiltersByTab = showsWidgetExportFiltersByTab
            ? getDefaultSelectedFiltersByTabFromWidgetExports(
                  automationToEdit,
                  widgetTabMap,
                  availableFiltersByTab,
                  availableFiltersAsVisibleFiltersByTab,
                  commonDateFilterId,
                  isFilterRestricted,
              )
            : undefined;
        if (widgetExportFiltersByTab) {
            return filtersByTab.reduce<EditedFiltersByTab>((acc, tab) => {
                acc[tab.tabId] = widgetExportFiltersByTab[tab.tabId] ?? tab.defaultSelectedFilters;
                return acc;
            }, {});
        }

        return undefined;
    }, [
        filtersByTab,
        automationToEdit,
        isDashboardAutomationWithoutStoredFilters,
        commonDateFilterId,
        availableFiltersByTab,
        availableFiltersAsVisibleFiltersByTab,
        isFilterRestricted,
        widgetTabMap,
        showsWidgetExportFiltersByTab,
    ]);

    // State for edited filters per tab (only used when dashboard tabs are enabled)
    const [editedAutomationFiltersByTab, setEditedAutomationFiltersByTab] = useState<
        EditedFiltersByTab | undefined
    >(
        automationToEdit && !isDashboardAutomationWithoutStoredFilters
            ? filtersByTabForExistingAutomation
            : filtersByTabForNewAutomation,
    );

    return {
        storeFilters,
        setStoreFilters,
        //flat filters
        editedAutomationFilters,
        setEditedAutomationFilters,
        availableFilters: availableFiltersWithoutIgnoredWidgetFilters,
        availableFiltersAsVisibleFilters: availableFiltersAsVisibleFilters,
        filtersForNewAutomation,
        filtersIgnoredByWidget,
        // filters by tab data
        editedAutomationFiltersByTab,
        setEditedAutomationFiltersByTab,
        filtersByTab, // includes all filters related parameters
        availableFiltersAsVisibleFiltersByTab,
    };
};

export function getDefaultSelectedFiltersFromFiltersByTab(filtersByTab: IAutomationFiltersTab[] | undefined) {
    if (!filtersByTab) {
        return undefined;
    }
    return filtersByTab.reduce<EditedFiltersByTab>((acc, tab) => {
        acc[tab.tabId] = tab.defaultSelectedFilters;
        return acc;
    }, {});
}

export function getAvailableFiltersFromFiltersByTab(filtersByTab: IAutomationFiltersTab[] | undefined) {
    if (!filtersByTab) {
        return {};
    }
    return filtersByTab.reduce<Record<string, FilterContextItem[]>>((acc, tab) => {
        acc[tab.tabId] = tab.availableFilters;
        return acc;
    }, {});
}
