// (C) 2026 GoodData Corporation

// @vitest-environment node

import { describe, expect, it } from "vitest";

import {
    type FilterContextItem,
    type IAutomationMetadataObject,
    type IExportDefinitionVisualizationObjectContent,
    type WidgetAttachmentType,
    dashboardFilterLocalIdentifier,
    idRef,
    newPositiveAttributeFilter,
    newRelativeDashboardDateFilter,
} from "@gooddata/sdk-model";

import { getDefaultSelectedFiltersByTabFromWidgetExports } from "./useDefaultSelectedFiltersForExistingAutomation.js";

const attributeFilter = (localIdentifier: string, element = "excluded"): FilterContextItem => ({
    attributeFilter: {
        localIdentifier,
        displayForm: idRef(`df-${localIdentifier}`),
        negativeSelection: true,
        attributeElements: { uris: [`/${element}`] },
    },
});

const region = attributeFilter("region");
const product = attributeFilter("product");
const commonDate = newRelativeDashboardDateFilter("GDC.time.month", -2, 0, undefined, "date");

const widgetExport = (
    widget: string,
    format: WidgetAttachmentType,
    filters: IExportDefinitionVisualizationObjectContent["filters"],
) => ({
    type: "exportDefinition",
    title: widget,
    requestPayload: {
        type: "visualizationObject",
        fileName: widget,
        format,
        content: { visualizationObject: "insight-1", widget, filters },
    },
});

const visibleFilters = [
    { localIdentifier: "region", title: "Region" },
    { localIdentifier: "product", title: "Product" },
    { localIdentifier: "date", title: "Date" },
];

const restore = (exportDefinitions: ReturnType<typeof widgetExport>[]) =>
    getDefaultSelectedFiltersByTabFromWidgetExports(
        {
            type: "automation",
            id: "schedule-1",
            metadata: { visibleFiltersByTab: { "tab-1": visibleFilters } },
            exportDefinitions,
        } as unknown as IAutomationMetadataObject,
        { w1: "tab-1", w2: "tab-1" },
        { "tab-1": [region, product, commonDate] },
        { "tab-1": visibleFilters },
        "date",
    );

describe("getDefaultSelectedFiltersByTabFromWidgetExports", () => {
    it("takes the filters the first widget export on a tab lacks from the other exports on it", () => {
        expect(
            restore([
                widgetExport("w1", "PNG", [region]),
                widgetExport("w2", "PNG", [attributeFilter("region", "other"), product, commonDate]),
            ]),
        ).toEqual({ "tab-1": [region, product, commonDate] });
    });

    it("reads each widget export on a tab in the format it stores its filters", () => {
        const result = restore([
            widgetExport("w1", "PNG", [region]),
            widgetExport("w2", "CSV_RAW", [
                newPositiveAttributeFilter(idRef("df-product"), ["/a"], "product"),
            ]),
        ]);

        expect(result?.["tab-1"].map(dashboardFilterLocalIdentifier)).toEqual(["region", "product"]);
    });
});
