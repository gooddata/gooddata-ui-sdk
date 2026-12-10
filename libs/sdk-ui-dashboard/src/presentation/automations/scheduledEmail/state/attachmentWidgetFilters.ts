// (C) 2026 GoodData Corporation

import {
    type FilterContextItem,
    type IAutomationMetadataObjectDefinition,
    type IFilter,
    type IInsight,
    type IInsightWidget,
    isExportDefinitionVisualizationObjectRequestPayload,
} from "@gooddata/sdk-model";

import type { IAutomationFiltersTab } from "../../../../model/store/filtering/types.js";
import { type IScheduledEmailDialogAttachmentWidget } from "../../contexts/ScheduledEmailDialogContext.js";
import { getAppliedWidgetExportFilters } from "../../shared/filters/index.js";

import { widgetExportFilters } from "./exportDefinitions.js";

type AutomationExportDefinition = NonNullable<
    IAutomationMetadataObjectDefinition["exportDefinitions"]
>[number];

/**
 * The filter selection of the dialog that the widget exports of a schedule follow.
 */
export interface IAttachmentFilterSelection {
    /**
     * The selected filters of a dashboard without tabs, and of a widget on none of the given tabs.
     */
    filters: FilterContextItem[];
    /**
     * The selected filters per tab, on a dashboard with tabs.
     */
    filtersByTab?: Record<string, FilterContextItem[]>;
    /**
     * The tabs of a dashboard with tabs, with their hidden filters.
     */
    tabs?: IAutomationFiltersTab[];
    /**
     * The hidden filters of a dashboard without tabs.
     */
    hiddenFilters: FilterContextItem[];
    commonDateFilterId: string | undefined;
    storeFilters: boolean;
}

/**
 * The filters a widget export stores: the selection of the widget's tab without the filters the widget
 * ignores. All are undefined when the schedule does not store filters.
 */
export function getAttachmentWidgetExportFilters(
    widget: IInsightWidget,
    insight: IInsight,
    tabId: string | undefined,
    {
        filters,
        filtersByTab,
        tabs,
        hiddenFilters,
        commonDateFilterId,
        storeFilters,
    }: IAttachmentFilterSelection,
): {
    dashboardFilters: FilterContextItem[] | undefined;
    widgetFilters: IFilter[] | undefined;
    widgetFiltersWithInsight: IFilter[] | undefined;
} {
    const tab = tabId ? tabs?.find((candidate) => candidate.tabId === tabId) : undefined;
    // a tab without a selection of its own takes its defaults, as the Filters tab shows them
    const tabFilters =
        tabId && filtersByTab && Object.hasOwn(filtersByTab, tabId)
            ? filtersByTab[tabId]
            : tab?.defaultSelectedFilters;
    return getAppliedWidgetExportFilters(
        tabFilters ?? filters,
        tab?.hiddenFilters ?? hiddenFilters,
        widget,
        insight,
        commonDateFilterId,
        storeFilters,
    );
}

/**
 * Applies the filter selection to every widget export of the schedule whose widget and insight are known,
 * each with the filters of its tab. With `tabIds`, only the widgets on those tabs change. The other
 * export definitions stay as they are, and so does a raw CSV export of a widget on another tab than the
 * open one, because the save can rebuild the query of a raw CSV export only for the open tab.
 */
export function withAttachmentWidgetExportFilters(
    exportDefinitions: AutomationExportDefinition[] | undefined,
    attachmentWidgets: IScheduledEmailDialogAttachmentWidget[] | undefined,
    selection: IAttachmentFilterSelection,
    tabIds?: string[],
): AutomationExportDefinition[] | undefined {
    return exportDefinitions?.map((exportDefinition) => {
        const { requestPayload } = exportDefinition;
        if (!isExportDefinitionVisualizationObjectRequestPayload(requestPayload)) {
            return exportDefinition;
        }
        const attachmentWidget = attachmentWidgets?.find(
            ({ widget }) => widget.identifier === requestPayload.content.widget,
        );
        if (
            !attachmentWidget?.insight ||
            (tabIds && !tabIds.includes(attachmentWidget.tabId)) ||
            (requestPayload.format === "CSV_RAW" && !attachmentWidget.isOnActiveTab)
        ) {
            return exportDefinition;
        }
        const filters = widgetExportFilters(
            requestPayload.format,
            getAttachmentWidgetExportFilters(
                attachmentWidget.widget,
                attachmentWidget.insight,
                attachmentWidget.tabId,
                selection,
            ),
        );
        const { filters: _filters, ...content } = requestPayload.content;
        return {
            ...exportDefinition,
            requestPayload: { ...requestPayload, content: filters ? { ...content, filters } : content },
        };
    });
}
