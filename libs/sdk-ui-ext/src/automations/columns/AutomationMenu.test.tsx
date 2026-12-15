// (C) 2026 GoodData Corporation

import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { type IAutomationMetadataObject } from "@gooddata/sdk-model";
import { ToastsCenterContextProvider } from "@gooddata/sdk-ui-kit";

import { InternalIntlWrapper } from "../../internal/utils/internalIntlProvider.js";

import { AutomationMenu } from "./AutomationMenu.js";

const automation = {
    id: "a1",
    title: "Weekly export",
    dashboard: { id: "dashboard-1" },
} as unknown as IAutomationMetadataObject;

const noop = vi.fn<() => void>();

const automationWithoutDashboard = {
    id: "a2",
    title: "Orphaned export",
} as unknown as IAutomationMetadataObject;

function renderMenu(item = automation) {
    render(
        <InternalIntlWrapper>
            <ToastsCenterContextProvider skipAutomaticMessageRendering>
                <AutomationMenu
                    item={item}
                    workspace="workspace-1"
                    automationsType="schedule"
                    canManage
                    canUnsubscribe={false}
                    canPause
                    canResume={false}
                    canTrigger
                    editAutomation={noop}
                    deleteAutomation={noop}
                    unsubscribeFromAutomation={noop}
                    pauseAutomation={noop}
                    resumeAutomation={noop}
                    triggerAutomation={noop}
                    closeDropdown={noop}
                    setPendingAction={noop}
                />
            </ToastsCenterContextProvider>
        </InternalIntlWrapper>,
    );
}

describe("AutomationMenu", () => {
    it("states the position of each menu item in the whole menu, across the separator", () => {
        renderMenu();

        const items = screen.getAllByRole("menuitem");
        expect(items.map((item) => item.textContent)).toEqual([
            "Edit",
            "Pause",
            "Send now",
            "Copy ID",
            "Delete",
        ]);
        items.forEach((item, index) => {
            expect(item).toHaveAttribute("aria-posinset", String(index + 1));
            expect(item).toHaveAttribute("aria-setsize", String(items.length));
        });
    });

    it("keeps only menu items and the separator inside the menu", () => {
        renderMenu();

        const menu = screen.getByRole("menu");
        expect(Array.from(menu.children).map((child) => child.getAttribute("role"))).toEqual([
            "menuitem",
            "menuitem",
            "menuitem",
            "menuitem",
            "separator",
            "menuitem",
        ]);
    });

    it("describes an unavailable Edit item with text outside the menu", () => {
        renderMenu(automationWithoutDashboard);

        const menu = screen.getByRole("menu");
        const edit = within(menu).getAllByRole("menuitem")[0];
        expect(edit).toHaveAttribute("aria-disabled", "true");
        expect(edit).toHaveAttribute("aria-posinset", "1");

        const descriptionId = edit.getAttribute("aria-describedby");
        expect(descriptionId).toBeTruthy();
        const description = document.getElementById(descriptionId!);
        expect(description).not.toBeEmptyDOMElement();
        expect(menu).not.toContainElement(description);
        expect(menu.querySelector(".sr-only")).toBeNull();
    });

    it("keeps the tooltip anchor of an unavailable Edit item out of the menu structure", () => {
        renderMenu(automationWithoutDashboard);

        const menu = screen.getByRole("menu");
        const children = Array.from(menu.children);
        expect(children.map((child) => child.getAttribute("role"))).toEqual([
            "none",
            "menuitem",
            "menuitem",
            "menuitem",
            "separator",
            "menuitem",
        ]);
        expect(children[0]).toContainElement(within(menu).getAllByRole("menuitem")[0]);
    });
});
