// (C) 2026 GoodData Corporation

import { renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
    type FilterContextItem,
    type IAutomationMetadataObject,
    type IInsightWidget,
    idRef,
} from "@gooddata/sdk-model";

const { mockUseAutomationsContext } = vi.hoisted(() => ({ mockUseAutomationsContext: vi.fn() }));

vi.mock("../../contexts/AutomationsContext.js", () => ({
    useAutomationsContext: mockUseAutomationsContext,
}));

// Filter naming needs intl and the catalog, which the filters under test do not depend on.
vi.mock("./hooks/useAutomationVisibleFilters.js", () => ({
    useAutomationVisibleFilters: () => [],
    useAutomationVisibleFiltersByTab: () => ({}),
}));

import { useAutomationFiltersSelect } from "./useAutomationFiltersSelect.js";

const attributeFilter = (displayForm: string): FilterContextItem => ({
    attributeFilter: {
        displayForm: idRef(displayForm),
        negativeSelection: true,
        attributeElements: { uris: ["excluded"] },
        localIdentifier: displayForm,
    },
});

const region = attributeFilter("label.region");
const product = attributeFilter("label.product");

const widget: IInsightWidget = {
    type: "insight",
    insight: idRef("insight-1", "insight"),
    ignoreDashboardFilters: [{ type: "attributeFilterReference", displayForm: idRef("label.product") }],
    drills: [],
    title: "Widget",
    description: "",
    ref: idRef("widget-1"),
    uri: "/widget-1",
    identifier: "widget-1",
};

beforeEach(() => {
    mockUseAutomationsContext.mockReturnValue({
        availableFilters: [region, product],
        defaultSelectedFilters: [region, product],
        automationAvailableFilters: [region, product],
        automationFiltersByTab: [],
        commonDateFilterId: undefined,
        isFilterRestricted: () => false,
        parameters: { enabled: false },
        widgetLocalIdToTabIdMap: {},
    });
});

describe("useAutomationFiltersSelect — filtersIgnoredByWidget", () => {
    it("returns the default selected filters the widget ignores", () => {
        const { result } = renderHook(() => useAutomationFiltersSelect({ widget }));

        expect(result.current.filtersForNewAutomation).toEqual([region]);
        expect(result.current.filtersIgnoredByWidget).toEqual([product]);
    });

    it("returns none without a widget", () => {
        const { result } = renderHook(() => useAutomationFiltersSelect({}));

        expect(result.current.filtersIgnoredByWidget).toEqual([]);
    });
});

