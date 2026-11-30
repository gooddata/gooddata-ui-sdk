// (C) 2026 GoodData Corporation

import {
    type DashboardAttachmentType,
    type IAutomationMetadataObject,
    type IExportDefinitionMetadataObject,
    type WidgetAttachmentType,
    idRef,
} from "@gooddata/sdk-model";

const definitionBase = (id: string, title: string) => ({
    type: "exportDefinition" as const,
    id,
    uri: id,
    ref: idRef(id, "exportDefinition"),
    title,
    description: "",
    production: true,
    deprecated: false,
    unlisted: false,
});

export const dashboardExport = (format: DashboardAttachmentType): IExportDefinitionMetadataObject => ({
    ...definitionBase(`dashboard-${format}`, "Stored dashboard title"),
    requestPayload: {
        type: "dashboard",
        fileName: "Portfolio overview",
        format,
        content: { dashboard: "dash" },
    },
});

const INSIGHT_FORMATS: WidgetAttachmentType[] = ["CSV", "CSV_RAW"];

// As the backend returns them: only CSV exports store the insight, the other formats repeat the widget id.
export const widgetExport = (
    widget: string | undefined,
    title: string,
    format: WidgetAttachmentType,
    visualizationObject = widget && !INSIGHT_FORMATS.includes(format) ? widget : `insight-${title}`,
): IExportDefinitionMetadataObject => ({
    ...definitionBase(`${title}-${format}`, title),
    requestPayload: {
        type: "visualizationObject",
        fileName: title,
        format,
        content: { visualizationObject, widget, dashboard: "dash" },
    },
});

export const automation = (
    exportDefinitions: IExportDefinitionMetadataObject[],
    overrides: Partial<IAutomationMetadataObject> = {},
): IAutomationMetadataObject => ({
    type: "automation",
    id: "automation",
    uri: "automation",
    ref: idRef("automation", "automation"),
    title: "Weekly portfolio pack",
    description: "",
    production: true,
    deprecated: false,
    unlisted: false,
    dashboard: { id: "dash", title: "Portfolio overview" },
    exportDefinitions,
    ...overrides,
});
