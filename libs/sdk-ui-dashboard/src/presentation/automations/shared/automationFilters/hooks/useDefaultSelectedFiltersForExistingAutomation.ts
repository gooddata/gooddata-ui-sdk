// (C) 2025-2026 GoodData Corporation

import { useMemo } from "react";

import {
    type FilterContextItem,
    type IAutomationMetadataObject,
    type IAutomationVisibleFilter,
    dashboardFilterLocalIdentifier,
    dashboardFilterObjRef,
    filterLocalIdentifier,
    isDashboardAbsoluteGranularityDateFilter,
    isDashboardArbitraryAttributeFilter,
    isDashboardAttributeFilter,
    isDashboardDateFilter,
    isDashboardDateFilterOfAnyType,
    isDashboardFilterOfAnyType,
    isDashboardMatchAttributeFilter,
    isDashboardMeasureValueFilter,
    newAllTimeDashboardDateFilter,
} from "@gooddata/sdk-model";

import { type ExtendedDashboardWidget } from "../../../../../model/types/layoutTypes.js";
import { removeIgnoredWidgetFilters } from "../../../../../model/utils/widgetFilters.js";
import { type IDashboardFilter } from "../../../../../types.js";
import { useAutomationsContext } from "../../../contexts/AutomationsContext.js";
import { dashboardFilterToFilterContextItem } from "../../filters/index.js";
import {
    getAutomationAlertFilters,
    getAutomationDashboardFilters,
    getAutomationDashboardFiltersByTab,
    getAutomationVisualizationFilters,
} from "../../utils/automationUtils.js";

/**
 * Keeps the restricted filters the automation stores but the reconstruction above cannot find: one the
 * author had already hidden when it was saved never got a visible-filter entry to match on.
 */
function withStoredRestrictedFilters(
    reconstructed: FilterContextItem[],
    savedFilters: FilterContextItem[] | undefined,
    isFilterRestricted: (filter: FilterContextItem) => boolean,
): FilterContextItem[] {
    const presentIds = new Set(reconstructed.map(dashboardFilterLocalIdentifier));
    const missing = (savedFilters ?? []).filter(
        (filter) => isFilterRestricted(filter) && !presentIds.has(dashboardFilterLocalIdentifier(filter)),
    );

    return missing.length > 0 ? [...reconstructed, ...missing] : reconstructed;
}

export function useDefaultSelectedFiltersForExistingAutomation(
    automationToEdit?: IAutomationMetadataObject,
    availableVisibleFilters?: IAutomationVisibleFilter[],
    widget?: ExtendedDashboardWidget,
) {
    const {
        automationAvailableFilters: availableDashboardFilters,
        commonDateFilterId,
        isFilterRestricted,
    } = useAutomationsContext();

    const savedWidgetAlertFilters = getAutomationAlertFilters(automationToEdit);
    const {
        executionFilters: savedWidgetScheduleFilters,
        filterContextItems: savedWidgetScheduleFilterContextItems,
    } = getAutomationVisualizationFilters(automationToEdit);
    const savedDashboardScheduleFilters = getAutomationDashboardFilters(automationToEdit);

    // Convert saved filters to FilterContextItem[] with correct titles
    const savedFilterContextItems = useMemo(() => {
        const savedAutomationWidgetFilters = savedWidgetAlertFilters ?? savedWidgetScheduleFilters;
        const convertedSavedWidgetFilters = savedAutomationWidgetFilters
            ?.filter(isDashboardFilterOfAnyType)
            .map((filter) => convertAndSanitizeFilter(filter, availableVisibleFilters))
            .filter((item): item is FilterContextItem => item !== undefined);

        return (
            savedDashboardScheduleFilters ??
            savedWidgetScheduleFilterContextItems ??
            convertedSavedWidgetFilters
        );
    }, [
        savedWidgetAlertFilters,
        savedWidgetScheduleFilters,
        savedWidgetScheduleFilterContextItems,
        savedDashboardScheduleFilters,
        availableVisibleFilters,
    ]);

    const availableWidgetFilters = removeIgnoredWidgetFilters(availableDashboardFilters, widget);

    const savedVisibleFilters = automationToEdit?.metadata?.visibleFilters ?? [];

    return withStoredRestrictedFilters(
        getDefaultSelectedFiltersByVisibleFilters(
            savedVisibleFilters,
            availableWidgetFilters,
            savedFilterContextItems,
            commonDateFilterId,
        ),
        savedFilterContextItems,
        isFilterRestricted,
    );
}

