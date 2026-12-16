// (C) 2026 GoodData Corporation

import { renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
    type DashboardAttachmentType,
    type FilterContextItem,
    type IAutomationMetadataObjectDefinition,
    type IExportDefinitionMetadataObjectDefinition,
    type IExportDefinitionVisualizationObjectSettings,
    type WidgetAttachmentType,
    idRef,
} from "@gooddata/sdk-model";

// ---------------------------------------------------------------------------
// Mocks — vi.mock calls are hoisted; factories must not reference top-level
// let/const declared after them. We use vi.fn() inline and retrieve spies via
// vi.mocked() after the import statements.
// ---------------------------------------------------------------------------

const { mockUseAutomationsContext, mockUseScheduledEmailDialogContext } = vi.hoisted(() => ({
    mockUseAutomationsContext: vi.fn(),
    mockUseScheduledEmailDialogContext: vi.fn(),
}));

vi.mock("../../contexts/AutomationsContext.js", () => ({
    useAutomationsContext: mockUseAutomationsContext,
}));

vi.mock("../../contexts/ScheduledEmailDialogContext.js", () => ({
    useScheduledEmailDialogContext: mockUseScheduledEmailDialogContext,
}));

// Only the factories of new definitions are mocked; which definitions are kept, dropped or patched is real.
vi.mock("./exportDefinitions.js", async (importOriginal) => ({
    ...(await importOriginal<object>()),
    newDashboardExportDefinitionMetadataObjectDefinition: vi.fn(),
    newWidgetExportDefinitionMetadataObjectDefinition: vi.fn(),
}));

vi.mock("../../../../_staging/automation/index.js", () => ({
    getAutomationExportParametersByTab: vi.fn(),
    setExportParametersByTab: vi.fn(),
}));

// ---------------------------------------------------------------------------
// Imports placed AFTER vi.mock() calls to pick up mocked versions
// ---------------------------------------------------------------------------

import {
    getAutomationExportParametersByTab,
    setExportParametersByTab,
} from "../../../../_staging/automation/index.js";
import { getAppliedDashboardFilters, getAppliedWidgetFilters } from "../../shared/filters/index.js";
import {
    SENTINEL_INSIGHT as insight,
    SENTINEL_WIDGET as widget,
    makeAutomation,
    makeDashboardExportDefinition,
    makeWidgetExportDefinition,
} from "../tests/scheduledEmail.test.helpers.js";

import {
    newDashboardExportDefinitionMetadataObjectDefinition,
    newWidgetExportDefinitionMetadataObjectDefinition,
} from "./exportDefinitions.js";
import { useScheduledEmailDialogAttachmentsInput } from "./useScheduledEmailDialogAttachmentsInput.js";
import {
    type IUseScheduledEmailExportSettingsProps,
    useScheduledEmailExportSettings,
} from "./useScheduledEmailExportSettings.js";

// ---------------------------------------------------------------------------
// Typed spy references (resolved after import)
// ---------------------------------------------------------------------------

const newDashboardExportDefinitionMetadataObjectDefinitionSpy = vi.mocked(
    newDashboardExportDefinitionMetadataObjectDefinition,
);
const newWidgetExportDefinitionMetadataObjectDefinitionSpy = vi.mocked(
    newWidgetExportDefinitionMetadataObjectDefinition,
);
const getAutomationExportParametersByTabSpy = vi.mocked(getAutomationExportParametersByTab);
const setExportParametersByTabSpy = vi.mocked(setExportParametersByTab);

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

type AttachmentsInput = IUseScheduledEmailExportSettingsProps["attachmentsInput"];
type ExportSettingsProps = Omit<IUseScheduledEmailExportSettingsProps, "attachmentsInput">;

const BASE_PROPS: ExportSettingsProps = {
    editedAutomation: makeAutomation(),
    setEditedAutomation: vi.fn(),
    insight: undefined,
    widget: undefined,
    storeFilters: true,
    effectiveDashboardFilters: undefined,
    effectiveDashboardFiltersByTab: undefined,
    effectiveWidgetFilters: [],
    effectiveWidgetFiltersWithInsight: [],
};

// A generated export definition returned by the mocked factories, tagged with the requested format so
// assertions can tell which "add" it corresponds to.
const generatedDashboardExportDefinition = (
    format: DashboardAttachmentType,
): IExportDefinitionMetadataObjectDefinition => ({
    type: "exportDefinition",
    title: "generated-dashboard",
    requestPayload: {
        type: "dashboard",
        fileName: "generated-dashboard",
        format,
        content: { dashboard: "dashboard-1" },
    },
});

const generatedWidgetExportDefinition = (
    format: WidgetAttachmentType,
): IExportDefinitionMetadataObjectDefinition => ({
    type: "exportDefinition",
    title: "generated-widget",
    requestPayload: {
        type: "visualizationObject",
        fileName: "generated-widget",
        format,
        content: { visualizationObject: "insight-1", widget: widget.identifier, dashboard: "dashboard-1" },
    },
});

// An export of another widget of the same schedule; the dialog is never opened for it in these tests.
const makeOtherWidgetExportDefinition = (
    format: WidgetAttachmentType,
    requestPayloadOverrides: Parameters<typeof makeWidgetExportDefinition>[1] = {},
) =>
    makeWidgetExportDefinition(format, {
        content: { visualizationObject: "insight-2", widget: "widget-2", dashboard: "dashboard-1" },
        ...requestPayloadOverrides,
    });

type AutomationUpdater = (s: IAutomationMetadataObjectDefinition) => IAutomationMetadataObjectDefinition;

const ALL_FORMATS_FEATURES = { enableSlideshowExports: true, canExportTabular: true };

// ---------------------------------------------------------------------------
// Reset mocks between tests
// ---------------------------------------------------------------------------

beforeEach(() => {
    vi.clearAllMocks();
    mockUseAutomationsContext.mockReturnValue({ settings: undefined, features: ALL_FORMATS_FEATURES });
    mockUseScheduledEmailDialogContext.mockReturnValue({
        dashboardId: "dashboard-1",
        dashboardTitle: "Dashboard",
    });
    newDashboardExportDefinitionMetadataObjectDefinitionSpy.mockImplementation(({ format }) =>
        generatedDashboardExportDefinition(format),
    );
    newWidgetExportDefinitionMetadataObjectDefinitionSpy.mockImplementation(({ format }) =>
        generatedWidgetExportDefinition(format),
    );
    getAutomationExportParametersByTabSpy.mockReturnValue(undefined);
    setExportParametersByTabSpy.mockImplementation((automation) => automation);
});

// ---------------------------------------------------------------------------
// Helper
// ---------------------------------------------------------------------------

function renderExportSettingsHook(
    overrides: Partial<ExportSettingsProps> = {},
    attachmentsInputOverrides: Partial<AttachmentsInput> = {},
) {
    const setEditedAutomation = vi.fn();
    const props: ExportSettingsProps = {
        ...BASE_PROPS,
        setEditedAutomation,
        ...overrides,
    };
    const { result } = renderHook(() => {
        // as the state provider does: the input comes from the dialog's contexts and the filters toggle
        const attachmentsInput = useScheduledEmailDialogAttachmentsInput(!!props.storeFilters);
        return useScheduledEmailExportSettings({
            ...props,
            attachmentsInput: { ...attachmentsInput, ...attachmentsInputOverrides },
        });
    });
    const applyLastUpdate = (stateBefore: IAutomationMetadataObjectDefinition) => {
        const updater = setEditedAutomation.mock.calls.at(-1)?.[0] as AutomationUpdater;
        return updater(stateBefore);
    };
    return { result, setEditedAutomation, applyLastUpdate, props };
}

