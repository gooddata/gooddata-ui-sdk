// (C) 2026 GoodData Corporation

import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { IntlWrapper } from "@gooddata/sdk-ui";

import { DropdownList, type IDropdownListProps } from "./DropdownList.js";

const renderListElement = (props: Partial<IDropdownListProps<string>> = {}) => (
    <IntlWrapper locale="en-US">
        <DropdownList<string>
            width={200}
            items={["A", "B"]}
            renderItem={({ item }) => <div>{item}</div>}
            {...props}
        />
    </IntlWrapper>
);

const renderList = (props: Partial<IDropdownListProps<string>> = {}) => render(renderListElement(props));

const renderMenuItem: IDropdownListProps<string>["renderItem"] = ({
    item,
    id,
    activate,
    ariaPosInSet,
    ariaSetSize,
}) => (
    <div
        role="menuitem"
        id={id}
        onMouseMove={activate}
        aria-posinset={ariaPosInSet}
        aria-setsize={ariaSetSize}
    >
        {item}
    </div>
);

const manyItems = Array.from({ length: 50 }, (_, index) => `Item ${index}`);

const flushScroll = () =>
    act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 50));
    });

const FOCUSED_ROW = ".gd-ui-kit-paged-virtual-list__item--isFocused";
const arrowDown = { code: "ArrowDown", key: "ArrowDown" };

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

    it("keeps the presentational list layers out of the focus order inside a menu", () => {
        renderList({
            accessibilityConfig: { role: "menu" },
            renderItem: ({ item, id }) => (
                <div role="menuitem" id={id}>
                    {item}
                </div>
            ),
        });

        const menu = screen.getByRole("menu");
        // A focusable element ignores its presentation role (axe aria-required-children).
        for (const wrapper of menu.querySelectorAll("[role=presentation], [role=none]")) {
            expect(wrapper).not.toHaveAttribute("tabindex");
        }
        expect(menu.querySelectorAll("[tabindex]")).toHaveLength(0);
        expect(menu).toHaveAttribute("tabindex", "0");
    });

    it("moves the active menu item with the arrows on the menu", () => {
        const onKeyDownSelect = vi.fn();
        renderList({
            accessibilityConfig: { role: "menu" },
            onKeyDownSelect,
            renderItem: ({ item, id }) => (
                <div role="menuitem" id={id}>
                    {item}
                </div>
            ),
        });

        const menu = screen.getByRole("menu");
        const [first, second] = screen.getAllByRole("menuitem");
        expect(menu).toHaveAttribute("aria-activedescendant", first.id);

        fireEvent.keyDown(menu, { code: "ArrowDown", key: "ArrowDown" });
        expect(menu).toHaveAttribute("aria-activedescendant", second.id);

        fireEvent.keyDown(menu, { code: "Enter", key: "Enter" });
        expect(onKeyDownSelect).toHaveBeenCalledWith("B");
    });

    it("closes the menu on Escape", () => {
        const closeDropdown = vi.fn();
        renderList({
            accessibilityConfig: { role: "menu" },
            closeDropdown,
            renderItem: ({ item }) => <div role="menuitem">{item}</div>,
        });

        const menu = screen.getByRole("menu");
        fireEvent.keyDown(menu, { code: "ArrowDown", key: "ArrowDown" });
        fireEvent.keyDown(menu, { code: "Escape", key: "Escape" });

        expect(closeDropdown).toHaveBeenCalledTimes(1);
    });

    it("renders a named listbox", () => {
        renderList({
            accessibilityConfig: { role: "listbox", ariaLabel: "Fruits" },
        });

        expect(screen.getByRole("listbox", { name: "Fruits" })).toBeInTheDocument();
        expect(screen.getAllByRole("option")).toHaveLength(2);
    });

    it("offers only the loaded items as options while a listbox's next page loads", () => {
        renderList({
            accessibilityConfig: { role: "listbox", ariaLabel: "Fruits" },
            hasNextPage: true,
            skeletonItemsCount: 2,
        });

        const options = screen.getAllByRole("option");
        expect(options.map((option) => option.textContent)).toEqual(["A", "B"]);
        options.forEach((option, index) => {
            expect(option).toHaveAttribute("aria-posinset", String(index + 1));
            expect(option).toHaveAttribute("aria-setsize", "-1");
        });
        const rows = screen.getByRole("listbox").querySelectorAll(".gd-ui-kit-paged-virtual-list__item");
        expect(rows).toHaveLength(4);
        expect(Array.from(rows).filter((row) => row.getAttribute("aria-hidden") === "true")).toHaveLength(2);
    });

    it("moves the focused row with the arrows in a list without a role", () => {
        const onKeyDownSelect = vi.fn();
        renderList({ onKeyDownSelect });

        const list = screen.getByRole("list");
        expect(list.querySelector(FOCUSED_ROW)).toHaveTextContent("A");

        fireEvent.keyDown(list, arrowDown);
        expect(list.querySelector(FOCUSED_ROW)).toHaveTextContent("B");

        fireEvent.keyDown(list, { code: "Enter", key: "Enter" });
        expect(onKeyDownSelect).toHaveBeenCalledWith("B");
    });

    it("moves the active option with the arrows in a listbox", () => {
        renderList({
            accessibilityConfig: { role: "listbox", ariaLabel: "Fruits" },
            getItemKey: (item) => item,
        });

        const listbox = screen.getByRole("listbox");
        const [first, second] = screen.getAllByRole("option");
        expect(listbox).toHaveAttribute("aria-activedescendant", first.id);

        fireEvent.keyDown(listbox, arrowDown);
        expect(listbox).toHaveAttribute("aria-activedescendant", second.id);
        expect(listbox.querySelector(FOCUSED_ROW)).toHaveTextContent("B");
    });

    it("moves the active option from the combobox search", () => {
        renderList({
            accessibilityConfig: { role: "listbox", ariaLabel: "Fruits" },
            getItemKey: (item) => item,
            showSearch: true,
            searchLabel: "Search",
        });

        const combobox = screen.getByRole("combobox");
        fireEvent.keyDown(combobox, arrowDown);
        fireEvent.keyDown(combobox, arrowDown);

        const second = screen.getAllByRole("option")[1];
        expect(combobox).toHaveAttribute("aria-activedescendant", second.id);
        expect(screen.getByRole("listbox").querySelector(FOCUSED_ROW)).toHaveTextContent("B");
    });

    it("keeps the listbox in the Tab order when the search is not a combobox", () => {
        renderList({
            accessibilityConfig: { role: "listbox", ariaLabel: "Fruits" },
            getItemKey: (item) => item,
            showSearch: true,
            searchLabel: "Search",
            isSearchCombobox: false,
        });

        expect(screen.queryByRole("combobox")).toBeNull();
        expect(screen.getByRole("textbox", { name: "Search" })).toBeInTheDocument();
        const listbox = screen.getByRole("listbox", { name: "Fruits" });
        expect(listbox).toHaveAttribute("tabindex", "0");
        const options = screen.getAllByRole("option");
        expect(listbox).toHaveAttribute("aria-activedescendant", options[0].id);
        fireEvent.keyDown(listbox, arrowDown);
        expect(listbox).toHaveAttribute("aria-activedescendant", options[1].id);
    });

    it("marks a multiselectable listbox", () => {
        const { unmount } = renderList({
            accessibilityConfig: { role: "listbox", ariaLabel: "Fruits" },
            getItemKey: (item) => item,
            isMultiSelectable: true,
        });
        expect(screen.getByRole("listbox")).toHaveAttribute("aria-multiselectable", "true");
        unmount();

        renderList({
            accessibilityConfig: { role: "listbox", ariaLabel: "Fruits" },
            getItemKey: (item) => item,
        });
        expect(screen.getByRole("listbox")).not.toHaveAttribute("aria-multiselectable");
    });

    it("makes the hovered menu item active", () => {
        const onKeyDownSelect = vi.fn();
        renderList({ accessibilityConfig: { role: "menu" }, onKeyDownSelect, renderItem: renderMenuItem });

        const menu = screen.getByRole("menu");
        const second = screen.getAllByRole("menuitem")[1];
        fireEvent.mouseMove(second);
        expect(menu).toHaveAttribute("aria-activedescendant", second.id);

        fireEvent.keyDown(menu, { code: "Enter", key: "Enter" });
        expect(onKeyDownSelect).toHaveBeenCalledWith("B");
    });

    it("keeps the active menu item when the items change", () => {
        const props: Partial<IDropdownListProps<string>> = {
            accessibilityConfig: { role: "menu" },
            renderItem: renderMenuItem,
        };
        const { rerender } = renderList(props);

        fireEvent.keyDown(screen.getByRole("menu"), arrowDown);
        rerender(renderListElement({ ...props, items: ["Z", "A", "B"] }));
        expect(screen.getByRole("menu")).toHaveAttribute(
            "aria-activedescendant",
            screen.getByRole("menuitem", { name: "B" }).id,
        );

        rerender(renderListElement({ ...props, items: ["X", "Y"] }));
        expect(screen.getByRole("menu")).toHaveAttribute(
            "aria-activedescendant",
            screen.getByRole("menuitem", { name: "X" }).id,
        );
    });

    it("ignores ArrowLeft and ArrowRight in a menu", () => {
        renderList({ accessibilityConfig: { role: "menu" }, renderItem: renderMenuItem });

        const menu = screen.getByRole("menu");
        const [first] = screen.getAllByRole("menuitem");
        fireEvent.keyDown(menu, { code: "ArrowRight", key: "ArrowRight" });
        expect(menu).toHaveAttribute("aria-activedescendant", first.id);
        fireEvent.keyDown(menu, { code: "ArrowLeft", key: "ArrowLeft" });
        expect(menu).toHaveAttribute("aria-activedescendant", first.id);
    });

    it("keeps the list keyboard navigation for a role other than menu", () => {
        const onKeyDownSelect = vi.fn();
        renderList({ accessibilityConfig: { role: "group" }, onKeyDownSelect, renderItem: renderMenuItem });

        const wrapper = screen.getByTestId("gd-dropdown-list");
        expect(wrapper).not.toHaveAttribute("tabindex");
        expect(wrapper).not.toHaveAttribute("aria-activedescendant");
        expect(screen.getByText("A")).not.toHaveAttribute("id");

        const list = wrapper.querySelector("[tabindex='0']")!;
        fireEvent.keyDown(list, arrowDown);
        fireEvent.keyDown(list, { code: "Enter", key: "Enter" });
        expect(onKeyDownSelect).toHaveBeenCalledWith("B");
    });

    it("marks the active menu row by position when items repeat", () => {
        renderList({ accessibilityConfig: { role: "menu" }, items: ["A", "A"], renderItem: renderMenuItem });

        const menu = screen.getByRole("menu");
        fireEvent.keyDown(menu, arrowDown);

        const second = screen.getAllByRole("menuitem")[1];
        expect(menu).toHaveAttribute("aria-activedescendant", second.id);
        expect(menu.querySelector(FOCUSED_ROW)).toContainElement(second);
    });

    it("marks the active menu row when the item is an empty string", () => {
        renderList({ accessibilityConfig: { role: "menu" }, items: ["A", ""], renderItem: renderMenuItem });

        const menu = screen.getByRole("menu");
        fireEvent.keyDown(menu, arrowDown);

        expect(menu.querySelector(FOCUSED_ROW)).toContainElement(screen.getAllByRole("menuitem")[1]);
    });

    it("gives each menu item its position in the menu", () => {
        renderList({ accessibilityConfig: { role: "menu" }, renderItem: renderMenuItem });

        const [first, second] = screen.getAllByRole("menuitem");
        expect(first).toHaveAttribute("aria-posinset", "1");
        expect(second).toHaveAttribute("aria-posinset", "2");
        expect(first).toHaveAttribute("aria-setsize", "2");
    });

    it("gives an unknown menu size while more items can load", () => {
        renderList({ accessibilityConfig: { role: "menu" }, renderItem: renderMenuItem, hasNextPage: true });

        expect(screen.getAllByRole("menuitem")[0]).toHaveAttribute("aria-setsize", "-1");
    });

    it("scrolls a menu with the smallest movement on keyboard navigation", async () => {
        const scrollTo = vi.spyOn(HTMLElement.prototype, "scrollTo");
        try {
            renderList({
                accessibilityConfig: { role: "menu" },
                items: manyItems,
                maxHeight: 100,
                renderItem: renderMenuItem,
            });
            const menu = screen.getByRole("menu");

            for (let index = 0; index < 10; index++) {
                fireEvent.keyDown(menu, arrowDown);
            }
            await flushScroll();

            expect(scrollTo).toHaveBeenCalled();
            for (const [options] of scrollTo.mock.calls) {
                expect(options).not.toMatchObject({ behavior: "smooth" });
            }
        } finally {
            scrollTo.mockRestore();
        }
    });

    it("does not scroll a menu back to scrollToItem when the pointer moves after keyboard navigation", async () => {
        const scrollTo = vi.spyOn(HTMLElement.prototype, "scrollTo");
        try {
            renderList({
                accessibilityConfig: { role: "menu" },
                items: manyItems,
                maxHeight: 100,
                scrollToItem: "Item 30",
                renderItem: renderMenuItem,
            });
            const menu = screen.getByRole("menu");
            await flushScroll();

            fireEvent.keyDown(menu, arrowDown);
            await flushScroll();
            scrollTo.mockClear();

            fireEvent.mouseMove(screen.getAllByRole("menuitem")[0]);
            await flushScroll();

            expect(scrollTo).not.toHaveBeenCalled();
        } finally {
            scrollTo.mockRestore();
        }
    });
});
