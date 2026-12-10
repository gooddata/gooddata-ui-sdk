// (C) 2026 GoodData Corporation

import { describe, expect, it } from "vitest";

import {
    type FilterContextItem,
    type IFilter,
    type IInsight,
    type IWidget,
    type WidgetAttachmentType,
    idRef,
    isExportDefinitionVisualizationObjectRequestPayload,
    newPositiveAttributeFilter,
} from "@gooddata/sdk-model";

import {
    makeAutomation,
    makeDashboardExportDefinition,
    makeWidgetExportDefinition,
} from "../tests/scheduledEmail.test.helpers.js";

import {
    getRawExportWidgetIdsToPrepare,
    isExportDefinitionOfDialogObject,
    newWidgetExportDefinitionMetadataObjectDefinition,
    widgetExportFilters,
    withObjectExportFormats,
} from "./exportDefinitions.js";

const widget: IWidget = {
    type: "insight",
    insight: idRef("insight-1", "insight"),
    ignoreDashboardFilters: [],
    drills: [],
    title: "Widget",
    description: "",
    ref: idRef("w1"),
    uri: "/w1",
    identifier: "w1",
    localIdentifier: "w1",
};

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

const dashboardFilters: FilterContextItem[] = [
    {
        attributeFilter: {
            displayForm: idRef("label.dashboard", "displayForm"),
            attributeElements: { uris: ["a"] },
            negativeSelection: false,
        },
    },
];
const widgetFilters: IFilter[] = [newPositiveAttributeFilter(idRef("label.widget"), ["b"])];
const widgetFiltersWithInsight: IFilter[] = [newPositiveAttributeFilter(idRef("label.insight"), ["c"])];

const ALL_FORMATS: WidgetAttachmentType[] = [
    "CSV",
    "CSV_RAW",
    "XLSX",
    "PNG",
    "PPTX",
    "PDF",
    "PDF_TABULAR",
    "HTML",
];

describe("widgetExportFilters", () => {
    it.each<[WidgetAttachmentType, IFilter[] | FilterContextItem[]]>([
        ["CSV", widgetFiltersWithInsight],
        ["CSV_RAW", widgetFilters],
        ["XLSX", dashboardFilters],
        ["PNG", dashboardFilters],
        ["PDF", dashboardFilters],
    ])("picks the filter list a %s export stores", (format, expected) => {
        expect(
            widgetExportFilters(format, { dashboardFilters, widgetFilters, widgetFiltersWithInsight }),
        ).toBe(expected);
    });
});

describe("newWidgetExportDefinitionMetadataObjectDefinition", () => {
    const contentFilters = (format: WidgetAttachmentType, empty: [] | undefined) => {
        const { requestPayload } = newWidgetExportDefinitionMetadataObjectDefinition({
            insight,
            widget,
            dashboardId: "dashboard-1",
            format,
            dashboardFilters: empty,
            widgetFilters: empty,
            widgetFiltersWithInsight: empty,
        });
        return isExportDefinitionVisualizationObjectRequestPayload(requestPayload)
            ? requestPayload.content
            : undefined;
    };

    it.each(ALL_FORMATS)("stores an empty filter list of a %s export as empty, not as missing", (format) => {
        expect(contentFilters(format, [])).toHaveProperty("filters", []);
    });

    it.each(ALL_FORMATS)("stores no filters for a %s export when there is no filter list", (format) => {
        expect(contentFilters(format, undefined)).not.toHaveProperty("filters");
    });
});

