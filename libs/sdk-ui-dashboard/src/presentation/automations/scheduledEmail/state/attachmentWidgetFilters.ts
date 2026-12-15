// (C) 2026 GoodData Corporation

import {
    type FilterContextItem,
    type IAutomationMetadataObjectDefinition,
    type IExportDefinitionVisualizationObjectRequestPayload,
    type IFilter,
    type IInsight,
    type IInsightWidget,
    dashboardFilterLocalIdentifier,
    insightId,
    isDashboardCommonDateFilterOfAnyType,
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
    /**
     * Local identifier of the common date filter of the open tab; a widget on one of the given tabs
     * takes that of its own tab.
     */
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
    const tabCommonDateFilter = tab?.allFilters.find(isDashboardCommonDateFilterOfAnyType);
    return getAppliedWidgetExportFilters(
        tabFilters ?? filters,
        tab?.hiddenFilters ?? hiddenFilters,
        widget,
        insight,
        tabCommonDateFilter ? dashboardFilterLocalIdentifier(tabCommonDateFilter) : commonDateFilterId,
        storeFilters,
    );
}

export function isTabularExportWithoutWidget({
    format,
    content,
}: IExportDefinitionVisualizationObjectRequestPayload): boolean {
    return !content.widget && (format === "CSV" || format === "XLSX");
}

function findAttachmentWidget(
    requestPayload: IExportDefinitionVisualizationObjectRequestPayload,
    attachmentWidgets: IScheduledEmailDialogAttachmentWidget[] | undefined,
    dashboardId: string | undefined,
): IScheduledEmailDialogAttachmentWidget | undefined {
    const { content } = requestPayload;
    if (content.widget) {
        return attachmentWidgets?.find(({ widget }) => widget.identifier === content.widget);
    }
    if (
        !isTabularExportWithoutWidget(requestPayload) ||
        !dashboardId ||
        (content.dashboard && content.dashboard !== dashboardId)
    ) {
        return undefined;
    }
    return attachmentWidgets?.find(
        ({ insight }) => insight && insightId(insight) === content.visualizationObject,
    );
}

/**
 * The scope of {@link withAttachmentWidgetExportFilters}.
 */
export interface IAttachmentWidgetExportScope {
    /**
     * Only the widgets on these tabs change. All widgets change when it is undefined.
     */
    tabIds?: string[];
    /**
     * The dashboard of the automation. A tabular export without a widget changes only when it has no
     * dashboard or has this dashboard.
     */
    dashboardId: string | undefined;
}

/**
 * Applies the filter selection to a widget export whose widget and insight are known, with the filters of
 * its tab. Other export definitions stay as they are.
 *
 * A CSV or XLSX export without a widget identifier is saved as a tabular export. It takes the filters of
 * the first widget in tab and layout order that shows its insight.
 */
export function withAttachmentWidgetExportFilter(
    exportDefinition: AutomationExportDefinition,
    attachmentWidgets: IScheduledEmailDialogAttachmentWidget[] | undefined,
    selection: IAttachmentFilterSelection,
    { tabIds, dashboardId }: IAttachmentWidgetExportScope,
): AutomationExportDefinition {
    const { requestPayload } = exportDefinition;
    if (!isExportDefinitionVisualizationObjectRequestPayload(requestPayload)) {
        return exportDefinition;
    }
    const attachmentWidget = findAttachmentWidget(requestPayload, attachmentWidgets, dashboardId);
    if (!attachmentWidget?.insight || (tabIds && !tabIds.includes(attachmentWidget.tabId))) {
        return exportDefinition;
    }
    const filters = widgetExportFilters(
        // a tabular export takes the filters merged with the insight filters, as a CSV export does
        isTabularExportWithoutWidget(requestPayload) ? "CSV" : requestPayload.format,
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
}

/**
 * Applies {@link withAttachmentWidgetExportFilter} to every export definition of the schedule.
 */
export function withAttachmentWidgetExportFilters(
    exportDefinitions: AutomationExportDefinition[] | undefined,
    attachmentWidgets: IScheduledEmailDialogAttachmentWidget[] | undefined,
    selection: IAttachmentFilterSelection,
    scope: IAttachmentWidgetExportScope,
): AutomationExportDefinition[] | undefined {
    return exportDefinitions?.map((exportDefinition) =>
        withAttachmentWidgetExportFilter(exportDefinition, attachmentWidgets, selection, scope),
    );
}