// The definitions the parameter wire was applied to, in call order.
const definitionsGivenTheWire = () =>
    setExportParametersByTabSpy.mock.calls.flatMap(([automation]) => automation.exportDefinitions ?? []);

// ---------------------------------------------------------------------------
// Attachment setters rebuild the definitions of the object the dialog is opened for
// ---------------------------------------------------------------------------

describe("useScheduledEmailExportSettings — onDashboardAttachmentsChange", () => {
    it("keeps definitions for formats still selected and adds new ones via the factory", () => {
        const wire = { tab1: [{ id: "topN", value: "5", title: "Top N" }] };
        getAutomationExportParametersByTabSpy.mockReturnValue(wire);

        const existingXlsx = makeDashboardExportDefinition("XLSX");
        const existingPdf = makeDashboardExportDefinition("PDF");

        const { result, setEditedAutomation, applyLastUpdate } = renderExportSettingsHook({
            storeFilters: true,
            effectiveDashboardFilters: [],
            effectiveDashboardFiltersByTab: { tab1: [] },
        });

        result.current.onDashboardAttachmentsChange(["XLSX", "PPTX"]);

        expect(setEditedAutomation).toHaveBeenCalledTimes(1);
        const returned = applyLastUpdate(makeAutomation({ exportDefinitions: [existingXlsx, existingPdf] }));

        expect(newDashboardExportDefinitionMetadataObjectDefinitionSpy).toHaveBeenCalledWith({
            dashboardId: "dashboard-1",
            dashboardTitle: "Dashboard",
            dashboardFilters: [],
            filtersByTab: { tab1: [] },
            format: "PPTX",
        });
        expect(returned.exportDefinitions).toEqual([
            existingXlsx,
            generatedDashboardExportDefinition("PPTX"),
        ]);
        expect(setExportParametersByTabSpy).toHaveBeenCalledWith(expect.anything(), wire);
        expect(definitionsGivenTheWire()).toEqual([existingXlsx, generatedDashboardExportDefinition("PPTX")]);
    });

    it("passes undefined filters to the factory when storeFilters is false", () => {
        const { result, applyLastUpdate } = renderExportSettingsHook({
            storeFilters: false,
            effectiveDashboardFilters: [],
            effectiveDashboardFiltersByTab: { tab1: [] },
        });

        result.current.onDashboardAttachmentsChange(["PDF"]);
        applyLastUpdate(makeAutomation({ exportDefinitions: [] }));

        expect(newDashboardExportDefinitionMetadataObjectDefinitionSpy).toHaveBeenCalledWith(
            expect.objectContaining({ dashboardFilters: undefined, filtersByTab: undefined }),
        );
    });

    it("leaves the widget definitions of the same schedule as they are", () => {
        getAutomationExportParametersByTabSpy.mockReturnValue({ tab1: [] });
        const dashboardPdf = makeDashboardExportDefinition("PDF");
        const widgetXlsx = makeWidgetExportDefinition("XLSX");
        const widgetCsvRaw = makeWidgetExportDefinition("CSV_RAW");

        const { result, applyLastUpdate } = renderExportSettingsHook();

        result.current.onDashboardAttachmentsChange(["PPTX"]);
        const returned = applyLastUpdate(
            makeAutomation({ exportDefinitions: [widgetXlsx, dashboardPdf, widgetCsvRaw] }),
        );

        expect(returned.exportDefinitions).toEqual([
            widgetXlsx,
            widgetCsvRaw,
            generatedDashboardExportDefinition("PPTX"),
        ]);
        expect(returned.exportDefinitions?.[0]).toBe(widgetXlsx);
        expect(returned.exportDefinitions?.[1]).toBe(widgetCsvRaw);
        expect(definitionsGivenTheWire()).toEqual([generatedDashboardExportDefinition("PPTX")]);
    });
});

describe("useScheduledEmailExportSettings — onWidgetAttachmentsChange", () => {
    it("keeps definitions for formats still selected and adds new ones via the widget factory", () => {
        const existingCsv = makeWidgetExportDefinition("CSV");
        const existingXlsx = makeWidgetExportDefinition("XLSX");

        const { result, setEditedAutomation, applyLastUpdate } = renderExportSettingsHook(
            {
                widget,
                insight,
                effectiveWidgetFilters: [],
                effectiveWidgetFiltersWithInsight: [],
                effectiveDashboardFilters: [],
            },
            { defaultPdfPageSize: "A3" },
        );

        result.current.onWidgetAttachmentsChange(["CSV", "PNG"]);

        expect(setEditedAutomation).toHaveBeenCalledTimes(1);
        const returned = applyLastUpdate(makeAutomation({ exportDefinitions: [existingCsv, existingXlsx] }));

        expect(newWidgetExportDefinitionMetadataObjectDefinitionSpy).toHaveBeenCalledWith({
            insight,
            widget,
            dashboardId: "dashboard-1",
            format: "PNG",
            widgetFilters: [],
            widgetFiltersWithInsight: [],
            dashboardFilters: [],
            defaultPdfPageSize: "A3",
        });
        expect(returned.exportDefinitions).toEqual([existingCsv, generatedWidgetExportDefinition("PNG")]);
        expect(returned.exportDefinitions?.[0]).toBe(existingCsv);
        expect(setExportParametersByTabSpy).not.toHaveBeenCalled();
    });

    it("removes deselected formats but adds none when the widget's insight is unavailable", () => {
        const existingCsv = makeWidgetExportDefinition("CSV");
        const existingXlsx = makeWidgetExportDefinition("XLSX");

        const { result, applyLastUpdate } = renderExportSettingsHook({ widget, insight: undefined });

        result.current.onWidgetAttachmentsChange(["CSV", "PNG"]);
        const returned = applyLastUpdate(makeAutomation({ exportDefinitions: [existingCsv, existingXlsx] }));

        expect(newWidgetExportDefinitionMetadataObjectDefinitionSpy).not.toHaveBeenCalled();
        expect(returned.exportDefinitions).toEqual([existingCsv]);
    });

    it("leaves the dashboard and the other widgets of the same schedule as they are", () => {
        getAutomationExportParametersByTabSpy.mockReturnValue({ tab1: [] });
        const dashboardPdf = makeDashboardExportDefinition("PDF");
        const xlsx = makeWidgetExportDefinition("XLSX");
        const csvRaw = makeWidgetExportDefinition("CSV_RAW");
        const otherXlsx = makeOtherWidgetExportDefinition("XLSX");
        const otherCsvRaw = makeOtherWidgetExportDefinition("CSV_RAW");

        const { result, applyLastUpdate } = renderExportSettingsHook({ widget, insight });

        result.current.onWidgetAttachmentsChange(["XLSX", "PNG"]);
        const returned = applyLastUpdate(
            makeAutomation({ exportDefinitions: [dashboardPdf, xlsx, csvRaw, otherXlsx, otherCsvRaw] }),
        );

        expect(returned.exportDefinitions).toEqual([
            dashboardPdf,
            xlsx,
            otherXlsx,
            otherCsvRaw,
            generatedWidgetExportDefinition("PNG"),
        ]);
        expect(returned.exportDefinitions?.[0]).toBe(dashboardPdf);
        expect(returned.exportDefinitions?.[2]).toBe(otherXlsx);
        expect(returned.exportDefinitions?.[3]).toBe(otherCsvRaw);
        expect(definitionsGivenTheWire()).toEqual([xlsx, generatedWidgetExportDefinition("PNG")]);
    });

    it("does not add a format that only another widget of the schedule has", () => {
        const xlsx = makeWidgetExportDefinition("XLSX");
        const otherCsv = makeOtherWidgetExportDefinition("CSV");

        const { result, applyLastUpdate } = renderExportSettingsHook({ widget, insight });

        result.current.onWidgetAttachmentsChange(["XLSX", "CSV"]);
        const returned = applyLastUpdate(makeAutomation({ exportDefinitions: [xlsx, otherCsv] }));

        expect(returned.exportDefinitions).toEqual([xlsx, otherCsv, generatedWidgetExportDefinition("CSV")]);
    });

    it("changes nothing when the dialog has no widget", () => {
        const { result, setEditedAutomation } = renderExportSettingsHook();

        result.current.onWidgetAttachmentsChange(["CSV"]);

        expect(setEditedAutomation).not.toHaveBeenCalled();
    });
});

