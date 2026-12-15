// (C) 2026 GoodData Corporation

// @vitest-environment node

import { type EffectMiddleware, type Saga, runSaga } from "redux-saga";
import { type Effect } from "redux-saga/effects";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { type IRawExportCustomOverrides, type IWorkspaceAutomationService } from "@gooddata/sdk-backend-spi";
import {
    type IAutomationMetadataObject,
    type IDashboardExportParameter,
    type IExecutionDefinition,
    type IExportDefinitionMetadataObject,
    type IExportDefinitionRequestPayload,
    type IFilter,
    type IInsight,
    type IInsightParameterValue,
    type IInsightWidget,
    type WidgetAttachmentType,
    idRef,
    insightRef,
    newAbsoluteDateFilter,
    newAllTimeDashboardDateFilter,
    newDefForItems,
    newMeasure,
    newPositiveAttributeFilter,
    newRelativeDateFilter,
} from "@gooddata/sdk-model";
import { fillMissingTitles, resolveMessages } from "@gooddata/sdk-ui";

import { createScheduledEmail, saveScheduledEmail } from "../../commands/scheduledEmail.js";
import { queryWithInsight, queryWithInsightAcrossTabs } from "../../queryServices/queryWidgetFilters.js";
import { selectCatalogAttributesWithComputed } from "../../store/catalog/catalogSelectors.js";
import { selectLocale, selectSettings } from "../../store/config/configSelectors.js";
import { selectExecutionResultByRef } from "../../store/executionResults/executionResultsSelectors.js";
import {
    selectAutomationCommonDateFilterId,
    selectAutomationFiltersByTab,
} from "../../store/filtering/dashboardFilterSelectors.js";
import { type IAutomationFiltersTab } from "../../store/filtering/types.js";
import {
    selectInsightByRef,
    selectInsightByWidgetRef,
    selectRawExportOverridesForInsight,
} from "../../store/insights/insightsSelectors.js";
import { selectPreloadedAttributesWithReferences } from "../../store/tabs/filterContext/filterContextSelectors.js";
import { selectAllTabsWidgetContexts, selectWidgetByRef } from "../../store/tabs/layout/layoutSelectors.js";
import {
    selectEffectiveParameterValuesForWidget,
    selectReferencedInsightParameterValuesForWidget,
} from "../../store/tabs/parameters/parametersSelectors.js";
import { type DashboardContext } from "../../types/commonTypes.js";

import { createScheduledEmailHandler } from "./createScheduledEmailHandler.js";
import { saveScheduledEmailHandler } from "./saveScheduledEmailHandler.js";

const createAutomation = vi.fn<IWorkspaceAutomationService["createAutomation"]>();
const updateAutomation = vi.fn<IWorkspaceAutomationService["updateAutomation"]>();

const ctx = {
    workspace: "workspace",
    backend: { workspace: () => ({ automations: () => ({ createAutomation, updateAutomation }) }) },
} as unknown as DashboardContext;

interface IDashboardWidgetFixture {
    widget: IInsightWidget;
    insight: IInsight;
    execution: IExecutionDefinition;
    overrides: IRawExportCustomOverrides;
}

function widgetFixture(id: string, insightFilters: IFilter[] = []): IDashboardWidgetFixture {
    const measure = newMeasure(idRef(`measure-${id}`, "measure"), (m) => m.localId(`m-${id}`));
    const insight: IInsight = {
        insight: {
            identifier: `insight-${id}`,
            uri: `/insight-${id}`,
            ref: idRef(`insight-${id}`, "insight"),
            title: `Insight ${id}`,
            visualizationUrl: "local:table",
            buckets: [{ localIdentifier: "measures", items: [measure] }],
            filters: insightFilters,
            sorts: [],
            properties: {},
        },
    };
    return {
        widget: {
            type: "insight",
            insight: insightRef(insight),
            ref: idRef(id),
            uri: `/${id}`,
            identifier: id,
            localIdentifier: id,
            title: `Widget ${id}`,
            description: "",
            ignoreDashboardFilters: [],
            drills: [],
        },
        insight,
        execution: newDefForItems("workspace", [measure]),
        overrides: { measures: { [`m-${id}`]: { title: `Measure of ${id}` } } },
    };
}

