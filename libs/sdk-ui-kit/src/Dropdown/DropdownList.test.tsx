// (C) 2026 GoodData Corporation

import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { IntlWrapper } from "@gooddata/sdk-ui";

import { DropdownList, type IDropdownListProps } from "./DropdownList.js";

const renderList = (props: Partial<IDropdownListProps<string>> = {}) =>
    render(
        <IntlWrapper locale="en-US">
            <DropdownList<string>
                width={200}
                items={["A", "B"]}
                renderItem={({ item }) => <div>{item}</div>}
                {...props}
            />
        </IntlWrapper>,
    );

describe("DropdownList", () => {
    it("renders a list without a rowgroup when no role is given", () => {
        renderList();

        expect(screen.getByRole("list")).toBeInTheDocument();
        expect(screen.getAllByRole("listitem")).toHaveLength(2);
        expect(screen.queryByRole("rowgroup")).toBeNull();
    });

    it("names the list from accessibilityConfig without a role", () => {
        renderList({ accessibilityConfig: { ariaLabel: "Fruits" } });

        expect(screen.getByRole("list", { name: "Fruits" })).toBeInTheDocument();
        expect(screen.getByTestId("gd-dropdown-list")).not.toHaveAttribute("aria-label");
    });

    it("keeps menu items directly under the menu", () => {
        renderList({
            accessibilityConfig: { role: "menu" },
            renderItem: ({ item }) => <div role="menuitem">{item}</div>,
        });

        expect(screen.queryByRole("list")).toBeNull();
        expect(screen.queryByRole("listitem")).toBeNull();
        const menu = screen.getByRole("menu");
        for (const menuItem of screen.getAllByRole("menuitem")) {
            let parent = menuItem.parentElement;
            while (parent && [null, "presentation"].includes(parent.getAttribute("role"))) {
                parent = parent.parentElement;
            }
            expect(parent).toBe(menu);
        }
    });

    it("does not render skeleton rows as list items inside a menu", () => {
        renderList({
            accessibilityConfig: { role: "menu" },
            renderItem: ({ item }) => <div role="menuitem">{item}</div>,
            hasNextPage: true,
            skeletonItemsCount: 2,
        });

        expect(screen.queryAllByRole("listitem")).toHaveLength(0);
    });

    it("renders a named listbox", () => {
        renderList({
            accessibilityConfig: { role: "listbox", ariaLabel: "Fruits" },
        });

        expect(screen.getByRole("listbox", { name: "Fruits" })).toBeInTheDocument();
        expect(screen.getAllByRole("option")).toHaveLength(2);
    });
});
