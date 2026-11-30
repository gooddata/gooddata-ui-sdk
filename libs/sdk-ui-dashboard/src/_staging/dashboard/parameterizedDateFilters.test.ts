// (C) 2026 GoodData Corporation

import { describe, expect, it } from "vitest";

import {
    type FilterContextItem,
    type IAutomationMetadataObject,
    type IExportDefinitionRequestPayload,
    type IFilter,
    idRef,
    newAllTimeDashboardDateFilter,
    newDashboardParameterizedDateFilter,
    newParameterizedDateFilter,
} from "@gooddata/sdk-model";

import { automationContainsDashboardParameterizedDateFilter } from "./parameterizedDateFilters.js";

const parameterizedDateFilter = newDashboardParameterizedDateFilter(idRef("period", "parameter"));

describe("automationContainsDashboardParameterizedDateFilter", () => {
    const automation = (requestPayload: IExportDefinitionRequestPayload): IAutomationMetadataObject => ({
        type: "automation",
        id: "automation",
        ref: idRef("automation", "automation"),
        uri: "automation",
        title: "",
        description: "",
        production: true,
        deprecated: false,
        unlisted: false,
        exportDefinitions: [
            {
                type: "exportDefinition",
                id: "export",
                ref: idRef("export", "exportDefinition"),
                uri: "export",
                title: "",
                description: "",
                production: true,
                deprecated: false,
                unlisted: false,
                requestPayload,
            },
        ],
    });
    const visualizationExport = (filters: IFilter[] | FilterContextItem[]) =>
        automation({
            type: "visualizationObject",
            fileName: "export",
            format: "XLSX",
            content: { visualizationObject: "visualization", filters },
        });
    const dashboardExport = (content: {
        filters?: FilterContextItem[];
        filtersByTab?: Record<string, FilterContextItem[]>;
    }) =>
        automation({
            type: "dashboard",
            fileName: "export",
            format: "PDF",
            content: { dashboard: "dashboard", ...content },
        });

    it.each<[string, IAutomationMetadataObject]>([
        ["the visualization export filter context items", visualizationExport([parameterizedDateFilter])],
        ["the dashboard export filters", dashboardExport({ filters: [parameterizedDateFilter] })],
        [
            "the dashboard export tab filters",
            dashboardExport({ filtersByTab: { tab: [parameterizedDateFilter] } }),
        ],
    ])("finds the filter in %s", (_desc, automation) => {
        expect(automationContainsDashboardParameterizedDateFilter(automation)).toBe(true);
    });

    it.each<[string, IAutomationMetadataObject | undefined]>([
        [
            "the execution filter of a visualization export",
            visualizationExport([
                newParameterizedDateFilter(idRef("closed", "dataSet"), idRef("period", "parameter")),
            ]),
        ],
        [
            "an automation with other filters",
            dashboardExport({ filtersByTab: { tab: [newAllTimeDashboardDateFilter()] } }),
        ],
        ["no automation", undefined],
    ])("finds nothing in %s", (_desc, automation) => {
        expect(automationContainsDashboardParameterizedDateFilter(automation)).toBe(false);
    });
});