const first = widgetFixture("widget-1");
const second = widgetFixture("widget-2");
const withoutResult = widgetFixture("widget-3");
const namedLikeBuiltIn = widgetFixture("constructor");
// The other tab was never opened, so its widgets have no execution result, apart from the one seen earlier.
const onAnotherTab = widgetFixture("widget-on-another-tab");
const seenOnAnotherTab = widgetFixture("widget-seen-on-another-tab");
const seenOnAnotherTabParameterValues: IInsightParameterValue[] = [
    { ref: idRef("discount", "parameter"), value: 9 },
];
const filteredOnAnotherTab = widgetFixture("widget-filtered-on-another-tab", [
    newPositiveAttributeFilter(idRef("label.product"), ["Shoes"]),
]);
const notOnDashboard = widgetFixture("widget-not-on-the-dashboard");

const openTabWidgets = [first, second, withoutResult, namedLikeBuiltIn];
const otherTabWidgets = [onAnotherTab, seenOnAnotherTab, filteredOnAnotherTab];
const widgetsWithoutResult = [withoutResult, onAnotherTab, filteredOnAnotherTab];

function filtersTab(tabId: string): IAutomationFiltersTab {
    const commonDateFilter = newAllTimeDashboardDateFilter(undefined, `${tabId}-date`);
    return {
        tabId,
        tabTitle: tabId,
        availableFilters: [commonDateFilter],
        selectableFilters: [commonDateFilter],
        defaultSelectedFilters: [],
        lockedFilters: [],
        hiddenFilters: [],
        allFilters: [commonDateFilter],
    };
}

// What the dashboard store answers; a selector that is not listed selects undefined.
function dashboardSelections(): Map<unknown, unknown> {
    const selections = new Map<unknown, unknown>([
        [selectLocale, "en-US"],
        [selectSettings, {}],
        [selectCatalogAttributesWithComputed, []],
        [selectPreloadedAttributesWithReferences, []],
        [selectAutomationCommonDateFilterId, "tab-1-date"],
        [selectAutomationFiltersByTab, [filtersTab("tab-1"), filtersTab("tab-2")]],
        [
            selectAllTabsWidgetContexts,
            [
                ...openTabWidgets.map(({ widget }) => ({ tab: { localIdentifier: "tab-1" }, widget })),
                ...otherTabWidgets.map(({ widget }) => ({ tab: { localIdentifier: "tab-2" }, widget })),
            ],
        ],
    ]);
    [...openTabWidgets, ...otherTabWidgets].forEach((fixture) => {
        const { widget, insight, execution, overrides } = fixture;
        if (openTabWidgets.includes(fixture)) {
            selections.set(selectWidgetByRef(widget.ref), widget);
            selections.set(selectInsightByWidgetRef(widget.ref), insight);
        }
        selections.set(selectInsightByRef(insightRef(insight)), insight);
        selections.set(selectReferencedInsightParameterValuesForWidget(widget.ref), []);
        selections.set(
            selectEffectiveParameterValuesForWidget(widget.ref),
            fixture === seenOnAnotherTab ? seenOnAnotherTabParameterValues : [],
        );
        selections.set(selectRawExportOverridesForInsight(insight), overrides);
        if (!widgetsWithoutResult.includes(fixture)) {
            selections.set(selectExecutionResultByRef(widget.ref), {
                executionResult: { definition: execution },
            });
        }
    });
    return selections;
}

const widgetFilters: IFilter[] = [newPositiveAttributeFilter(idRef("label.region"), ["West"])];
const otherTabWidgetFilters: IFilter[] = [newPositiveAttributeFilter(idRef("label.region"), ["North"])];

