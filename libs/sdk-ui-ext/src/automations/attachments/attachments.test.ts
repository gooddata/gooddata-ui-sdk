// (C) 2026 GoodData Corporation

import { describe, expect, it } from "vitest";

import {
    type IAutomationMetadataObject,
    type IDashboardLayout,
    type IDashboardLayoutWidget,
    type IDashboardTab,
    type IDashboardWidget,
    type IInsight,
    type IInsightWidget,
    type IVisualizationSwitcherWidget,
    idRef,
} from "@gooddata/sdk-model";

import {
    type IAttachmentsDashboardLayout,
    type IAutomationAttachment,
    getAttachmentFormatExtension,
    getAttachmentsDashboardLayout,
    getAutomationAttachments,
    getAutomationFilesCount,
    groupAutomationAttachments,
} from "./attachments.js";
import { automation, dashboardExport, widgetExport } from "./attachments.test.helpers.js";

const insightWidget = (id: string, insight = `insight-${id}`): IInsightWidget => ({
    type: "insight",
    insight: idRef(insight, "insight"),
    ref: idRef(id),
    uri: id,
    identifier: id,
    title: id,
    description: "",
    ignoreDashboardFilters: [],
    drills: [],
});

const layout = (...widgets: IDashboardWidget[]): IDashboardLayout => ({
    type: "IDashboardLayout",
    sections: [
        {
            type: "IDashboardLayoutSection",
            items: widgets.map((widget) => ({
                type: "IDashboardLayoutItem" as const,
                size: { xl: { gridWidth: 6 } },
                widget,
            })),
        },
    ],
});

const tab = (id: string, title: string, ...widgets: IDashboardWidget[]): IDashboardTab => ({
    localIdentifier: id,
    title,
    layout: layout(...widgets),
});

const insight = (id: string, type: string): IInsight => ({
    insight: {
        identifier: id,
        uri: id,
        ref: idRef(id, "insight"),
        title: id,
        visualizationUrl: `local:${type}`,
        buckets: [],
        filters: [],
        sorts: [],
        properties: {},
    },
});

const widgetAttachment = (id: string, title = id): IAutomationAttachment => ({
    kind: "widget",
    id,
    title,
    formats: ["PNG"],
    insightId: id,
});

const dashboardAttachment: IAutomationAttachment = {
    kind: "dashboard",
    id: "dash",
    title: "Portfolio overview",
    formats: ["PDF"],
};

const describeGroups = (
    attachments: IAutomationAttachment[],
    dashboardLayout: IAttachmentsDashboardLayout | undefined,
) =>
    groupAutomationAttachments(attachments, dashboardLayout).map(
        (group) => `${group.title ?? group.kind}: ${group.items.map((item) => item.id).join(", ")}`,
    );

