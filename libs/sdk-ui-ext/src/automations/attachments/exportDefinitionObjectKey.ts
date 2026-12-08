// (C) 2026 GoodData Corporation

import {
    type IExportDefinitionRequestPayload,
    isExportDefinitionDashboardRequestPayload,
} from "@gooddata/sdk-model";

/**
 * Key of the dashboard among the objects an automation sends.
 *
 * @internal
 */
export const DASHBOARD_EXPORT_OBJECT_KEY = "dashboard";

/**
 * Key of the widget with the given identifier among the objects an automation sends.
 *
 * @internal
 */
export function getWidgetExportObjectKey(widgetIdentifier: string): string {
    return `widget:${widgetIdentifier}`;
}

/**
 * Key of the object an export definition of an automation sends. Export definitions with the same key
 * are one attachment: the dashboard, one widget, or, for an export stored without a widget, its
 * visualization object. An export stored with neither is an attachment of its own.
 *
 * @internal
 */
export function getExportDefinitionObjectKey(exportDefinition: {
    id?: string;
    requestPayload: IExportDefinitionRequestPayload;
}): string {
    const { requestPayload } = exportDefinition;
    if (isExportDefinitionDashboardRequestPayload(requestPayload)) {
        return DASHBOARD_EXPORT_OBJECT_KEY;
    }
    const { widget, visualizationObject } = requestPayload.content;
    if (widget) {
        return getWidgetExportObjectKey(widget);
    }
    return visualizationObject
        ? `visualizationObject:${visualizationObject}`
        : `exportDefinition:${exportDefinition.id ?? ""}`;
}