// ---------------------------------------------------------------------------
// Each per-format settings setter patches only its own format, on the object of the dialog
// ---------------------------------------------------------------------------

type SettingsSetterName =
    | "onXlsxSettingsChange"
    | "onPdfSettingsChange"
    | "onCsvSettingsChange"
    | "onCsvRawSettingsChange";

describe("useScheduledEmailExportSettings — per-format settings setters", () => {
    const xlsxDef = makeWidgetExportDefinition("XLSX", { settings: { mergeHeaders: false } });
    const pdfDef = makeWidgetExportDefinition("PDF_TABULAR", { settings: { pageSize: "A3" } });
    const csvDef = makeWidgetExportDefinition("CSV", { settings: { delimiter: ";" } });
    const csvRawDef = makeWidgetExportDefinition("CSV_RAW", { settings: { delimiter: ";" } });

    function applySetter(
        setterName: SettingsSetterName,
        settings: IExportDefinitionVisualizationObjectSettings,
        stateBefore: IAutomationMetadataObjectDefinition,
        dialogObject: Partial<IUseScheduledEmailExportSettingsProps> = { widget, insight },
    ): IAutomationMetadataObjectDefinition {
        const { result, applyLastUpdate } = renderExportSettingsHook(dialogObject);
        result.current[setterName](settings);
        return applyLastUpdate(stateBefore);
    }

    it("onXlsxSettingsChange patches only the XLSX definition", () => {
        const stateBefore = makeAutomation({ exportDefinitions: [xlsxDef, pdfDef, csvDef] });
        const returned = applySetter(
            "onXlsxSettingsChange",
            { mergeHeaders: true, exportInfo: true },
            stateBefore,
        );

        expect(returned.exportDefinitions?.[0].requestPayload.settings).toEqual({
            mergeHeaders: true,
            exportInfo: true,
        });
        expect(returned.exportDefinitions?.[1]).toBe(pdfDef);
        expect(returned.exportDefinitions?.[2]).toBe(csvDef);
    });

    it("onPdfSettingsChange patches only the PDF_TABULAR definition", () => {
        const stateBefore = makeAutomation({ exportDefinitions: [xlsxDef, pdfDef, csvDef] });
        const returned = applySetter(
            "onPdfSettingsChange",
            { pageSize: "LETTER", orientation: "landscape", exportInfo: false },
            stateBefore,
        );

        expect(returned.exportDefinitions?.[1].requestPayload.settings).toEqual({
            pageSize: "LETTER",
            orientation: "landscape",
            exportInfo: false,
        });
        expect(returned.exportDefinitions?.[0]).toBe(xlsxDef);
        expect(returned.exportDefinitions?.[2]).toBe(csvDef);
    });

    it("onCsvSettingsChange patches only the CSV definition", () => {
        const stateBefore = makeAutomation({ exportDefinitions: [xlsxDef, csvDef, csvRawDef] });
        const returned = applySetter("onCsvSettingsChange", { delimiter: "|" }, stateBefore);

        expect(returned.exportDefinitions?.[1].requestPayload.settings).toEqual({ delimiter: "|" });
        expect(returned.exportDefinitions?.[0]).toBe(xlsxDef);
        expect(returned.exportDefinitions?.[2]).toBe(csvRawDef);
    });

    it("onCsvRawSettingsChange patches only the CSV_RAW definition", () => {
        const stateBefore = makeAutomation({ exportDefinitions: [csvDef, csvRawDef] });
        const returned = applySetter("onCsvRawSettingsChange", { delimiter: "|" }, stateBefore);

        expect(returned.exportDefinitions?.[1].requestPayload.settings).toEqual({ delimiter: "|" });
        expect(returned.exportDefinitions?.[0]).toBe(csvDef);
    });

    it("onCsvSettingsChange removes the delimiter key instead of writing undefined for Inherit", () => {
        const stateBefore = makeAutomation({ exportDefinitions: [csvDef] });
        const returned = applySetter("onCsvSettingsChange", { delimiter: undefined }, stateBefore);

        const settings = returned.exportDefinitions?.[0].requestPayload.settings;
        expect(settings).toEqual({});
        expect(settings).not.toHaveProperty("delimiter");
    });

    it("onCsvRawSettingsChange removes the delimiter key instead of writing undefined for Inherit", () => {
        const stateBefore = makeAutomation({ exportDefinitions: [csvRawDef] });
        const returned = applySetter("onCsvRawSettingsChange", { delimiter: undefined }, stateBefore);

        const settings = returned.exportDefinitions?.[0].requestPayload.settings;
        expect(settings).toEqual({});
        expect(settings).not.toHaveProperty("delimiter");
    });

    it.each([
        ["onXlsxSettingsChange", "XLSX", { mergeHeaders: true, exportInfo: true }],
        ["onPdfSettingsChange", "PDF_TABULAR", { pageSize: "LETTER", exportInfo: false }],
        ["onCsvSettingsChange", "CSV", { delimiter: "|" }],
        ["onCsvRawSettingsChange", "CSV_RAW", { delimiter: "|" }],
    ] as const)(
        "%s leaves the %s definition of another widget of the schedule as it is",
        (setterName, format, settings) => {
            const own = makeWidgetExportDefinition(format, { settings: { delimiter: ";" } });
            const other = makeOtherWidgetExportDefinition(format, { settings: { delimiter: ";" } });

            const returned = applySetter(
                setterName,
                settings,
                makeAutomation({ exportDefinitions: [other, own] }),
            );

            expect(returned.exportDefinitions?.[0]).toBe(other);
            expect(returned.exportDefinitions?.[1]).not.toBe(own);
        },
    );

    it("onXlsxSettingsChange keeps the XLSX of the dashboard and of the widget apart", () => {
        const dashboardXlsx = makeDashboardExportDefinition("XLSX", { settings: { mergeHeaders: false } });
        const stateBefore = makeAutomation({ exportDefinitions: [dashboardXlsx, xlsxDef] });
        const settings = { mergeHeaders: true, exportInfo: true };

        const inWidgetDialog = applySetter("onXlsxSettingsChange", settings, stateBefore);
        const inDashboardDialog = applySetter("onXlsxSettingsChange", settings, stateBefore, {});

        expect(inWidgetDialog.exportDefinitions?.[0]).toBe(dashboardXlsx);
        expect(inWidgetDialog.exportDefinitions?.[1].requestPayload.settings).toEqual(settings);
        expect(inDashboardDialog.exportDefinitions?.[0].requestPayload.settings).toEqual(settings);
        expect(inDashboardDialog.exportDefinitions?.[1]).toBe(xlsxDef);
    });
});

