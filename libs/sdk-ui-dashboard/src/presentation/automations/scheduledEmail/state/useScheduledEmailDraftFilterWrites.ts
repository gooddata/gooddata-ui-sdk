// (C) 2026 GoodData Corporation

import { type Dispatch, type SetStateAction, useCallback, useMemo } from "react";

import {
    type FilterContextItem,
    type IAutomationMetadataObject,
    type IAutomationMetadataObjectDefinition,
    type IAutomationVisibleFilter,
    type IExportDefinitionVisualizationObjectRequestPayload,
    type IInsight,
    type IWidget,
    isExportDefinitionDashboardRequestPayload,
    isExportDefinitionVisualizationObjectRequestPayload,
    isInsightWidget,
} from "@gooddata/sdk-model";

import type { IAutomationFiltersTab } from "../../../../model/store/filtering/types.js";
import { useAutomationsContext } from "../../contexts/AutomationsContext.js";
import { useScheduledEmailDialogContext } from "../../contexts/ScheduledEmailDialogContext.js";
import {
    getAppliedDashboardFilters,
    getAppliedWidgetFilters,
    getVisibleFiltersByFilters,
    getVisibleFiltersByFiltersByTab,
} from "../../shared/filters/index.js";

import {
    isTabularExportWithoutWidget,
    withAttachmentWidgetExportFilter,
    withAttachmentWidgetExportFilters,
} from "./attachmentWidgetFilters.js";
import { widgetExportFilters } from "./exportDefinitions.js";
import { withSelectedFiltersMetadata } from "./selectedFiltersMetadata.js";

/**
 * Props for {@link useScheduledEmailDraftFilterWrites}.
 * @internal
 */
export interface IUseScheduledEmailDraftFilterWritesProps {
    setEditedAutomation: Dispatch<SetStateAction<IAutomationMetadataObjectDefinition>>;
    /** The schedule as it was loaded; the source of the visible-filter entries only it can name. */
    scheduledExportToEdit?: IAutomationMetadataObject;
    widget?: IWidget;
    insight?: IInsight;
    storeFilters: boolean;
    availableFiltersAsVisibleFilters?: IAutomationVisibleFilter[] | undefined;
    availableFiltersAsVisibleFiltersByTab?: Record<string, IAutomationVisibleFilter[]>;
    filtersByTab?: IAutomationFiltersTab[] | undefined;
}

/**
 * Owns the scheduled-export draft's filter writes: reconciling a new flat or per-tab filter
 * selection into the edited automation's export definitions and metadata.
 *
 * With a widget, the selection is written to the widget's exports and to exports without a widget;
 * exports of other widgets keep their filters. A CSV or XLSX export without a widget takes the filters of
 * the first widget of its insight, as with multiple attachments. Without a widget, it is written to the dashboard exports
 * and, with multiple attachments, to every widget export as well, each with the selection of its tab
 * without the filters it ignores.
 *
 * @internal
 */
