// (C) 2026 GoodData Corporation

// @vitest-environment node

import { describe, expect, it } from "vitest";

import { type DashboardAttachmentType, type WidgetAttachmentType } from "@gooddata/sdk-model";

import {
    type IWidgetAttachmentRules,
    getWidgetAttachmentRestrictions,
    partitionAttachments,
} from "./Attachments/attachmentFormats.js";

// Annotated so the generic is instantiated at the real unions — renaming a format in sdk-model
// must break these tests rather than silently widening `T` to `string`.
const DASHBOARD_ALL: DashboardAttachmentType[] = ["PDF", "PDF_SLIDES", "PPTX", "XLSX"];
const DASHBOARD_SLIDES: DashboardAttachmentType[] = ["PDF_SLIDES", "PPTX"];
// Widget "PDF" is the single-slide presentation export, so it is a slide format alongside PPTX.
// Mirrors ALL_WIDGET_ATTACHMENTS, which deliberately omits "HTML".
const WIDGET_ALL: WidgetAttachmentType[] = ["PNG", "PPTX", "PDF", "PDF_TABULAR", "XLSX", "CSV", "CSV_RAW"];
const WIDGET_SLIDES: WidgetAttachmentType[] = ["PDF", "PPTX"];

describe("partitionAttachments", () => {
    it("offers every format and hides nothing when nothing is excluded", () => {
        const { available, visibleSelected, buildNextSelection } = partitionAttachments({
            all: DASHBOARD_ALL,
            selected: ["PDF_SLIDES", "PDF"],
        });

        expect(available).toEqual(DASHBOARD_ALL);
        expect(visibleSelected).toEqual(["PDF_SLIDES", "PDF"]);
        expect(buildNextSelection(["XLSX"])).toEqual(["XLSX"]);
    });

    it("drops excluded slide formats from the offered set", () => {
        const { available } = partitionAttachments({
            all: DASHBOARD_ALL,
            selected: [],
            excluded: DASHBOARD_SLIDES,
        });

        expect(available).toEqual(["PDF", "XLSX"]);
    });

    it("hides selected excluded formats and preserves them in the next selection", () => {
        const { available, visibleSelected, buildNextSelection } = partitionAttachments({
            all: DASHBOARD_ALL,
            selected: ["PDF_SLIDES", "PDF"],
            excluded: DASHBOARD_SLIDES,
        });

        expect(available).toEqual(["PDF", "XLSX"]);
        expect(visibleSelected).toEqual(["PDF"]);
        expect(buildNextSelection(["PDF", "XLSX"])).toEqual(["PDF", "XLSX", "PDF_SLIDES"]);
        // The load-bearing case: a hidden format survives even when the picker returns nothing.
        expect(buildNextSelection([])).toEqual(["PDF_SLIDES"]);
    });

    it("treats the widget single-slide PDF as hidden when slide formats are excluded", () => {
        const { available, visibleSelected, buildNextSelection } = partitionAttachments({
            all: WIDGET_ALL,
            selected: ["PPTX", "PDF", "PNG"],
            excluded: WIDGET_SLIDES,
        });

        expect(available).toEqual(["PNG", "PDF_TABULAR", "XLSX", "CSV", "CSV_RAW"]);
        expect(visibleSelected).toEqual(["PNG"]);
        expect(buildNextSelection(["PNG"])).toEqual(["PNG", "PPTX", "PDF"]);
    });

    it("keeps a selected excluded format hidden while offering the remaining formats", () => {
        const { available, visibleSelected, buildNextSelection } = partitionAttachments({
            all: WIDGET_ALL,
            selected: ["PDF_TABULAR", "PNG"],
            excluded: ["PDF_TABULAR"],
        });

        expect(available).toEqual(["PNG", "PPTX", "PDF", "XLSX", "CSV", "CSV_RAW"]);
        expect(visibleSelected).toEqual(["PNG"]);
        expect(buildNextSelection(["PNG", "XLSX"])).toEqual(["PNG", "XLSX", "PDF_TABULAR"]);
        // A hidden format passed back in `picked` is normalized away, not duplicated.
        expect(buildNextSelection(["PNG", "PDF_TABULAR", "XLSX"])).toEqual(["PNG", "XLSX", "PDF_TABULAR"]);
    });

    it("preserves a stored format the picker never offers", () => {
        // "HTML" is a WidgetAttachmentType that ALL_WIDGET_ATTACHMENTS omits entirely, and
        // selectedAttachments is read straight off stored export definitions — so a schedule can
        // legitimately hold a format that is not in `all`. Dropping it would destroy user data.
        const { available, visibleSelected, buildNextSelection } = partitionAttachments({
            all: WIDGET_ALL,
            selected: ["HTML", "PNG"],
        });

        expect(available).toEqual(WIDGET_ALL);
        expect(visibleSelected).toEqual(["PNG"]);
        expect(buildNextSelection(["PNG", "XLSX"])).toEqual(["PNG", "XLSX", "HTML"]);
    });

    it("lists a selected format that is no longer offered", () => {
        const { available, visibleSelected, buildNextSelection } = partitionAttachments({
            all: WIDGET_ALL,
            selected: ["PDF_TABULAR", "PNG"],
            notOffered: ["PDF_TABULAR"],
        });

        expect(available).toEqual(["PNG", "PPTX", "PDF", "XLSX", "CSV", "CSV_RAW"]);
        expect(visibleSelected).toEqual(["PDF_TABULAR", "PNG"]);
        expect(buildNextSelection(["PNG", "XLSX"])).toEqual(["PNG", "XLSX", "PDF_TABULAR"]);
    });

    it("hides a selected format that is both excluded and not offered", () => {
        const { visibleSelected, buildNextSelection } = partitionAttachments({
            all: WIDGET_ALL,
            selected: ["PDF_TABULAR", "PNG"],
            excluded: ["PDF_TABULAR"],
            notOffered: ["PDF_TABULAR"],
        });

        expect(visibleSelected).toEqual(["PNG"]);
        expect(buildNextSelection(["PNG"])).toEqual(["PNG", "PDF_TABULAR"]);
    });
});

