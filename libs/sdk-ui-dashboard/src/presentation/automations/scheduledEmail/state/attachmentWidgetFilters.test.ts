// (C) 2026 GoodData Corporation

import { describe, expect, it } from "vitest";

import {
    type FilterContextItem,
    type IExportDefinitionMetadataObjectDefinition,
    type IInsight,
    type IInsightWidget,
    type WidgetAttachmentType,
    idRef,
    isDateFilterOfAnyType,
    newAbsoluteDashboardDateFilter,
    newPositiveAttributeFilter,
    newRelativeDashboardDateFilter,
} from "@gooddata/sdk-model";

import type { IAutomationFiltersTab } from "../../../../model/store/filtering/types.js";
import { type IScheduledEmailDialogAttachmentWidget } from "../../contexts/ScheduledEmailDialogContext.js";

import {
    type IAttachmentFilterSelection,
    getAttachmentWidgetExportFilters,
    withAttachmentWidgetExportFilters,
} from "./attachmentWidgetFilters.js";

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
const hidden = attributeFilter("label.hidden");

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

const newWidget = (
    identifier: string,
    ignoredDisplayForms: string[] = [],
    insightIdentifier = "insight-1",
): IInsightWidget => ({
    type: "insight",
    insight: idRef(insightIdentifier, "insight"),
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

const selection = (overrides: Partial<IAttachmentFilterSelection> = {}): IAttachmentFilterSelection => ({
    filters: [region, product],
    hiddenFilters: [],
    commonDateFilterId: undefined,
    storeFilters: true,
    ...overrides,
});

const scope = { dashboardId: "dashboard-1" };

const tab = (
    tabId: string,
    hiddenFilters: FilterContextItem[],
    defaultSelectedFilters: FilterContextItem[] = [],
    allFilters: FilterContextItem[] = [],
) => ({ tabId, hiddenFilters, defaultSelectedFilters, allFilters }) as unknown as IAutomationFiltersTab;

describe("getAttachmentWidgetExportFilters", () => {
    it("takes the selection without the filters the widget ignores", () => {
        const filters = getAttachmentWidgetExportFilters(
            newWidget("w1", ["label.product"]),
            insight,
            "tab-1",
            selection(),
        );

        expect(filters.dashboardFilters).toEqual([region]);
        expect(filters.widgetFilters).toHaveLength(1);
        expect(filters.widgetFiltersWithInsight).toHaveLength(1);
    });

    it("takes the selection and the hidden filters of the widget's tab", () => {
        const filters = getAttachmentWidgetExportFilters(
            newWidget("w1"),
            insight,
            "tab-2",
            selection({
                filtersByTab: { "tab-1": [product], "tab-2": [region] },
                tabs: [tab("tab-1", []), tab("tab-2", [hidden])],
            }),
        );

        expect(filters.dashboardFilters).toEqual([region, hidden]);
    });

    it("takes the defaults of a tab without a selection of its own", () => {
        const filters = getAttachmentWidgetExportFilters(
            newWidget("w1"),
            insight,
            "tab-2",
            selection({
                filtersByTab: { "tab-1": [region] },
                tabs: [tab("tab-1", []), tab("tab-2", [], [product])],
            }),
        );

        expect(filters.dashboardFilters).toEqual([product]);
    });

    it("merges the insight filters with the common date filter of the widget's tab", () => {
        const dateDataSet = idRef("date.dataset", "dataSet");
        const tabCommonDate = newRelativeDashboardDateFilter(
            "GDC.time.date",
            -6,
            0,
            undefined,
            "common-date-of-tab-2",
        );
        const tabDateOfDataSet = newAbsoluteDashboardDateFilter(
            "2026-01-01",
            "2026-12-31",
            dateDataSet,
            "date-of-data-set",
        );
        const insightWithFilter: IInsight = {
            insight: {
                ...insight.insight,
                filters: [newPositiveAttributeFilter(idRef("label.region"), ["West"])],
            },
        };

        const filters = getAttachmentWidgetExportFilters(
            { ...newWidget("w1"), dateDataSet },
            insightWithFilter,
            "tab-2",
            selection({
                commonDateFilterId: "common-date-of-the-open-tab",
                filtersByTab: { "tab-2": [tabCommonDate, tabDateOfDataSet] },
                tabs: [tab("tab-2", [], [], [tabCommonDate, tabDateOfDataSet])],
            }),
        );

        // both apply to the same date data set; only a known common date filter is kept beside the other
        expect(filters.widgetFiltersWithInsight?.filter(isDateFilterOfAnyType)).toHaveLength(2);
    });

    it("leaves out the hidden filters the widget ignores", () => {
        const filters = getAttachmentWidgetExportFilters(
            newWidget("w1", ["label.hidden"]),
            insight,
            undefined,
            selection({ hiddenFilters: [hidden] }),
        );

        expect(filters.dashboardFilters).toEqual([region, product]);
        expect(filters.widgetFilters).toHaveLength(2);
    });

    it("falls back to the selection of a dashboard without tabs", () => {
        const filters = getAttachmentWidgetExportFilters(
            newWidget("w1"),
            insight,
            "tab-3",
            selection({ filtersByTab: { "tab-1": [product] }, hiddenFilters: [hidden] }),
        );

        expect(filters.dashboardFilters).toEqual([region, product, hidden]);
    });

    it("gives no filters when the schedule does not store them", () => {
        expect(
            getAttachmentWidgetExportFilters(
                newWidget("w1"),
                insight,
                "tab-1",
                selection({ storeFilters: false }),
            ),
        ).toEqual({
            dashboardFilters: undefined,
            widgetFilters: undefined,
            widgetFiltersWithInsight: undefined,
        });
    });
});

describe("withAttachmentWidgetExportFilters", () => {
    const widgetExport = (
        widget: string,
        format: WidgetAttachmentType,
        filters?: FilterContextItem[],
    ): IExportDefinitionMetadataObjectDefinition => ({
        type: "exportDefinition",
        title: widget,
        requestPayload: {
            type: "visualizationObject",
            fileName: widget,
            format,
            content: { visualizationObject: "insight-1", widget, ...(filters ? { filters } : {}) },
        },
    });
    const dashboardExport: IExportDefinitionMetadataObjectDefinition = {
        type: "exportDefinition",
        title: "Dashboard",
        requestPayload: {
            type: "dashboard",
            fileName: "Dashboard",
            format: "PDF",
            content: { dashboard: "dashboard-1", filters: [product] },
        },
    };
    const attachmentWidgets: IScheduledEmailDialogAttachmentWidget[] = [
        { widget: newWidget("w1", ["label.product"]), insight, tabId: "tab-1", isOnActiveTab: true },
        { widget: newWidget("w2"), insight, tabId: "tab-2", isOnActiveTab: false },
        { widget: newWidget("w3"), tabId: "tab-1", isOnActiveTab: true },
    ];

    it("writes the selection of its tab to every widget export whose widget and insight are known", () => {
        const result = withAttachmentWidgetExportFilters(
            [
                dashboardExport,
                widgetExport("w1", "PNG", []),
                widgetExport("w2", "XLSX", []),
                widgetExport("w3", "PNG", [hidden]),
                widgetExport("deleted", "PNG", [hidden]),
            ],
            attachmentWidgets,
            selection({ filtersByTab: { "tab-1": [region, product], "tab-2": [product] } }),
            scope,
        );

        expect(result?.map(({ requestPayload }) => requestPayload.content.filters)).toEqual([
            [product],
            [region],
            [product],
            [hidden],
            [hidden],
        ]);
    });

    it("writes only the widgets on the given tabs", () => {
        const result = withAttachmentWidgetExportFilters(
            [widgetExport("w1", "PNG", []), widgetExport("w2", "PNG", [])],
            attachmentWidgets,
            selection({ filtersByTab: { "tab-1": [region] } }),
            { ...scope, tabIds: ["tab-1"] },
        );

        expect(result?.map(({ requestPayload }) => requestPayload.content.filters)).toEqual([[region], []]);
    });

    it("writes the selection of its tab to a raw CSV export of a widget on another tab", () => {
        const { widgetFilters } = getAttachmentWidgetExportFilters(
            newWidget("w2"),
            insight,
            "tab-2",
            selection({ filtersByTab: { "tab-2": [product] } }),
        );

        const result = withAttachmentWidgetExportFilters(
            [widgetExport("w1", "CSV_RAW", []), widgetExport("w2", "CSV_RAW", [])],
            attachmentWidgets,
            selection({ filtersByTab: { "tab-1": [region], "tab-2": [product] } }),
            scope,
        );

        expect(widgetFilters).toHaveLength(1);
        expect(result?.[1].requestPayload.content.filters).toEqual(widgetFilters);
        expect(result?.[0].requestPayload.content.filters).not.toEqual(widgetFilters);
    });

    it("removes the filters of the widget exports when the schedule does not store them", () => {
        const result = withAttachmentWidgetExportFilters(
            [widgetExport("w1", "CSV", [region])],
            attachmentWidgets,
            selection({ storeFilters: false }),
            scope,
        );

        expect(result?.[0].requestPayload.content).toEqual({
            visualizationObject: "insight-1",
            widget: "w1",
        });
    });
});

describe("withAttachmentWidgetExportFilters — tabular exports without a widget", () => {
    const commonDate = newRelativeDashboardDateFilter("GDC.time.month", -1, -1, undefined, "commonDate");
    const insightFilter = {
        positiveAttributeFilter: { displayForm: idRef("label.channel"), in: { uris: ["online"] } },
    };
    const salesInsight: IInsight = {
        insight: {
            ...insight.insight,
            identifier: "insight-sales",
            ref: idRef("insight-sales", "insight"),
            filters: [insightFilter],
        },
    };
    const salesWidget = (identifier: string, dateDataSet: string): IInsightWidget => ({
        ...newWidget(identifier, [], "insight-sales"),
        dateDataSet: idRef(dateDataSet, "dataSet"),
    });
    const exportWithoutWidget = (
        format: WidgetAttachmentType,
        visualizationObject: string,
        filters?: FilterContextItem[],
    ): IExportDefinitionMetadataObjectDefinition => ({
        type: "exportDefinition",
        title: visualizationObject,
        requestPayload: {
            type: "visualizationObject",
            fileName: visualizationObject,
            format,
            content: { visualizationObject, ...(filters ? { filters } : {}) },
        },
    });
    const salesAttachment = (
        widget: IInsightWidget,
        tabId: string,
        isOnActiveTab: boolean,
    ): IScheduledEmailDialogAttachmentWidget => ({ widget, insight: salesInsight, tabId, isOnActiveTab });
    const closedDate = (dataSet: string) => ({
        relativeDateFilter: {
            dataSet: idRef(dataSet, "dataSet"),
            granularity: "GDC.time.month",
            from: -1,
            to: -1,
            localIdentifier: "commonDate",
        },
    });
    const regionExecutionFilter = {
        negativeAttributeFilter: {
            displayForm: idRef("label.region"),
            notIn: { uris: ["excluded"] },
            localIdentifier: "label.region",
        },
    };
    const withCommonDate = selection({ filters: [commonDate, region], commonDateFilterId: "commonDate" });

    it.each<WidgetAttachmentType>(["XLSX", "CSV"])(
        "writes the filters of the widget of its insight to %s, merged with the insight filters",
        (format) => {
            const [result] =
                withAttachmentWidgetExportFilters(
                    [exportWithoutWidget(format, "insight-sales")],
                    [salesAttachment(salesWidget("sales", "date.closed"), "tab-1", true)],
                    withCommonDate,
                    scope,
                ) ?? [];

            expect(result.requestPayload.content.filters).toEqual([
                insightFilter,
                regionExecutionFilter,
                closedDate("date.closed"),
            ]);
        },
    );

    it("takes the first widget of its insight in tab and layout order, whichever tab is open", () => {
        const [result] =
            withAttachmentWidgetExportFilters(
                [exportWithoutWidget("XLSX", "insight-sales")],
                [
                    salesAttachment(salesWidget("first", "date.closed"), "tab-1", false),
                    salesAttachment(salesWidget("open", "date.created"), "tab-2", true),
                ],
                withCommonDate,
                scope,
            ) ?? [];

        expect(result.requestPayload.content.filters).toEqual([
            insightFilter,
            regionExecutionFilter,
            closedDate("date.closed"),
        ]);
    });

    it.each([
        ["of another dashboard", "dashboard-2", "dashboard-1"],
        ["of an automation without a dashboard", undefined, undefined],
    ])("keeps an export %s", (_, exportDashboard, automationDashboard) => {
        const stored = exportWithoutWidget("XLSX", "insight-sales", [hidden]);
        const exportDefinition = exportDashboard
            ? {
                  ...stored,
                  requestPayload: {
                      ...stored.requestPayload,
                      content: { ...stored.requestPayload.content, dashboard: exportDashboard },
                  },
              }
            : stored;

        const [result] =
            withAttachmentWidgetExportFilters(
                [exportDefinition] as IExportDefinitionMetadataObjectDefinition[],
                [salesAttachment(salesWidget("sales", "date.closed"), "tab-1", true)],
                withCommonDate,
                { dashboardId: automationDashboard },
            ) ?? [];

        expect(result).toBe(exportDefinition);
    });

    it("writes only when the tab of the widget of its insight changes", () => {
        const stored = exportWithoutWidget("CSV", "insight-sales", [hidden]);
        const attachments = [salesAttachment(salesWidget("sales", "date.closed"), "tab-2", false)];

        const [onOtherTab] =
            withAttachmentWidgetExportFilters(
                [stored],
                attachments,
                selection({ filters: [], filtersByTab: { "tab-1": [region] } }),
                { ...scope, tabIds: ["tab-1"] },
            ) ?? [];
        const [onItsTab] =
            withAttachmentWidgetExportFilters(
                [stored],
                attachments,
                selection({ filters: [], filtersByTab: { "tab-2": [region] } }),
                { ...scope, tabIds: ["tab-2"] },
            ) ?? [];

        expect(onOtherTab).toBe(stored);
        expect(onItsTab.requestPayload.content.filters).toEqual([insightFilter, regionExecutionFilter]);
    });

    it("removes its filters when the schedule does not store them", () => {
        const results =
            withAttachmentWidgetExportFilters(
                [
                    exportWithoutWidget("XLSX", "insight-sales", [region]),
                    exportWithoutWidget("CSV", "insight-sales", [region]),
                ],
                [salesAttachment(salesWidget("sales", "date.closed"), "tab-1", true)],
                selection({ storeFilters: false }),
                scope,
            ) ?? [];

        expect(results.map(({ requestPayload }) => requestPayload.content)).toEqual([
            { visualizationObject: "insight-sales" },
            { visualizationObject: "insight-sales" },
        ]);
    });

    it.each<WidgetAttachmentType>(["XLSX", "PNG"])(
        "keeps a %s export when no widget of its insight is known or the format is not tabular",
        (format) => {
            const stored = exportWithoutWidget(format, format === "PNG" ? "insight-sales" : "deleted", [
                hidden,
            ]);

            const [result] =
                withAttachmentWidgetExportFilters(
                    [stored],
                    [salesAttachment(salesWidget("sales", "date.closed"), "tab-1", true)],
                    selection(),
                    scope,
                ) ?? [];

            expect(result).toBe(stored);
        },
    );
});
