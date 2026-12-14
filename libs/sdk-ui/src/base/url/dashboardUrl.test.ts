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

describe("dashboardUrl notification channel link", () => {
    const channel = { customDashboardUrl: "https://host.example.com/dashboards/{dashboardId}" };

    it("uses the channel's custom dashboard URL when embedded", () => {
        expect(
            buildDashboardUrl({
                workspaceId: "ws",
                dashboardId: "d",
                isEmbedded: true,
                notificationChannel: channel,
            }),
        ).toBe("https://host.example.com/dashboards/d");
    });

    it("keeps the platform URL when not embedded", () => {
        expect(
            buildDashboardUrl({
                workspaceId: "ws",
                dashboardId: "d",
                isEmbedded: false,
                notificationChannel: channel,
            }),
        ).toBe("/workspace/ws/dashboards/#/dashboard/d");
    });

    it("gives no link for a channel with a hidden dashboard link when embedded", () => {
        expect(
            buildDashboardUrl({
                workspaceId: "ws",
                dashboardId: "d",
                isEmbedded: true,
                notificationChannel: { ...channel, dashboardLinkVisibility: "hidden" },
            }),
        ).toBeUndefined();
    });

    it("gives no link for a template that is not an http(s) URL", () => {
        expect(
            buildDashboardUrl({
                workspaceId: "ws",
                dashboardId: "d",
                isEmbedded: true,
                notificationChannel: { customDashboardUrl: "javascript:alert({dashboardId})" },
            }),
        ).toBeUndefined();
    });

    it("fills the automation placeholder and blanks the as-of date of the channel's URL", () => {
        expect(
            buildDashboardUrl({
                workspaceId: "ws",
                dashboardId: "d",
                automationId: "a",
                isEmbedded: true,
                notificationChannel: {
                    customDashboardUrl:
                        "https://host.example.com/dashboards/{dashboardId}?automation={automationId}&asOf={asOfDate}",
                },
            }),
        ).toBe("https://host.example.com/dashboards/d?automation=a&asOf=");
    });

    it.each([[true], [false]])(
        "gives an external recipient no link for an internal-only channel, embedded %s",
        (isEmbedded) => {
            expect(
                buildDashboardUrl({
                    workspaceId: "ws",
                    dashboardId: "d",
                    isEmbedded,
                    notificationChannel: { ...channel, dashboardLinkVisibility: "internalOnly" },
                    queryParams: { recipient: "someone@example.com" },
                }),
            ).toBeUndefined();
        },
    );

    it.each([[true], [false]])(
        "gives an external recipient no link for a hidden channel, embedded %s",
        (isEmbedded) => {
            expect(
                buildDashboardUrl({
                    workspaceId: "ws",
                    dashboardId: "d",
                    isEmbedded,
                    notificationChannel: { ...channel, dashboardLinkVisibility: "hidden" },
                    queryParams: { recipient: "someone@example.com" },
                }),
            ).toBeUndefined();
        },
    );

    it("gives an external recipient the link of a visible channel", () => {
        expect(
            buildDashboardUrl({
                workspaceId: "ws",
                dashboardId: "d",
                isEmbedded: true,
                notificationChannel: { ...channel, dashboardLinkVisibility: "visible" },
                queryParams: { recipient: "someone@example.com" },
            }),
        ).toBe("https://host.example.com/dashboards/d");
    });

    it("keeps the link of an internal-only channel when no recipient reads the list", () => {
        expect(
            buildDashboardUrl({
                workspaceId: "ws",
                dashboardId: "d",
                isEmbedded: true,
                notificationChannel: { ...channel, dashboardLinkVisibility: "internalOnly" },
            }),
        ).toBe("https://host.example.com/dashboards/d");
    });

    it("buildWidgetUrl links the widget's dashboard through the channel's URL", () => {
        expect(
            buildWidgetUrl({
                workspaceId: "ws",
                dashboardId: "d",
                widgetId: "w",
                isEmbedded: true,
                notificationChannel: channel,
            }),
        ).toBe("https://host.example.com/dashboards/d");
    });
});
