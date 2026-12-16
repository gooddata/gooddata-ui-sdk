// (C) 2026 GoodData Corporation

import { describe, expect, it } from "vitest";

import {
    type IAutomationMetadataObjectDefinition,
    type IInsight,
    type IInsightWidget,
    type WidgetAttachmentType,
    idRef,
} from "@gooddata/sdk-model";

import { type IScheduledEmailDialogAttachmentWidget } from "../../contexts/ScheduledEmailDialogContext.js";
import {
    makeAutomation,
    makeDashboardExportDefinition,
    makeWidgetExportDefinition,
} from "../tests/scheduledEmail.test.helpers.js";

import {
    DASHBOARD_ATTACHMENT_ID,
    type IScheduledEmailDialogAttachmentsInput,
    getAddedWidgetAttachmentChange,
    getExportDefinitionAttachmentId,
    getScheduledEmailDialogAttachments,
    getWidgetAttachmentId,
    withObjectExportSettings,
} from "./attachments.js";

type ExportDefinition = NonNullable<IAutomationMetadataObjectDefinition["exportDefinitions"]>[number];

const newInsight = (identifier: string, visualizationUrl: string): IInsight => ({
    insight: {
        identifier,
        uri: `/${identifier}`,
        ref: idRef(identifier, "insight"),
        title: identifier,
        visualizationUrl,
        buckets: [],
        filters: [],
        sorts: [],
        properties: {},
    },
});

const newWidget = (identifier: string, insightIdentifier: string): IInsightWidget => ({
    type: "insight",
    insight: idRef(insightIdentifier, "insight"),
    ignoreDashboardFilters: [],
    drills: [],
    title: `Title of ${identifier}`,
    description: "",
    ref: idRef(identifier),
    uri: `/${identifier}`,
    identifier,
});

const lineInsight = newInsight("insight-line", "local:line");
const tableInsight = newInsight("insight-table", "local:table");

const attachmentWidget = (
    identifier: string,
    insight: IInsight | undefined,
    isOnActiveTab = true,
): IScheduledEmailDialogAttachmentWidget => ({
    widget: newWidget(identifier, insight?.insight.identifier ?? "missing"),
    insight,
    tabId: isOnActiveTab ? "tab-1" : "tab-2",
    isOnActiveTab,
});

const widgetExport = (widget: string, format: WidgetAttachmentType, overrides = {}): ExportDefinition =>
    makeWidgetExportDefinition(format, {
        content: { visualizationObject: "insight", widget, dashboard: "dashboard-1" },
        ...overrides,
    });

const baseInput: IScheduledEmailDialogAttachmentsInput = {
    exportDefinitions: [],
    dashboardTitle: "Portfolio overview",
    attachmentWidgets: [attachmentWidget("w-line", lineInsight), attachmentWidget("w-table", tableInsight)],
    rules: {
        isSlidesExportEnabled: true,
        isAccessibilityModeEnabled: false,
        isRawExportEnabled: true,
        isTabularExportEnabled: true,
    },
    isDataExportSupported: () => true,
    storesFilters: true,
};

const getAttachments = (input: Partial<IScheduledEmailDialogAttachmentsInput>) =>
    getScheduledEmailDialogAttachments({ ...baseInput, ...input });

describe("getExportDefinitionAttachmentId", () => {
    it("keys an export by the dashboard, its widget, or its visualization object without a widget", () => {
        expect(getExportDefinitionAttachmentId(makeDashboardExportDefinition("PDF"))).toBe(
            DASHBOARD_ATTACHMENT_ID,
        );
        expect(getExportDefinitionAttachmentId(widgetExport("w1", "CSV"))).toBe(getWidgetAttachmentId("w1"));
        expect(
            getExportDefinitionAttachmentId(
                makeWidgetExportDefinition("CSV_RAW", { content: { visualizationObject: "insight-9" } }),
            ),
        ).toBe("visualizationObject:insight-9");
    });
});

