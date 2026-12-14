// (C) 2026 GoodData Corporation

import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@gooddata/sdk-ui", async (importOriginal) => ({
    ...(await importOriginal<typeof import("@gooddata/sdk-ui")>()),
    useBackend: () => undefined,
    useWorkspace: () => "workspace-id",
}));

vi.mock("@gooddata/sdk-ui-ext", () => ({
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
                    automationId: "schedule-1",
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
        features: { canCreateAutomation: true, enableScheduledExportMultipleAttachments: false },
    }),
}));

import { IntlWrapper } from "../../../localization/IntlWrapper.js";
import {
    type IScheduledEmailManagementDialogContextValue,
    ScheduledEmailManagementDialogContextProvider,
} from "../../contexts/ScheduledEmailManagementDialogContext.js";

import { DefaultScheduledEmailManagementDialogContent } from "./DefaultScheduledEmailManagementDialogContent.js";

const BASE_CONTEXT: IScheduledEmailManagementDialogContextValue = {
    isScheduleEmailDialogOpen: false,
    enableAccessibilityMode: false,
    isEmbedded: false,
    maxAutomations: 10,
    unlimitedAutomations: false,
    automations: [],
    isLoading: false,
};

function renderDialog(isEmbedded: boolean) {
    render(
        <IntlWrapper locale="en-US">
            <ScheduledEmailManagementDialogContextProvider value={{ ...BASE_CONTEXT, isEmbedded }}>
                <DefaultScheduledEmailManagementDialogContent onEdit={vi.fn()} />
            </ScheduledEmailManagementDialogContextProvider>
        </IntlWrapper>,
    );
}

function getDashboardLinkUrl(isEmbedded: boolean): URL {
    renderDialog(isEmbedded);
    const href = screen.getByTestId("dashboard-link").getAttribute("href");
    return new URL(href!, "https://example.com");
}

describe("DefaultScheduledEmailManagementDialogContent dashboard link", () => {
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

    it("fills the scheduled export's id into the channel's custom dashboard URL", () => {
        renderDialog(true);

        expect(screen.getByTestId("channel-link").getAttribute("href")).toBe(
            "https://host.example.com/d/other-dashboard?automation=schedule-1&asOf=",
        );
    });
});
