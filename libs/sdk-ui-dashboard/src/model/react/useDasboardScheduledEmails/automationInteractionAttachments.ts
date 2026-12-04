// (C) 2026 GoodData Corporation

import {
    type IAutomationMetadataObject,
    type IInsight,
    areObjRefsEqual,
    isExportDefinitionVisualizationObjectRequestPayload,
    isInsightWidget,
} from "@gooddata/sdk-model";

import { type AutomationInteractionAttachment } from "../../events/userInteraction.js";
import { type ExtendedDashboardWidget } from "../../types/layoutTypes.js";

/**
 * Lists the objects a scheduled export sends, each with its formats: the dashboard first, then
 * every widget in the order of its first export definition.
 */
export function getAutomationInteractionAttachments(
    scheduledEmail: IAutomationMetadataObject,
    widgets: ExtendedDashboardWidget[],
    insights: IInsight[],
): AutomationInteractionAttachment[] {
    const dashboard: AutomationInteractionAttachment = { object_type: "dashboard", formats: [] };
    const byWidgetId = new Map<string, AutomationInteractionAttachment>();

    for (const { requestPayload } of scheduledEmail.exportDefinitions ?? []) {
        if (!isExportDefinitionVisualizationObjectRequestPayload(requestPayload)) {
            dashboard.formats.push(requestPayload.format);
            continue;
        }
        const widgetId = requestPayload.content.widget ?? "";
        const attachment = byWidgetId.get(widgetId) ?? newWidgetAttachment(widgetId, widgets, insights);
        attachment.formats.push(requestPayload.format);
        byWidgetId.set(widgetId, attachment);
    }

    return [...(dashboard.formats.length > 0 ? [dashboard] : []), ...byWidgetId.values()];
}

function newWidgetAttachment(
    widgetId: string,
    widgets: ExtendedDashboardWidget[],
    insights: IInsight[],
): AutomationInteractionAttachment {
    const widget = widgets.find((candidate) => candidate.identifier === widgetId);
    const insight = isInsightWidget(widget)
        ? insights.find((candidate) => areObjRefsEqual(candidate.insight.ref, widget.insight))
        : undefined;
    return {
        object_type: "widget",
        ...(insight ? { visualization_type: insight.insight.visualizationUrl } : {}),
        formats: [],
    };
}
