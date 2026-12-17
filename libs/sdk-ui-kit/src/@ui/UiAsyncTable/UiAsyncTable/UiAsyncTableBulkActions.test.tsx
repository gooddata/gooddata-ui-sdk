// (C) 2026 GoodData Corporation

import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { IntlProvider } from "react-intl";
import { describe, expect, it, vi } from "vitest";

import { DEFAULT_LANGUAGE, DEFAULT_MESSAGES } from "@gooddata/sdk-ui";

import { UiAsyncTableBulkActions } from "./UiAsyncTableBulkActions.js";

const renderBulkActions = (onDelete = vi.fn(), onPause = vi.fn()) =>
    render(
        <IntlProvider locale={DEFAULT_LANGUAGE} messages={DEFAULT_MESSAGES[DEFAULT_LANGUAGE]}>
            <UiAsyncTableBulkActions
                bulkActions={[
                    { label: "Delete", onClick: onDelete },
                    { label: "Pause", onClick: onPause },
                ]}
            />
        </IntlProvider>,
    );

const openMenu = async () => {
    await userEvent.click(screen.getByRole("button", { name: "Choose an action..." }));
    const menu = await screen.findByRole("menu");
    await waitFor(() => expect(menu).toHaveFocus());
    return menu;
};

describe("UiAsyncTableBulkActions", () => {
    it("closes the menu on Escape and returns focus to the trigger", async () => {
        renderBulkActions();
        await openMenu();

        await userEvent.keyboard("{ArrowDown}{Escape}");

        await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
        expect(screen.getByRole("button", { name: "Choose an action..." })).toHaveFocus();
    });

    it("runs the active action on Enter", async () => {
        const onPause = vi.fn();
        renderBulkActions(vi.fn(), onPause);
        const menu = await openMenu();

        await userEvent.keyboard("{ArrowDown}");
        expect(menu).toHaveAttribute(
            "aria-activedescendant",
            screen.getByRole("menuitem", { name: "Pause" }).id,
        );
        await userEvent.keyboard("{Enter}");

        expect(onPause).toHaveBeenCalledTimes(1);
        await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
    });

    it("has no focusable presentation wrapper between the menu and its items", async () => {
        renderBulkActions();
        const menu = await openMenu();

        for (const wrapper of menu.querySelectorAll("[role=presentation], [role=none]")) {
            expect(wrapper).not.toHaveAttribute("tabindex");
        }
    });

    it("makes an action active when the pointer moves over it, not when it scrolls under the pointer", async () => {
        renderBulkActions();
        const menu = await openMenu();
        const pause = screen.getByRole("menuitem", { name: "Pause" });

        fireEvent.mouseEnter(pause);
        expect(menu).not.toHaveAttribute("aria-activedescendant", pause.id);

        fireEvent.mouseMove(pause);
        expect(menu).toHaveAttribute("aria-activedescendant", pause.id);
    });

    it("gives each action its position in the menu", async () => {
        renderBulkActions();
        await openMenu();

        const [del, pause] = screen.getAllByRole("menuitem");
        expect(del).toHaveAttribute("aria-posinset", "1");
        expect(pause).toHaveAttribute("aria-posinset", "2");
        expect(pause).toHaveAttribute("aria-setsize", "2");
    });
});

describe("UiAsyncTableBulkActions without actions", () => {
    it.each(["{Enter}", " ", "{ArrowDown}"])("keeps the menu closed on %s", async (key) => {
        render(
            <IntlProvider locale={DEFAULT_LANGUAGE} messages={DEFAULT_MESSAGES[DEFAULT_LANGUAGE]}>
                <UiAsyncTableBulkActions bulkActions={[]} />
            </IntlProvider>,
        );
        await userEvent.tab();
        const trigger = screen.getByRole("button", { name: "Choose an action..." });
        expect(trigger).toHaveFocus();
        expect(trigger).toHaveAttribute("aria-disabled", "true");

        await userEvent.keyboard(key);

        expect(trigger).toHaveAttribute("aria-expanded", "false");
        expect(trigger).toHaveFocus();
    });
});