export function useScheduledEmailDraftFilterWrites({
    setEditedAutomation,
    scheduledExportToEdit,
    widget,
    insight,
    storeFilters,
    availableFiltersAsVisibleFilters,
    availableFiltersAsVisibleFiltersByTab,
    filtersByTab,
}: IUseScheduledEmailDraftFilterWritesProps): {
    applyFiltersToDraft: (filters: FilterContextItem[], storeFiltersParam?: boolean) => void;
    applyFiltersByTabToDraft: (
        newFiltersByTab: Record<string, FilterContextItem[]>,
        storeFiltersParam?: boolean,
    ) => void;
} {
    const {
        hiddenFilters: dashboardHiddenFilters,
        commonDateFilterId,
        attachmentWidgets,
    } = useScheduledEmailDialogContext();
    const {
        isFilterRestricted,
        features: { enableScheduledExportMultipleAttachments },
    } = useAutomationsContext();
    // Read from the loaded schedule, not from the draft: turning the store-filters checkbox off
    // empties the draft's entries, and turning it back on must restore them.
    const restrictedFallback = useMemo(
        () => ({
            storedVisibleFilters: scheduledExportToEdit?.metadata?.visibleFilters,
            isFilterRestricted,
        }),
        [scheduledExportToEdit, isFilterRestricted],
    );
    const restrictedFallbackByTab = useMemo(
        () => ({
            storedVisibleFilters: scheduledExportToEdit?.metadata?.visibleFiltersByTab,
            isFilterRestricted,
        }),
        [scheduledExportToEdit, isFilterRestricted],
    );
    // Re-derived locally (not passed as a prop) so that the `if (isWidget)` branch below narrows
    // `widget`/`insight` via TS's aliased-condition control-flow analysis — this requires the boolean
    // to be declared from those exact variables in this same scope, same as in the parent.
    const isWidget = !!widget && !!insight;

    const applyFiltersToDraft = useCallback(
        (filters: FilterContextItem[], storeFiltersParam?: boolean) => {
            const shouldStoreFilters = storeFiltersParam ?? storeFilters;

            if (isWidget) {
                if (!isInsightWidget(widget)) {
                    return;
                }

                setEditedAutomation((s) => {
                    const appliedDashboardFilters = getAppliedDashboardFilters(
                        filters,
                        dashboardHiddenFilters,
                        true,
                    );
                    const appliedWidgetFiltersWithInsight = getAppliedWidgetFilters(
                        filters,
                        dashboardHiddenFilters,
                        widget,
                        insight,
                        commonDateFilterId,
                        true,
                    );

                    const appliedWidgetFiltersWithoutInsight = getAppliedWidgetFilters(
                        filters,
                        dashboardHiddenFilters,
                        widget,
                        insight,
                        commonDateFilterId,
                        false,
                    );
                    const visibleFilters = getVisibleFiltersByFilters(
                        filters,
                        availableFiltersAsVisibleFilters,
                        true,
                        restrictedFallback,
                    );

                    return {
                        ...s,
                        exportDefinitions: s.exportDefinitions?.map((exportDefinition) => {
                            if (
                                isExportDefinitionVisualizationObjectRequestPayload(
                                    exportDefinition.requestPayload,
                                ) &&
                                isTabularExportWithoutWidget(exportDefinition.requestPayload)
                            ) {
                                return withAttachmentWidgetExportFilter(
                                    exportDefinition,
                                    attachmentWidgets,
                                    {
                                        filters,
                                        hiddenFilters: dashboardHiddenFilters,
                                        commonDateFilterId,
                                        storeFilters: true,
                                    },
                                    { dashboardId: s.dashboard?.id },
                                );
                            }
                            if (
                                isExportDefinitionVisualizationObjectRequestPayload(
                                    exportDefinition.requestPayload,
                                ) &&
                                isExportOfWidgetOrNone(exportDefinition.requestPayload, widget.identifier)
                            ) {
                                const appliedFilters = widgetExportFilters(
                                    exportDefinition.requestPayload.format,
                                    {
                                        dashboardFilters: appliedDashboardFilters,
                                        widgetFilters: appliedWidgetFiltersWithoutInsight,
                                        widgetFiltersWithInsight: appliedWidgetFiltersWithInsight,
                                    },
                                );
                                return {
                                    ...exportDefinition,
                                    requestPayload: {
                                        ...exportDefinition.requestPayload,
                                        content: {
                                            ...exportDefinition.requestPayload.content,
                                            filters: appliedFilters,
                                        },
                                    },
                                };
                            } else {
                                return exportDefinition;
                            }
                        }),
                        metadata: {
                            ...s.metadata,
                            visibleFilters,
                        },
                    };
                });
            } else {
                setEditedAutomation((s) => {
                    const appliedFilters = getAppliedDashboardFilters(
                        filters,
                        dashboardHiddenFilters,
                        shouldStoreFilters,
                    );
                    const visibleFilters = getVisibleFiltersByFilters(
                        filters,
                        availableFiltersAsVisibleFilters,
                        shouldStoreFilters,
                        restrictedFallback,
                    );

                    const exportDefinitions = s.exportDefinitions?.map((exportDefinition) => {
                        if (isExportDefinitionDashboardRequestPayload(exportDefinition.requestPayload)) {
                            return {
                                ...exportDefinition,
                                requestPayload: {
                                    ...exportDefinition.requestPayload,
                                    content: {
                                        ...exportDefinition.requestPayload.content,
                                        filters: appliedFilters,
                                    },
                                },
                            };
                        } else {
                            return exportDefinition;
                        }
                    });

                    // with tabs, the widget exports follow the selection of their tab instead
                    if (!enableScheduledExportMultipleAttachments || filtersByTab) {
                        return { ...s, exportDefinitions, metadata: { ...s.metadata, visibleFilters } };
                    }
                    return withSelectedFiltersMetadata(
                        {
                            ...s,
                            exportDefinitions: withAttachmentWidgetExportFilters(
                                exportDefinitions,
                                attachmentWidgets,
                                {
                                    filters,
                                    hiddenFilters: dashboardHiddenFilters,
                                    commonDateFilterId,
                                    storeFilters: shouldStoreFilters,
                                },
                                { dashboardId: s.dashboard?.id },
                            ),
                            metadata: { ...s.metadata, visibleFilters },
                        },
                        { filters: appliedFilters },
                    );
                });
            }
        },
        [
            setEditedAutomation,
            dashboardHiddenFilters,
            availableFiltersAsVisibleFilters,
            storeFilters,
            widget,
            insight,
            isWidget,
            commonDateFilterId,
            restrictedFallback,
            enableScheduledExportMultipleAttachments,
            filtersByTab,
            attachmentWidgets,
        ],
    );

    // Callback for per-tab filter changes - updates state AND syncs to export definitions
    const applyFiltersByTabToDraft = useCallback(
        (newFiltersByTab: Record<string, FilterContextItem[]>, storeFiltersParam?: boolean) => {
            const shouldStoreFilters = storeFiltersParam ?? storeFilters;

            const newEffectiveFiltersByTab = shouldStoreFilters
                ? Object.entries(newFiltersByTab).reduce<Record<string, FilterContextItem[]>>(
                      (acc, [tabId, filters]) => {
                          const tabHiddenFilters =
                              filtersByTab?.find((tab) => tab.tabId === tabId)?.hiddenFilters ?? [];
                          const appliedFilters = getAppliedDashboardFilters(
                              filters ?? [],
                              tabHiddenFilters,
                              true,
                          );
                          if (appliedFilters) {
                              acc[tabId] = appliedFilters;
                          }
                          return acc;
                      },
                      {},
                  )
                : undefined;

            const newVisibleFiltersByTab = getVisibleFiltersByFiltersByTab(
                newFiltersByTab,
                availableFiltersAsVisibleFiltersByTab,
                shouldStoreFilters,
                restrictedFallbackByTab,
            );

            // Sync to export definitions AND metadata
            setEditedAutomation((s) => {
                const exportDefinitions = s.exportDefinitions?.map((exportDefinition) => {
                    if (isExportDefinitionDashboardRequestPayload(exportDefinition.requestPayload)) {
                        return {
                            ...exportDefinition,
                            requestPayload: {
                                ...exportDefinition.requestPayload,
                                content: {
                                    ...exportDefinition.requestPayload.content,
                                    filtersByTab: newEffectiveFiltersByTab,
                                },
                            },
                        };
                    }
                    return exportDefinition;
                });
                const metadata = { ...s.metadata, visibleFiltersByTab: newVisibleFiltersByTab };
                if (!enableScheduledExportMultipleAttachments) {
                    return { ...s, exportDefinitions, metadata };
                }
                return withSelectedFiltersMetadata(
                    {
                        ...s,
                        exportDefinitions: withAttachmentWidgetExportFilters(
                            exportDefinitions,
                            attachmentWidgets,
                            {
                                filters: [],
                                filtersByTab: newFiltersByTab,
                                tabs: filtersByTab,
                                hiddenFilters: dashboardHiddenFilters,
                                commonDateFilterId,
                                storeFilters: shouldStoreFilters,
                            },
                            { tabIds: Object.keys(newFiltersByTab), dashboardId: s.dashboard?.id },
                        ),
                        metadata,
                    },
                    { filtersByTab: newEffectiveFiltersByTab },
                );
            });
        },
        [
            storeFilters,
            setEditedAutomation,
            availableFiltersAsVisibleFiltersByTab,
            filtersByTab,
            restrictedFallbackByTab,
            enableScheduledExportMultipleAttachments,
            attachmentWidgets,
            dashboardHiddenFilters,
            commonDateFilterId,
        ],
    );

    return { applyFiltersToDraft, applyFiltersByTabToDraft };
}

function isExportOfWidgetOrNone(
    { content }: IExportDefinitionVisualizationObjectRequestPayload,
    widgetId: string,
): boolean {
    return !content.widget || content.widget === widgetId;
}
