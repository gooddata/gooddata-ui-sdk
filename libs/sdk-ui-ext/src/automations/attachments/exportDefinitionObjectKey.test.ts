// (C) 2026 GoodData Corporation

import { describe, expect, it } from "vitest";

import { dashboardExport, widgetExport } from "./attachments.test.helpers.js";
import {
    DASHBOARD_EXPORT_OBJECT_KEY,
    getExportDefinitionObjectKey,
    getWidgetExportObjectKey,
} from "./exportDefinitionObjectKey.js";

describe("getExportDefinitionObjectKey", () => {
    it("keys an export by the dashboard or by its widget", () => {
        expect(getExportDefinitionObjectKey(dashboardExport("PDF"))).toBe(DASHBOARD_EXPORT_OBJECT_KEY);
        expect(getExportDefinitionObjectKey(widgetExport("w1", "Net Sales", "PNG"))).toBe(
            getWidgetExportObjectKey("w1"),
        );
    });

    it.each([undefined, ""])("keys an export stored with the widget id %j by its visualization", (widget) => {
        expect(getExportDefinitionObjectKey(widgetExport(widget, "Net Sales", "CSV_RAW"))).toBe(
            "visualizationObject:insight-Net Sales",
        );
    });

    it("keys an export stored without a widget and a visualization by the export itself", () => {
        expect(getExportDefinitionObjectKey(widgetExport("", "Net Sales", "CSV_RAW", ""))).toBe(
            "exportDefinition:Net Sales-CSV_RAW",
        );
    });
});