describe("isExportDefinitionOfDialogObject", () => {
    const dashboardPdf = makeDashboardExportDefinition("PDF");
    const widgetXlsx = makeWidgetExportDefinition("XLSX");
    const widgetWithoutId = makeWidgetExportDefinition("CSV_RAW", {
        content: { visualizationObject: "", widget: "" },
    });

    it("takes the dashboard definitions in a dialog without a widget", () => {
        expect(isExportDefinitionOfDialogObject(dashboardPdf, undefined)).toBe(true);
        expect(isExportDefinitionOfDialogObject(widgetXlsx, undefined)).toBe(false);
        expect(isExportDefinitionOfDialogObject(widgetWithoutId, undefined)).toBe(false);
    });

    it("takes the definitions of the given widget only", () => {
        expect(isExportDefinitionOfDialogObject(widgetXlsx, "widget-1")).toBe(true);
        expect(isExportDefinitionOfDialogObject(widgetXlsx, "widget-2")).toBe(false);
        expect(isExportDefinitionOfDialogObject(dashboardPdf, "widget-1")).toBe(false);
        expect(isExportDefinitionOfDialogObject(widgetWithoutId, "widget-1")).toBe(false);
    });
});

describe("withObjectExportFormats", () => {
    const dashboardPdf = makeDashboardExportDefinition("PDF");
    const xlsx = makeWidgetExportDefinition("XLSX");
    const csv = makeWidgetExportDefinition("CSV");
    const newPng = makeWidgetExportDefinition("PNG");
    const isOfWidget = (exportDefinition: typeof xlsx) =>
        isExportDefinitionOfDialogObject(exportDefinition, "widget-1");
    const createPng = (formats: WidgetAttachmentType[]) => formats.map(() => newPng);

    it("drops the object's other formats, adds the missing ones and keeps the other objects in place", () => {
        const result = withObjectExportFormats(
            makeAutomation({ exportDefinitions: [xlsx, dashboardPdf, csv] }),
            isOfWidget,
            ["CSV", "PNG"],
            createPng,
            undefined,
        );

        expect(result.exportDefinitions).toEqual([dashboardPdf, csv, newPng]);
        expect(result.exportDefinitions?.[0]).toBe(dashboardPdf);
        expect(result.exportDefinitions?.[1]).toBe(csv);
    });

    it("asks only for the formats the object does not have yet", () => {
        const requested: WidgetAttachmentType[][] = [];

        withObjectExportFormats(
            makeAutomation({ exportDefinitions: [xlsx] }),
            isOfWidget,
            ["XLSX", "CSV", "PNG"],
            (formats) => {
                requested.push(formats);
                return [];
            },
            undefined,
        );

        expect(requested).toEqual([["CSV", "PNG"]]);
    });

    it("applies the parameter wire to the object's definitions and not to the others", () => {
        const wire = { tab1: [{ id: "topN", value: "5", title: "Top N" }] };

        const result = withObjectExportFormats(
            makeAutomation({ exportDefinitions: [dashboardPdf, xlsx] }),
            isOfWidget,
            ["XLSX", "PNG"],
            createPng,
            wire,
        );

        expect(result.exportDefinitions?.[0]).toBe(dashboardPdf);
        expect(
            result.exportDefinitions
                ?.slice(1)
                .map(({ requestPayload }) => requestPayload.content.parametersByTab),
        ).toEqual([wire, wire]);
    });

    it("leaves an automation without export definitions with the new ones only", () => {
        const result = withObjectExportFormats(
            makeAutomation({ exportDefinitions: undefined }),
            isOfWidget,
            ["PNG"],
            createPng,
            undefined,
        );

        expect(result.exportDefinitions).toEqual([newPng]);
    });
});

describe("getRawExportWidgetIdsToPrepare", () => {
    const rawExport = (value: string) =>
        makeWidgetExportDefinition("CSV_RAW", {
            content: {
                visualizationObject: "insight-1",
                widget: "w1",
                filters: dashboardFilters,
                parametersByTab: { "tab-1": [{ id: "rate", value, title: "Rate" }] },
            },
        });

    it("prepares a raw export whose parameters changed, when changed exports count", () => {
        const stored = makeAutomation({ exportDefinitions: [rawExport("1")] });
        const edited = makeAutomation({ exportDefinitions: [rawExport("2")] });

        expect(getRawExportWidgetIdsToPrepare(edited, stored, undefined, true)).toEqual(["w1"]);
        expect(getRawExportWidgetIdsToPrepare(edited, stored, undefined)).toEqual([]);
        expect(getRawExportWidgetIdsToPrepare(stored, stored, undefined, true)).toEqual([]);
    });
});