// ---------------------------------------------------------------------------
// onSlidesTemplateIdChange sets the template id for the right format
// ---------------------------------------------------------------------------

describe("useScheduledEmailExportSettings — onSlidesTemplateIdChange", () => {
    it("sets templateId on the matching definition of the dialog's widget only", () => {
        const pptxDef = makeWidgetExportDefinition("PPTX");
        const otherDef = makeWidgetExportDefinition("PDF_TABULAR");
        const dashboardModePptx = makeDashboardExportDefinition("PPTX");
        const otherWidgetPptx = makeOtherWidgetExportDefinition("PPTX");

        const { result, applyLastUpdate } = renderExportSettingsHook({ widget, insight });
        result.current.onSlidesTemplateIdChange("tpl-1", "PPTX");

        const returned = applyLastUpdate(
            makeAutomation({ exportDefinitions: [pptxDef, otherDef, dashboardModePptx, otherWidgetPptx] }),
        );

        expect(returned.exportDefinitions?.[0].requestPayload.templateId).toBe("tpl-1");
        expect(returned.exportDefinitions?.[1]).toBe(otherDef);
        // Dashboard-shaped payload is not matched in widget mode, even with the same format.
        expect(returned.exportDefinitions?.[2]).toBe(dashboardModePptx);
        expect(returned.exportDefinitions?.[3]).toBe(otherWidgetPptx);
    });

    it("sets templateId on the matching dashboard-mode definition only", () => {
        const dashboardPptx = makeDashboardExportDefinition("PPTX");
        const widgetModePptx = makeWidgetExportDefinition("PPTX");

        const { result, applyLastUpdate } = renderExportSettingsHook({
            widget: undefined,
            insight: undefined,
        });
        result.current.onSlidesTemplateIdChange("tpl-2", "PPTX");

        const returned = applyLastUpdate(
            makeAutomation({ exportDefinitions: [dashboardPptx, widgetModePptx] }),
        );

        expect(returned.exportDefinitions?.[0].requestPayload.templateId).toBe("tpl-2");
        expect(returned.exportDefinitions?.[1]).toBe(widgetModePptx);
    });
});

// ---------------------------------------------------------------------------
// Case: setParametersWire (F1-2594) — the hook now owns the wire ref it reads from.
// ---------------------------------------------------------------------------

describe("useScheduledEmailExportSettings — setParametersWire (F1-2594)", () => {
    it("writes both the ref-backed wire and the draft via setExportParametersByTab", () => {
        const wire = { tab1: [{ id: "topN", value: "5", title: "Top N" }] };
        const rebuiltAutomation = makeAutomation({ title: "rebuilt-with-wire" });
        setExportParametersByTabSpy.mockReturnValue(rebuiltAutomation);

        const { result, setEditedAutomation, applyLastUpdate } = renderExportSettingsHook();

        result.current.setParametersWire(wire);

        expect(setEditedAutomation).toHaveBeenCalledTimes(1);
        const stateBefore = makeAutomation({ exportDefinitions: [] });
        const returned = applyLastUpdate(stateBefore);

        expect(setExportParametersByTabSpy).toHaveBeenCalledWith(stateBefore, wire);
        expect(returned).toBe(rebuiltAutomation);
    });

    it("a wire written while no attachment is selected survives a later format selection", () => {
        // Step 1: write the wire while exportDefinitions is empty (no attachment selected). The wire
        // must land in the ref-backed store, not just in the (currently attachment-less) draft.
        const wire = { tab1: [{ id: "topN", value: "5", title: "Top N" }] };

        const { result, applyLastUpdate } = renderExportSettingsHook({
            effectiveDashboardFilters: [],
            effectiveDashboardFiltersByTab: {},
        });

        result.current.setParametersWire(wire);
        applyLastUpdate(makeAutomation({ exportDefinitions: [] }));
        setExportParametersByTabSpy.mockClear();

        // Step 2: a format is selected afterwards. The new definition must be handed the ref-backed
        // wire from step 1 (latestParametersWireRef.current), which the intervening draft does not carry.
        result.current.onDashboardAttachmentsChange(["PDF"]);
        applyLastUpdate(makeAutomation({ exportDefinitions: [] }));

        expect(setExportParametersByTabSpy).toHaveBeenCalledWith(expect.anything(), wire);
        expect(definitionsGivenTheWire()).toEqual([generatedDashboardExportDefinition("PDF")]);
    });
});

// ---------------------------------------------------------------------------
// undefined/empty exportDefinitions guards — no throw
// ---------------------------------------------------------------------------

describe("useScheduledEmailExportSettings — undefined/empty exportDefinitions guards", () => {
    it("settings setters do not throw when exportDefinitions is undefined", () => {
        const { result, applyLastUpdate } = renderExportSettingsHook();

        expect(() => result.current.onXlsxSettingsChange({ mergeHeaders: true })).not.toThrow();
        expect(() => applyLastUpdate(makeAutomation({ exportDefinitions: undefined }))).not.toThrow();
    });

    it("onDashboardAttachmentsChange does not throw when s.exportDefinitions is undefined", () => {
        const { result, applyLastUpdate } = renderExportSettingsHook();

        result.current.onDashboardAttachmentsChange(["PDF"]);

        expect(() => applyLastUpdate(makeAutomation({ exportDefinitions: undefined }))).not.toThrow();
    });
});

// ---------------------------------------------------------------------------
// Object-keyed attachment handlers
// ---------------------------------------------------------------------------

