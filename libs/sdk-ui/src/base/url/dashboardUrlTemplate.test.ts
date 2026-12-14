// (C) 2026 GoodData Corporation

import { describe, expect, it } from "vitest";

import { resolveDashboardUrlTemplate } from "./dashboardUrlTemplate.js";

describe("resolveDashboardUrlTemplate", () => {
    it("fills the workspace and dashboard placeholders", () => {
        expect(
            resolveDashboardUrlTemplate(
                "https://host.example.com/{workspaceId}/dashboards/{dashboardId}",
                "ws",
                "dash",
            ),
        ).toBe("https://host.example.com/ws/dashboards/dash");
    });

    it("works without the workspace placeholder", () => {
        expect(resolveDashboardUrlTemplate("https://host.example.com/d/{dashboardId}", "ws", "dash")).toBe(
            "https://host.example.com/d/dash",
        );
    });

    it("fills the automation placeholder", () => {
        expect(
            resolveDashboardUrlTemplate(
                "https://host.example.com/{workspaceId}/d/{dashboardId}?automation={automationId}",
                "ws",
                "dash",
                "auto",
            ),
        ).toBe("https://host.example.com/ws/d/dash?automation=auto");
    });

    it("encodes the automation id so it cannot change the URL structure", () => {
        expect(
            resolveDashboardUrlTemplate(
                "https://host.example.com/a/{automationId}/d/{dashboardId}",
                "ws",
                "dash",
                "a/../b?x=1#y",
            ),
        ).toBe("https://host.example.com/a/a%2F..%2Fb%3Fx%3D1%23y/d/dash");
    });

    it("leaves the automation placeholder empty when the caller has no automation id", () => {
        expect(
            resolveDashboardUrlTemplate(
                "https://host.example.com/d/{dashboardId}?automation={automationId}",
                "ws",
                "dash",
            ),
        ).toBe("https://host.example.com/d/dash?automation=");
    });

    it("blanks the as-of date in a query param", () => {
        expect(
            resolveDashboardUrlTemplate(
                "https://host.example.com/d/{dashboardId}?asOf={asOfDate}",
                "ws",
                "dash",
            ),
        ).toBe("https://host.example.com/d/dash?asOf=");
    });

    it("blanks the as-of date in a path segment", () => {
        expect(
            resolveDashboardUrlTemplate("https://host.example.com/{asOfDate}/d/{dashboardId}", "ws", "dash"),
        ).toBe("https://host.example.com//d/dash");
    });

    it("encodes the ids so they cannot change the URL structure", () => {
        expect(
            resolveDashboardUrlTemplate("https://host.example.com/d/{dashboardId}", "ws", "a/../b?x=1#y"),
        ).toBe("https://host.example.com/d/a%2F..%2Fb%3Fx%3D1%23y");
    });

    it.each([
        ["javascript:alert(1)//{dashboardId}"],
        ["data:text/html,{dashboardId}"],
        ["/relative/{dashboardId}"],
        ["not a url"],
        [""],
    ])("returns undefined for %s", (template) => {
        expect(resolveDashboardUrlTemplate(template, "ws", "dash")).toBeUndefined();
    });
});
