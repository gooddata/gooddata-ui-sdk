// (C) 2026 GoodData Corporation

import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { IntlWrapper } from "@gooddata/sdk-ui";

import { TelemetryProvider } from "../TelemetryContext.js";

import { DataSourceItem } from "./DataSourceItem.js";

const overlay = () => document.querySelector(".s-user-management-permissions-overlay");
const activeItem = () => {
    const id = screen.getByRole("menu").getAttribute("aria-activedescendant");
    return id ? document.getElementById(id) : null;
};

function renderItem({ onChange = vi.fn(), onDelete = vi.fn() } = {}) {
    render(
        <IntlWrapper>
            <TelemetryProvider trackEvent={vi.fn()}>
                <DataSourceItem
                    dataSource={{ id: "postgres", title: "Postgres", permission: "USE" }}
                    subjectType="userGroup"
                    onChange={onChange}
                    onDelete={onDelete}
                />
                <button type="button">Next control</button>
                <p>Outside text</p>
            </TelemetryProvider>
        </IntlWrapper>,
    );
    return screen.getByRole("button", { name: "Permission for Postgres: Use" });
}

async function openWithKeyboard(button: HTMLElement) {
    button.focus();
    await userEvent.keyboard("{Enter}");
    const menu = await screen.findByRole("menu");
    await waitFor(() => expect(menu).toHaveFocus());
}

describe("DataSourceItem permission control", () => {
    it("is a collapsed menu button named after the current permission", () => {
        const button = renderItem();

        expect(button).toHaveAttribute("aria-haspopup", "menu");
        expect(button).toHaveAttribute("aria-expanded", "false");
    });

    it.each(["{Enter}", " "])("opens the list on %s with focus on the current value", async (key) => {
        const button = renderItem();
        button.focus();

        await userEvent.keyboard(key);

        const menu = await screen.findByRole("menu");
        expect(button).toHaveAttribute("aria-expanded", "true");
        expect(button).toHaveAttribute("aria-controls", menu.id);
        await waitFor(() => expect(menu).toHaveFocus());
        expect(activeItem()).toHaveAccessibleName(expect.stringMatching(/^Use/));
        expect(activeItem()).toHaveAttribute("aria-checked", "true");
    });

    it("closes the list on Escape and keeps focus on the control", async () => {
        const button = renderItem();
        await openWithKeyboard(button);

        await userEvent.keyboard("{Escape}");

        expect(overlay()).not.toBeInTheDocument();
        expect(button).toHaveAttribute("aria-expanded", "false");
        expect(button).toHaveFocus();
    });

    it.each(["{Enter}", " "])(
        "picks the item reached with the arrow keys on %s and returns focus to the control",
        async (key) => {
            const onChange = vi.fn();
            const button = renderItem({ onChange });
            await openWithKeyboard(button);

            await userEvent.keyboard("{ArrowUp}");
            expect(activeItem()).toHaveAccessibleName(expect.stringMatching(/^Manage/));
            await userEvent.keyboard(key);

            expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ permission: "MANAGE" }));
            expect(overlay()).not.toBeInTheDocument();
            expect(screen.getByRole("button", { name: "Permission for Postgres: Manage" })).toHaveFocus();
        },
    );

    it("closes the list on Tab and moves on from the control with a single press", async () => {
        const button = renderItem();
        await openWithKeyboard(button);

        await userEvent.tab();

        expect(overlay()).not.toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Next control" })).toHaveFocus();
    });

    it("does not let the Space keyup of a pick click the control again", async () => {
        const button = renderItem();
        await openWithKeyboard(button);
        await userEvent.keyboard("{ArrowUp}");
        fireEvent.keyDown(screen.getByRole("menu"), { key: " ", code: "Space" });

        const manage = screen.getByRole("button", { name: "Permission for Postgres: Manage" });
        expect(manage).toHaveFocus();
        expect(fireEvent.keyUp(manage, { key: " ", code: "Space" })).toBe(false);
    });

    it("forgets a Space press on the control once focus leaves it", async () => {
        const button = renderItem();
        fireEvent.keyDown(button, { key: " ", code: "Space" });
        fireEvent.blur(button);
        await openWithKeyboard(button);
        await userEvent.keyboard("{ArrowUp}");
        fireEvent.keyDown(screen.getByRole("menu"), { key: " ", code: "Space" });

        const manage = screen.getByRole("button", { name: "Permission for Postgres: Manage" });
        expect(fireEvent.keyUp(manage, { key: " ", code: "Space" })).toBe(false);
    });

    it("lets a Space press on the control click it", () => {
        const button = renderItem();

        fireEvent.keyDown(button, { key: " ", code: "Space" });

        expect(fireEvent.keyUp(button, { key: " ", code: "Space" })).toBe(true);
    });

    it("moves focus back to the control when a click outside closes the list", async () => {
        const button = renderItem();
        await openWithKeyboard(button);

        await userEvent.click(screen.getByText("Outside text"));

        expect(overlay()).not.toBeInTheDocument();
        await waitFor(() => expect(button).toHaveFocus());
    });

    it("leaves focus on the control clicked outside the list", async () => {
        const button = renderItem();
        await openWithKeyboard(button);
        const next = screen.getByRole("button", { name: "Next control" });

        await userEvent.click(next);

        expect(overlay()).not.toBeInTheDocument();
        await new Promise((resolve) => setTimeout(resolve, 10));
        expect(next).toHaveFocus();
    });

    it("removes the permission from the keyboard", async () => {
        const onDelete = vi.fn();
        const button = renderItem({ onDelete });
        await openWithKeyboard(button);

        await userEvent.keyboard("{End}{Enter}");

        expect(onDelete).toHaveBeenCalledTimes(1);
        expect(overlay()).not.toBeInTheDocument();
    });

    it("moves focus back to the control after a permission is picked with the mouse", async () => {
        const onChange = vi.fn();
        const button = renderItem({ onChange });
        await userEvent.click(button);

        await userEvent.click(screen.getByText("Manage"));

        expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ permission: "MANAGE" }));
        expect(overlay()).not.toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Permission for Postgres: Manage" })).toHaveFocus();
    });

    it("keeps the e2e class names on the list items", async () => {
        await userEvent.click(renderItem());

        expect(document.querySelectorAll(".s-user-management-permission-item")).toHaveLength(2);
        const remove = document.querySelector(".s-user-management-permission-remove");
        expect(remove).toHaveTextContent("Remove");
        expect(remove?.closest("li")?.className).toContain("isDestructive");
    });
});
