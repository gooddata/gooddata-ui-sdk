// (C) 2026 GoodData Corporation

// @vitest-environment node

import { describe, expect, it } from "vitest";

import {
    type FilterContextItem,
    type IAutomationMetadataObjectDefinition,
    type IExportDefinitionDashboardContent,
    type IExportDefinitionRequestPayload,
    type IFilter,
    idRef,
    newDashboardParameterizedDateFilter,
} from "@gooddata/sdk-model";

import {
    getAutomationDashboardFilters,
    getAutomationDashboardFiltersByTab,
    getAutomationVisualizationFilters,
} from "./index.js";

const automationWith = (
    requestPayload: IExportDefinitionRequestPayload,
): IAutomationMetadataObjectDefinition => ({
    type: "automation",
    exportDefinitions: [{ type: "exportDefinition", requestPayload }],
});

const dashboardExport = (content: Omit<IExportDefinitionDashboardContent, "dashboard">) =>
    automationWith({
        type: "dashboard",
        fileName: "export",
        format: "PDF",
        content: { dashboard: "dashboard", ...content },
    });

const visualizationExport = (filters: FilterContextItem[] | IFilter[]) =>
    automationWith({
        type: "visualizationObject",
        fileName: "export",
        format: "XLSX",
        content: { visualizationObject: "visualization", filters },
    });

describe.each<[string, FilterContextItem]>([
    [
        "an absolute date filter with granularity",
        {
            dashboardAbsoluteGranularityDateFilter: {
                granularity: "GDC.time.month",
                from: "2026-01",
                to: "2026-03",
            },
        },
    ],
    ["a parameterized date filter", newDashboardParameterizedDateFilter(idRef("period", "parameter"))],
])("filters of export definitions with %s", (_kind, dateFilter) => {
    it("getAutomationDashboardFilters keeps the item", () => {
        expect(getAutomationDashboardFilters(dashboardExport({ filters: [dateFilter] }))).toEqual([
            dateFilter,
        ]);
    });

    it("getAutomationDashboardFiltersByTab keeps the item", () => {
        expect(
            getAutomationDashboardFiltersByTab(dashboardExport({ filtersByTab: { "tab-A": [dateFilter] } })),
        ).toEqual({ "tab-A": [dateFilter] });
    });

    it("getAutomationVisualizationFilters keeps the item", () => {
        expect(getAutomationVisualizationFilters(visualizationExport([dateFilter]))).toEqual({
            executionFilters: undefined,
            filterContextItems: [dateFilter],
        });
    });
});