// The calls that would leave the saga: translations, title filling and the widget filter queries.
const replacedCalls = new Map<unknown, (...args: never[]) => unknown>([
    [resolveMessages, () => ({})],
    [fillMissingTitles, (insight: IInsight) => insight],
    [queryWithInsight, () => widgetFilters],
    [queryWithInsightAcrossTabs, () => otherTabWidgetFilters],
]);

const dashboardStore: EffectMiddleware = (next) => (effect: Effect) => {
    if (effect?.type === "SELECT") {
        const selected = dashboardSelections().get(effect.payload.selector);
        return next({ ...effect, payload: { ...effect.payload, selector: () => selected } });
    }
    const replacement = effect?.type === "CALL" ? replacedCalls.get(effect.payload.fn) : undefined;
    return next(replacement ? { ...effect, payload: { ...effect.payload, fn: replacement } } : effect);
};

function run<TSaga extends Saga>(saga: TSaga, ...args: Parameters<TSaga>) {
    return runSaga(
        { getState: () => ({}), onError: () => {}, effectMiddlewares: [dashboardStore] },
        saga,
        ...args,
    ).toPromise();
}

function exportDefinition(
    title: string,
    requestPayload: IExportDefinitionRequestPayload,
): IExportDefinitionMetadataObject {
    const id = `${title} ${requestPayload.format}`;
    return {
        type: "exportDefinition",
        id,
        uri: `/${id}`,
        ref: idRef(id, "exportDefinition"),
        title,
        description: "",
        production: true,
        deprecated: false,
        unlisted: false,
        requestPayload,
    };
}

function widgetExport(
    { widget, insight }: IDashboardWidgetFixture,
    format: WidgetAttachmentType,
    filters?: IFilter[],
    parametersByTab?: Record<string, IDashboardExportParameter[]>,
): IExportDefinitionMetadataObject {
    return exportDefinition(widget.title, {
        type: "visualizationObject",
        fileName: widget.title,
        format,
        content: {
            visualizationObject: insight.insight.identifier,
            widget: widget.identifier,
            dashboard: "dashboard",
            ...(filters ? { filters } : {}),
            ...(parametersByTab ? { parametersByTab } : {}),
        },
    });
}

const dashboardExport = exportDefinition("Dashboard", {
    type: "dashboard",
    fileName: "Dashboard",
    format: "PDF",
    content: { dashboard: "dashboard" },
});

const rawExportWithoutWidget = exportDefinition("Created through the API", {
    type: "visualizationObject",
    fileName: "Created through the API",
    format: "CSV_RAW",
    content: { visualizationObject: "", widget: "" },
});

function schedule(exportDefinitions: IExportDefinitionMetadataObject[]): IAutomationMetadataObject {
    return {
        type: "automation",
        id: "schedule",
        uri: "/schedule",
        ref: idRef("schedule", "automation"),
        title: "Schedule",
        description: "",
        production: true,
        deprecated: false,
        unlisted: false,
        exportDefinitions,
    };
}

// Both handlers prepare the raw exports the same way; they differ in the backend call and the event.
const handlers = [
    {
        name: "createScheduledEmailHandler",
        save: (automation: IAutomationMetadataObject) =>
            run(createScheduledEmailHandler, ctx, createScheduledEmail(automation, "correlation")),
        backendCall: createAutomation,
        eventType: "GDC.DASH/EVT.SCHEDULED_EMAIL.CREATED",
    },
    {
        name: "saveScheduledEmailHandler",
        save: (automation: IAutomationMetadataObject) =>
            run(saveScheduledEmailHandler, ctx, saveScheduledEmail(automation, "correlation")),
        backendCall: updateAutomation,
        eventType: "GDC.DASH/EVT.SCHEDULED_EMAIL.SAVED",
    },
];

beforeEach(() => {
    vi.clearAllMocks();
    createAutomation.mockResolvedValue(schedule([]));
    updateAutomation.mockImplementation((automation) => Promise.resolve(automation));
});