describe("getScheduledEmailDialogAttachments", () => {
    it("lists one attachment per object: the dashboard, the widgets in layout order, then unknown exports", () => {
        const attachments = getAttachments({
            exportDefinitions: [
                widgetExport("w-deleted", "XLSX", { fileName: "Deleted widget" }),
                widgetExport("w-table", "XLSX"),
                widgetExport("w-line", "PNG"),
                makeDashboardExportDefinition("PDF"),
                widgetExport("w-line", "CSV"),
            ],
        });

        expect(attachments.map(({ id, title, formats }) => ({ id, title, formats }))).toEqual([
            { id: DASHBOARD_ATTACHMENT_ID, title: "Portfolio overview", formats: ["PDF"] },
            { id: "widget:w-line", title: "Title of w-line", formats: ["PNG", "CSV"] },
            { id: "widget:w-table", title: "Title of w-table", formats: ["XLSX"] },
            { id: "widget:w-deleted", title: "Widget export", formats: ["XLSX"] },
        ]);
        expect(attachments.map(({ visualizationType }) => visualizationType)).toEqual([
            undefined,
            "line",
            "table",
            undefined,
        ]);
        expect(attachments.map(({ widgetRef }) => widgetRef)).toEqual([
            undefined,
            idRef("w-line"),
            idRef("w-table"),
            undefined,
        ]);
    });

    it("puts the dialog's widget after the dashboard when the dashboard widgets are not known", () => {
        const attachments = getAttachments({
            attachmentWidgets: undefined,
            dialogWidget: {
                identifier: "w-dialog",
                ref: idRef("w-dialog"),
                title: "Dialog widget",
                insight: lineInsight,
            },
            exportDefinitions: [widgetExport("w-other", "PNG"), widgetExport("w-dialog", "PNG")],
        });

        expect(attachments.map(({ id, title }) => [id, title])).toEqual([
            ["widget:w-dialog", "Dialog widget"],
            ["widget:w-other", "Widget export"],
        ]);
        expect(attachments.map(({ widgetRef }) => widgetRef)).toEqual([idRef("w-dialog"), undefined]);
        expect(attachments[0].selectableFormats).toContain("CSV");
        expect(attachments[1].selectableFormats).toEqual(["PNG"]);
    });

    it("lists the dialog's widget after the dashboard widgets when it is not one of them", () => {
        const attachments = getAttachments({
            dialogWidget: {
                identifier: "w-dialog",
                ref: idRef("w-dialog"),
                title: "Dialog widget",
                insight: lineInsight,
            },
            exportDefinitions: [widgetExport("w-dialog", "PNG"), widgetExport("w-table", "PNG")],
        });

        expect(attachments.map(({ id }) => id)).toEqual(["widget:w-table", "widget:w-dialog"]);
    });

    it("offers a chart the formats of its type and keeps a saved format that is no longer offered selectable", () => {
        const [line] = getAttachments({
            exportDefinitions: [widgetExport("w-line", "PDF_TABULAR")],
        });

        expect(line.selectableFormats).toEqual([
            "PNG",
            "PPTX",
            "PDF",
            "PDF_TABULAR",
            "XLSX",
            "CSV",
            "CSV_RAW",
        ]);
        expect(line.visibleFormats).toEqual(["PDF_TABULAR"]);

        const [lineWithoutPdf] = getAttachments({ exportDefinitions: [widgetExport("w-line", "PNG")] });
        expect(lineWithoutPdf.selectableFormats).not.toContain("PDF_TABULAR");
    });

    it("hides a saved format hidden by workspace settings, but keeps it in the formats", () => {
        const [dashboard] = getAttachments({
            rules: { ...baseInput.rules, isSlidesExportEnabled: false },
            exportDefinitions: [makeDashboardExportDefinition("PDF"), makeDashboardExportDefinition("PPTX")],
        });

        expect(dashboard.formats).toEqual(["PDF", "PPTX"]);
        expect(dashboard.visibleFormats).toEqual(["PDF"]);
        expect(dashboard.selectableFormats).toEqual(["PDF", "XLSX"]);
    });

    it("does not offer raw data of a widget when the schedule does not store filters, but keeps a saved one", () => {
        const [line, table] = getAttachments({
            storesFilters: false,
            exportDefinitions: [widgetExport("w-line", "PNG"), widgetExport("w-table", "CSV_RAW")],
        });

        expect(line.selectableFormats).toEqual(["PNG", "PPTX", "PDF", "XLSX", "CSV"]);
        expect(table.visibleFormats).toEqual(["CSV_RAW"]);
        expect(table.selectableFormats).toContain("CSV_RAW");
    });

    it("offers a widget that is not on the open tab the formats of its type", () => {
        const [table] = getAttachments({
            attachmentWidgets: [attachmentWidget("w-table", tableInsight, false)],
            exportDefinitions: [widgetExport("w-table", "XLSX"), widgetExport("w-table", "PNG")],
        });
        const [onOpenTab] = getAttachments({
            attachmentWidgets: [attachmentWidget("w-table", tableInsight)],
            exportDefinitions: [widgetExport("w-table", "XLSX"), widgetExport("w-table", "PNG")],
        });

        expect(table.title).toBe("Title of w-table");
        expect(table.selectableFormats).toContain("PDF_TABULAR");
        expect(table.selectableFormats).toContain("CSV_RAW");
        expect(table.selectableFormats).toEqual(onOpenTab.selectableFormats);
    });

    it("offers a widget whose insight is not loaded only its saved formats", () => {
        const [table] = getAttachments({
            attachmentWidgets: [attachmentWidget("w-table", undefined, false)],
            exportDefinitions: [widgetExport("w-table", "XLSX"), widgetExport("w-table", "PNG")],
        });

        expect(table.selectableFormats).toEqual(["PNG", "XLSX"]);
    });

    it("gives the settings of the attachment's own exports with their defaults", () => {
        const [line, table] = getAttachments({
            exportDefinitions: [
                widgetExport("w-line", "XLSX", { settings: { mergeHeaders: false, exportInfo: true } }),
                widgetExport("w-line", "CSV", { settings: { delimiter: ";" } }),
                widgetExport("w-table", "XLSX"),
            ],
            defaultPdfPageSize: "LETTER",
        });

        expect(line.settings).toEqual({
            XLSX: { mergeHeaders: false, exportInfo: true },
            PDF_TABULAR: { pageSize: "LETTER", orientation: "portrait", exportInfo: true },
            CSV: { delimiter: ";" },
            CSV_RAW: { delimiter: undefined },
        });
        expect(table.settings.XLSX).toEqual({ mergeHeaders: true, exportInfo: true });
    });

    it("keeps the saved PDF settings of an export stored without a page size", () => {
        const [table] = getAttachments({
            exportDefinitions: [
                widgetExport("w-table", "PDF_TABULAR", {
                    settings: { orientation: "landscape", exportInfo: false },
                }),
            ],
            defaultPdfPageSize: "LETTER",
        });

        expect(table.settings.PDF_TABULAR).toEqual({
            pageSize: "LETTER",
            orientation: "landscape",
            exportInfo: false,
        });
    });
});

