// (C) 2026 GoodData Corporation

import { describe, expect, it } from "vitest";

import {
    type DateFilterGranularity,
    type FilterContextItem,
    type IAutomationMetadataObjectDefinition,
    type IFilter,
    idRef,
    newAbsoluteDateFilter,
} from "@gooddata/sdk-model";

import { withOldAbsoluteDateFiltersAsDays } from "./scheduledExportDateFilters.js";

const absolute = (granularity: DateFilterGranularity): FilterContextItem => ({
    dateFilter: {
        type: "absolute",
        granularity,
        from: "2011-05-08",
        to: "2011-05-21",
        dataSet: idRef("dataset.date"),
        localIdentifier: "date-1",
    },
});

const relative: FilterContextItem = {
    dateFilter: { type: "relative", granularity: "GDC.time.week_us", from: -1, to: 0 },
};

const region: FilterContextItem = {
    attributeFilter: {
        displayForm: idRef("label.region"),
        negativeSelection: false,
        attributeElements: { uris: ["east"] },
        localIdentifier: "label.region",
    },
};

const schedule = (
    overrides: Partial<IAutomationMetadataObjectDefinition>,
): IAutomationMetadataObjectDefinition => ({
    type: "automation",
    title: "Schedule",
    ...overrides,
});

describe("withOldAbsoluteDateFiltersAsDays", () => {
    it("stores the day in the filters of a dashboard export", () => {
        const automation = schedule({
            exportDefinitions: [
                {
                    type: "exportDefinition",
                    title: "Dashboard",
                    requestPayload: {
                        type: "dashboard",
                        fileName: "Dashboard",
                        format: "PDF",
                        content: {
                            dashboard: "dashboard-1",
                            filters: [absolute("GDC.time.week_us"), relative, region],
                            filtersByTab: { tab: [absolute("GDC.time.week_us"), relative, region] },
                        },
                    },
                },
            ],
        });

        expect(withOldAbsoluteDateFiltersAsDays(automation).exportDefinitions?.[0].requestPayload).toEqual({
            type: "dashboard",
            fileName: "Dashboard",
            format: "PDF",
            content: {
                dashboard: "dashboard-1",
                filters: [absolute("GDC.time.date"), relative, region],
                filtersByTab: { tab: [absolute("GDC.time.date"), relative, region] },
            },
        });
    });

    it("stores the day in the dashboard filters of a widget export and keeps its execution filters", () => {
        const executionFilters: IFilter[] = [
            newAbsoluteDateFilter(idRef("dataset.date"), "2011-05-15", "2011-10-10"),
        ];
        const widgetExport = (filters: IFilter[] | FilterContextItem[]) => ({
            type: "exportDefinition" as const,
            title: "Widget",
            requestPayload: {
                type: "visualizationObject" as const,
                fileName: "Widget",
                format: "XLSX" as const,
                content: { visualizationObject: "insight-1", widget: "widget-1", filters },
            },
        });
        const automation = schedule({
            exportDefinitions: [
                widgetExport([absolute("GDC.time.month"), region]),
                widgetExport(executionFilters),
            ],
        });

        expect(withOldAbsoluteDateFiltersAsDays(automation).exportDefinitions).toEqual([
            widgetExport([absolute("GDC.time.date"), region]),
            widgetExport(executionFilters),
        ]);
    });

    it("stores the day in the selected filters", () => {
        const automation = schedule({
            metadata: {
                widget: "widget-1",
                selectedFilters: [absolute("GDC.time.quarter"), region],
                selectedFiltersByTab: { tab: [absolute("GDC.time.year")] },
            },
        });

        expect(withOldAbsoluteDateFiltersAsDays(automation).metadata).toEqual({
            widget: "widget-1",
            selectedFilters: [absolute("GDC.time.date"), region],
            selectedFiltersByTab: { tab: [absolute("GDC.time.date")] },
        });
    });
});
