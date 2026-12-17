// (C) 2022-2026 GoodData Corporation

import { render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { DialogList } from "./DialogList.js";
import { DialogListItemBasic } from "./DialogListItemBasic.js";
import { type IDialogListProps } from "./typings.js";

describe("DialogList", () => {
    const createComponent = (props: IDialogListProps) => {
        return render(<DialogList {...props} />);
    };

    it("should createComponent DialogListLoading component", () => {
        createComponent({ items: [], isLoading: true });
        expect(screen.getByLabelText("loading")).toBeInTheDocument();
    });

    it("should createComponent DialogListEmpty component", () => {
        createComponent({ items: [] });
        expect(screen.getByLabelText("dialog-list-empty")).toBeInTheDocument();
    });

    it("should createComponent DialogListItemBasic components", () => {
        createComponent({
            items: [
                { id: "0", title: "0" },
                { id: "1", title: "1" },
            ],
        });
        expect(within(screen.getByRole("list")).getAllByRole("listitem")).toHaveLength(2);
    });

    describe("list semantics without keyboard navigation", () => {
        const ariaRoles = new Set(["list", "listitem", "button"]);

        it("exposes the items as a list of listitems with only valid ARIA roles", () => {
            const { container } = createComponent({
                items: [
                    { id: "a", title: "A" },
                    { id: "b", title: "B" },
                    { id: "c", title: "C" },
                ],
                onItemDelete: vi.fn(),
            });

            expect(within(screen.getByRole("list")).getAllByRole("listitem")).toHaveLength(3);
            const roles = Array.from(container.querySelectorAll("[role]")).map((e) => e.getAttribute("role"));
            expect(roles.filter((role) => !ariaRoles.has(role!))).toEqual([]);
        });

        it("keeps list semantics when DialogListItemBasic is supplied explicitly", () => {
            createComponent({
                items: [
                    { id: "a", title: "A" },
                    { id: "b", title: "B" },
                ],
                itemComponent: DialogListItemBasic,
            });

            expect(within(screen.getByRole("list")).getAllByRole("listitem")).toHaveLength(2);
        });

        it("keeps a custom item component out of list semantics", () => {
            createComponent({
                items: [
                    { id: "a", title: "A" },
                    { id: "b", title: "B" },
                ],
                itemComponent: ({ item }) => <div>{item.title}</div>,
            });

            expect(screen.queryByRole("list")).toBeNull();
        });
    });

    describe("keyboard navigation", () => {
        const items = [
            { id: "finance", title: "Finance exports", subtitle: "acme/finance" },
            { id: "sales", title: "Sales exports" },
        ];
        const keyboardNavigation = {
            getItemElementId: (item: { id: string }) => `row-${item.id}`,
            getDeleteButtonLabel: (item: { title: string }) => `Delete ${item.title}`,
        };

        it("reaches each row and then its delete button with Tab", async () => {
            createComponent({ items, keyboardNavigation });

            await userEvent.tab();
            expect(screen.getByRole("button", { name: "Finance exports acme/finance" })).toHaveFocus();
            await userEvent.tab();
            expect(screen.getByRole("button", { name: "Delete Finance exports" })).toHaveFocus();
            await userEvent.tab();
            expect(screen.getByRole("button", { name: "Sales exports" })).toHaveFocus();
            await userEvent.tab();
            expect(screen.getByRole("button", { name: "Delete Sales exports" })).toHaveFocus();
        });

        it.each([["{Enter}"], [" "]])("opens and deletes a row with %s", async (key) => {
            const onItemClick = vi.fn();
            const onItemDelete = vi.fn();
            createComponent({ items, keyboardNavigation, onItemClick, onItemDelete });

            screen.getByRole("button", { name: "Sales exports" }).focus();
            await userEvent.keyboard(key);
            expect(onItemClick).toHaveBeenCalledWith(items[1]);

            screen.getByRole("button", { name: "Delete Finance exports" }).focus();
            await userEvent.keyboard(key);
            expect(onItemDelete).toHaveBeenCalledWith(items[0]);
        });

        it("gives each row the element id that the caller returns the focus to", () => {
            createComponent({ items, keyboardNavigation });

            expect(document.getElementById("row-sales")).toBe(
                screen.getByRole("button", { name: "Sales exports" }),
            );
        });

        it("gives the list, its rows and their buttons roles that a screen reader knows", () => {
            const locked = { id: "locked", title: "Locked", isDisabled: true, action: <span /> };
            const { container } = createComponent({ items: [locked, ...items], keyboardNavigation });

            expect(within(screen.getByRole("list")).getAllByRole("listitem")).toHaveLength(3);
            const roles = Array.from(container.querySelectorAll("[role]")).map((element) =>
                element.getAttribute("role"),
            );
            expect(new Set(roles)).toEqual(new Set(["list", "listitem", "button"]));
        });

        it("skips a disabled row and keeps the rows of a list without it out of the tab order", async () => {
            const { unmount } = createComponent({
                items: [{ id: "locked", title: "Locked", isDisabled: true }, ...items],
                keyboardNavigation,
            });

            await userEvent.tab();
            expect(screen.getByRole("button", { name: "Finance exports acme/finance" })).toHaveFocus();
            unmount();

            createComponent({ items });
            await userEvent.tab();
            expect(document.body).toHaveFocus();
            expect(screen.queryByRole("button")).toBeNull();
        });
    });
});
