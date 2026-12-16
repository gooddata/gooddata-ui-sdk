// (C) 2026 GoodData Corporation

import { type ReactNode } from "react";

import { renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
    type FilterContextItem,
    type IAutomationMetadataObject,
    type IExportDefinitionRequestPayload,
    type IInsight,
    type IInsightWidget,
    idRef,
} from "@gooddata/sdk-model";

import {
    AutomationsContextProvider,
    type IAutomationsContextValue,
} from "../../../contexts/AutomationsContext.js";
import { AUTOMATIONS_CONTEXT } from "../../../tests/shared.test.helpers.js";

import { useValidateExistingAutomationFilters } from "./useValidateExistingAutomationFilters.js";

const attributeFilter = (localIdentifier: string): FilterContextItem => ({
    attributeFilter: {
        localIdentifier,
        displayForm: idRef(`df-${localIdentifier}`),
        negativeSelection: true,
        attributeElements: { uris: ["/excluded"] },
    },
});

const region = attributeFilter("region");
const product = attributeFilter("product");
const removed = attributeFilter("removed");

const exportDefinition = (id: string, requestPayload: IExportDefinitionRequestPayload) => ({
    type: "exportDefinition" as const,
    id,
    ref: idRef(id, "exportDefinition"),
    uri: `/${id}`,
    title: id,
    description: "",
    production: true,
    deprecated: false,
    unlisted: false,
    requestPayload,
});

// The widget ignores Region, so its export stores only Product.
const dashboardAndWidgetSchedule: IAutomationMetadataObject = {
    type: "automation",
    id: "automation-1",
    ref: idRef("automation-1", "automation"),
    uri: "/automation-1",
    title: "Automation",
    description: "",
    production: true,
    deprecated: false,
    unlisted: false,
    metadata: {
        visibleFilters: [
            { localIdentifier: "region", title: "Region" },
            { localIdentifier: "product", title: "Product" },
        ],
    },
    exportDefinitions: [
        exportDefinition("export-1", {
            type: "visualizationObject",
            fileName: "Widget",
            format: "PNG",
            content: { visualizationObject: "insight-1", widget: "widget-1", filters: [product] },
        }),
        exportDefinition("export-2", {
            type: "dashboard",
            fileName: "Dashboard",
            format: "PDF",
            content: { dashboard: "dashboard-1", filters: [region, product] },
        }),
    ],
};

const value: IAutomationsContextValue = {
    ...AUTOMATIONS_CONTEXT,
    availableFilters: [region, product],
    hiddenFilters: [],
    lockedFilters: [],
};
const wrapper = ({ children }: { children: ReactNode }) => (
    <AutomationsContextProvider value={value}>{children}</AutomationsContextProvider>
);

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

// The widget ignores Region.
const widget: IInsightWidget = {
    type: "insight",
    insight: idRef("insight-1", "insight"),
    ref: idRef("widget-1"),
    uri: "/widget-1",
    identifier: "widget-1",
    localIdentifier: "widget-1",
    title: "Widget",
    description: "",
    ignoreDashboardFilters: [{ type: "attributeFilterReference", displayForm: idRef("df-region") }],
    drills: [],
};

const widgetSchedule = (
    widgetExportFilters: FilterContextItem[],
    metadata: IAutomationMetadataObject["metadata"] = {},
): IAutomationMetadataObject => ({
    ...dashboardAndWidgetSchedule,
    metadata: { ...dashboardAndWidgetSchedule.metadata, ...metadata },
    exportDefinitions: [
        exportDefinition("export-1", {
            type: "visualizationObject",
            fileName: "Widget",
            format: "PDF",
            content: { visualizationObject: "insight-1", widget: "widget-1", filters: widgetExportFilters },
        }),
    ],
});

describe("useValidateExistingAutomationFilters — a schedule of the dashboard and its widgets", () => {
    it("validates the filters of the dashboard export, not those of a widget export", () => {
        const { result } = renderHook(
            () => useValidateExistingAutomationFilters({ automationToEdit: dashboardAndWidgetSchedule }),
            { wrapper },
        );

        expect(result.current.isValid).toBe(true);
    });

    it("accepts a widget export that leaves out the filters its widget ignores", () => {
        const { result } = renderHook(
            () =>
                useValidateExistingAutomationFilters({
                    automationToEdit: dashboardAndWidgetSchedule,
                    exportWidgets: [{ widget, insight, tabId: "tab-1" }],
                }),
            { wrapper },
        );

        expect(result.current.isValid).toBe(true);
    });

    it("also validates each widget export against its widget", () => {
        const [, dashboardExport] = dashboardAndWidgetSchedule.exportDefinitions!;
        const { result } = renderHook(
            () =>
                useValidateExistingAutomationFilters({
                    automationToEdit: {
                        ...widgetSchedule([region, product]),
                        exportDefinitions: [
                            ...widgetSchedule([region, product]).exportDefinitions!,
                            dashboardExport,
                        ],
                    },
                    exportWidgets: [{ widget, insight, tabId: "tab-1" }],
                }),
            { wrapper },
        );

        expect(result.current.isValid).toBe(false);
        expect(result.current.ignoredFilterIsAppliedInSavedFilters).toBe(true);
    });
});

