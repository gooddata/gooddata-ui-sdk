// (C) 2026 GoodData Corporation

// @vitest-environment node

import { type EffectMiddleware, type Saga, runSaga } from "redux-saga";
import { type Effect } from "redux-saga/effects";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { type IRawExportCustomOverrides, type IWorkspaceAutomationService } from "@gooddata/sdk-backend-spi";
import {
    type IAutomationMetadataObject,
    type IExecutionDefinition,
    type IExportDefinitionMetadataObject,
    type IExportDefinitionRequestPayload,
    type IFilter,
    type IInsight,
    type IInsightWidget,
    type WidgetAttachmentType,
    idRef,
    insightRef,
    newDefForItems,
    newMeasure,
    newPositiveAttributeFilter,
} from "@gooddata/sdk-model";
import { fillMissingTitles, resolveMessages } from "@gooddata/sdk-ui";

import { createScheduledEmail, saveScheduledEmail } from "../../commands/scheduledEmail.js";
import { queryWithInsight } from "../../queryServices/queryWidgetFilters.js";
import { selectCatalogAttributesWithComputed } from "../../store/catalog/catalogSelectors.js";
import { selectLocale, selectSettings } from "../../store/config/configSelectors.js";
import { selectExecutionResultByRef } from "../../store/executionResults/executionResultsSelectors.js";
import {
    selectInsightByRef,
    selectInsightByWidgetRef,
    selectRawExportOverridesForInsight,
} from "../../store/insights/insightsSelectors.js";
import { selectPreloadedAttributesWithReferences } from "../../store/tabs/filterContext/filterContextSelectors.js";
import { selectWidgetByRef } from "../../store/tabs/layout/layoutSelectors.js";
import { selectReferencedInsightParameterValuesForWidget } from "../../store/tabs/parameters/parametersSelectors.js";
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

function widgetFixture(id: string): IDashboardWidgetFixture {
    const measure = newMeasure(idRef(`measure-${id}`, "measure"), (m) => m.localId(`m-${id}`));
    const insight: IInsight = {
        insight: {
            identifier: `insight-${id}`,
            uri: `/insight-${id}`,
            ref: idRef(`insight-${id}`, "insight"),
            title: `Insight ${id}`,
            visualizationUrl: "local:table",
            buckets: [{ localIdentifier: "measures", items: [measure] }],
            filters: [],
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
const notOnOpenTab = widgetFixture("widget-on-another-tab");

// What the dashboard store answers; a selector that is not listed selects undefined.
function dashboardSelections(): Map<unknown, unknown> {
    const selections = new Map<unknown, unknown>([
        [selectLocale, "en-US"],
        [selectSettings, {}],
        [selectCatalogAttributesWithComputed, []],
        [selectPreloadedAttributesWithReferences, []],
    ]);
    [first, second, withoutResult, namedLikeBuiltIn].forEach(({ widget, insight, execution, overrides }) => {
        selections.set(selectWidgetByRef(widget.ref), widget);
        selections.set(selectInsightByWidgetRef(widget.ref), insight);
        selections.set(selectInsightByRef(insightRef(insight)), insight);
        selections.set(selectReferencedInsightParameterValuesForWidget(widget.ref), []);
        selections.set(selectRawExportOverridesForInsight(insight), overrides);
        if (widget !== withoutResult.widget) {
            selections.set(selectExecutionResultByRef(widget.ref), {
                executionResult: { definition: execution },
            });
        }
    });
    return selections;
}

const widgetFilters: IFilter[] = [newPositiveAttributeFilter(idRef("label.region"), ["West"])];

// The calls that would leave the saga: translations, title filling and the widget filter query.
const replacedCalls = new Map<unknown, (...args: never[]) => unknown>([
    [resolveMessages, () => ({})],
    [fillMissingTitles, (insight: IInsight) => insight],
    [queryWithInsight, () => widgetFilters],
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

describe("a raw CSV export of a widget that is not on the open dashboard tab", () => {
    const [create, update] = handlers;

    it("cannot be created", async () => {
        const automation = schedule([widgetExport(notOnOpenTab, "CSV_RAW")]);

        await expect(create.save(automation)).rejects.toThrow(
            "CSV raw widget attachment requires an available execution.",
        );
        expect(createAutomation).not.toHaveBeenCalled();
    });

    it("is saved without an execution, so that the backend keeps it as stored", async () => {
        const automation = schedule([widgetExport(notOnOpenTab, "CSV_RAW"), widgetExport(first, "CSV_RAW")]);

        await update.save(automation);

        expect(updateAutomation).toHaveBeenCalledWith(automation, undefined, {
            "widget-1": { execution: first.execution, overrides: first.overrides },
        });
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