describe("withObjectExportSettings", () => {
    const automation = makeAutomation({
        exportDefinitions: [
            widgetExport("w1", "XLSX", { settings: { mergeHeaders: true, exportInfo: true } }),
            widgetExport("w2", "XLSX", { settings: { mergeHeaders: true, exportInfo: true } }),
            widgetExport("w1", "CSV", { settings: { delimiter: ";", grandTotalsPosition: "top" } }),
            widgetExport("w1", "PPTX"),
        ],
    });
    const isOfW1 = (exportDefinition: ExportDefinition) =>
        getExportDefinitionAttachmentId(exportDefinition) === getWidgetAttachmentId("w1");

    it("changes the settings of one widget only", () => {
        const next = withObjectExportSettings(automation, isOfW1, {
            settings: { XLSX: { mergeHeaders: false, exportInfo: false } },
        });

        expect(next.exportDefinitions?.map(({ requestPayload }) => requestPayload.settings)).toEqual([
            { mergeHeaders: false, exportInfo: false },
            { mergeHeaders: true, exportInfo: true },
            { delimiter: ";", grandTotalsPosition: "top" },
            undefined,
        ]);
    });

    it("drops the delimiter for the default one and sets the export template", () => {
        const next = withObjectExportSettings(automation, isOfW1, {
            settings: { CSV: { delimiter: undefined } },
            slidesTemplateIds: { PPTX: "template-2" },
        });

        expect(next.exportDefinitions?.[2].requestPayload.settings).toEqual({ grandTotalsPosition: "top" });
        expect(next.exportDefinitions?.[3].requestPayload.templateId).toBe("template-2");
    });

    it("returns the automation as it is without settings and templates", () => {
        expect(withObjectExportSettings(automation, isOfW1, {})).toBe(automation);
    });
});

