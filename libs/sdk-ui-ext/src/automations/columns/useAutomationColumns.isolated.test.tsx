// (C) 2026 GoodData Corporation

import { type ReactNode } from "react";

import { render, renderHook, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { type IAutomationMetadataObject, idRef } from "@gooddata/sdk-model";
import { buildDashboardUrl } from "@gooddata/sdk-ui";
import { ToastsCenterContextProvider } from "@gooddata/sdk-ui-kit";

import { InternalIntlWrapper } from "../../internal/utils/internalIntlProvider.js";
import { type AutomationAction, type IEditAutomation, type IUseAutomationColumnsProps } from "../types.js";

import { useAutomationColumns } from "./useAutomationColumns.js";

vi.mock("../UserContext.js", () => ({
    useUser: () => ({
        canManageAutomation: () => true,
        canUnsubscribeFromAutomation: () => false,
        canPauseAutomation: () => false,
        canResumeAutomation: () => false,
        canTriggerAutomation: () => false,
    }),
}));

const automation = {
    id: "a1",
    type: "automation",
    title: "Weekly export",
    dashboard: { id: "d1", title: "Dashboard" },
} as IAutomationMetadataObject;

const restrictedAutomation: IAutomationMetadataObject = {
    ...automation,
    unavailable: [{ ref: idRef("vis", "insight"), type: "insight", reason: "forbidden" }],
};

const wrapper = ({ children }: { children?: ReactNode }) => (
    <InternalIntlWrapper>
        <ToastsCenterContextProvider skipAutomaticMessageRendering>{children}</ToastsCenterContextProvider>
    </InternalIntlWrapper>
);

const renderColumns = () => {
    const props: IUseAutomationColumnsProps = {
        type: "schedule",
        automationsType: "schedule",
        selectedColumnDefinitions: [{ name: "title" }, { name: "widget" }, { name: "menu" }],
        tableVariant: "regular",
        enableBulkActions: false,
        deleteAutomation: vi.fn<AutomationAction>(),
        unsubscribeFromAutomation: vi.fn<AutomationAction>(),
        pauseAutomation: vi.fn<AutomationAction>(),
        resumeAutomation: vi.fn<AutomationAction>(),
        triggerAutomation: vi.fn<AutomationAction>(),
        dashboardUrlBuilder: () => "dashboard-url",
        widgetUrlBuilder: () => "widget-url",
        editAutomation: vi.fn<IEditAutomation>(),
        setPendingAction: vi.fn<IUseAutomationColumnsProps["setPendingAction"]>(),
    };
    const [title, widget, menu] = renderHook(() => useAutomationColumns(props), { wrapper }).result.current
        .columnDefinitions;
    return { title, widget, menu };
};

describe("useAutomationColumns with a restricted automation", () => {
    it("keeps the type icon for a restricted automation", () => {
        const { title } = renderColumns();

        const { container: regular } = render(<>{title.renderRoleIcon?.(automation)}</>, { wrapper });
        const { container: restricted } = render(<>{title.renderRoleIcon?.(restrictedAutomation)}</>, {
            wrapper,
        });

        expect(restricted.innerHTML).toBe(regular.innerHTML);
    });

    it("locks the name only when the automation is restricted", () => {
        const { title } = renderColumns();

        expect(title.isLocked?.(automation)).toBe(false);
        expect(title.isLocked?.(restrictedAutomation)).toBe(true);
    });

    it("hides the widget link only when the automation is restricted", () => {
        const { widget } = renderColumns();

        expect(widget.getTextHref?.(automation)).toBe("widget-url");
        expect(widget.getTextHref?.(restrictedAutomation)).toBeUndefined();
    });

    it("disables Edit only when the automation is restricted", () => {
        const { menu } = renderColumns();

        const { unmount } = render(<>{menu.renderMenu?.(automation, vi.fn<() => void>())}</>, { wrapper });
        expect(screen.getByRole("menuitem", { name: "Edit" })).not.toHaveAttribute("aria-disabled", "true");
        unmount();

        render(<>{menu.renderMenu?.(restrictedAutomation, vi.fn<() => void>())}</>, { wrapper });
        expect(screen.getByRole("menuitem", { name: "Edit" })).toHaveAttribute("aria-disabled", "true");
        expect(screen.getByRole("menuitem", { name: "Delete" })).not.toHaveAttribute("aria-disabled", "true");
    });
});

const CHANNEL_TEMPLATE = "https://host.example.com/d/{dashboardId}?automation={automationId}";

const inWorkspace: IAutomationMetadataObject = {
    ...automation,
    workspace: { id: "ws", title: "Workspace" },
};

const throughChannel: IAutomationMetadataObject = {
    ...inWorkspace,
    notificationChannelCustomDashboardUrl: CHANNEL_TEMPLATE,
};

const renderDashboardColumn = (dashboardUrlBuilder: IUseAutomationColumnsProps["dashboardUrlBuilder"]) => {
    const props: IUseAutomationColumnsProps = {
        type: "schedule",
        automationsType: "schedule",
        selectedColumnDefinitions: [{ name: "dashboard" }],
        tableVariant: "regular",
        enableBulkActions: false,
        deleteAutomation: vi.fn<AutomationAction>(),
        unsubscribeFromAutomation: vi.fn<AutomationAction>(),
        pauseAutomation: vi.fn<AutomationAction>(),
        resumeAutomation: vi.fn<AutomationAction>(),
        triggerAutomation: vi.fn<AutomationAction>(),
        dashboardUrlBuilder,
        widgetUrlBuilder: () => undefined,
        editAutomation: vi.fn<IEditAutomation>(),
        setPendingAction: vi.fn<IUseAutomationColumnsProps["setPendingAction"]>(),
    };
    const [dashboard] = renderHook(() => useAutomationColumns(props), { wrapper }).result.current
        .columnDefinitions;
    return dashboard;
};

const embeddedBuilder: IUseAutomationColumnsProps["dashboardUrlBuilder"] = (params) =>
    buildDashboardUrl({ ...params, isEmbedded: true });

describe("useAutomationColumns dashboard link target", () => {
    it("opens a link built from the channel's dashboard URL in a new tab", () => {
        const dashboard = renderDashboardColumn(embeddedBuilder);

        expect(dashboard.getTextHref?.(throughChannel)).toBe("https://host.example.com/d/d1?automation=a1");
        expect(dashboard.getTextHrefTarget?.(throughChannel)).toBe("_blank");
    });

    it("keeps a GoodData link in the current tab", () => {
        const dashboard = renderDashboardColumn(embeddedBuilder);

        expect(dashboard.getTextHref?.(inWorkspace)).toContain("/dashboard/d1");
        expect(dashboard.getTextHrefTarget?.(inWorkspace)).toBeUndefined();
    });

    it("keeps a host application's own link in the current tab, even on another origin", () => {
        const dashboard = renderDashboardColumn(() => "https://app.customer.example.com/reports/d1");

        expect(dashboard.getTextHrefTarget?.(throughChannel)).toBeUndefined();
    });
});