describe("useScheduledEmailExportSettings — onAttachmentChange and onAttachmentRemove", () => {
    const otherInsight = { ...insight, insight: { ...insight.insight, identifier: "insight-2" } };
    const otherWidget = { ...widget, identifier: "widget-2", ref: idRef("widget-2") };
    const offTabWidget = { ...widget, identifier: "widget-3", ref: idRef("widget-3") };

    beforeEach(() => {
        mockUseScheduledEmailDialogContext.mockReturnValue({
            dashboardId: "dashboard-1",
            dashboardTitle: "Dashboard",
            hiddenFilters: [],
            attachmentWidgets: [
                { widget, insight, tabId: "tab-1", isOnActiveTab: true },
                { widget: otherWidget, insight: otherInsight, tabId: "tab-1", isOnActiveTab: true },
                { widget: offTabWidget, insight: otherInsight, tabId: "tab-2", isOnActiveTab: false },
            ],
        });
    });

    const attributeFilter = (displayForm: string): FilterContextItem => ({
        attributeFilter: {
            displayForm: idRef(displayForm),
            negativeSelection: true,
            attributeElements: { uris: ["excluded"] },
            localIdentifier: displayForm,
        },
    });

    it("derives the filters of another widget's new export from the edited filters of its tab", () => {
        const tabFilters = [attributeFilter("label.tab")];
        const flatFilters = [attributeFilter("label.flat")];
        const { result, applyLastUpdate } = renderExportSettingsHook({
            editedAutomationFilters: flatFilters,
            editedAutomationFiltersByTab: { "tab-1": tabFilters },
            effectiveDashboardFilters: getAppliedDashboardFilters(flatFilters, [], true),
        });

        result.current.onAttachmentChange("widget:widget-2", { formats: ["XLSX", "CSV"] });
        applyLastUpdate(makeAutomation({ exportDefinitions: [makeOtherWidgetExportDefinition("XLSX")] }));

        const expected = getAppliedWidgetFilters(tabFilters, [], otherWidget, otherInsight, undefined, false);
        expect(expected).not.toEqual(
            getAppliedWidgetFilters(flatFilters, [], otherWidget, otherInsight, undefined, false),
        );
        expect(newWidgetExportDefinitionMetadataObjectDefinitionSpy).toHaveBeenCalledWith(
            expect.objectContaining({
                widget: otherWidget,
                widgetFilters: expected,
                dashboardFilters: tabFilters,
            }),
        );
    });

    it("keeps the filters the dialog's widget ignores in another widget's new export", () => {
        const selectedFilters = [attributeFilter("label.region")];
        const ignoredFilters = [attributeFilter("label.product")];
        const allFilters = [...selectedFilters, ...ignoredFilters];
        const { result, applyLastUpdate } = renderExportSettingsHook({
            widget,
            insight,
            editedAutomationFilters: selectedFilters,
            filtersIgnoredByDialogWidget: ignoredFilters,
            effectiveDashboardFilters: getAppliedDashboardFilters(selectedFilters, [], true),
        });

        result.current.onAttachmentChange("widget:widget-2", { formats: ["XLSX", "CSV"] });
        applyLastUpdate(makeAutomation({ exportDefinitions: [makeOtherWidgetExportDefinition("XLSX")] }));

        const expected = getAppliedWidgetFilters(allFilters, [], otherWidget, otherInsight, undefined, false);
        expect(expected).not.toEqual(
            getAppliedWidgetFilters(selectedFilters, [], otherWidget, otherInsight, undefined, false),
        );
        expect(newWidgetExportDefinitionMetadataObjectDefinitionSpy).toHaveBeenCalledWith(
            expect.objectContaining({
                widget: otherWidget,
                widgetFilters: expected,
                dashboardFilters: allFilters,
            }),
        );
    });

    it("gives a new widget export of a dashboard schedule at Default the dashboard's configured timezone", () => {
        mockUseAutomationsContext.mockReturnValue({
            settings: undefined,
            features: ALL_FORMATS_FEATURES,
            exportTimezones: {
                isTimezoneFeatureEnabled: true,
                configuredTimezoneId: "Asia/Tokyo",
                workspaceTimezone: "Europe/Prague",
            },
        });
        const { result, applyLastUpdate } = renderExportSettingsHook({
            scheduleTimezone: { active: true, timezoneId: undefined },
        });
        const automation = makeAutomation({
            exportDefinitions: [
                makeDashboardExportDefinition("PDF"),
                makeOtherWidgetExportDefinition("XLSX"),
            ],
        });

        result.current.onAttachmentChange("widget:widget-2", { formats: ["XLSX", "CSV"] });
        applyLastUpdate(automation);
        result.current.onAttachmentChange("dashboard", { formats: ["PDF", "PPTX"] });
        applyLastUpdate(automation);

        expect(newWidgetExportDefinitionMetadataObjectDefinitionSpy).toHaveBeenCalledWith(
            expect.objectContaining({ format: "CSV", timezoneId: "Asia/Tokyo" }),
        );
        expect(newDashboardExportDefinitionMetadataObjectDefinitionSpy).toHaveBeenCalledWith(
            expect.objectContaining({ format: "PPTX", timezoneId: undefined }),
        );
    });

    it("gives a new widget export the timezone selected for the schedule", () => {
        const { result, applyLastUpdate } = renderExportSettingsHook({
            scheduleTimezone: { active: true, timezoneId: "America/New_York" },
        });

        result.current.onAttachmentChange("widget:widget-2", { formats: ["XLSX", "CSV"] });
        applyLastUpdate(makeAutomation({ exportDefinitions: [makeOtherWidgetExportDefinition("XLSX")] }));

        expect(newWidgetExportDefinitionMetadataObjectDefinitionSpy).toHaveBeenCalledWith(
            expect.objectContaining({ format: "CSV", timezoneId: "America/New_York" }),
        );
    });

    it("adds formats to a widget other than the dialog's own and leaves the other objects as they are", () => {
        const dialogWidgetXlsx = makeWidgetExportDefinition("XLSX");
        const otherXlsx = makeOtherWidgetExportDefinition("XLSX");
        const { result, applyLastUpdate } = renderExportSettingsHook({
            widget,
            insight,
            editedAutomationFilters: [],
        });

        result.current.onAttachmentChange("widget:widget-2", { formats: ["XLSX", "CSV"] });
        const returned = applyLastUpdate(
            makeAutomation({ exportDefinitions: [dialogWidgetXlsx, otherXlsx] }),
        );

        expect(newWidgetExportDefinitionMetadataObjectDefinitionSpy).toHaveBeenCalledTimes(1);
        expect(newWidgetExportDefinitionMetadataObjectDefinitionSpy).toHaveBeenCalledWith(
            expect.objectContaining({ widget: otherWidget, insight: otherInsight, format: "CSV" }),
        );
        expect(returned.exportDefinitions).toEqual([
            dialogWidgetXlsx,
            otherXlsx,
            generatedWidgetExportDefinition("CSV"),
        ]);
    });

    it("applies the settings to the formats of that attachment only", () => {
        const dialogWidgetXlsx = makeWidgetExportDefinition("XLSX", {
            settings: { mergeHeaders: true, exportInfo: true },
        });
        const otherXlsx = makeOtherWidgetExportDefinition("XLSX", {
            settings: { mergeHeaders: true, exportInfo: true },
        });
        const { result, applyLastUpdate } = renderExportSettingsHook({ widget, insight });

        result.current.onAttachmentChange("widget:widget-2", {
            formats: ["XLSX"],
            settings: { XLSX: { mergeHeaders: false, exportInfo: false } },
        });
        const returned = applyLastUpdate(
            makeAutomation({ exportDefinitions: [dialogWidgetXlsx, otherXlsx] }),
        );

        expect(returned.exportDefinitions?.map(({ requestPayload }) => requestPayload.settings)).toEqual([
            { mergeHeaders: true, exportInfo: true },
            { mergeHeaders: false, exportInfo: false },
        ]);
    });

    it("creates a format for a widget that is not on the open tab", () => {
        const offTabPng = makeWidgetExportDefinition("PNG", {
            content: { visualizationObject: "insight-2", widget: "widget-3", dashboard: "dashboard-1" },
        });
        const { result, applyLastUpdate } = renderExportSettingsHook({ widget, insight });

        result.current.onAttachmentChange("widget:widget-3", { formats: ["PNG", "CSV"] });
        const returned = applyLastUpdate(makeAutomation({ exportDefinitions: [offTabPng] }));

        expect(newWidgetExportDefinitionMetadataObjectDefinitionSpy).toHaveBeenCalledTimes(1);
        expect(newWidgetExportDefinitionMetadataObjectDefinitionSpy).toHaveBeenCalledWith(
            expect.objectContaining({ widget: offTabWidget, insight: otherInsight, format: "CSV" }),
        );
        expect(returned.exportDefinitions).toEqual([offTabPng, generatedWidgetExportDefinition("CSV")]);
    });

    it("creates no format for a widget that is not on the dashboard", () => {
        const removedWidgetPng = makeWidgetExportDefinition("PNG", {
            content: { visualizationObject: "insight-2", widget: "widget-9", dashboard: "dashboard-1" },
        });
        const { result, applyLastUpdate } = renderExportSettingsHook({ widget, insight });

        result.current.onAttachmentChange("widget:widget-9", { formats: ["PNG", "CSV"] });
        const returned = applyLastUpdate(makeAutomation({ exportDefinitions: [removedWidgetPng] }));

        expect(newWidgetExportDefinitionMetadataObjectDefinitionSpy).not.toHaveBeenCalled();
        expect(returned.exportDefinitions).toEqual([removedWidgetPng]);
    });

    it("adds dashboard formats in a dialog opened for a widget", () => {
        const { result, applyLastUpdate } = renderExportSettingsHook({
            widget,
            insight,
            effectiveDashboardFilters: [],
        });

        result.current.onAttachmentChange("dashboard", { formats: ["PDF"] });
        const returned = applyLastUpdate(
            makeAutomation({ exportDefinitions: [makeWidgetExportDefinition("PNG")] }),
        );

        expect(newDashboardExportDefinitionMetadataObjectDefinitionSpy).toHaveBeenCalledWith(
            expect.objectContaining({ format: "PDF", dashboardFilters: [] }),
        );
        expect(returned.exportDefinitions?.at(-1)).toEqual(generatedDashboardExportDefinition("PDF"));
    });

    it("removes every export of one attachment, hidden formats included", () => {
        const dashboardPdf = makeDashboardExportDefinition("PDF");
        const dashboardPptx = makeDashboardExportDefinition("PPTX");
        const widgetPng = makeWidgetExportDefinition("PNG");
        const { result, applyLastUpdate } = renderExportSettingsHook({ widget, insight });

        result.current.onAttachmentRemove("dashboard");
        const returned = applyLastUpdate(
            makeAutomation({ exportDefinitions: [dashboardPdf, widgetPng, dashboardPptx] }),
        );

        expect(returned.exportDefinitions).toEqual([widgetPng]);
    });

    it("keeps the selected filters in the metadata once the dashboard is removed, while widget exports follow them", () => {
        const selectedFilters: FilterContextItem[] = [
            {
                attributeFilter: {
                    displayForm: idRef("label.region"),
                    negativeSelection: false,
                    attributeElements: { uris: ["east"] },
                    localIdentifier: "label.region",
                },
            },
        ];
        const { result, applyLastUpdate } = renderExportSettingsHook({
            effectiveDashboardFilters: selectedFilters,
            widgetExportsFollowDashboard: true,
        });

        result.current.onAttachmentRemove("dashboard");
        const returned = applyLastUpdate(
            makeAutomation({
                exportDefinitions: [makeDashboardExportDefinition("PDF"), makeWidgetExportDefinition("PNG")],
            }),
        );

        expect(returned.metadata?.selectedFilters).toBe(selectedFilters);
    });

    it("keeps no selected filters in the metadata once the dashboard is added back", () => {
        const { result, applyLastUpdate } = renderExportSettingsHook({
            effectiveDashboardFilters: [],
            widgetExportsFollowDashboard: true,
        });

        result.current.onAttachmentChange("dashboard", { formats: ["PDF"] });
        const returned = applyLastUpdate(
            makeAutomation({
                exportDefinitions: [makeWidgetExportDefinition("PNG")],
                metadata: { selectedFilters: [] },
            }),
        );

        expect(returned.metadata).not.toHaveProperty("selectedFilters");
    });

    it("keeps nothing in the metadata when widget exports do not follow the selected filters", () => {
        const { result, applyLastUpdate } = renderExportSettingsHook({ effectiveDashboardFilters: [] });

        result.current.onAttachmentRemove("dashboard");
        const returned = applyLastUpdate(
            makeAutomation({
                exportDefinitions: [makeDashboardExportDefinition("PDF"), makeWidgetExportDefinition("PNG")],
            }),
        );

        expect(returned.metadata?.selectedFilters).toBeUndefined();
    });
});