describe("useValidateExistingAutomationFilters — a schedule without a dashboard export", () => {
    it("validates each widget export against its widget", () => {
        const { result } = renderHook(
            () =>
                useValidateExistingAutomationFilters({
                    automationToEdit: widgetSchedule([product, removed]),
                    exportWidgets: [{ widget, insight, tabId: "tab-1" }],
                }),
            { wrapper },
        );

        expect(result.current.isValid).toBe(false);
        expect(result.current.removedFilterIsAppliedInSavedFilters).toBe(true);
    });

    it("does not report a filter the widget ignores as missing from its export", () => {
        const { result } = renderHook(
            () =>
                useValidateExistingAutomationFilters({
                    automationToEdit: widgetSchedule([product]),
                    exportWidgets: [{ widget, insight, tabId: "tab-1" }],
                }),
            { wrapper },
        );

        expect(result.current.isValid).toBe(true);
    });

    it("validates the selection the schedule keeps in its metadata", () => {
        const { result } = renderHook(
            () =>
                useValidateExistingAutomationFilters({
                    automationToEdit: widgetSchedule([product], { selectedFilters: [region, removed] }),
                }),
            { wrapper },
        );

        expect(result.current.isValid).toBe(false);
        expect(result.current.removedFilterIsAppliedInSavedFilters).toBe(true);
    });

    it("validates each widget export against its widget also with a selection in the metadata", () => {
        const { result } = renderHook(
            () =>
                useValidateExistingAutomationFilters({
                    automationToEdit: widgetSchedule([region, product], {
                        selectedFilters: [region, product],
                    }),
                    exportWidgets: [{ widget, insight, tabId: "tab-1" }],
                }),
            { wrapper },
        );

        expect(result.current.isValid).toBe(false);
        expect(result.current.ignoredFilterIsAppliedInSavedFilters).toBe(true);
    });

    it("accepts a valid selection in the metadata and valid widget exports", () => {
        const { result } = renderHook(
            () =>
                useValidateExistingAutomationFilters({
                    automationToEdit: widgetSchedule([product], { selectedFilters: [region, product] }),
                    exportWidgets: [{ widget, insight, tabId: "tab-1" }],
                }),
            { wrapper },
        );

        expect(result.current.isValid).toBe(true);
    });
});

describe("useValidateExistingAutomationFilters — a widget export on a dashboard with tabs", () => {
    const hidden = attributeFilter("hidden");
    const tab = (tabId: string) => ({
        tabId,
        tabTitle: tabId,
        availableFilters: [region, product],
        selectableFilters: [region, product],
        defaultSelectedFilters: [region, product],
        lockedFilters: [],
        hiddenFilters: [hidden],
        allFilters: [region, product, hidden],
    });
    const tabsWrapper = ({ children }: { children: ReactNode }) => (
        <AutomationsContextProvider
            value={{
                ...value,
                hiddenFilters: [hidden],
                automationFiltersByTab: [tab("tab-1"), tab("tab-2")],
            }}
        >
            {children}
        </AutomationsContextProvider>
    );

    it("does not report a hidden filter the widget ignores as missing from its export", () => {
        const widgetIgnoringHidden: IInsightWidget = {
            ...widget,
            ignoreDashboardFilters: [
                ...widget.ignoreDashboardFilters,
                { type: "attributeFilterReference", displayForm: idRef("df-hidden") },
            ],
        };
        const { result } = renderHook(
            () =>
                useValidateExistingAutomationFilters({
                    automationToEdit: widgetSchedule([product]),
                    exportWidgets: [{ widget: widgetIgnoringHidden, insight, tabId: "tab-1" }],
                }),
            { wrapper: tabsWrapper },
        );

        expect(result.current.isValid).toBe(true);
    });

    it("reports a hidden filter the widget does not ignore as missing from its export", () => {
        const { result } = renderHook(
            () =>
                useValidateExistingAutomationFilters({
                    automationToEdit: widgetSchedule([product]),
                    exportWidgets: [{ widget, insight, tabId: "tab-1" }],
                }),
            { wrapper: tabsWrapper },
        );

        expect(result.current.isValid).toBe(false);
        expect(result.current.hiddenFilterIsMissingInSavedFilters).toBe(true);
    });
});