describe.each(handlers)("$name", ({ save, backendCall, eventType }) => {
    it("sends each raw CSV export with the execution and the overrides of its own widget", async () => {
        const automation = schedule([
            dashboardExport,
            widgetExport(first, "XLSX"),
            widgetExport(first, "CSV_RAW"),
            widgetExport(second, "XLSX"),
            widgetExport(second, "CSV_RAW"),
        ]);

        const event = await save(automation);

        expect(backendCall).toHaveBeenCalledTimes(1);
        expect(backendCall).toHaveBeenCalledWith(automation, undefined, {
            "widget-1": { execution: first.execution, overrides: first.overrides },
            "widget-2": { execution: second.execution, overrides: second.overrides },
        });
        expect(event).toMatchObject({ type: eventType, correlationId: "correlation" });
    });

    it("applies the filters stored with a raw CSV export to the execution of its own widget", async () => {
        const west = newPositiveAttributeFilter(idRef("label.region"), ["West"]);
        const east = newPositiveAttributeFilter(idRef("label.region"), ["East"]);

        await save(
            schedule([widgetExport(first, "CSV_RAW", [west]), widgetExport(second, "CSV_RAW", [east])]),
        );

        const rawExportExecutions = backendCall.mock.calls[0][2];
        expect(rawExportExecutions?.["widget-1"].execution.filters).toEqual([west]);
        expect(rawExportExecutions?.["widget-1"].execution.measures).toEqual(first.execution.measures);
        expect(rawExportExecutions?.["widget-2"].execution.filters).toEqual([east]);
        expect(rawExportExecutions?.["widget-2"].execution.measures).toEqual(second.execution.measures);
    });

    it("sends a schedule with one widget the same way as before", async () => {
        const automation = schedule([widgetExport(first, "XLSX"), widgetExport(first, "CSV_RAW")]);

        await save(automation);

        expect(backendCall).toHaveBeenCalledWith(automation, undefined, {
            "widget-1": { execution: first.execution, overrides: first.overrides },
        });
    });

    it("prepares no execution for a schedule without a raw CSV export", async () => {
        const automation = schedule([dashboardExport, widgetExport(first, "XLSX")]);

        await save(automation);

        expect(backendCall).toHaveBeenCalledWith(automation, undefined, {});
    });

    it("leaves a raw CSV export without a widget to the backend", async () => {
        const automation = schedule([rawExportWithoutWidget, widgetExport(first, "CSV_RAW")]);

        await save(automation);

        expect(backendCall).toHaveBeenCalledWith(automation, undefined, {
            "widget-1": { execution: first.execution, overrides: first.overrides },
        });
    });

    it("builds the execution from the insight when the widget has no execution result", async () => {
        await save(schedule([widgetExport(withoutResult, "CSV_RAW")]));

        const execution = backendCall.mock.calls[0][2]?.["widget-3"].execution;
        expect(execution?.measures).toEqual(withoutResult.execution.measures);
        expect(execution?.filters).toEqual(widgetFilters);
    });

    it("prepares the execution of a widget once, from its first raw CSV export", async () => {
        const west = newPositiveAttributeFilter(idRef("label.region"), ["West"]);
        const east = newPositiveAttributeFilter(idRef("label.region"), ["East"]);

        await save(
            schedule([widgetExport(first, "CSV_RAW", [west]), widgetExport(first, "CSV_RAW", [east])]),
        );

        const rawExportExecutions = backendCall.mock.calls[0][2] ?? {};
        expect(Object.keys(rawExportExecutions)).toEqual(["widget-1"]);
        expect(rawExportExecutions["widget-1"].execution.filters).toEqual([west]);
    });

    it("prepares the execution of a widget whose identifier is the name of an object member", async () => {
        await save(schedule([widgetExport(namedLikeBuiltIn, "CSV_RAW")]));

        const prepared = Object.entries(backendCall.mock.calls[0][2] ?? {});
        expect(prepared.map(([widgetId]) => widgetId)).toEqual(["constructor"]);
        expect(prepared[0][1].execution).toEqual(namedLikeBuiltIn.execution);
    });
});

