// (C) 2026 GoodData Corporation

import { renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import {
    type FilterContextItem,
    type IAutomationMetadataObjectDefinition,
    type IExportDefinitionMetadataObjectDefinition,
    type IInsight,
    type IInsightWidget,
    idRef,
    isFilterContextItem,
    newRelativeDashboardDateFilter,
} from "@gooddata/sdk-model";

import type { IAutomationFiltersTab } from "../../../../model/store/filtering/types.js";

const { features, attachmentWidgets, dialogContext } = vi.hoisted(() => ({
    features: { enableScheduledExportMultipleAttachments: true },
    attachmentWidgets: [] as unknown[],
    dialogContext: { commonDateFilterId: undefined as string | undefined },
}));

vi.mock("../../contexts/AutomationsContext.js", () => ({
    useAutomationsContext: () => ({ isFilterRestricted: () => false, features }),
}));

vi.mock("../../contexts/ScheduledEmailDialogContext.js", () => ({
    useScheduledEmailDialogContext: () => ({
        hiddenFilters: [],
        commonDateFilterId: dialogContext.commonDateFilterId,
        attachmentWidgets,
    }),
}));

import { useScheduledEmailDraftFilterWrites } from "./useScheduledEmailDraftFilterWrites.js";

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

const insight: IInsight = {
    insight: {
        identifier: "insight-1",
        uri: "/insight-1",
        ref: idRef("insight-1", "insight"),
        title: "Insight",
        visualizationUrl: "local:table",
        buckets: [],
        filters: [],
        sorts: [],
        properties: {},
    },
};

const newWidget = (identifier: string, ignoredDisplayForms: string[] = []): IInsightWidget => ({
    type: "insight",
    insight: idRef("insight-1", "insight"),
    ref: idRef(identifier),
    uri: `/${identifier}`,
    identifier,
    localIdentifier: identifier,
    title: identifier,
    description: "",
    ignoreDashboardFilters: ignoredDisplayForms.map((displayForm) => ({
        type: "attributeFilterReference",
        displayForm: idRef(displayForm),
    })),
    drills: [],
});

attachmentWidgets.push(
    { widget: newWidget("w1", ["label.product"]), insight, tabId: "tab-1", isOnActiveTab: true },
    { widget: newWidget("w2"), insight, tabId: "tab-2", isOnActiveTab: false },
);

const widgetPng = (widget: string): IExportDefinitionMetadataObjectDefinition => ({
    type: "exportDefinition",
    title: widget,
    requestPayload: {
        type: "visualizationObject",
        fileName: widget,
        format: "PNG",
        content: { visualizationObject: "insight-1", widget, filters: [] },
    },
});
const dashboardPdf: IExportDefinitionMetadataObjectDefinition = {
    type: "exportDefinition",
    title: "Dashboard",
    requestPayload: { type: "dashboard", fileName: "Dashboard", format: "PDF", content: { dashboard: "d" } },
};

const automation = (): IAutomationMetadataObjectDefinition =>
    ({
        type: "automation",
        exportDefinitions: [dashboardPdf, widgetPng("w1"), widgetPng("w2")],
    }) as IAutomationMetadataObjectDefinition;

function renderWrites(filtersByTab?: IAutomationFiltersTab[]) {
    const setEditedAutomation = vi.fn();
    const { result } = renderHook(() =>
        useScheduledEmailDraftFilterWrites({ setEditedAutomation, storeFilters: true, filtersByTab }),
    );
    const update = (s: IAutomationMetadataObjectDefinition) => {
        const updater = setEditedAutomation.mock.calls.at(-1)?.[0] as (
            s: IAutomationMetadataObjectDefinition,
        ) => IAutomationMetadataObjectDefinition;
        return updater(s);
    };
    const apply = () => {
        return update(automation()).exportDefinitions?.map(({ requestPayload }) => ({
            format: requestPayload.format,
            filters: requestPayload.content.filters,
            filtersByTab:
                "filtersByTab" in requestPayload.content ? requestPayload.content.filtersByTab : undefined,
        }));
    };
    return { result, apply, update };
}

const widgetsOnly = (): IAutomationMetadataObjectDefinition => ({
    type: "automation",
    exportDefinitions: [widgetPng("w1"), widgetPng("w2")],
});

describe("useScheduledEmailDraftFilterWrites with multiple attachments", () => {
    it("writes a filter change to the dashboard and to every widget export, without the filters a widget ignores", () => {
        const { result, apply } = renderWrites();

        result.current.applyFiltersToDraft([region, product]);

        expect(apply()).toEqual([
            { format: "PDF", filters: [region, product], filtersByTab: undefined },
            { format: "PNG", filters: [region], filtersByTab: undefined },
            { format: "PNG", filters: [region, product], filtersByTab: undefined },
        ]);
    });

    it("removes the filters of every export when the schedule stops storing them", () => {
        const { result, apply } = renderWrites();

        result.current.applyFiltersToDraft([region], false);

        expect(apply()).toEqual([
            { format: "PDF", filters: undefined, filtersByTab: undefined },
            { format: "PNG", filters: undefined, filtersByTab: undefined },
            { format: "PNG", filters: undefined, filtersByTab: undefined },
        ]);
    });

    it("writes the filters of each tab to the widgets on that tab", () => {
        const tabs = [
            { tabId: "tab-1", hiddenFilters: [], allFilters: [] },
            { tabId: "tab-2", hiddenFilters: [], allFilters: [] },
        ] as unknown as IAutomationFiltersTab[];
        const { result, apply } = renderWrites(tabs);

        result.current.applyFiltersByTabToDraft({ "tab-1": [region, product], "tab-2": [product] });

        expect(apply()).toEqual([
            {
                format: "PDF",
                filters: undefined,
                filtersByTab: { "tab-1": [region, product], "tab-2": [product] },
            },
            { format: "PNG", filters: [region], filtersByTab: undefined },
            { format: "PNG", filters: [product], filtersByTab: undefined },
        ]);
    });

    it("keeps the selection in the metadata of a schedule without a dashboard export", () => {
        const { result, update } = renderWrites();

        result.current.applyFiltersToDraft([region, product]);

        expect(update(widgetsOnly()).metadata?.selectedFilters).toEqual([region, product]);
        expect(update(automation()).metadata).not.toHaveProperty("selectedFilters");
    });

    it("keeps the selection of each tab in the metadata of a schedule without a dashboard export", () => {
        const tabs = [
            { tabId: "tab-1", hiddenFilters: [], allFilters: [] },
            { tabId: "tab-2", hiddenFilters: [], allFilters: [] },
        ] as unknown as IAutomationFiltersTab[];
        const { result, update } = renderWrites(tabs);

        result.current.applyFiltersByTabToDraft({ "tab-1": [region, product], "tab-2": [product] });

        expect(update(widgetsOnly()).metadata?.selectedFiltersByTab).toEqual({
            "tab-1": [region, product],
            "tab-2": [product],
        });
    });

    it("leaves the widget exports as they are without multiple attachments", () => {
        features.enableScheduledExportMultipleAttachments = false;
        try {
            const { result, apply } = renderWrites();

            result.current.applyFiltersToDraft([region, product]);

            expect(apply()).toEqual([
                { format: "PDF", filters: [region, product], filtersByTab: undefined },
                { format: "PNG", filters: [], filtersByTab: undefined },
                { format: "PNG", filters: [], filtersByTab: undefined },
            ]);
        } finally {
            features.enableScheduledExportMultipleAttachments = true;
        }
    });
});

describe("useScheduledEmailDraftFilterWrites for a widget", () => {
    const commonDate = newRelativeDashboardDateFilter("GDC.time.month", -1, -1, undefined, "commonDate");
    const dialogWidget: IInsightWidget = {
        ...newWidget("w1"),
        dateDataSet: idRef("date.closed", "dataSet"),
    };
    const xlsxWithoutWidget: IExportDefinitionMetadataObjectDefinition = {
        type: "exportDefinition",
        title: "Insight",
        requestPayload: {
            type: "visualizationObject",
            fileName: "Insight",
            format: "XLSX",
            content: { visualizationObject: "insight-1" },
        },
    };

    it("writes execution filters with the date data set of a widget to an XLSX export without a widget", () => {
        dialogContext.commonDateFilterId = "commonDate";
        attachmentWidgets.unshift({ widget: dialogWidget, insight, tabId: "tab-1", isOnActiveTab: true });
        try {
            const setEditedAutomation = vi.fn();
            const { result } = renderHook(() =>
                useScheduledEmailDraftFilterWrites({
                    setEditedAutomation,
                    storeFilters: true,
                    widget: dialogWidget,
                    insight,
                }),
            );

            result.current.applyFiltersToDraft([commonDate, region]);
            const updater = setEditedAutomation.mock.calls.at(-1)?.[0] as (
                s: IAutomationMetadataObjectDefinition,
            ) => IAutomationMetadataObjectDefinition;
            const [saved] =
                updater({
                    type: "automation",
                    dashboard: { id: "dashboard-1" },
                    exportDefinitions: [xlsxWithoutWidget],
                } as IAutomationMetadataObjectDefinition).exportDefinitions ?? [];

            const filters = saved.requestPayload.content.filters ?? [];
            expect(filters.some(isFilterContextItem)).toBe(false);
            expect(filters).toContainEqual({
                relativeDateFilter: {
                    dataSet: idRef("date.closed", "dataSet"),
                    granularity: "GDC.time.month",
                    from: -1,
                    to: -1,
                    localIdentifier: "commonDate",
                },
            });
        } finally {
            dialogContext.commonDateFilterId = undefined;
            attachmentWidgets.shift();
        }
    });
});