describe("useAutomationFiltersSelect — stored filters", () => {
    it("stores the filters of a new automation only when asked to", () => {
        const { result: byDefault } = renderHook(() => useAutomationFiltersSelect({}));
        const { result: asked } = renderHook(() =>
            useAutomationFiltersSelect({ storeFiltersByDefault: true }),
        );

        expect(byDefault.current.storeFilters).toBe(false);
        expect(asked.current.storeFilters).toBe(true);
    });

    it("shows the stored filters of a widget-only schedule on the tab of its widget and the defaults on the others", () => {
        mockUseAutomationsContext.mockReturnValue({
            availableFilters: [region, product],
            defaultSelectedFilters: [region, product],
            automationAvailableFilters: [region, product],
            automationFiltersByTab: [
                {
                    tabId: "tab-1",
                    availableFilters: [region, product],
                    defaultSelectedFilters: [region, product],
                },
                { tabId: "tab-2", availableFilters: [product], defaultSelectedFilters: [product] },
            ],
            commonDateFilterId: undefined,
            isFilterRestricted: () => false,
            parameters: { enabled: false },
            widgetLocalIdToTabIdMap: { "widget-1": "tab-1" },
        });
        const widgetSchedule = {
            type: "automation",
            id: "schedule-1",
            metadata: { visibleFilters: [{ localIdentifier: "label.region", title: "Region" }] },
            exportDefinitions: [
                {
                    type: "exportDefinition",
                    title: "Widget",
                    requestPayload: {
                        type: "visualizationObject",
                        fileName: "Widget",
                        format: "PNG",
                        content: { visualizationObject: "insight-1", widget: "widget-1", filters: [region] },
                    },
                },
            ],
        } as unknown as IAutomationMetadataObject;

        const { result } = renderHook(() =>
            useAutomationFiltersSelect({
                automationToEdit: widgetSchedule,
                showsWidgetExportFiltersByTab: true,
            }),
        );
        const { result: withoutWidgetExportFilters } = renderHook(() =>
            useAutomationFiltersSelect({ automationToEdit: widgetSchedule }),
        );

        expect(result.current.storeFilters).toBe(true);
        expect(result.current.editedAutomationFiltersByTab).toEqual({
            "tab-1": [region],
            "tab-2": [product],
        });
        expect(withoutWidgetExportFilters.current.editedAutomationFiltersByTab).toBeUndefined();
    });

    it("shows the stored filters of each widget export on the tab of its widget", () => {
        const date = attributeFilter("label.date");
        mockUseAutomationsContext.mockReturnValue({
            availableFilters: [region, product],
            defaultSelectedFilters: [region, product],
            automationAvailableFilters: [region, product],
            automationFiltersByTab: [
                { tabId: "tab-1", availableFilters: [region, product], defaultSelectedFilters: [] },
                { tabId: "tab-2", availableFilters: [product, date], defaultSelectedFilters: [] },
                { tabId: "tab-3", availableFilters: [region], defaultSelectedFilters: [region] },
            ],
            commonDateFilterId: undefined,
            isFilterRestricted: () => false,
            parameters: { enabled: false },
            widgetLocalIdToTabIdMap: { "widget-1": "tab-1", "widget-2": "tab-2" },
        });
        const widgetExport = (widgetId: string, filters: FilterContextItem[]) => ({
            type: "exportDefinition",
            title: widgetId,
            requestPayload: {
                type: "visualizationObject",
                fileName: widgetId,
                format: "PNG",
                content: { visualizationObject: "insight-1", widget: widgetId, filters },
            },
        });
        const widgetSchedule = {
            type: "automation",
            id: "schedule-1",
            metadata: {
                visibleFilters: [{ localIdentifier: "label.region", title: "Region" }],
                visibleFiltersByTab: {
                    "tab-1": [
                        { localIdentifier: "label.region", title: "Region" },
                        { localIdentifier: "label.product", title: "Product" },
                    ],
                    "tab-2": [
                        { localIdentifier: "label.product", title: "Product" },
                        { localIdentifier: "label.date", title: "Date" },
                    ],
                },
            },
            exportDefinitions: [
                widgetExport("widget-1", [region]),
                widgetExport("widget-2", [product, date]),
            ],
        } as unknown as IAutomationMetadataObject;

        const { result } = renderHook(() =>
            useAutomationFiltersSelect({
                automationToEdit: widgetSchedule,
                showsWidgetExportFiltersByTab: true,
            }),
        );

        expect(result.current.editedAutomationFiltersByTab).toEqual({
            "tab-1": [region],
            "tab-2": [product, date],
            "tab-3": [region],
        });
    });

    it("shows the stored filters of all widget exports on a dashboard without tabs", () => {
        const widgetExport = (widgetId: string, filters: FilterContextItem[]) => ({
            type: "exportDefinition",
            title: widgetId,
            requestPayload: {
                type: "visualizationObject",
                fileName: widgetId,
                format: "PNG",
                content: { visualizationObject: "insight-1", widget: widgetId, filters },
            },
        });
        const widgetsSchedule = {
            type: "automation",
            id: "schedule-1",
            metadata: {
                visibleFilters: [
                    { localIdentifier: "label.region", title: "Region" },
                    { localIdentifier: "label.product", title: "Product" },
                ],
            },
            exportDefinitions: [widgetExport("widget-1", [region]), widgetExport("widget-2", [product])],
        } as unknown as IAutomationMetadataObject;

        const { result } = renderHook(() =>
            useAutomationFiltersSelect({
                automationToEdit: widgetsSchedule,
                showsWidgetExportFiltersByTab: true,
            }),
        );

        expect(result.current.editedAutomationFilters).toEqual([region, product]);
    });

    describe("a schedule without a dashboard export that keeps its selection in the metadata", () => {
        const regionEast: FilterContextItem = {
            attributeFilter: {
                displayForm: idRef("label.region"),
                negativeSelection: false,
                attributeElements: { uris: ["east"] },
                localIdentifier: "label.region",
            },
        };
        // the widget ignores Region, so its export stores only Product
        const widgetSchedule = (metadata: IAutomationMetadataObject["metadata"]) =>
            ({
                type: "automation",
                id: "schedule-1",
                metadata,
                exportDefinitions: [
                    {
                        type: "exportDefinition",
                        title: "Widget",
                        requestPayload: {
                            type: "visualizationObject",
                            fileName: "Widget",
                            format: "PNG",
                            content: {
                                visualizationObject: "insight-1",
                                widget: "widget-1",
                                filters: [product],
                            },
                        },
                    },
                ],
            }) as unknown as IAutomationMetadataObject;
        const visibleFilters = [
            { localIdentifier: "label.region", title: "Region" },
            { localIdentifier: "label.product", title: "Product" },
        ];

        it("restores the filters its widgets ignore", () => {
            const { result } = renderHook(() =>
                useAutomationFiltersSelect({
                    automationToEdit: widgetSchedule({
                        visibleFilters,
                        selectedFilters: [regionEast, product],
                    }),
                    showsWidgetExportFiltersByTab: true,
                }),
            );

            expect(result.current.editedAutomationFilters).toEqual([regionEast, product]);
        });

        it("restores the filters its widgets ignore on each tab", () => {
            mockUseAutomationsContext.mockReturnValue({
                availableFilters: [region, product],
                defaultSelectedFilters: [region, product],
                automationAvailableFilters: [region, product],
                automationFiltersByTab: [
                    { tabId: "tab-1", availableFilters: [region, product], defaultSelectedFilters: [] },
                    { tabId: "tab-2", availableFilters: [product], defaultSelectedFilters: [product] },
                ],
                commonDateFilterId: undefined,
                isFilterRestricted: () => false,
                parameters: { enabled: false },
                widgetLocalIdToTabIdMap: { "widget-1": "tab-1" },
            });

            const { result } = renderHook(() =>
                useAutomationFiltersSelect({
                    automationToEdit: widgetSchedule({
                        visibleFiltersByTab: { "tab-1": visibleFilters },
                        selectedFiltersByTab: { "tab-1": [regionEast, product] },
                    }),
                    showsWidgetExportFiltersByTab: true,
                }),
            );

            expect(result.current.editedAutomationFiltersByTab?.["tab-1"]).toEqual([regionEast, product]);
        });
    });
});
