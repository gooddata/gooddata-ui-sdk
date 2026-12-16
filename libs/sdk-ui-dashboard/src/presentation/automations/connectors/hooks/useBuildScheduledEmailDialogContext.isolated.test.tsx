// (C) 2026 GoodData Corporation

import { type ReactNode, createElement } from "react";

import { act, renderHook as renderHookBase } from "@testing-library/react";
import { IntlProvider } from "react-intl";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
    type FilterContextItem,
    type IAutomationMetadataObject,
    type IAutomationMetadataObjectDefinition,
    type IExportDefinitionMetadataObjectDefinition,
    type IInsight,
    type IInsightWidget,
    type INotificationChannelMetadataObject,
    idRef,
} from "@gooddata/sdk-model";

import { type ExtendedDashboardWidget, newCustomWidget } from "../../../../model/types/layoutTypes.js";
import enUS from "../../../localization/bundles/en-US.json" with { type: "json" };

// ---------------------------------------------------------------------------
// Hoisted mocks — must be before any import that resolves these modules
// ---------------------------------------------------------------------------

const runCreateMock = vi.fn();
const runSaveMock = vi.fn();

const { insightWidgetContexts, widgetContexts, insights, tabs, flags, restrictedInsights } = vi.hoisted(
    () => ({
        restrictedInsights: new Set<string>(),
        insightWidgetContexts: [] as { tab: { localIdentifier: string }; widget: IInsightWidget }[],
        widgetContexts: [] as { tab: { localIdentifier: string }; widget: ExtendedDashboardWidget }[],
        insights: new Map<string, IInsight>(),
        tabs: [] as { localIdentifier: string; title?: string }[],
        flags: { multipleAttachments: false },
    }),
);

vi.mock("@gooddata/sdk-ui", () => ({
    useBackendStrict: vi.fn(() => ({ workspace: () => ({ automations: () => ({}) }) })),
    useWorkspaceStrict: vi.fn(() => "workspace"),
}));

vi.mock("../../../../model/react/DashboardStoreProvider.js", () => ({
    useDashboardSelector: vi.fn((selector: () => unknown) => selector()),
}));

vi.mock("../../../../model/react/useDashboardCommandProcessing.js", () => ({
    useDashboardCommandProcessing: vi.fn(
        ({
            commandCreator,
            successEvent,
            onSuccess,
            onError,
        }: {
            commandCreator: (...args: unknown[]) => unknown;
            successEvent: string;
            onSuccess: (event: unknown) => void;
            onError: (event: unknown) => void;
        }) => {
            const run = successEvent === "GDC.DASH/EVT.SCHEDULED_EMAIL.CREATED" ? runCreateMock : runSaveMock;
            // Simulate the real useDashboardCommandProcessing: invoke commandCreator when run is called
            // so that sanitizeAutomationForSave (called inside commandCreator) fires.
            run.mockImplementation((...args: unknown[]) => commandCreator(...args));
            (run as any).__onSuccess = onSuccess;
            (run as any).__onError = onError;
            return { run };
        },
    ),
}));

vi.mock("../../../../model/commands/scheduledEmail.js", () => ({
    createScheduledEmail: vi.fn((se: unknown) => ({ type: "CREATE", se })),
    saveScheduledEmail: vi.fn((se: unknown) => ({ type: "SAVE", se })),
}));

vi.mock("../../../../model/store/filtering/dashboardFilterSelectors.js", () => ({
    selectAutomationCommonDateFilterId: () => "common-date-id",
    selectDashboardHiddenFilters: () => [],
}));

vi.mock("../../../../model/store/meta/metaSelectors.js", () => ({
    selectDashboardId: () => "dashboard-1",
    selectDashboardTitle: () => "My Dashboard",
}));

vi.mock("../../../../model/store/config/configSelectors.js", () => ({
    selectDateFormat: () => "MM/dd/yyyy",
    selectEnableScheduledExportMultipleAttachments: () => flags.multipleAttachments,
}));

vi.mock("../../../../model/store/drill/drillSelectors.js", () => ({
    selectIsCrossFiltering: () => false,
}));

vi.mock("../../../../model/store/tabs/dateFilterConfig/dateFilterConfigSelectors.js", () => ({
    selectEffectiveDateFilterMode: () => "active",
}));

vi.mock("../../../../model/store/tabs/dateFilterConfigs/dateFilterConfigsSelectors.js", () => ({
    selectEffectiveDateFiltersModeMap: () => new Map(),
}));