const saveNaming = (automation: IAutomationMetadataObject, rawExportWidgetIds: string[]) =>
    run(saveScheduledEmailHandler, ctx, saveScheduledEmail(automation, "correlation", rawExportWidgetIds));

describe("a raw CSV export of a widget on another dashboard tab", () => {
    const [create, update] = handlers;

    it("is created with the execution built from the filters of the widget's tab", async () => {
        const automation = schedule([
            widgetExport(onAnotherTab, "CSV_RAW"),
            widgetExport(withoutResult, "CSV_RAW"),
        ]);

        await create.save(automation);

        const rawExportExecutions = createAutomation.mock.calls[0][2];
        expect(rawExportExecutions?.["widget-on-another-tab"].execution.measures).toEqual(
            onAnotherTab.execution.measures,
        );
        expect(rawExportExecutions?.["widget-on-another-tab"].execution.filters).toEqual(
            otherTabWidgetFilters,
        );
        expect(rawExportExecutions?.["widget-on-another-tab"].overrides).toEqual(onAnotherTab.overrides);
        expect(rawExportExecutions?.["widget-3"].execution.filters).toEqual(widgetFilters);
    });

    it("is created from the filters and the parameter values of its tab, not from the result of an earlier visit", async () => {
        await create.save(schedule([widgetExport(seenOnAnotherTab, "CSV_RAW")]));

        const rawExportExecution = createAutomation.mock.calls[0][2]?.["widget-seen-on-another-tab"];
        expect(rawExportExecution?.execution.measures).toEqual(seenOnAnotherTab.execution.measures);
        expect(rawExportExecution?.execution.filters).toEqual(otherTabWidgetFilters);
        expect(rawExportExecution?.execution.executionConfig?.parameterValues).toEqual(
            seenOnAnotherTabParameterValues,
        );
        expect(rawExportExecution?.overrides).toEqual(seenOnAnotherTab.overrides);
    });

    it("gets a new execution in a save that names its widget", async () => {
        const automation = schedule([widgetExport(onAnotherTab, "CSV_RAW"), widgetExport(first, "CSV_RAW")]);

        await saveNaming(automation, ["widget-on-another-tab"]);

        const rawExportExecutions = updateAutomation.mock.calls[0][2] ?? {};
        expect(Object.keys(rawExportExecutions)).toEqual(["widget-on-another-tab"]);
        expect(rawExportExecutions["widget-on-another-tab"].execution.filters).toEqual(otherTabWidgetFilters);
    });

    it("keeps its stored execution in a save that names no widgets", async () => {
        const automation = schedule([widgetExport(onAnotherTab, "CSV_RAW"), widgetExport(first, "CSV_RAW")]);

        await update.save(automation);

        expect(updateAutomation).toHaveBeenCalledWith(automation, undefined, {
            "widget-1": { execution: first.execution, overrides: first.overrides },
        });
    });

    const parameter = (value: string): IDashboardExportParameter => ({
        id: "discount",
        title: "Discount",
        value,
    });
    const seenParameterValues = async (parametersByTab: Record<string, IDashboardExportParameter[]>) => {
        await create.save(schedule([widgetExport(seenOnAnotherTab, "CSV_RAW", undefined, parametersByTab)]));
        const rawExportExecutions = createAutomation.mock.calls[0][2];
        return rawExportExecutions?.["widget-seen-on-another-tab"].execution.executionConfig?.parameterValues;
    };

    it("takes the stored parameters of its own tab only", async () => {
        const parametersByTab = { "tab-1": [parameter("5")], "tab-2": [parameter("7")] };

        await create.save(
            schedule([
                widgetExport(first, "CSV_RAW", undefined, parametersByTab),
                widgetExport(onAnotherTab, "CSV_RAW", undefined, parametersByTab),
            ]),
        );

        const rawExportExecutions = createAutomation.mock.calls[0][2];
        const parameterValues = (widgetId: string) =>
            rawExportExecutions?.[widgetId].execution.executionConfig?.parameterValues;
        expect(parameterValues("widget-1")).toEqual([{ ref: idRef("discount", "parameter"), value: 5 }]);
        expect(parameterValues("widget-on-another-tab")).toEqual([
            { ref: idRef("discount", "parameter"), value: 7 },
        ]);
    });

    it("keeps the parameter values of its tab when only another tab has stored parameters", async () => {
        expect(await seenParameterValues({ "tab-1": [parameter("5")] })).toEqual(
            seenOnAnotherTabParameterValues,
        );
    });

    it("drops the parameter values of its tab when the stored parameters of that tab are empty", async () => {
        expect(await seenParameterValues({ "tab-2": [] })).toBeUndefined();
    });

    it("keeps the common date filter of its tab next to another filter of the same date dataset", async () => {
        const commonDateFilter = newRelativeDateFilter(
            idRef("date", "dataSet"),
            "GDC.time.month",
            -1,
            0,
            "tab-2-date",
        );
        const otherDateFilter = newAbsoluteDateFilter(
            idRef("date", "dataSet"),
            "2026-01-01",
            "2026-01-31",
            "other-date",
        );

        await create.save(
            schedule([widgetExport(filteredOnAnotherTab, "CSV_RAW", [commonDateFilter, otherDateFilter])]),
        );

        const rawExportExecutions = createAutomation.mock.calls[0][2];
        expect(rawExportExecutions?.["widget-filtered-on-another-tab"].execution.filters).toEqual([
            ...filteredOnAnotherTab.insight.insight.filters,
            commonDateFilter,
            otherDateFilter,
        ]);
    });
});