describe("getWidgetAttachmentRestrictions", () => {
    const TABLE_WITH_EVERYTHING_ON: IWidgetAttachmentRules = {
        isSlidesExportEnabled: true,
        isAccessibilityModeEnabled: false,
        isRawExportEnabled: true,
        isTabularExportEnabled: true,
        isTabularPdfSupported: true,
        isDataExportSupported: true,
    };

    it("restricts nothing for a table when everything is turned on", () => {
        expect(getWidgetAttachmentRestrictions(TABLE_WITH_EVERYTHING_ON)).toEqual({
            excluded: [],
            notOffered: [],
        });
    });

    it.each<[string, Partial<IWidgetAttachmentRules>, WidgetAttachmentType[]]>([
        ["slide exports are off", { isSlidesExportEnabled: false }, ["PDF", "PPTX"]],
        ["Accessibility Mode is on", { isAccessibilityModeEnabled: true }, ["PDF_TABULAR"]],
    ])("hides formats when %s", (_name, rules, excluded) => {
        expect(getWidgetAttachmentRestrictions({ ...TABLE_WITH_EVERYTHING_ON, ...rules })).toEqual({
            excluded,
            notOffered: [],
        });
    });

    // A format the dialog used to offer for every widget stays listed on a schedule saved with it.
    it.each<[string, Partial<IWidgetAttachmentRules>, WidgetAttachmentType[]]>([
        ["raw exports are off", { isRawExportEnabled: false }, ["CSV_RAW"]],
        [
            "the user cannot export tabular data",
            { isTabularExportEnabled: false },
            ["PDF_TABULAR", "XLSX", "CSV", "CSV_RAW"],
        ],
        ["the visualization is not a table", { isTabularPdfSupported: false }, ["PDF_TABULAR"]],
        [
            "the visualization has no data export",
            { isDataExportSupported: false },
            ["XLSX", "CSV", "CSV_RAW"],
        ],
    ])("stops offering formats without hiding them when %s", (_name, rules, notOffered) => {
        expect(getWidgetAttachmentRestrictions({ ...TABLE_WITH_EVERYTHING_ON, ...rules })).toEqual({
            excluded: [],
            notOffered,
        });
    });
});
