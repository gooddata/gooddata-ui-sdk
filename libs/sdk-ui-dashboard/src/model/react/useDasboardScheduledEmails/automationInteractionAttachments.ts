// (C) 2026 GoodData Corporation

import {
    type IAutomationMetadataObject,
    type IInsight,
    areObjRefsEqual,
    isExportDefinitionVisualizationObjectRequestPayload,
    isInsightWidget,
} from "@gooddata/sdk-model";
import { getExportDefinitionObjectKey } from "@gooddata/sdk-ui-ext";

import { type AutomationInteractionAttachment } from "../../events/userInteraction.js";
import { type ExtendedDashboardWidget } from "../../types/layoutTypes.js";

/**
 * Lists the objects a scheduled export sends, each with its formats: the dashboard first, then
 * every widget in the order of its first export definition. Export definitions are grouped by the
 * object key the schedule lists and the schedule dialog use.
 */
export function getAutomationInteractionAttachments(
    scheduledEmail: IAutomationMetadataObject,
    widgets: ExtendedDashboardWidget[],
    insights: IInsight[],
): AutomationInteractionAttachment[] {
    const dashboard: AutomationInteractionAttachment = { object_type: "dashboard", formats: [] };
    const byObjectKey = new Map<string, AutomationInteractionAttachment>();

    for (const exportDefinition of scheduledEmail.exportDefinitions ?? []) {
        const { requestPayload } = exportDefinition;
        if (!isExportDefinitionVisualizationObjectRequestPayload(requestPayload)) {
            dashboard.formats.push(requestPayload.format);
            continue;
        }
        const key = getExportDefinitionObjectKey(exportDefinition);
        const attachment =
            byObjectKey.get(key) ?? newWidgetAttachment(requestPayload.content.widget, widgets, insights);
        attachment.formats.push(requestPayload.format);
        byObjectKey.set(key, attachment);
    }

    return [...(dashboard.formats.length > 0 ? [dashboard] : []), ...byObjectKey.values()];
}

function newWidgetAttachment(
    widgetId: string | undefined,
    widgets: ExtendedDashboardWidget[],
    insights: IInsight[],
): AutomationInteractionAttachment {
    const widget = widgetId ? widgets.find((candidate) => candidate.identifier === widgetId) : undefined;
    const insight = isInsightWidget(widget)
        ? insights.find((candidate) => areObjRefsEqual(candidate.insight.ref, widget.insight))
        : undefined;
    return {
        object_type: "widget",
        ...(insight ? { visualization_type: insight.insight.visualizationUrl } : {}),
        formats: [],
    };
}
