// (C) 2026 GoodData Corporation

import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@gooddata/sdk-ui", async (importOriginal) => ({
    ...(await importOriginal<typeof import("@gooddata/sdk-ui")>()),
    useBackend: () => undefined,
    useWorkspace: () => "workspace-id",
}));

vi.mock("@gooddata/sdk-ui-ext", async (importOriginal) => ({
    ...(await importOriginal<typeof import("@gooddata/sdk-ui-ext")>()),
    Automations: ({
        dashboardUrlBuilder,
    }: {
        dashboardUrlBuilder: (params: {
            workspaceId: string;
            dashboardId: string;
            tabId?: string;
            automationId?: string;
            notificationChannel?: { customDashboardUrl?: string };
        }) => string;
    }) => (
        <>
            <a
                data-testid="dashboard-link"
                href={dashboardUrlBuilder({
                    workspaceId: "workspace-id",
                    dashboardId: "other-dashboard",
                    tabId: "defaultTabId",
                })}
            >
                Other dashboard
            </a>
            <a
                data-testid="channel-link"
                href={dashboardUrlBuilder({
                    workspaceId: "workspace-id",
                    dashboardId: "other-dashboard",
                    automationId: "alert-1",
                    notificationChannel: {
                        customDashboardUrl:
                            "https://host.example.com/d/{dashboardId}?automation={automationId}&asOf={asOfDate}",
                    },
                })}
            >
                Other dashboard through the channel
            </a>
        </>
    ),
}));

vi.mock("../../contexts/AutomationsContext.js", () => ({
    useAutomationsContext: () => ({
        timezone: "UTC",
        locale: "en-US",
        isWhiteLabeled: true,
        isExecutionTimestampMode: false,
        externalRecipient: undefined,
        features: { canCreateAutomation: true },
    }),
}));

import { IntlWrapper } from "../../../localization/IntlWrapper.js";
import {
    AlertingManagementDialogContextProvider,
    type IAlertingManagementDialogContextValue,
} from "../../contexts/AlertingManagementDialogContext.js";

import { DefaultAlertingManagementDialogContent } from "./DefaultAlertingManagementDialogContent.js";

const BASE_CONTEXT: IAlertingManagementDialogContextValue = {
    canManageWorkspace: false,
    isAlertDialogOpen: false,
    managementDialogContext: {},
    enableAccessibilityMode: false,
    isEmbedded: false,
    automations: [],
    isLoading: false,
    getWidgetByRef: () => undefined,
    getInsightByWidgetRef: () => undefined,
    pauseAlert: vi.fn(),
    resumeAlert: vi.fn(),
};

function renderDialog(isEmbedded: boolean) {
    render(
        <IntlWrapper locale="en-US">
            <AlertingManagementDialogContextProvider value={{ ...BASE_CONTEXT, isEmbedded }}>
                <DefaultAlertingManagementDialogContent onEdit={vi.fn()} />
            </AlertingManagementDialogContextProvider>
        </IntlWrapper>,
    );
}

function getDashboardLinkUrl(isEmbedded: boolean): URL {
    renderDialog(isEmbedded);
    const href = screen.getByTestId("dashboard-link").getAttribute("href");
    return new URL(href!, "https://example.com");
}

describe("DefaultAlertingManagementDialogContent dashboard link", () => {
    afterEach(() => {
        window.location.hash = "";
    });

    it("keeps the embed params of the current route in the embedded dashboard link", () => {
        window.location.hash = "#/dashboard/current?hideControl=[shareButton]&showNavigation=false&foo=bar";

        const url = getDashboardLinkUrl(true);

        expect(url.pathname).toBe("/embedded/workspace/workspace-id/dashboards/");
        expect(url.hash).toContain("/dashboard/other-dashboard/tab/defaultTabId");
        expect(url.hash).toContain("hideControl=[shareButton]");
        expect(url.hash).toContain("showNavigation=false");
        expect(url.hash).not.toContain("foo=bar");
    });

    it("adds no embed params to the link outside of embedded mode", () => {
        window.location.hash = "#/dashboard/current?hideControl=[shareButton]";

        expect(getDashboardLinkUrl(false).href).not.toContain("hideControl");
    });

    it("fills the alert's id into the channel's custom dashboard URL", () => {
        renderDialog(true);

        expect(screen.getByTestId("channel-link").getAttribute("href")).toBe(
            "https://host.example.com/d/other-dashboard?automation=alert-1&asOf=",
        );
    });
});