vi.mock("../../../../model/store/tabs/attributeFilterConfigs/attributeFilterConfigsSelectors.js", () => ({
    selectEffectiveAttributeFiltersModeMap: () => new Map(),
}));

vi.mock("../../../../model/store/tabs/tabsSelectors.js", () => ({
    selectTabs: () => tabs,
    selectActiveTabLocalIdentifier: () => "tab-1",
}));

vi.mock("../../../../model/store/tabs/layout/layoutSelectors.js", () => ({
    selectAllTabsInsightWidgetContexts: () => insightWidgetContexts,
    selectAllTabsWidgetContexts: () => widgetContexts,
}));

vi.mock("../../../../model/store/insights/insightsSelectors.js", () => ({
    selectInsightsMap: () => ({
        get: (ref: { identifier: string }) => insights.get(ref.identifier),
    }),
}));

vi.mock("../../../../model/store/unavailableObjects/unavailableObjectsSelectors.js", () => ({
    selectRestrictedInsightsMap: () => ({
        has: (ref: { identifier: string }) => restrictedInsights.has(ref.identifier),
        get: (ref: { identifier: string }) =>
            restrictedInsights.has(ref.identifier) ? { reason: "forbidden" } : undefined,
    }),
    selectUnavailableObjects: () => [],
}));

vi.mock("../../../../model/store/tabs/parameters/parametersSelectors.js", () => ({
    selectExportEffectiveParameters: vi.fn(() => () => ({})),
}));

vi.mock("../../../../model/react/useExportTemplates.js", () => ({
    useExportTemplates: () => [],
}));

vi.mock("../../../../model/utils/dashboardItemUtils.js", () => ({
    getWidgetTitle: (widget?: { title?: string }) => widget?.title ?? "",
}));

vi.mock("./sanitizeAutomationForSave.js", () => ({
    sanitizeAutomationForSave: vi.fn((automation: unknown) => ({
        ...(automation as object),
        __sanitized: true,
    })),
}));

import {
    createScheduledEmail as createScheduledEmailCmd,
    saveScheduledEmail as saveScheduledEmailCmd,
} from "../../../../model/commands/scheduledEmail.js";
import { selectExportEffectiveParameters } from "../../../../model/store/tabs/parameters/parametersSelectors.js";
import { getScheduledEmailDialogAttachments } from "../../scheduledEmail/state/attachments.js";
import { makeWidgetExportDefinition } from "../../scheduledEmail/tests/scheduledEmail.test.helpers.js";

import { sanitizeAutomationForSave } from "./sanitizeAutomationForSave.js";
import {
    type IUseBuildScheduledEmailDialogContextOpts,
    useBuildScheduledEmailDialogContext,
} from "./useBuildScheduledEmailDialogContext.js";

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

// The builder's create/edit inputs (notificationChannels, isLoading) are required options;
// tests that don't care about them use this minimal, valid base and override what they need.
const BASE_OPTS: IUseBuildScheduledEmailDialogContextOpts = {
    notificationChannels: [],
    isLoading: false,
};

const messages = Object.fromEntries(Object.entries(enUS).map(([id, { text }]) => [id, text]));
const IntlWrapper = ({ children }: { children?: ReactNode }) =>
    createElement(IntlProvider, { locale: "en-US", messages }, children);
const renderHook = <T,>(callback: () => T) => renderHookBase(callback, { wrapper: IntlWrapper });