describe("useValidateExistingAutomationFilters — an export stored with an empty filter list (API-made schedule)", () => {
    // An API-made schedule has no visible filters in its metadata.
    const noVisibleFilters = { visibleFilters: undefined };
    const withFlag = (enabled: boolean) =>
        function FlagWrapper({ children }: { children: ReactNode }) {
            return (
                <AutomationsContextProvider
                    value={{
                        ...value,
                        features: { ...value.features, enableScheduledExportMultipleAttachments: enabled },
                    }}
                >
                    {children}
                </AutomationsContextProvider>
            );
        };

    it("accepts a widget export stored with an empty override", () => {
        const { result } = renderHook(
            () =>
                useValidateExistingAutomationFilters({
                    automationToEdit: widgetSchedule([], noVisibleFilters),
                    exportWidgets: [{ widget, insight, tabId: "tab-1" }],
                }),
            { wrapper },
        );

        expect(result.current.isValid).toBe(true);
    });

    it("accepts a dashboard export stored with an empty override", () => {
        const { result } = renderHook(
            () =>
                useValidateExistingAutomationFilters({
                    automationToEdit: {
                        ...widgetSchedule([], noVisibleFilters),
                        exportDefinitions: [
                            exportDefinition("export-2", {
                                type: "dashboard",
                                fileName: "Dashboard",
                                format: "PDF",
                                content: { dashboard: "dashboard-1", filters: [] },
                            }),
                        ],
                    },
                }),
            { wrapper: withFlag(true) },
        );

        expect(result.current.isValid).toBe(true);
    });

    it("accepts a widget export stored without the filters field", () => {
        const schedule = widgetSchedule([], noVisibleFilters);
        const { result } = renderHook(
            () =>
                useValidateExistingAutomationFilters({
                    automationToEdit: {
                        ...schedule,
                        exportDefinitions: [
                            exportDefinition("export-1", {
                                type: "visualizationObject",
                                fileName: "Widget",
                                format: "PDF",
                                content: { visualizationObject: "insight-1", widget: "widget-1" },
                            }),
                        ],
                    },
                    exportWidgets: [{ widget, insight, tabId: "tab-1" }],
                }),
            { wrapper },
        );

        expect(result.current.isValid).toBe(true);
    });

    it("accepts a dashboard and a widget export stored with an empty override when attachments are on", () => {
        const schedule = widgetSchedule([], noVisibleFilters);
        const { result } = renderHook(
            () =>
                useValidateExistingAutomationFilters({
                    automationToEdit: {
                        ...schedule,
                        exportDefinitions: [
                            exportDefinition("export-2", {
                                type: "dashboard",
                                fileName: "Dashboard",
                                format: "PDF",
                                content: { dashboard: "dashboard-1", filters: [] },
                            }),
                            ...schedule.exportDefinitions!,
                        ],
                    },
                    exportWidgets: [{ widget, insight, tabId: "tab-1" }],
                }),
            { wrapper: withFlag(true) },
        );

        expect(result.current.isValid).toBe(true);
    });

    it("still validates exports stored with an empty list when the schedule stores visible filters", () => {
        const schedule = widgetSchedule([]);
        const lockedWrapper = ({ children }: { children: ReactNode }) => (
            <AutomationsContextProvider value={{ ...value, lockedFilters: [region] }}>
                {children}
            </AutomationsContextProvider>
        );
        const { result } = renderHook(
            () =>
                useValidateExistingAutomationFilters({
                    automationToEdit: {
                        ...schedule,
                        exportDefinitions: [
                            exportDefinition("export-2", {
                                type: "dashboard",
                                fileName: "Dashboard",
                                format: "PDF",
                                content: { dashboard: "dashboard-1", filters: [] },
                            }),
                        ],
                    },
                }),
            { wrapper: lockedWrapper },
        );

        expect(result.current.isValid).toBe(false);
    });

    it("validates a dashboard export stored with an empty override when attachments are off", () => {
        const { result } = renderHook(
            () =>
                useValidateExistingAutomationFilters({
                    automationToEdit: {
                        ...widgetSchedule([], noVisibleFilters),
                        exportDefinitions: [
                            exportDefinition("export-2", {
                                type: "dashboard",
                                fileName: "Dashboard",
                                format: "PDF",
                                content: { dashboard: "dashboard-1", filters: [] },
                            }),
                        ],
                    },
                }),
            { wrapper: withFlag(false) },
        );

        expect(result.current.isValid).toBe(false);
    });
});