describe("getAddedWidgetAttachmentChange", () => {
    const barInsight = newInsight("insight-bar", "local:bar");
    const attachmentWidgets = [
        attachmentWidget("w-line", lineInsight),
        attachmentWidget("w-table", tableInsight),
        attachmentWidget("w-bar", barInsight),
        attachmentWidget("w-table-2", tableInsight),
    ];

    const getChange = (
        attachmentId: string,
        exportDefinitions: ExportDefinition[],
        lastAddedAttachmentId?: string,
        overrides: Partial<IScheduledEmailDialogAttachmentsInput> = {},
    ) => {
        const input = { ...baseInput, attachmentWidgets, ...overrides, exportDefinitions };
        return getAddedWidgetAttachmentChange(
            attachmentId,
            getScheduledEmailDialogAttachments(input),
            lastAddedAttachmentId,
            input,
        );
    };

    it("copies the formats and the format settings of the most recently added widget", () => {
        const change = getChange(
            "widget:w-bar",
            [
                makeDashboardExportDefinition("XLSX"),
                widgetExport("w-line", "PNG"),
                widgetExport("w-line", "XLSX", { settings: { mergeHeaders: false, exportInfo: true } }),
                widgetExport("w-table", "CSV"),
            ],
            "widget:w-line",
        );

        expect(change).toEqual({
            formats: ["PNG", "XLSX"],
            settings: { XLSX: { mergeHeaders: false, exportInfo: true } },
            slidesTemplateIds: {},
        });
    });

    it("copies the last widget in the pill order when no widget was added yet or the added one is gone", () => {
        const exportDefinitions = [
            widgetExport("w-table", "CSV"),
            widgetExport("w-line", "PNG"),
            makeDashboardExportDefinition("PDF"),
        ];

        expect(getChange("widget:w-bar", exportDefinitions).formats).toEqual(["CSV"]);
        expect(getChange("widget:w-bar", exportDefinitions, "widget:w-removed").formats).toEqual(["CSV"]);
    });

    it("does not copy a widget that left the dashboard, which the pills list last", () => {
        const exportDefinitions = [
            widgetExport("w-gone", "CSV"),
            widgetExport("w-line", "PNG"),
            widgetExport("w-line", "XLSX"),
        ];

        expect(getChange("widget:w-bar", exportDefinitions).formats).toEqual(["PNG", "XLSX"]);
        expect(getChange("widget:w-bar", [widgetExport("w-gone", "CSV")])).toEqual({ formats: ["PNG"] });
    });

    it("starts as Snapshot (.png) in a schedule without a widget, never copying the dashboard", () => {
        expect(getChange("widget:w-bar", [])).toEqual({ formats: ["PNG"] });
        expect(
            getChange("widget:w-bar", [
                makeDashboardExportDefinition("XLSX"),
                makeDashboardExportDefinition("PPTX"),
            ]),
        ).toEqual({ formats: ["PNG"] });
    });

    it("leaves out the formats the new widget does not support, with their settings", () => {
        const exportDefinitions = [
            widgetExport("w-table", "PDF_TABULAR", {
                settings: { pageSize: "LETTER", orientation: "landscape", exportInfo: false },
            }),
            widgetExport("w-table", "XLSX"),
        ];
        const xlsx = { mergeHeaders: true, exportInfo: true };

        expect(getChange("widget:w-bar", exportDefinitions)).toEqual({
            formats: ["XLSX"],
            settings: { XLSX: xlsx },
            slidesTemplateIds: {},
        });
        expect(getChange("widget:w-table-2", exportDefinitions)).toEqual({
            formats: ["PDF_TABULAR", "XLSX"],
            settings: {
                PDF_TABULAR: { pageSize: "LETTER", orientation: "landscape", exportInfo: false },
                XLSX: xlsx,
            },
            slidesTemplateIds: {},
        });
    });

    it("starts as Snapshot (.png) when it supports none of the copied formats", () => {
        expect(getChange("widget:w-bar", [widgetExport("w-table", "PDF_TABULAR")])).toEqual({
            formats: ["PNG"],
        });
        expect(
            getChange(
                "widget:w-bar",
                [widgetExport("w-table", "XLSX"), widgetExport("w-table", "CSV")],
                undefined,
                {
                    isDataExportSupported: (insight) => insight !== barInsight,
                },
            ),
        ).toEqual({ formats: ["PNG"] });
    });

    it("does not copy a format the workspace hides or does not offer", () => {
        const exportDefinitions = [
            widgetExport("w-line", "PNG"),
            widgetExport("w-line", "PPTX"),
            widgetExport("w-line", "CSV_RAW"),
        ];

        expect(
            getChange("widget:w-bar", exportDefinitions, undefined, {
                rules: { ...baseInput.rules, isSlidesExportEnabled: false, isRawExportEnabled: false },
            }).formats,
        ).toEqual(["PNG"]);
        expect(
            getChange("widget:w-bar", exportDefinitions, undefined, { storesFilters: false }).formats,
        ).toEqual(["PNG", "PPTX"]);
    });

    it("copies a delimiter and an export template only where the copied widget sets one", () => {
        const change = getChange("widget:w-bar", [
            widgetExport("w-line", "PPTX", { templateId: "template-1" }),
            widgetExport("w-line", "PDF"),
            widgetExport("w-line", "CSV", { settings: { delimiter: ";" } }),
            widgetExport("w-line", "CSV_RAW"),
        ]);

        expect(change).toStrictEqual({
            formats: ["PPTX", "PDF", "CSV", "CSV_RAW"],
            settings: { CSV: { delimiter: ";" } },
            slidesTemplateIds: { PPTX: "template-1" },
        });
    });
});
