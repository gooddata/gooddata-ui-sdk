// (C) 2026 GoodData Corporation

import { describe, expect, it } from "vitest";

import {
    type FilterContextItem,
    type IAutomationMetadataObjectDefinition,
    type IExportDefinitionMetadataObjectDefinition,
    idRef,
} from "@gooddata/sdk-model";

import { withSelectedFiltersMetadata } from "./selectedFiltersMetadata.js";

const region: FilterContextItem = {
    attributeFilter: {
        displayForm: idRef("label.region"),
        negativeSelection: false,
        attributeElements: { uris: ["east"] },
        localIdentifier: "label.region",
    },
};

const widgetExport: IExportDefinitionMetadataObjectDefinition = {
    type: "exportDefinition",
    title: "Widget",
    requestPayload: {
        type: "visualizationObject",
        fileName: "Widget",
        format: "PNG",
        content: { visualizationObject: "insight-1", widget: "widget-1", filters: [] },
    },
};

const dashboardExport: IExportDefinitionMetadataObjectDefinition = {
    type: "exportDefinition",
    title: "Dashboard",
    requestPayload: {
        type: "dashboard",
        fileName: "Dashboard",
        format: "PDF",
        content: { dashboard: "dashboard-1", filters: [region] },
    },
};

const schedule = (
    exportDefinitions: IExportDefinitionMetadataObjectDefinition[],
    metadata?: IAutomationMetadataObjectDefinition["metadata"],
): IAutomationMetadataObjectDefinition => ({
    type: "automation",
    exportDefinitions,
    ...(metadata ? { metadata } : {}),
});

describe("withSelectedFiltersMetadata", () => {
    it("keeps the selection of a schedule without a dashboard export", () => {
        const result = withSelectedFiltersMetadata(schedule([widgetExport], { visibleFilters: [] }), {
            filters: [region],
        });

        expect(result.metadata).toEqual({ visibleFilters: [], selectedFilters: [region] });
    });

    it("keeps the selection of each tab on a dashboard with tabs", () => {
        const result = withSelectedFiltersMetadata(schedule([widgetExport]), {
            filters: [],
            filtersByTab: { "tab-1": [region] },
        });

        expect(result.metadata).toEqual({ selectedFiltersByTab: { "tab-1": [region] } });
    });

    it("keeps no selection once the schedule has a dashboard export", () => {
        const result = withSelectedFiltersMetadata(
            schedule([widgetExport, dashboardExport], { selectedFilters: [region] }),
            { filters: [region] },
        );

        expect(result.metadata).toEqual({});
    });

    it("keeps no selection when the schedule does not store filters", () => {
        const result = withSelectedFiltersMetadata(
            schedule([widgetExport], { selectedFiltersByTab: { "tab-1": [region] } }),
            {},
        );

        expect(result.metadata).toEqual({});
    });

    it("returns the schedule as it is when it has nothing to keep", () => {
        const automation = schedule([dashboardExport]);

        expect(withSelectedFiltersMetadata(automation, { filters: [region] })).toBe(automation);
    });
});