describe("a raw CSV export of a widget that is not on the dashboard", () => {
    const [create, update] = handlers;

    it("cannot be created", async () => {
        const automation = schedule([widgetExport(notOnDashboard, "CSV_RAW")]);

        await expect(create.save(automation)).rejects.toThrow(
            "CSV raw widget attachment requires an available execution.",
        );
        expect(createAutomation).not.toHaveBeenCalled();
    });

    it("is saved without an execution, so that the backend keeps it as stored", async () => {
        const automation = schedule([
            widgetExport(notOnDashboard, "CSV_RAW"),
            widgetExport(first, "CSV_RAW"),
        ]);

        await update.save(automation);

        expect(updateAutomation).toHaveBeenCalledWith(automation, undefined, {
            "widget-1": { execution: first.execution, overrides: first.overrides },
        });
    });

    it("is saved without an execution also when the save names its widget", async () => {
        const automation = schedule([widgetExport(notOnDashboard, "CSV_RAW")]);

        await saveNaming(automation, ["widget-not-on-the-dashboard"]);

        expect(updateAutomation).toHaveBeenCalledWith(automation, undefined, {});
    });
});

describe("a save that names the widgets whose raw CSV exports get a new execution", () => {
    const automation = schedule([widgetExport(first, "CSV_RAW"), widgetExport(second, "CSV_RAW")]);
    const save = (rawExportWidgetIds: string[]) =>
        run(
            saveScheduledEmailHandler,
            ctx,
            saveScheduledEmail(automation, "correlation", rawExportWidgetIds),
        );

    it("prepares the execution of the named widget only", async () => {
        await save(["widget-2"]);

        expect(updateAutomation).toHaveBeenCalledWith(automation, undefined, {
            "widget-2": { execution: second.execution, overrides: second.overrides },
        });
    });

    it("prepares no execution when it names no widget", async () => {
        await save([]);

        expect(updateAutomation).toHaveBeenCalledWith(automation, undefined, {});
    });
});
