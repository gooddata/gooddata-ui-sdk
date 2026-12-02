// (C) 2026 GoodData Corporation

import { afterEach, describe, expect, it } from "vitest";

import { buildAutomationUrl, buildDashboardUrl, buildWidgetUrl } from "./dashboardUrl.js";

describe("dashboardUrl embed params", () => {
    afterEach(() => {
        window.location.hash = "";
    });

    it("keeps the embed params of the current route when embedded", () => {
        window.location.hash =
            "#/dashboard/cur?hideControl=[topBar]&showNavigation=false&foo=bar&aiBuilder=x";

        expect(buildDashboardUrl({ workspaceId: "ws", dashboardId: "d", tabId: "t", isEmbedded: true })).toBe(
            "/embedded/workspace/ws/dashboards/#/dashboard/d/tab/t?hideControl=[topBar]&showNavigation=false",
        );
    });

    it("puts typed query params first and embed params after", () => {
        window.location.hash = "#/dashboard/cur?hideControl=[topBar]";

        expect(
            buildDashboardUrl({
                workspaceId: "ws",
                dashboardId: "d",
                isEmbedded: true,
                queryParams: { recipient: "r" },
            }),
        ).toBe("/embedded/workspace/ws/dashboards/#/dashboard/d?recipient=r&hideControl=[topBar]");
    });

    it("adds no embed params when not embedded", () => {
        window.location.hash = "#/dashboard/cur?hideControl=[topBar]";

        expect(
            buildDashboardUrl({ workspaceId: "ws", dashboardId: "d", tabId: "t", isEmbedded: false }),
        ).toBe("/workspace/ws/dashboards/#/dashboard/d/tab/t");
    });

    it("keeps the original casing and encoding", () => {
        window.location.hash = "#/dashboard/cur?HIDECONTROL=%5BtopBar%5D";

        expect(
            buildDashboardUrl({ workspaceId: "ws", dashboardId: "d", isEmbedded: true })?.endsWith(
                "?HIDECONTROL=%5BtopBar%5D",
            ),
        ).toBe(true);
    });

    it("buildAutomationUrl carries embed params once", () => {
        window.location.hash = "#/dashboard/cur?hideControl=[topBar]";

        const url = buildAutomationUrl({
            workspaceId: "ws",
            dashboardId: "d",
            automationId: "a",
            isEmbedded: true,
        });

        expect(url?.match(/hideControl/g)).toHaveLength(1);
        expect(url).toContain("automationId=a&openAutomationOnLoad=true");
    });

    it("buildWidgetUrl puts the tab in the route before the embed params", () => {
        window.location.hash = "#/dashboard/cur?hideControl=[topBar]";

        expect(
            buildWidgetUrl({
                workspaceId: "ws",
                dashboardId: "d",
                tabId: "t",
                widgetId: "w",
                isEmbedded: true,
            }),
        ).toBe("/embedded/workspace/ws/dashboards/#/dashboard/d/tab/t?widgetId=w&hideControl=[topBar]");
    });
});