describe("useScheduledEmailExportSettings — onAttachmentsSelect and the filters of new widget exports", () => {
    const otherInsight = { ...insight, insight: { ...insight.insight, identifier: "insight-2" } };
    const otherWidget = { ...widget, identifier: "widget-2", ref: idRef("widget-2") };

    const attributeFilter = (displayForm: string): FilterContextItem => ({
        attributeFilter: {
            displayForm: idRef(displayForm),
            negativeSelection: true,
            attributeElements: { uris: ["excluded"] },
            localIdentifier: displayForm,
        },
    });

    const withAttachmentWidgets = (widgetOfTab: typeof otherWidget = otherWidget, tabId = "tab-1") =>
        mockUseScheduledEmailDialogContext.mockReturnValue({
            dashboardId: "dashboard-1",
            dashboardTitle: "Dashboard",
            hiddenFilters: [],
            attachmentWidgets: [
                { widget, insight, tabId: "tab-1", isOnActiveTab: true },
                { widget: widgetOfTab, insight: otherInsight, tabId, isOnActiveTab: tabId === "tab-1" },
            ],
        });

    it("adds the dashboard as Snapshot (.pdf) and a widget as Snapshot (.png)", () => {
        withAttachmentWidgets();
        const { result, applyLastUpdate } = renderExportSettingsHook({ effectiveDashboardFilters: [] });

        result.current.onAttachmentsSelect(
            ["dashboard", "widget:widget-2"],
            ["dashboard", "widget:widget-2"],
        );
        const returned = applyLastUpdate(makeAutomation({ exportDefinitions: [] }));

        expect(newDashboardExportDefinitionMetadataObjectDefinitionSpy).toHaveBeenCalledWith(
            expect.objectContaining({ format: "PDF" }),
        );
        expect(newWidgetExportDefinitionMetadataObjectDefinitionSpy).toHaveBeenCalledWith(
            expect.objectContaining({ widget: otherWidget, insight: otherInsight, format: "PNG" }),
        );
        expect(returned.exportDefinitions).toEqual([
            generatedDashboardExportDefinition("PDF"),
            generatedWidgetExportDefinition("PNG"),
        ]);
    });

    it("removes an offered attachment left out, keeps the ones not offered and does not touch the selected ones", () => {
        withAttachmentWidgets();
        const dashboardXlsx = makeDashboardExportDefinition("XLSX");
        const offeredWidgetCsv = makeOtherWidgetExportDefinition("CSV");
        const notOfferedPng = makeWidgetExportDefinition("PNG", {
            content: { visualizationObject: "insight-3", widget: "widget-9", dashboard: "dashboard-1" },
        });
        const { result, applyLastUpdate } = renderExportSettingsHook();

        result.current.onAttachmentsSelect(["dashboard"], ["dashboard", "widget:widget-2"]);
        const returned = applyLastUpdate(
            makeAutomation({ exportDefinitions: [dashboardXlsx, offeredWidgetCsv, notOfferedPng] }),
        );

        expect(newDashboardExportDefinitionMetadataObjectDefinitionSpy).not.toHaveBeenCalled();
        expect(newWidgetExportDefinitionMetadataObjectDefinitionSpy).not.toHaveBeenCalled();
        expect(returned.exportDefinitions).toEqual([dashboardXlsx, notOfferedPng]);
    });

    it("adds no attachment that is not offered", () => {
        withAttachmentWidgets();
        const { result, applyLastUpdate } = renderExportSettingsHook();

        result.current.onAttachmentsSelect(["widget:widget-2"], ["dashboard"]);
        const returned = applyLastUpdate(makeAutomation({ exportDefinitions: [] }));

        expect(returned.exportDefinitions).toEqual([]);
    });

    it("leaves the filters a widget ignores out of its new export", () => {
        const region = attributeFilter("label.region");
        const product = attributeFilter("label.product");
        withAttachmentWidgets({
            ...otherWidget,
            ignoreDashboardFilters: [
                { type: "attributeFilterReference", displayForm: idRef("label.product") },
            ],
        });
        const { result, applyLastUpdate } = renderExportSettingsHook({
            editedAutomationFilters: [region, product],
        });

        result.current.onAttachmentChange("widget:widget-2", { formats: ["PNG"] });
        applyLastUpdate(makeAutomation({ exportDefinitions: [] }));

        expect(newWidgetExportDefinitionMetadataObjectDefinitionSpy).toHaveBeenCalledWith(
            expect.objectContaining({ dashboardFilters: [region] }),
        );
    });

    it("applies the hidden filters of the widget's tab", () => {
        const region = attributeFilter("label.region");
        const hiddenOfTab = attributeFilter("label.hidden");
        withAttachmentWidgets();
        const { result, applyLastUpdate } = renderExportSettingsHook({
            editedAutomationFilters: [],
            editedAutomationFiltersByTab: { "tab-1": [region] },
            filtersByTab: [
                {
                    tabId: "tab-1",
                    hiddenFilters: [hiddenOfTab],
                    allFilters: [],
                } as unknown as NonNullable<IUseScheduledEmailExportSettingsProps["filtersByTab"]>[number],
            ],
        });

        result.current.onAttachmentChange("widget:widget-2", { formats: ["PNG"] });
        applyLastUpdate(makeAutomation({ exportDefinitions: [] }));

        expect(newWidgetExportDefinitionMetadataObjectDefinitionSpy).toHaveBeenCalledWith(
            expect.objectContaining({ dashboardFilters: [region, hiddenOfTab] }),
        );
    });

    it("gives a widget on another tab the selection and the hidden filters of its own tab", () => {
        const region = attributeFilter("label.region");
        const product = attributeFilter("label.product");
        const hiddenOfOtherTab = attributeFilter("label.hidden");
        const tabFilters = (tabId: string, hiddenFilters: FilterContextItem[]) =>
            ({ tabId, hiddenFilters, allFilters: [] }) as unknown as NonNullable<
                IUseScheduledEmailExportSettingsProps["filtersByTab"]
            >[number];
        withAttachmentWidgets(otherWidget, "tab-2");
        const { result, applyLastUpdate } = renderExportSettingsHook({
            editedAutomationFilters: [],
            editedAutomationFiltersByTab: { "tab-1": [region], "tab-2": [product] },
            filtersByTab: [tabFilters("tab-1", []), tabFilters("tab-2", [hiddenOfOtherTab])],
        });

        result.current.onAttachmentsSelect(["widget:widget-2"], ["widget:widget-2"]);
        applyLastUpdate(makeAutomation({ exportDefinitions: [] }));

        expect(newWidgetExportDefinitionMetadataObjectDefinitionSpy).toHaveBeenCalledWith(
            expect.objectContaining({
                widget: otherWidget,
                format: "PNG",
                dashboardFilters: [product, hiddenOfOtherTab],
            }),
        );
    });

    it("stores no filters in a new widget export when the schedule does not store them", () => {
        withAttachmentWidgets();
        const { result, applyLastUpdate } = renderExportSettingsHook({
            storeFilters: false,
            editedAutomationFilters: [attributeFilter("label.region")],
        });

        result.current.onAttachmentChange("widget:widget-2", { formats: ["PNG"] });
        applyLastUpdate(makeAutomation({ exportDefinitions: [] }));

        expect(newWidgetExportDefinitionMetadataObjectDefinitionSpy).toHaveBeenCalledWith(
            expect.objectContaining({
                dashboardFilters: undefined,
                widgetFilters: undefined,
                widgetFiltersWithInsight: undefined,
            }),
        );
    });
});

