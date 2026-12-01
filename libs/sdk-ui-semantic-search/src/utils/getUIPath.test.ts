// (C) 2026 GoodData Corporation

import { describe, expect, it } from "vitest";

import { getUIPath } from "./getUIPath.js";

describe("getUIPath", () => {
    it("returns legacy metric editor path by default", () => {
        expect(getUIPath("metric", "metric-id", "workspace-id")).toBe(
            "/metrics/#/workspace-id/metric/metric-id",
        );
    });

    it("returns hosted metric editor path when enabled", () => {
        expect(
            getUIPath("metric", "metric-id", "workspace-id", undefined, {
                useHostedMetricEditor: true,
            }),
        ).toBe("/workspace/workspace-id/metrics/metric/metric-id");
    });

    it("returns hosted dashboards paths for dashboards", () => {
        expect(getUIPath("dashboard", "dash-id", "workspace-id")).toBe(
            "/workspace/workspace-id/dashboards/#/dashboard/dash-id",
        );
        expect(getUIPath("dashboardVisualization", "dash-id", "workspace-id", "vis-id")).toBe(
            "/workspace/workspace-id/dashboards/#/dashboard/dash-id?visualizationId=vis-id",
        );
    });

    it("returns hosted analytical designer path for visualizations", () => {
        expect(getUIPath("visualization", "vis-id", "workspace-id")).toBe(
            "/workspace/workspace-id/analyze/#/vis-id/edit",
        );
    });

    it("returns legacy modeler path for data objects by default", () => {
        expect(getUIPath("dataset", "ds-id", "workspace-id")).toBe("/modeler/#/workspace-id");
        expect(getUIPath("attribute", "attr-id", "workspace-id")).toBe("/modeler/#/workspace-id");
    });

    it("returns hosted modeler path for data objects when enabled", () => {
        expect(getUIPath("dataset", "ds-id", "workspace-id", undefined, { useHostedLdmModeler: true })).toBe(
            "/workspace/workspace-id/modeler",
        );
        expect(getUIPath("fact", "fact-id", "workspace-id", undefined, { useHostedLdmModeler: true })).toBe(
            "/workspace/workspace-id/modeler",
        );
    });

    it("returns the Reports path for documents", () => {
        expect(getUIPath("document", "doc id", "workspace-id")).toBe(
            "/workspace/workspace-id/reports/document/doc%20id",
        );
    });

    it("returns the catalog detail path for parameters", () => {
        expect(getUIPath("parameter", "last 13 months", "workspace-id")).toBe(
            "/workspace/workspace-id/catalog/objects?identifier=last%2013%20months&type=parameter",
        );
    });
});