describe("useBuildScheduledEmailDialogContext", () => {
    it("exposes dashboardId and dashboardTitle from the store selectors", () => {
        const { result } = renderHook(() => useBuildScheduledEmailDialogContext(BASE_OPTS));

        expect(result.current.dashboardId).toBe("dashboard-1");
        expect(result.current.dashboardTitle).toBe("My Dashboard");
    });

    it("passes the create/edit inputs through and carries the effective dashboard filters", () => {
        const scheduledExportToEdit = { id: "schedule-1", title: "Weekly" } as IAutomationMetadataObject;
        const notificationChannels = [
            { id: "channel-1", type: "notificationChannel" },
        ] as INotificationChannelMetadataObject[];
        const dashboardFilters: FilterContextItem[] = [];

        const { result } = renderHook(() =>
            useBuildScheduledEmailDialogContext({
                scheduledExportToEdit,
                notificationChannels,
                isLoading: true,
                dashboardFilters,
            }),
        );

        expect(result.current.scheduledExportToEdit).toBe(scheduledExportToEdit);
        expect(result.current.notificationChannels).toBe(notificationChannels);
        expect(result.current.isLoading).toBe(true);
        // the connector computes `saved ?? getAppliedDashboardFilters(...)` and passes the result in;
        // the builder must not re-derive it from selectAutomationDefaultSelectedFilters
        expect(result.current.dashboardFilters).toBe(dashboardFilters);
    });

    it("createScheduledEmail applies sanitizeAutomationForSave before dispatching the command", async () => {
        const { result } = renderHook(() => useBuildScheduledEmailDialogContext(BASE_OPTS));

        const draft: IAutomationMetadataObjectDefinition = {
            type: "automation",
            title: "New Schedule",
        } as unknown as IAutomationMetadataObjectDefinition;

        // Kick off the create (do not await yet)
        let promise: Promise<IAutomationMetadataObject>;
        act(() => {
            promise = result.current.createScheduledEmail(draft);
        });

        // sanitizeAutomationForSave must have been called with the raw draft
        expect(sanitizeAutomationForSave).toHaveBeenCalledWith(draft);

        // The command creator must have received the sanitized draft (sanitize runs inside commandCreator)
        expect(createScheduledEmailCmd).toHaveBeenCalledWith(expect.objectContaining({ __sanitized: true }));

        // Simulate the CREATED event resolving
        const createdSE: IAutomationMetadataObject = {
            type: "automation",
            id: "se-1",
            title: "New Schedule",
            ref: idRef("se-1"),
        } as unknown as IAutomationMetadataObject;

        act(() => {
            (runCreateMock as any).__onSuccess({
                payload: { scheduledEmail: createdSE },
            });
        });

        await expect(promise!).resolves.toEqual(createdSE);
    });

    it("saveScheduledEmail applies sanitizeAutomationForSave before dispatching the command", async () => {
        const { result } = renderHook(() => useBuildScheduledEmailDialogContext(BASE_OPTS));

        const existing: IAutomationMetadataObject = {
            type: "automation",
            id: "se-2",
            title: "Existing Schedule",
            ref: idRef("se-2"),
        } as unknown as IAutomationMetadataObject;

        let promise: Promise<IAutomationMetadataObject>;
        act(() => {
            promise = result.current.saveScheduledEmail(existing);
        });

        expect(sanitizeAutomationForSave).toHaveBeenCalledWith(existing);
        expect(saveScheduledEmailCmd).toHaveBeenCalledWith(
            expect.objectContaining({ __sanitized: true }),
            undefined,
            [],
        );

        // Simulate SAVED event — no payload on the SE saved event, so resolve with input
        act(() => {
            (runSaveMock as any).__onSuccess({});
        });

        await expect(promise!).resolves.toEqual(existing);
    });

    it("saveScheduledEmail asks for a new raw export execution only for the widget of the dialog", () => {
        const widget: IInsightWidget = {
            type: "insight",
            insight: idRef("insight-1", "insight"),
            ref: idRef("widget-1"),
            uri: "/widget-1",
            identifier: "widget-1",
            title: "Widget",
            description: "",
            ignoreDashboardFilters: [],
            drills: [],
        };
        const { result } = renderHook(() => useBuildScheduledEmailDialogContext({ ...BASE_OPTS, widget }));

        act(() => {
            void result.current.saveScheduledEmail({ id: "se-3" } as IAutomationMetadataObject);
        });

        expect(saveScheduledEmailCmd).toHaveBeenLastCalledWith(expect.anything(), undefined, ["widget-1"]);
    });

    it("saveScheduledEmail also asks for a new raw export execution of a widget whose raw export was added", () => {
        const scheduledExportToEdit = {
            id: "se-4",
            exportDefinitions: [rawExport("widget-3")],
        } as IAutomationMetadataObject;
        const { result } = renderHook(() =>
            useBuildScheduledEmailDialogContext({
                ...BASE_OPTS,
                widget: newWidget("widget-1"),
                scheduledExportToEdit,
            }),
        );

        act(() => {
            void result.current.saveScheduledEmail({
                ...scheduledExportToEdit,
                exportDefinitions: [rawExport("widget-3"), rawExport("widget-2"), rawExport("widget-1")],
            } as IAutomationMetadataObject);
        });

        expect(saveScheduledEmailCmd).toHaveBeenLastCalledWith(expect.anything(), undefined, [
            "widget-1",
            "widget-2",
        ]);
    });

    it("provides the insight widgets of every tab with their insights, tabs and whether they are on the open tab", () => {
        const insight = { insight: { identifier: "insight-1" } } as IInsight;
        insights.set("insight-1", insight);
        insightWidgetContexts.push(
            { tab: { localIdentifier: "tab-1" }, widget: newWidget("widget-1") },
            { tab: { localIdentifier: "tab-2" }, widget: newWidget("widget-2", "insight-2") },
        );

        const { result } = renderHook(() => useBuildScheduledEmailDialogContext(BASE_OPTS));

        expect(result.current.attachmentWidgets).toEqual([
            { widget: newWidget("widget-1"), insight, tabId: "tab-1", isOnActiveTab: true },
            {
                widget: newWidget("widget-2", "insight-2"),
                insight: undefined,
                tabId: "tab-2",
                isOnActiveTab: false,
            },
        ]);
        insightWidgetContexts.length = 0;
        insights.clear();
        restrictedInsights.clear();
    });

    it("createScheduledEmail rejects with error when the command fails", async () => {
        const { result } = renderHook(() => useBuildScheduledEmailDialogContext(BASE_OPTS));

        const draft: IAutomationMetadataObjectDefinition = {
            type: "automation",
            title: "Fail Schedule",
        } as unknown as IAutomationMetadataObjectDefinition;

        let promise: Promise<IAutomationMetadataObject>;
        act(() => {
            promise = result.current.createScheduledEmail(draft);
        });

        const err = new Error("Backend failure");
        act(() => {
            (runCreateMock as any).__onError({ payload: { error: err } });
        });

        await expect(promise!).rejects.toThrow("Backend failure");
    });
});

