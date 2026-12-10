// (C) 2025-2026 GoodData Corporation

import { useMemo } from "react";

import {
    type FilterContextItem,
    type IAutomationMetadataObject,
    type IAutomationVisibleFilter,
    type IFilter,
    dashboardFilterLocalIdentifier,
    dashboardFilterObjRef,
    dashboardFilterWithObjRef,
    filterLocalIdentifier,
    isDashboardArbitraryAttributeFilter,
    isDashboardAttributeFilter,
    isDashboardDateFilter,
    isDashboardDateFilterOfAnyType,
    isDashboardFilterOfAnyType,
    isDashboardMatchAttributeFilter,
    isDashboardMeasureValueFilter,
    isExportDefinitionDashboardRequestPayload,
    isExportDefinitionVisualizationObjectRequestPayload,
    newAllTimeDashboardDateFilter,
} from "@gooddata/sdk-model";

import {
    getAutomationAlertFilters,
    getAutomationDashboardFilters,
    getAutomationDashboardFiltersByTab,
    getAutomationVisualizationFilters,
} from "../../../../../_staging/automation/index.js";
import { type ExtendedDashboardWidget } from "../../../../../model/types/layoutTypes.js";
import { removeIgnoredWidgetFilters } from "../../../../../model/utils/widgetFilters.js";
import { type IDashboardFilter } from "../../../../../types.js";
import { useAutomationsContext } from "../../../contexts/AutomationsContext.js";
import { dashboardFilterToFilterContextItem } from "../../filters/index.js";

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
    // without a dashboard export, the metadata keeps the selection that the widget exports store only in part
    const savedDashboardScheduleFilters =
        getAutomationDashboardFilters(automationToEdit) ??
        (widget ? undefined : automationToEdit?.metadata?.selectedFilters);

    // Convert saved filters to FilterContextItem[] with correct titles
    const savedFilterContextItems = useMemo(
        () =>
            savedDashboardScheduleFilters ??
            // without a widget, each widget export leaves out the filters its own widget ignores
            (widget || !automationToEdit
                ? savedWidgetScheduleFilterContextItems
                : getSavedWidgetExportFilters(
                      automationToEdit,
                      automationToEdit.exportDefinitions ?? [],
                      availableVisibleFilters,
                  )) ??
            convertSavedWidgetFilters(
                savedWidgetAlertFilters ?? savedWidgetScheduleFilters,
                availableVisibleFilters,
            ),
        [
            widget,
            automationToEdit,
            savedWidgetAlertFilters,
            savedWidgetScheduleFilters,
            savedWidgetScheduleFilterContextItems,
            savedDashboardScheduleFilters,
            availableVisibleFilters,
        ],
    );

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
            isDashboardDateFilterOfAnyType(savedFilter)
        ) {
            // If the visible filter is the common date filter and it's not all-time,
            // return the saved common date filter.
            // Common date filter is recognized by missing dateDataSet, so we need to strip it
            return dashboardFilterWithObjRef(savedFilter, undefined);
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
    const savedFiltersByTab =
        getAutomationDashboardFiltersByTab(automationToEdit) ??
        automationToEdit.metadata?.selectedFiltersByTab;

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

/**
 * Reconstructs the filters of the tabs an automation without a dashboard export sends widgets from. Each
 * tab takes the filters stored by its widget exports, the first export's where they overlap, matched as in
 * {@link getDefaultSelectedFiltersByTabForExistingAutomation}. Undefined when the automation has a
 * dashboard export or no export at all.
 *
 * @internal
 */
export function getDefaultSelectedFiltersByTabFromWidgetExports(
    automationToEdit: IAutomationMetadataObject | undefined,
    widgetTabMap: Record<string, string>,
    availableDashboardFiltersByTab: Record<string, FilterContextItem[]>,
    availableVisibleFiltersByTab: Record<string, IAutomationVisibleFilter[]>,
    commonDateFilterId?: string,
    isFilterRestricted: (filter: FilterContextItem, tabId: string) => boolean = () => false,
): Record<string, FilterContextItem[]> | undefined {
    const exportDefinitions = automationToEdit?.exportDefinitions ?? [];
    if (
        !automationToEdit ||
        exportDefinitions.length === 0 ||
        exportDefinitions.some(({ requestPayload }) =>
            isExportDefinitionDashboardRequestPayload(requestPayload),
        )
    ) {
        return undefined;
    }

    const exportDefinitionsByTab = exportDefinitions.reduce<Record<string, typeof exportDefinitions>>(
        (acc, exportDefinition) => {
            const { requestPayload } = exportDefinition;
            const widgetId = isExportDefinitionVisualizationObjectRequestPayload(requestPayload)
                ? requestPayload.content.widget
                : undefined;
            const tabId =
                widgetId && Object.hasOwn(widgetTabMap, widgetId) ? widgetTabMap[widgetId] : undefined;
            if (tabId) {
                acc[tabId] = [...(acc[tabId] ?? []), exportDefinition];
            }
            return acc;
        },
        {},
    );

    const savedVisibleFiltersByTab = automationToEdit.metadata?.visibleFiltersByTab;
    const savedVisibleFilters = automationToEdit.metadata?.visibleFilters ?? [];

    return Object.entries(exportDefinitionsByTab).reduce<Record<string, FilterContextItem[]>>(
        (acc, [tabId, tabExportDefinitions]) => {
            const savedFilters = getSavedWidgetExportFilters(
                automationToEdit,
                tabExportDefinitions,
                availableVisibleFiltersByTab[tabId],
            );

            acc[tabId] = withStoredRestrictedFilters(
                getDefaultSelectedFiltersByVisibleFilters(
                    savedVisibleFiltersByTab?.[tabId] ?? savedVisibleFilters,
                    availableDashboardFiltersByTab[tabId] ?? [],
                    savedFilters,
                    commonDateFilterId,
                ),
                savedFilters,
                (filter) => isFilterRestricted(filter, tabId),
            );
            return acc;
        },
        {},
    );
}

/**
 * The filters stored by the widget exports among the given export definitions, the first export's where
 * they overlap. Each export is read on its own, because the formats store their filters differently.
 */
function getSavedWidgetExportFilters(
    automation: IAutomationMetadataObject,
    exportDefinitions: NonNullable<IAutomationMetadataObject["exportDefinitions"]>,
    availableVisibleFilters: IAutomationVisibleFilter[] | undefined,
): FilterContextItem[] | undefined {
    const [first, ...rest] = exportDefinitions
        .filter(({ requestPayload }) => isExportDefinitionVisualizationObjectRequestPayload(requestPayload))
        .map((exportDefinition) => {
            const { executionFilters, filterContextItems } = getAutomationVisualizationFilters({
                ...automation,
                exportDefinitions: [exportDefinition],
            });
            return filterContextItems ?? convertSavedWidgetFilters(executionFilters, availableVisibleFilters);
        });
    return rest.reduce(withMissingFilters, first);
}

function withMissingFilters(
    filters: FilterContextItem[] | undefined,
    otherFilters: FilterContextItem[] | undefined,
): FilterContextItem[] | undefined {
    const presentIds = new Set(filters?.map(dashboardFilterLocalIdentifier));
    const missing = (otherFilters ?? []).filter((filter) => {
        const id = dashboardFilterLocalIdentifier(filter);
        return id !== undefined && !presentIds.has(id);
    });

    return missing.length > 0 ? [...(filters ?? []), ...missing] : filters;
}

function convertSavedWidgetFilters(
    filters: IFilter[] | undefined,
    availableVisibleFilters: IAutomationVisibleFilter[] | undefined,
): FilterContextItem[] | undefined {
    return filters
        ?.filter(isDashboardFilterOfAnyType)
        .map((filter) => convertAndSanitizeFilter(filter, availableVisibleFilters))
        .filter((item): item is FilterContextItem => item !== undefined);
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