describe("useScheduledEmailExportSettings — the dashboard joining a schedule saved without filters per tab", () => {
    const visibleFiltersByTab = { "tab-1": [{ localIdentifier: "label.region", title: "Region" }] };

    const renderWithDashboardFiltersByTab = () => {
        newDashboardExportDefinitionMetadataObjectDefinitionSpy.mockImplementation(
            ({ format, filtersByTab }) =>
                makeDashboardExportDefinition(format, {
                    content: { dashboard: "dashboard-1", filtersByTab },
                }),
        );
        return renderExportSettingsHook({
            storeFilters: true,
            effectiveDashboardFiltersByTab: { "tab-1": [] },
            effectiveVisibleDashboardFiltersByTab: visibleFiltersByTab,
        });
    };

    it("stores the visible filters of each tab", () => {
        const { result, applyLastUpdate } = renderWithDashboardFiltersByTab();

        result.current.onAttachmentsSelect(["dashboard"], ["dashboard"]);
        const returned = applyLastUpdate(
            makeAutomation({
                exportDefinitions: [makeOtherWidgetExportDefinition("PNG")],
                metadata: { visibleFilters: [] },
            }),
        );

        expect(returned.metadata).toEqual({ visibleFilters: [], visibleFiltersByTab });
    });

    it("keeps the visible filters of each tab the schedule already stores", () => {
        const stored = { "tab-1": [] };
        const { result, applyLastUpdate } = renderWithDashboardFiltersByTab();

        result.current.onAttachmentChange("dashboard", { formats: ["PDF"] });
        const returned = applyLastUpdate(makeAutomation({ metadata: { visibleFiltersByTab: stored } }));

        expect(returned.metadata?.visibleFiltersByTab).toBe(stored);
    });
});