/**
 * Reconstructs default filters selection for the AutomationFiltersSelect component from existing widget automation.
 * This is done by mapping saved visible filters metadata, with relevant saved automation filters or dashboard filters.
 * Unsuccessful mapping (eg if some filters are missing etc.) should be ok, in case of invalid filters (validated by useAutomationFiltersValidation),
 * ApplyLatestFiltersConfirmDialog will be shown to the user, and editing will be available only after user confirms to apply current dashboard filters.
 *
 * @internal
 */
function getDefaultSelectedFiltersByVisibleFilters(
    savedVisibleFilters: IAutomationVisibleFilter[],
    availableWidgetFilters: FilterContextItem[],
    savedAutomationFilters?: FilterContextItem[],
    commonDateFilterId?: string,
) {
    return savedVisibleFilters.flatMap((visibleFilter): FilterContextItem | FilterContextItem[] => {
        // Find relevant available widget filter by local identifier
        const targetDashboardFilter = availableWidgetFilters?.find(
            (f) => visibleFilter.localIdentifier === dashboardFilterLocalIdentifier(f),
        );

        // Find relevant saved automation filter by local identifier
        const savedFilter = savedAutomationFilters?.find(
            (f) => visibleFilter.localIdentifier === dashboardFilterLocalIdentifier(f),
        );

        if (
            commonDateFilterId &&
            visibleFilter.localIdentifier === commonDateFilterId &&
            visibleFilter.isAllTimeDateFilter
        ) {
            // If the visible filter is the common date filter and it's all-time,
            // return the all-time common date filter (all-time filters are not saved)
            // Common date filter is recognized by missing dateDataSet, so we need to set it to undefined
            return newAllTimeDashboardDateFilter(undefined, visibleFilter.localIdentifier);
        } else if (
            commonDateFilterId &&
            visibleFilter.localIdentifier === commonDateFilterId &&
            isDashboardDateFilter(savedFilter)
        ) {
            // If the visible filter is the common date filter and it's not all-time,
            // return the saved common date filter.
            // Common date filter is recognized by missing dateDataSet, so we need to set it to undefined
            return {
                ...savedFilter,
                dateFilter: {
                    ...savedFilter.dateFilter,
                    dataSet: undefined,
                },
            };
        } else if (
            commonDateFilterId &&
            visibleFilter.localIdentifier === commonDateFilterId &&
            isDashboardAbsoluteGranularityDateFilter(savedFilter)
        ) {
            // Same as above for the common date filter that selects whole periods.
            return {
                dashboardAbsoluteGranularityDateFilter: {
                    ...savedFilter.dashboardAbsoluteGranularityDateFilter,
                    dataSet: undefined,
                },
            };
        } else if (
            visibleFilter.isAllTimeDateFilter &&
            isDashboardDateFilterOfAnyType(targetDashboardFilter)
        ) {
            // If visible filter is all-time date filter, it's not saved, so we need to get it from the available widget filters.
            // As it is not common date filter, we need to set the proper dateDataSet to it.
            return newAllTimeDashboardDateFilter(
                dashboardFilterObjRef(targetDashboardFilter),
                visibleFilter.localIdentifier,
            );
        }

        // Rest of the filters should be saved, so match them by local identifier.
        const matchedSavedFilter = savedAutomationFilters?.find(
            (savedFilter) => visibleFilter.localIdentifier === dashboardFilterLocalIdentifier(savedFilter),
        );
        if (matchedSavedFilter) {
            return matchedSavedFilter;
        }

        return [];
    });
}

/**
 * Reconstructs filters per tab from saved visibleFiltersByTab and filtersByTab.
 * Applies the same matching logic as getDefaultSelectedFiltersByVisibleFilters to each tab.
 *
 * @internal
 */