describe("automation attachments", () => {
    describe("getAutomationFilesCount", () => {
        it("counts one file per format of each object", () => {
            const item = automation([
                dashboardExport("PDF"),
                widgetExport("w1", "Return vs benchmark", "PNG"),
                widgetExport("w1", "Return vs benchmark", "XLSX"),
                widgetExport("w2", "Gap by sector", "PNG"),
                widgetExport("w2", "Gap by sector", "CSV"),
            ]);

            expect(getAutomationFilesCount(item)).toBe(5);
        });

        it("is zero without export definitions", () => {
            expect(getAutomationFilesCount(automation([]))).toBe(0);
        });
    });

    describe("getAutomationAttachments", () => {
        it("merges the formats of one object and orders them as the schedule dialog does", () => {
            const item = automation([
                widgetExport("w1", "Return vs benchmark", "CSV_RAW"),
                dashboardExport("XLSX"),
                widgetExport("w1", "Return vs benchmark", "PNG"),
                dashboardExport("PDF"),
            ]);

            expect(getAutomationAttachments(item)).toEqual([
                {
                    kind: "widget",
                    id: "w1",
                    title: "Return vs benchmark",
                    formats: ["PNG", "CSV_RAW"],
                    insightId: "insight-Return vs benchmark",
                },
                { kind: "dashboard", id: "dash", title: "Portfolio overview", formats: ["PDF", "XLSX"] },
            ]);
        });

        it("names a widget export stored with an empty title by its file name", () => {
            const stored = widgetExport("w1", "Return vs benchmark", "PNG");
            const item = automation([{ ...stored, title: "" }]);

            expect(getAutomationAttachments(item)[0].title).toBe("Return vs benchmark");
        });

        it("names a widget export stored with a blank title by its file name", () => {
            const stored = widgetExport("w1", "Return vs benchmark", "PNG");
            const item = automation([{ ...stored, title: "   " }]);

            expect(getAutomationAttachments(item)[0].title).toBe("Return vs benchmark");
        });

        it("leaves the title blank when the stored title and the file name are blank", () => {
            const stored = widgetExport("w1", "Return vs benchmark", "PNG");
            const item = automation([
                { ...stored, title: "", requestPayload: { ...stored.requestPayload, fileName: "" } },
            ]);

            expect(getAutomationAttachments(item)[0].title).toBe("");
        });

        it("leaves a dashboard title blank when every stored title and the file name are blank", () => {
            const stored = dashboardExport("PDF");
            const item = automation(
                [{ ...stored, title: "", requestPayload: { ...stored.requestPayload, fileName: "" } }],
                { dashboard: { id: "dash", title: "" } as IAutomationMetadataObject["dashboard"] },
            );

            expect(getAutomationAttachments(item)[0].title).toBe("");
        });

        it("names a dashboard export by its file name when the dashboard and the export have empty titles", () => {
            const stored = dashboardExport("PDF");
            const item = automation([{ ...stored, title: "" }], { dashboard: { id: "dash", title: "" } });

            expect(getAutomationAttachments(item)[0].title).toBe("Portfolio overview");
        });

        it("prefers the stored export title when the dashboard title is empty", () => {
            const item = automation([dashboardExport("PDF")], { dashboard: { id: "dash", title: "" } });

            expect(getAutomationAttachments(item)[0].title).toBe("Stored dashboard title");
        });

        it("keeps widgets apart when they show the same visualization", () => {
            const item = automation([
                widgetExport("w1", "Net Sales", "PNG"),
                widgetExport("w2", "Net Sales", "PNG"),
            ]);

            expect(getAutomationAttachments(item).map((attachment) => attachment.id)).toEqual(["w1", "w2"]);
        });

        it.each([undefined, ""])(
            "identifies a widget export stored with the widget id %j by its visualization",
            (widget) => {
                const item = automation([widgetExport(widget, "Net Sales", "CSV_RAW")]);

                expect(getAutomationAttachments(item)[0].id).toBe("insight-Net Sales");
            },
        );

        it("keeps exports stored without a widget and a visualization apart", () => {
            const item = automation([
                widgetExport("", "Net Sales", "CSV_RAW", ""),
                widgetExport("", "Costs", "CSV_RAW", ""),
            ]);

            expect(
                getAutomationAttachments(item).map(({ id, title, formats }) => ({ id, title, formats })),
            ).toEqual([
                { id: "Net Sales-CSV_RAW", title: "Net Sales", formats: ["CSV_RAW"] },
                { id: "Costs-CSV_RAW", title: "Costs", formats: ["CSV_RAW"] },
            ]);
        });
    });

    describe("getAttachmentFormatExtension", () => {
        it.each([
            ["PDF_SLIDES", ".pdf"],
            ["PDF_TABULAR", ".pdf"],
            ["CSV_RAW", ".csv"],
            ["PNG", ".png"],
        ] as const)("maps %s to %s", (format, extension) => {
            expect(getAttachmentFormatExtension(format)).toBe(extension);
        });
    });

    describe("getAttachmentsDashboardLayout", () => {
        it("reads the widgets of each tab in layout order", () => {
            const result = getAttachmentsDashboardLayout(
                {
                    tabs: [
                        tab("t1", "Overview", insightWidget("w1"), insightWidget("w2")),
                        tab("t2", "Regions", insightWidget("w3")),
                    ],
                },
                [insight("insight-w1", "line")],
            );

            expect(result).toEqual({
                tabs: [
                    { id: "t1", title: "Overview", widgetIds: ["w1", "w2"] },
                    { id: "t2", title: "Regions", widgetIds: ["w3"] },
                ],
                widgetVisualizationTypes: { w1: "line" },
                visualizationTypes: { "insight-w1": "line" },
                restrictedWidgetIds: [],
                restrictedInsightIds: [],
                widgetTitles: { w1: "w1", w2: "w2", w3: "w3" },
            });
        });

        it("marks widgets whose visualization the user may not read", () => {
            const result = getAttachmentsDashboardLayout(
                { tabs: [tab("t1", "Overview", insightWidget("w1"), insightWidget("w2"))] },
                [insight("insight-w1", "line")],
                [
                    { ref: idRef("insight-w2", "insight"), type: "insight", reason: "forbidden" },
                    { ref: idRef("insight-gone", "insight"), type: "insight", reason: "notFound" },
                ],
            );

            expect(result.restrictedWidgetIds).toEqual(["w2"]);
            expect(result.restrictedInsightIds).toEqual(["insight-w2"]);
        });

        it("marks nothing without unavailable references", () => {
            const result = getAttachmentsDashboardLayout(
                { tabs: [tab("t1", "Overview", insightWidget("w1"))] },
                [],
            );

            expect(result.restrictedWidgetIds).toEqual([]);
            expect(result.restrictedInsightIds).toEqual([]);
        });

        it("treats a dashboard without tabs as one tab", () => {
            const result = getAttachmentsDashboardLayout({ layout: layout(insightWidget("w1")) }, []);

            expect(result.tabs).toEqual([{ id: "", title: "", widgetIds: ["w1"] }]);
        });

        it("includes the visualizations of a switcher and of a nested layout", () => {
            const switcher: IVisualizationSwitcherWidget = {
                type: "visualizationSwitcher",
                ref: idRef("switcher"),
                uri: "switcher",
                identifier: "switcher",
                title: "",
                description: "",
                ignoreDashboardFilters: [],
                drills: [],
                visualizations: [insightWidget("w2"), insightWidget("w3")],
            };
            const container: IDashboardLayoutWidget = {
                ...layout(insightWidget("w4")),
                ref: idRef("container"),
                uri: "container",
                identifier: "container",
            };

            const result = getAttachmentsDashboardLayout(
                { layout: layout(insightWidget("w1"), switcher, container) },
                [insight("insight-w3", "bar"), insight("insight-w4", "donut")],
            );

            expect(result.tabs[0].widgetIds).toEqual(["w1", "switcher", "w2", "w3", "w4"]);
            expect(result.widgetVisualizationTypes).toEqual({ w3: "bar", w4: "donut" });
        });
    });

    describe("groupAutomationAttachments", () => {
        const noTabs: IAttachmentsDashboardLayout = {
            tabs: [{ id: "", title: "", widgetIds: ["w1", "w2", "w3"] }],
            widgetVisualizationTypes: { w2: "bar" },
            visualizationTypes: { "insight-w2": "bar", "insight-w5": "line" },
            restrictedWidgetIds: [],
            restrictedInsightIds: [],
        };
        const withTabs: IAttachmentsDashboardLayout = {
            tabs: [
                { id: "t1", title: "Overview", widgetIds: ["w1", "w2"] },
                { id: "t2", title: "Empty", widgetIds: ["w9"] },
                { id: "t3", title: "Regions", widgetIds: ["w3"] },
            ],
            widgetVisualizationTypes: {},
            visualizationTypes: {},
            restrictedWidgetIds: [],
            restrictedInsightIds: [],
        };

        it("names a widget by its title in the layout when the export stores no name", () => {
            const layoutWithTitles = { ...noTabs, widgetTitles: { w1: "Net Sales" } };

            const [group] = groupAutomationAttachments([widgetAttachment("w1", "")], layoutWithTitles);

            expect(group.items[0].title).toBe("Net Sales");
        });

        it("keeps a stored title over the title in the layout", () => {
            const layoutWithTitles = { ...noTabs, widgetTitles: { w1: "Net Sales" } };

            const [group] = groupAutomationAttachments([widgetAttachment("w1", "Stored")], layoutWithTitles);

            expect(group.items[0].title).toBe("Stored");
        });

        it("keeps the title blank without a layout", () => {
            const [group] = groupAutomationAttachments([widgetAttachment("w1", "")], undefined);

            expect(group.items[0].title).toBe("");
        });

        it("lists only the dashboard for a dashboard schedule", () => {
            expect(describeGroups([dashboardAttachment], undefined)).toEqual(["dashboard: dash"]);
        });

        it("puts the dashboard first and the widgets of a dashboard without tabs in layout order", () => {
            const attachments = [widgetAttachment("w3"), dashboardAttachment, widgetAttachment("w1")];

            expect(describeGroups(attachments, noTabs)).toEqual(["dashboard: dash", "widgets: w1, w3"]);
        });

        it("groups widgets under their tabs in tab order and leaves out tabs without an attachment", () => {
            const attachments = [widgetAttachment("w3"), widgetAttachment("w2"), widgetAttachment("w1")];

            expect(describeGroups(attachments, withTabs)).toEqual(["Overview: w1, w2", "Regions: w3"]);
        });

        it("lists widgets by name in one group when the dashboard layout is not available", () => {
            const attachments = [
                widgetAttachment("w2", "Net Sales"),
                widgetAttachment("w1", "Gap by sector"),
            ];

            expect(describeGroups(attachments, undefined)).toEqual(["widgets: w1, w2"]);
        });

        it("keeps a widget that is no longer on the dashboard, after the widgets that are", () => {
            const attachments = [widgetAttachment("deleted"), widgetAttachment("w1")];

            expect(describeGroups(attachments, noTabs)).toEqual(["widgets: w1, deleted"]);
            expect(describeGroups(attachments, withTabs)).toEqual(["Overview: w1", "widgets: deleted"]);
        });

        it("adds the chart type of each widget", () => {
            const [group] = groupAutomationAttachments([widgetAttachment("w2")], noTabs);

            expect(group.items[0].visualizationType).toBe("bar");
        });

        it("finds the chart type by the visualization when the export is stored without its widget", () => {
            const attachment: IAutomationAttachment = {
                ...widgetAttachment("insight-w5"),
                formats: ["CSV"],
            };

            const [group] = groupAutomationAttachments([attachment], noTabs);

            expect(group.items[0].visualizationType).toBe("line");
        });

        it("leaves a widget that is no longer on the dashboard without a chart type", () => {
            const [group] = groupAutomationAttachments([widgetAttachment("deleted")], noTabs);

            expect(group.items[0].visualizationType).toBeUndefined();
        });

        it("marks a widget whose visualization the user may not read and keeps its place", () => {
            const restricted = { ...noTabs, restrictedWidgetIds: ["w3"], restrictedInsightIds: [] };

            const [group] = groupAutomationAttachments(
                [widgetAttachment("w1"), widgetAttachment("w3", "Secret")],
                restricted,
            );

            expect(group.items.map((item) => item.id)).toEqual(["w1", "w3"]);
            expect(group.items.map((item) => item.isRestricted)).toEqual([false, true]);
        });

        it("marks a CSV export by its visualization", () => {
            const restricted = { ...noTabs, restrictedWidgetIds: [], restrictedInsightIds: ["insight-x"] };

            const [group] = groupAutomationAttachments(
                [{ ...widgetAttachment("w5"), insightId: "insight-x" }],
                restricted,
            );

            expect(group.items[0].isRestricted).toBe(true);
        });

        it("puts unplaced restricted widgets after the named ones", () => {
            const restricted = { ...noTabs, restrictedWidgetIds: ["a-secret"], restrictedInsightIds: [] };

            const [group] = groupAutomationAttachments(
                [widgetAttachment("a-secret", "Alpha"), widgetAttachment("zz", "Zulu")],
                restricted,
            );

            expect(group.items.map((item) => item.id)).toEqual(["zz", "a-secret"]);
        });
    });

    describe("chart type of a scheduled widget", () => {
        const dashboard = { layout: layout(insightWidget("w1", "insight-Returns")) };

        it.each(["PNG", "PPTX", "PDF", "PDF_TABULAR", "XLSX", "CSV", "CSV_RAW"] as const)(
            "is the chart type of its insight for a %s export",
            (format) => {
                const item = automation([widgetExport("w1", "Returns", format)]);

                const [group] = groupAutomationAttachments(
                    getAutomationAttachments(item),
                    getAttachmentsDashboardLayout(dashboard, [insight("insight-Returns", "line")]),
                );

                expect(group.items[0].visualizationType).toBe("line");
            },
        );
    });
});