describe("useScheduledEmailExportSettings — onAttachmentsSelect and the formats of new widgets", () => {
    const attachmentWidget = (identifier: string, visualizationUrl = "local:table") => ({
        widget: { ...widget, identifier, ref: idRef(identifier) },
        insight: {
            ...insight,
            insight: { ...insight.insight, identifier: `insight-${identifier}`, visualizationUrl },
        },
        tabId: "tab-1",
        isOnActiveTab: true,
    });

    const widgetExport = (
        identifier: string,
        format: WidgetAttachmentType,
        requestPayloadOverrides: Parameters<typeof makeWidgetExportDefinition>[1] = {},
    ) =>
        makeWidgetExportDefinition(format, {
            content: {
                visualizationObject: `insight-${identifier}`,
                widget: identifier,
                dashboard: "dashboard-1",
            },
            ...requestPayloadOverrides,
        });

    // the picker order, which is also the pill order
    const OFFERED = ["dashboard", "widget:a", "widget:b", "widget:c", "widget:d"];

    beforeEach(() => {
        mockUseScheduledEmailDialogContext.mockReturnValue({
            dashboardId: "dashboard-1",
            dashboardTitle: "Dashboard",
            hiddenFilters: [],
            attachmentWidgets: [
                attachmentWidget("a"),
                attachmentWidget("b"),
                attachmentWidget("c", "local:bar"),
                attachmentWidget("d"),
            ],
        });
        newWidgetExportDefinitionMetadataObjectDefinitionSpy.mockImplementation(
            ({ widget: exportWidget, format }) => widgetExport(exportWidget.identifier, format),
        );
    });

    it("gives a widget added to a saved schedule the formats and the settings of its last widget", () => {
        const stored = [
            widgetExport("d", "PNG"),
            widgetExport("d", "XLSX", { settings: { mergeHeaders: false, exportInfo: true } }),
            widgetExport("a", "CSV"),
        ];
        const { result, applyLastUpdate } = renderExportSettingsHook();

        result.current.onAttachmentsSelect(["widget:a", "widget:b", "widget:d"], OFFERED);
        const returned = applyLastUpdate(makeAutomation({ exportDefinitions: stored }));

        expect(returned.exportDefinitions).toEqual([
            ...stored,
            widgetExport("b", "PNG"),
            widgetExport("b", "XLSX", { settings: { mergeHeaders: false, exportInfo: true } }),
        ]);
    });

    it("gives widgets added together the formats of one widget, and the next widget those of the last of them", () => {
        const { result, applyLastUpdate } = renderExportSettingsHook();

        result.current.onAttachmentsSelect(["widget:a", "widget:b", "widget:d"], OFFERED);
        const added = applyLastUpdate(makeAutomation({ exportDefinitions: [widgetExport("d", "CSV")] }));

        expect(added.exportDefinitions).toEqual([
            widgetExport("d", "CSV"),
            widgetExport("a", "CSV"),
            widgetExport("b", "CSV"),
        ]);

        result.current.onAttachmentsSelect(["widget:a", "widget:b", "widget:c", "widget:d"], OFFERED);
        const next = applyLastUpdate(
            makeAutomation({
                exportDefinitions: [
                    widgetExport("d", "CSV"),
                    widgetExport("a", "PNG"),
                    widgetExport("b", "PPTX"),
                ],
            }),
        );

        expect(next.exportDefinitions?.slice(3)).toEqual([widgetExport("c", "PPTX")]);
    });

    it("gives a widget the formats of the last widget left once the widget added before it is removed", () => {
        const { result, applyLastUpdate } = renderExportSettingsHook();
        const stored = [widgetExport("a", "PPTX"), widgetExport("d", "CSV")];

        result.current.onAttachmentsSelect(["widget:a", "widget:b", "widget:d"], OFFERED);
        applyLastUpdate(makeAutomation({ exportDefinitions: stored }));
        result.current.onAttachmentsSelect(["widget:a", "widget:c", "widget:d"], OFFERED);

        expect(applyLastUpdate(makeAutomation({ exportDefinitions: stored })).exportDefinitions).toEqual([
            ...stored,
            widgetExport("c", "CSV"),
        ]);
        // removed by the same Add that adds the next widget
        expect(
            applyLastUpdate(makeAutomation({ exportDefinitions: [...stored, widgetExport("b", "PNG")] }))
                .exportDefinitions,
        ).toEqual([...stored, widgetExport("c", "CSV")]);
    });

    it("adds the dashboard as Snapshot (.pdf) next to widgets and gives a widget none of its formats", () => {
        const { result, applyLastUpdate } = renderExportSettingsHook();

        result.current.onAttachmentsSelect(["dashboard", "widget:d"], OFFERED);
        expect(
            applyLastUpdate(makeAutomation({ exportDefinitions: [widgetExport("d", "CSV")] }))
                .exportDefinitions,
        ).toEqual([widgetExport("d", "CSV"), generatedDashboardExportDefinition("PDF")]);

        result.current.onAttachmentsSelect(["dashboard", "widget:a"], OFFERED);
        expect(
            applyLastUpdate(makeAutomation({ exportDefinitions: [makeDashboardExportDefinition("XLSX")] }))
                .exportDefinitions,
        ).toEqual([makeDashboardExportDefinition("XLSX"), widgetExport("a", "PNG")]);
    });

    it("leaves out the formats the new widget does not support", () => {
        const { result, applyLastUpdate } = renderExportSettingsHook();
        const stored = [widgetExport("d", "PDF_TABULAR"), widgetExport("d", "CSV")];

        result.current.onAttachmentsSelect(["widget:c", "widget:d"], OFFERED);

        expect(applyLastUpdate(makeAutomation({ exportDefinitions: stored })).exportDefinitions).toEqual([
            ...stored,
            widgetExport("c", "CSV"),
        ]);
    });

    it("does not copy a format the user may not export", () => {
        mockUseAutomationsContext.mockReturnValue({
            settings: undefined,
            features: { ...ALL_FORMATS_FEATURES, canExportTabular: false },
        });
        const { result, applyLastUpdate } = renderExportSettingsHook();
        const stored = [widgetExport("d", "PNG"), widgetExport("d", "CSV")];

        result.current.onAttachmentsSelect(["widget:a", "widget:d"], OFFERED);

        expect(applyLastUpdate(makeAutomation({ exportDefinitions: stored })).exportDefinitions).toEqual([
            ...stored,
            widgetExport("a", "PNG"),
        ]);
    });

    it("keeps the widget to copy when a call that follows in the same handler adds no widget", () => {
        const { result, setEditedAutomation, applyLastUpdate } = renderExportSettingsHook();
        const stored = [widgetExport("d", "CSV")];

        result.current.onAttachmentsSelect(["widget:b", "widget:d"], OFFERED);
        result.current.onAttachmentsSelect(["dashboard", "widget:b", "widget:d"], OFFERED);
        const [addWidget, addDashboard] = setEditedAutomation.mock.calls.map(
            ([updater]) => updater as AutomationUpdater,
        );
        addDashboard(addWidget(makeAutomation({ exportDefinitions: stored })));

        result.current.onAttachmentsSelect(["widget:b", "widget:c", "widget:d"], OFFERED);

        expect(
            applyLastUpdate(makeAutomation({ exportDefinitions: [...stored, widgetExport("b", "PPTX")] }))
                .exportDefinitions,
        ).toEqual([...stored, widgetExport("b", "PPTX"), widgetExport("c", "PPTX")]);
    });

    it("gives the same formats when React calls the updater twice", () => {
        const { result, applyLastUpdate } = renderExportSettingsHook();

        result.current.onAttachmentsSelect(["widget:a", "widget:d"], OFFERED);
        applyLastUpdate(makeAutomation({ exportDefinitions: [widgetExport("d", "CSV")] }));
        result.current.onAttachmentsSelect(["widget:a", "widget:b", "widget:d"], OFFERED);
        const state = makeAutomation({
            exportDefinitions: [widgetExport("d", "CSV"), widgetExport("a", "PNG")],
        });
        const first = applyLastUpdate(state);

        expect(applyLastUpdate(state)).toEqual(first);
        expect(first.exportDefinitions?.slice(2)).toEqual([widgetExport("b", "PNG")]);
    });
});