export function getDefaultSelectedFiltersByTabForExistingAutomation(
    automationToEdit: IAutomationMetadataObject | undefined,
    availableDashboardFiltersByTab: Record<string, FilterContextItem[]> = {},
    commonDateFilterId?: string,
    isFilterRestricted: (filter: FilterContextItem, tabId: string) => boolean = () => false,
): Record<string, FilterContextItem[]> | undefined {
    if (!automationToEdit) {
        return undefined;
    }

    const savedVisibleFiltersByTab = automationToEdit.metadata?.visibleFiltersByTab;
    const savedFiltersByTab = getAutomationDashboardFiltersByTab(automationToEdit);

    if (!savedFiltersByTab) {
        return undefined;
    }

    // If we have visibleFiltersByTab, use it to properly reconstruct filters
    if (savedVisibleFiltersByTab) {
        // A tab whose only stored filter was hidden has no visible-filter entries, so take the tab ids
        // from both sides or that tab would be skipped entirely.
        const tabIds = new Set([...Object.keys(savedVisibleFiltersByTab), ...Object.keys(savedFiltersByTab)]);

        return [...tabIds].reduce<Record<string, FilterContextItem[]>>((acc, tabId) => {
            const availableFiltersForTab = availableDashboardFiltersByTab[tabId] ?? [];
            const savedFiltersForTab = savedFiltersByTab[tabId] ?? [];

            const reconstructedFilters = withStoredRestrictedFilters(
                getDefaultSelectedFiltersByVisibleFilters(
                    savedVisibleFiltersByTab[tabId] ?? [],
                    availableFiltersForTab,
                    savedFiltersForTab,
                    commonDateFilterId,
                ),
                savedFiltersForTab,
                (filter) => isFilterRestricted(filter, tabId),
            );

            if (reconstructedFilters.length > 0) {
                acc[tabId] = reconstructedFilters;
            }

            return acc;
        }, {});
    }
    return undefined;
}

function convertAndSanitizeFilter(
    filter: IDashboardFilter,
    availableVisibleFilters?: IAutomationVisibleFilter[],
): FilterContextItem | undefined {
    const convertedItem = dashboardFilterToFilterContextItem(filter, true);
    if (!convertedItem) {
        return undefined;
    }

    // Because execution filters do not include titles, and they cannot be saved there,
    // get them from the current available visible filters.
    const titleToUse = availableVisibleFilters?.find(
        (visibleFilter) => visibleFilter.localIdentifier === filterLocalIdentifier(filter),
    );

    if (isDashboardAttributeFilter(convertedItem)) {
        return {
            ...convertedItem,
            attributeFilter: {
                ...convertedItem.attributeFilter,
                title: titleToUse?.title,
            },
        };
    } else if (isDashboardDateFilter(convertedItem)) {
        // IDashboardDateFilter has no `title` field on its current type, but downstream UI relies
        // on the saved automation title carried alongside the filter. Preserved as pre-existing
        // behavior via a structural assertion until the type is widened or the field is consumed
        // from a different source.
        return {
            ...convertedItem,
            dateFilter: {
                ...convertedItem.dateFilter,
                title: titleToUse?.title,
            },
        } as FilterContextItem;
    } else if (isDashboardMeasureValueFilter(convertedItem)) {
        return {
            ...convertedItem,
            dashboardMeasureValueFilter: {
                ...convertedItem.dashboardMeasureValueFilter,
                title: titleToUse?.title,
            },
        };
    } else if (isDashboardArbitraryAttributeFilter(convertedItem)) {
        return {
            ...convertedItem,
            arbitraryAttributeFilter: {
                ...convertedItem.arbitraryAttributeFilter,
                title: titleToUse?.title,
            },
        };
    } else if (isDashboardMatchAttributeFilter(convertedItem)) {
        return {
            ...convertedItem,
            matchAttributeFilter: {
                ...convertedItem.matchAttributeFilter,
                title: titleToUse?.title,
            },
        };
    }

    return convertedItem;
}