describe("useBuildScheduledEmailDialogContext with multiple attachments", () => {
    afterEach(() => {
        flags.multipleAttachments = false;
        widgetContexts.length = 0;
        tabs.length = 0;
        insights.clear();
    });

    it("lists the widgets of a dashboard without tabs in layout order, with the reason a widget cannot be added", () => {
        flags.multipleAttachments = true;
        insights.set("table", newInsight("table", "local:table"));
        insights.set("repeater", newInsight("repeater", "local:repeater"));
        insights.set("off", newInsight("off", "local:bar", { controls: { disableScheduledExports: true } }));
        widgetContexts.push(
            { tab: { localIdentifier: "tab-1" }, widget: newLocalWidget("w-table", "table") },
            { tab: { localIdentifier: "tab-1" }, widget: newLocalWidget("w-repeater", "repeater") },
            { tab: { localIdentifier: "tab-1" }, widget: newLocalWidget("w-off", "off") },
            { tab: { localIdentifier: "tab-1" }, widget: newWidget("w-old", "table") },
            {
                tab: { localIdentifier: "tab-1" },
                widget: {
                    ...newCustomWidget("w-custom", "plugin", { title: "Custom" }),
                    localIdentifier: "w-custom",
                },
            },
            {
                tab: { localIdentifier: "tab-1" },
                widget: { ...newCustomWidget("w-untitled", "plugin"), localIdentifier: "w-untitled" },
            },
        );

        const { result } = renderHook(() => useBuildScheduledEmailDialogContext(BASE_OPTS));

        expect(result.current.attachmentWidgetOptionGroups).toEqual([
            {
                type: "widgets",
                options: [
                    { id: "widget:w-table", type: "widget", title: "w-table", visualizationType: "table" },
                    {
                        id: "widget:w-repeater",
                        type: "widget",
                        title: "w-repeater",
                        visualizationType: "repeater",
                        disabledReason: "disabledOnInsight",
                    },
                    {
                        id: "widget:w-off",
                        type: "widget",
                        title: "w-off",
                        visualizationType: "bar",
                        disabledReason: "disabledOnInsight",
                    },
                    {
                        id: "widget:w-old",
                        type: "widget",
                        title: "w-old",
                        visualizationType: "table",
                        disabledReason: "oldWidget",
                    },
                    {
                        id: "widget:w-custom",
                        type: "widget",
                        title: "Custom",
                        disabledReason: "incompatibleWidget",
                    },
                ],
            },
        ]);
    });

    it("offers no picker without the multiple attachments flag", () => {
        widgetContexts.push({
            tab: { localIdentifier: "tab-1" },
            widget: newLocalWidget("w-table", "table"),
        });

        const { result } = renderHook(() => useBuildScheduledEmailDialogContext(BASE_OPTS));

        expect(result.current.attachmentWidgetOptionGroups).toBeUndefined();
    });

    it("lists the widgets of a dashboard with tabs in one group per tab, in tab order", () => {
        flags.multipleAttachments = true;
        insights.set("table", newInsight("table", "local:table"));
        tabs.push(
            { localIdentifier: "tab-2", title: "Detail" },
            { localIdentifier: "tab-1", title: "Overview" },
            { localIdentifier: "tab-3", title: "" },
        );
        widgetContexts.push(
            { tab: { localIdentifier: "tab-1" }, widget: newLocalWidget("w-open-tab", "table") },
            { tab: { localIdentifier: "tab-2" }, widget: newLocalWidget("w-first", "table") },
            { tab: { localIdentifier: "tab-2" }, widget: newLocalWidget("w-second", "table") },
        );

        const { result } = renderHook(() => useBuildScheduledEmailDialogContext(BASE_OPTS));

        const option = (identifier: string) => ({
            id: `widget:${identifier}`,
            type: "widget",
            title: identifier,
            visualizationType: "table",
        });
        expect(result.current.attachmentWidgetOptionGroups).toEqual([
            {
                type: "widgets",
                tabId: "tab-2",
                tabTitle: "Detail",
                options: [option("w-first"), option("w-second")],
            },
            { type: "widgets", tabId: "tab-1", tabTitle: "Overview", options: [option("w-open-tab")] },
            { type: "widgets", tabId: "tab-3", tabTitle: undefined, options: [] },
        ]);
    });

    it("keeps one group without a tab on a dashboard with a single tab", () => {
        flags.multipleAttachments = true;
        insights.set("table", newInsight("table", "local:table"));
        tabs.push({ localIdentifier: "tab-1", title: "Overview" });
        widgetContexts.push({
            tab: { localIdentifier: "tab-1" },
            widget: newLocalWidget("w-table", "table"),
        });

        const { result } = renderHook(() => useBuildScheduledEmailDialogContext(BASE_OPTS));

        expect(result.current.attachmentWidgetOptionGroups).toEqual([
            {
                type: "widgets",
                options: [
                    { id: "widget:w-table", type: "widget", title: "w-table", visualizationType: "table" },
                ],
            },
        ]);
    });

    it("takes the parameters of the dashboard, not of the widget the dialog is opened for", () => {
        flags.multipleAttachments = true;
        vi.mocked(selectExportEffectiveParameters).mockClear();

        renderHook(() =>
            useBuildScheduledEmailDialogContext({ ...BASE_OPTS, widget: newWidget("widget-1") }),
        );

        expect(selectExportEffectiveParameters).toHaveBeenCalledWith(undefined);
    });

    it("saveScheduledEmail asks for a new raw export execution of each widget whose raw export changed its filters", () => {
        flags.multipleAttachments = true;
        const scheduledExportToEdit = {
            id: "se-5",
            exportDefinitions: [rawExport("widget-1"), rawExport("widget-2")],
        } as IAutomationMetadataObject;
        const { result } = renderHook(() =>
            useBuildScheduledEmailDialogContext({
                ...BASE_OPTS,
                widget: newWidget("widget-1"),
                scheduledExportToEdit,
            }),
        );

        act(() => {
            void result.current.saveScheduledEmail({
                ...scheduledExportToEdit,
                exportDefinitions: [rawExport("widget-1"), rawExport("widget-2", [])],
            } as IAutomationMetadataObject);
        });

        expect(saveScheduledEmailCmd).toHaveBeenLastCalledWith(expect.anything(), undefined, ["widget-2"]);
    });

    it("saveScheduledEmail keeps the stored execution of a raw export whose filters changed without multiple attachments", () => {
        const scheduledExportToEdit = {
            id: "se-6",
            exportDefinitions: [rawExport("widget-2")],
        } as IAutomationMetadataObject;
        const { result } = renderHook(() =>
            useBuildScheduledEmailDialogContext({
                ...BASE_OPTS,
                widget: newWidget("widget-1"),
                scheduledExportToEdit,
            }),
        );

        act(() => {
            void result.current.saveScheduledEmail({
                ...scheduledExportToEdit,
                exportDefinitions: [rawExport("widget-2", [])],
            } as IAutomationMetadataObject);
        });

        expect(saveScheduledEmailCmd).toHaveBeenLastCalledWith(expect.anything(), undefined, ["widget-1"]);
    });

    describe("a widget whose visualization the user may not read", () => {
        const RESTRICTED_TITLE = "Revenue Trend (click & drag to zoom in)";
        const restrictedWidget = () => ({
            ...newLocalWidget("w-restricted", "restricted"),
            title: RESTRICTED_TITLE,
        });
        const arrange = () => {
            flags.multipleAttachments = true;
            insights.set("readable", newInsight("readable", "local:table"));
            restrictedInsights.add("restricted");
            const restricted = restrictedWidget();
            const readable = { ...newLocalWidget("w-readable", "readable"), title: "Net Sales by Product" };
            insightWidgetContexts.push(
                { tab: { localIdentifier: "tab-1" }, widget: restricted },
                { tab: { localIdentifier: "tab-1" }, widget: readable },
            );
            widgetContexts.push(
                { tab: { localIdentifier: "tab-1" }, widget: restricted },
                { tab: { localIdentifier: "tab-1" }, widget: readable },
            );
        };

        afterEach(() => {
            insightWidgetContexts.length = 0;
        });

        it("does not name the widget in the attachment picker", () => {
            arrange();

            const { result } = renderHook(() => useBuildScheduledEmailDialogContext(BASE_OPTS));

            const titles = result.current.attachmentWidgetOptionGroups?.flatMap((group) =>
                group.options.map((option) => option.title),
            );
            expect(titles).not.toContain(RESTRICTED_TITLE);
            expect(titles).toContain("You don't have access");
            expect(titles).toContain("Net Sales by Product");
        });

        it("does not name the widget in the dialog title", () => {
            arrange();

            const { result } = renderHook(() =>
                useBuildScheduledEmailDialogContext({ ...BASE_OPTS, widget: restrictedWidget() }),
            );

            expect(result.current.widgetTitle).toBe("You don't have access");
        });

        it("keeps the title of a widget whose data alone is restricted", () => {
            arrange();
            restrictedInsights.clear();

            const { result } = renderHook(() =>
                useBuildScheduledEmailDialogContext({ ...BASE_OPTS, widget: restrictedWidget() }),
            );

            expect(result.current.widgetTitle).toBe(RESTRICTED_TITLE);
        });

        it("does not name the widget on the pill of a saved attachment", () => {
            arrange();
            const { result } = renderHook(() => useBuildScheduledEmailDialogContext(BASE_OPTS));

            const attachments = getScheduledEmailDialogAttachments({
                exportDefinitions: [
                    {
                        ...makeWidgetExportDefinition("PNG", {
                            content: {
                                visualizationObject: "restricted",
                                widget: "w-restricted",
                                dashboard: "dashboard-1",
                            },
                        }),
                        title: RESTRICTED_TITLE,
                    },
                ],
                dashboardTitle: "My Dashboard",
                attachmentWidgets: result.current.attachmentWidgets,
                rules: {
                    isSlidesExportEnabled: true,
                    isAccessibilityModeEnabled: false,
                    isRawExportEnabled: true,
                    isTabularExportEnabled: true,
                },
                isDataExportSupported: () => true,
                storesFilters: true,
            });

            const titles = attachments.map((attachment) => attachment.title);
            expect(titles).not.toContain(RESTRICTED_TITLE);
            expect(titles).toContain("You don't have access");
        });
    });
});

function newLocalWidget(identifier: string, insightIdentifier: string): IInsightWidget {
    return { ...newWidget(identifier, insightIdentifier), localIdentifier: identifier };
}

function newInsight(identifier: string, visualizationUrl: string, properties: object = {}): IInsight {
    return {
        insight: {
            identifier,
            uri: `/${identifier}`,
            ref: idRef(identifier, "insight"),
            title: identifier,
            visualizationUrl,
            buckets: [],
            filters: [],
            sorts: [],
            properties,
        },
    };
}

function newWidget(identifier: string, insightIdentifier = "insight-1"): IInsightWidget {
    return {
        type: "insight",
        insight: idRef(insightIdentifier, "insight"),
        ref: idRef(identifier),
        uri: `/${identifier}`,
        identifier,
        title: identifier,
        description: "",
        ignoreDashboardFilters: [],
        drills: [],
    };
}

function rawExport(widget: string, filters?: []): IExportDefinitionMetadataObjectDefinition {
    return {
        type: "exportDefinition",
        title: widget,
        requestPayload: {
            type: "visualizationObject",
            fileName: widget,
            format: "CSV_RAW",
            content: { visualizationObject: "insight-1", widget, ...(filters ? { filters } : {}) },
        },
    };
}
