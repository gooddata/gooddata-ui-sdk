// (C) 2026 GoodData Corporation

import { describe, expect, it } from "vitest";

import {
    type IAutomationMetadataObject,
    type IExportDefinitionMetadataObject,
    type IInsight,
    type IInsightWidget,
    idRef,
} from "@gooddata/sdk-model";

import { getAutomationInteractionAttachments } from "./automationInteractionAttachments.js";

const insight = (id: string, visualizationUrl: string): IInsight => ({
    insight: {
        identifier: id,
        uri: `/${id}`,
        ref: idRef(id, "insight"),
        title: id,
        visualizationUrl,
        buckets: [],
        filters: [],
        sorts: [],
        properties: {},
    },
});

const widget = (id: string, insightId: string): IInsightWidget => ({
    type: "insight",
    insight: idRef(insightId, "insight"),
    ref: idRef(id),
    uri: `/${id}`,
    identifier: id,
    title: id,
    description: "",
    ignoreDashboardFilters: [],
    drills: [],
});

const exportDefinition = (
    requestPayload: IExportDefinitionMetadataObject["requestPayload"],
): IExportDefinitionMetadataObject => ({
    type: "exportDefinition",
    id: "export",
    ref: idRef("export", "exportDefinition"),
    uri: "/export",
    title: "",
    description: "",
    production: true,
    deprecated: false,
    unlisted: false,
    requestPayload,
});

const dashboardExport = (format: "PDF" | "XLSX") =>
    exportDefinition({
        type: "dashboard",
        fileName: "dashboard",
        format,
        content: { dashboard: "dashboard" },
    });

const widgetExport = (
    widgetId: string | undefined,
    format: "PNG" | "XLSX" | "CSV_RAW",
    visualizationObject = "insight",
) =>
    exportDefinition({
        type: "visualizationObject",
        fileName: "widget",
        format,
        content: { visualizationObject, widget: widgetId, dashboard: "dashboard" },
    });

const schedule = (exportDefinitions: IExportDefinitionMetadataObject[]): IAutomationMetadataObject => ({
    type: "automation",
    id: "schedule",
    ref: idRef("schedule", "automation"),
    uri: "/schedule",
    title: "",
    description: "",
    production: true,
    deprecated: false,
    unlisted: false,
    exportDefinitions,
});

const WIDGETS = [widget("table-widget", "table-insight"), widget("chart-widget", "chart-insight")];
const INSIGHTS = [insight("table-insight", "local:table"), insight("chart-insight", "local:column")];

describe("getAutomationInteractionAttachments", () => {
    it("lists the formats of a dashboard schedule", () => {
        expect(
            getAutomationInteractionAttachments(
                schedule([dashboardExport("PDF"), dashboardExport("XLSX")]),
                WIDGETS,
                INSIGHTS,
            ),
        ).toEqual([{ object_type: "dashboard", formats: ["PDF", "XLSX"] }]);
    });

    it("lists the visualization type and the formats of a widget schedule", () => {
        expect(
            getAutomationInteractionAttachments(
                schedule([widgetExport("table-widget", "PNG"), widgetExport("table-widget", "XLSX")]),
                WIDGETS,
                INSIGHTS,
            ),
        ).toEqual([{ object_type: "widget", visualization_type: "local:table", formats: ["PNG", "XLSX"] }]);
    });

    it("lists every object of a schedule once, the dashboard first", () => {
        expect(
            getAutomationInteractionAttachments(
                schedule([
                    widgetExport("chart-widget", "PNG"),
                    dashboardExport("PDF"),
                    widgetExport("table-widget", "XLSX"),
                    widgetExport("chart-widget", "CSV_RAW"),
                ]),
                WIDGETS,
                INSIGHTS,
            ),
        ).toEqual([
            { object_type: "dashboard", formats: ["PDF"] },
            { object_type: "widget", visualization_type: "local:column", formats: ["PNG", "CSV_RAW"] },
            { object_type: "widget", visualization_type: "local:table", formats: ["XLSX"] },
        ]);
    });

    it("leaves out the visualization type of a widget that is not on the dashboard", () => {
        expect(
            getAutomationInteractionAttachments(
                schedule([widgetExport("removed-widget", "PNG"), widgetExport(undefined, "CSV_RAW")]),
                WIDGETS,
                INSIGHTS,
            ),
        ).toEqual([
            { object_type: "widget", formats: ["PNG"] },
            { object_type: "widget", formats: ["CSV_RAW"] },
        ]);
    });

    it("groups the exports stored without a widget by their visualization object", () => {
        expect(
            getAutomationInteractionAttachments(
                schedule([
                    widgetExport(undefined, "CSV_RAW", "insight-1"),
                    widgetExport(undefined, "CSV_RAW", "insight-2"),
                    widgetExport(undefined, "XLSX", "insight-1"),
                ]),
                WIDGETS,
                INSIGHTS,
            ),
        ).toEqual([
            { object_type: "widget", formats: ["CSV_RAW", "XLSX"] },
            { object_type: "widget", formats: ["CSV_RAW"] },
        ]);
    });

    it("lists nothing for a schedule without export definitions", () => {
        expect(getAutomationInteractionAttachments(schedule([]), WIDGETS, INSIGHTS)).toEqual([]);
    });
});
