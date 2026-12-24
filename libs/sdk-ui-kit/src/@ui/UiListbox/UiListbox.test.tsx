// (C) 2025-2026 GoodData Corporation

import { type ReactNode } from "react";

import { act, fireEvent, screen } from "@testing-library/react";
import cx from "classnames";
import { afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from "vitest";

import { IntlWrapper } from "@gooddata/sdk-ui";

import { render } from "../../../test/render.js";
import { MOBILE_VIEWPORT } from "../../../test/viewport.js";

import { b, e } from "./listboxBem.js";
import {
    type IUiListboxInteractiveItemProps,
    type IUiListboxItem,
    type IUiListboxProps,
    type IUiListboxStaticItemProps,
} from "./types.js";
import { UiListbox, getNextFocusableItemId } from "./UiListbox.js";

const requiredProps = {
    items: [],
    ariaAttributes: { id: "listbox" },
} satisfies IUiListboxProps<string>;

async function focusAndWaitAFrame(listbox: HTMLElement) {
    act(() => listbox.focus());
    await act(() => new Promise((resolve) => requestAnimationFrame(resolve)));
}

describe("UiListbox", () => {
    const mockItems: IUiListboxItem<string>[] = [
        { type: "interactive", id: "item1", stringTitle: "Item 1", data: "data1" },
        { type: "interactive", id: "item2", stringTitle: "Item 2", data: "data2" },
        { type: "interactive", id: "item3", stringTitle: "Item 3", isDisabled: true, data: "data3" },
        { type: "interactive", id: "item4", stringTitle: "Item 4", data: "data4" },
    ];

    const renderListbox = (props = {}) => {
        const defaultAriaAttributes = {
            id: "test-dropdown-list",
            "aria-labelledby": "test-dropdown-button",
            role: "listbox" as const,
        };

        return render(
            <UiListbox<string, ReactNode>
                items={mockItems}
                onSelect={vi.fn()}
                onClose={vi.fn()}
                ariaAttributes={defaultAriaAttributes}
                {...props}
            />,
        );
    };

    it("should render all items", () => {
        renderListbox();

        expect(screen.getByText("Item 1")).toBeInTheDocument();
        expect(screen.getByText("Item 2")).toBeInTheDocument();
        expect(screen.getByText("Item 3")).toBeInTheDocument();
        expect(screen.getByText("Item 4")).toBeInTheDocument();
    });

    it("should render the trailing text inside the option", () => {
        renderListbox({
            items: [
                {
                    type: "interactive",
                    id: "en-GB",
                    stringTitle: "English GB",
                    trailingText: "17/10/2022, 13:10",
                    data: "en-GB",
                },
            ],
        });

        expect(screen.getByRole("option")).toHaveTextContent("English GB17/10/2022, 13:10");
    });

    it("should mark selected item", () => {
        renderListbox({ selectedItemId: "item2" });

        const selectedItemLi = screen.getByText("Item 2").closest("li");
        const selectedItemDiv = screen.getByText("Item 2").closest("div");

        expect(selectedItemLi).toHaveAttribute("aria-selected", "true");
        expect(selectedItemDiv).toHaveClass(e("item", { isSelected: true }));
    });

    it("should mark disabled item", () => {
        renderListbox();

        const disabledItemLi = screen.getByText("Item 3").closest("li");
        const disabledItemDiv = screen.getByText("Item 3").closest("div");

        expect(disabledItemLi).toHaveAttribute("aria-disabled", "true");
        expect(disabledItemDiv).toHaveClass(e("item", { isDisabled: true }));
    });

    it("should call onSelect when item is clicked", () => {
        const onSelect = vi.fn();
        renderListbox({ onSelect });

        fireEvent.click(screen.getByText("Item 1"));

        expect(onSelect).toHaveBeenCalledWith(mockItems[0], {
            newTab: false,
            type: "mouse",
        });
    });

    it("should not call onSelect when disabled item is clicked", () => {
        const onSelect = vi.fn();
        renderListbox({ onSelect });

        fireEvent.click(screen.getByText("Item 3"));

        expect(onSelect).not.toHaveBeenCalled();
    });

    it("should navigate with keyboard", () => {
        renderListbox();

        const listbox = screen.getByRole("listbox");

        // Initial focus is on first item
        expect(screen.getByText("Item 1").closest("div")).toHaveClass(e("item", { isFocused: true }));

        // Navigate down
        fireEvent.keyDown(listbox, { code: "ArrowDown" });
        expect(screen.getByText("Item 2").closest("div")).toHaveClass(e("item", { isFocused: true }));

        // Skip disabled item
        fireEvent.keyDown(listbox, { code: "ArrowDown" });
        expect(screen.getByText("Item 4").closest("div")).toHaveClass(e("item", { isFocused: true }));

        // Navigate up
        fireEvent.keyDown(listbox, { code: "ArrowUp" });
        expect(screen.getByText("Item 2").closest("div")).toHaveClass(e("item", { isFocused: true }));

        // Navigate to end
        fireEvent.keyDown(listbox, { code: "End" });
        expect(screen.getByText("Item 4").closest("div")).toHaveClass(e("item", { isFocused: true }));

        // Navigate to home
        fireEvent.keyDown(listbox, { code: "Home" });
        expect(screen.getByText("Item 1").closest("div")).toHaveClass(e("item", { isFocused: true }));
    });

    it("should select with Enter key", () => {
        const onSelect = vi.fn();
        renderListbox({ onSelect });

        const listbox = screen.getByRole("listbox");

        // Navigate to second item
        fireEvent.keyDown(listbox, { code: "ArrowDown" });

        // Select with Enter
        fireEvent.keyDown(listbox, { code: "Enter" });

        expect(onSelect).toHaveBeenCalledWith(mockItems[1], {
            newTab: false,
            type: "keyboard",
        });
    });

    it("should select with Space key", () => {
        const onSelect = vi.fn();
        renderListbox({ onSelect });

        const listbox = screen.getByRole("listbox");

        // Navigate to second item
        fireEvent.keyDown(listbox, { code: "ArrowDown" });

        // Select with Space
        fireEvent.keyDown(listbox, { code: "Space" });

        expect(onSelect).toHaveBeenCalledWith(mockItems[1], {
            newTab: false,
            type: "keyboard",
        });
    });

    it("should close with Escape key", () => {
        const onClose = vi.fn();
        renderListbox({ onClose });

        const listbox = screen.getByRole("listbox");

        // Press Escape
        fireEvent.keyDown(listbox, { code: "Escape" });

        expect(onClose).toHaveBeenCalled();
    });

    it("should navigate with character search", () => {
        const items: IUiListboxItem<string>[] = [
            { type: "interactive", id: "apple", stringTitle: "Apple", data: "apple-data" },
            { type: "interactive", id: "banana", stringTitle: "Banana", data: "banana-data" },
            { type: "interactive", id: "cherry", stringTitle: "Cherry", data: "cherry-data" },
            { type: "interactive", id: "date", stringTitle: "Date", data: "date-data" },
        ];

        renderListbox({ items });

        const listbox = screen.getByRole("listbox");

        // Type 'b' to navigate to Banana
        fireEvent.keyDown(listbox, { key: "b" });
        expect(screen.getByText("Banana").closest("div")).toHaveClass(e("item", { isFocused: true }));

        // Type 'd' to navigate to Date
        fireEvent.keyDown(listbox, { key: "d" });
        expect(screen.getByText("Date").closest("div")).toHaveClass(e("item", { isFocused: true }));

        // Type 'a' to navigate to Apple (wrapping around)
        fireEvent.keyDown(listbox, { key: "a" });
        expect(screen.getByText("Apple").closest("div")).toHaveClass(e("item", { isFocused: true }));
    });

    it("should update aria-activedescendant when navigating", async () => {
        renderListbox();

        const listbox = screen.getByRole("listbox");
        await focusAndWaitAFrame(listbox);

        expect(listbox).toHaveAttribute("aria-activedescendant", expect.stringContaining(mockItems[0].id!));

        // Navigate down
        fireEvent.keyDown(listbox, { code: "ArrowDown" });
        expect(listbox).toHaveAttribute("aria-activedescendant", expect.stringContaining(mockItems[1].id!));
    });

    it("should call onClose after selection", () => {
        const onSelect = vi.fn();
        const onClose = vi.fn();
        renderListbox({ onSelect, onClose });

        // Click on an item
        fireEvent.click(screen.getByText("Item 1"));

        expect(onSelect).toHaveBeenCalledWith(mockItems[0], {
            newTab: false,
            type: "mouse",
        });
        expect(onClose).toHaveBeenCalled();
    });

    it("should render with custom InteractiveItemComponent", () => {
        function CustomInteractiveItemComponent({
            item,
            isSelected,
            isFocused,
            onSelect,
        }: IUiListboxInteractiveItemProps<string>) {
            return (
                <div
                    className={cx("custom-item", {
                        "custom-selected": isSelected,
                        "custom-focused": isFocused,
                        "custom-disabled": item.isDisabled,
                    })}
                    onClick={item.isDisabled ? undefined : onSelect}
                    data-testid="custom-item"
                >
                    {item.stringTitle} - {item.data}
                </div>
            );
        }

        renderListbox({
            InteractiveItemComponent: CustomInteractiveItemComponent,
            selectedItemId: "item1",
        });

        // Check that custom component is rendered
        const customItems = screen.getAllByTestId("custom-item");
        expect(customItems.length).toBe(mockItems.length);

        // Check that selected item has custom class
        expect(screen.getByText("Item 1 - data1")).toHaveClass("custom-selected");
    });

    it("should render with custom StaticItemComponent", () => {
        function CustomStaticItemComponent({ item }: IUiListboxStaticItemProps<string>) {
            return (
                <div className="custom-static-item" data-testid="custom-static-item">
                    Static: {item.data}
                </div>
            );
        }

        const itemsWithStatic: IUiListboxItem<string, string>[] = [
            { type: "interactive", id: "item1", stringTitle: "Item 1", data: "data1" },
            { type: "static", data: "static-data" },
            { type: "interactive", id: "item2", stringTitle: "Item 2", data: "data2" },
        ];

        renderListbox({
            items: itemsWithStatic,
            StaticItemComponent: CustomStaticItemComponent,
        });

        // Check that custom static component is rendered
        const customStaticItems = screen.getAllByTestId("custom-static-item");
        expect(customStaticItems.length).toBe(1);
        expect(screen.getByText("Static: static-data")).toBeInTheDocument();
    });

    it("should render first-class separator items and collapse dangling ones", () => {
        const itemsWithSeparators: IUiListboxItem<string>[] = [
            { type: "separator" },
            mockItems[0],
            { type: "separator" },
            { type: "separator" },
            mockItems[1],
            { type: "separator" },
        ];

        renderListbox({ items: itemsWithSeparators });

        expect(document.querySelectorAll(".gd-separator").length).toBe(1);
        expect(screen.getByText("Item 1")).toBeInTheDocument();
        expect(screen.getByText("Item 2")).toBeInTheDocument();
    });

    it("should skip static items when navigating with keyboard", () => {
        const itemsWithStatic: IUiListboxItem<string, string>[] = [
            mockItems[0] as IUiListboxItem<string, string>,
            { type: "static", data: "static-data" },
            mockItems[1] as IUiListboxItem<string, string>,
        ];

        renderListbox({ items: itemsWithStatic });

        const listbox = screen.getByRole("listbox");

        // Initial focus is on first item
        expect(screen.getByText("Item 1").closest("div")).toHaveClass(e("item", { isFocused: true }));

        // Navigate down should skip static item and go to Item 2
        fireEvent.keyDown(listbox, { code: "ArrowDown" });
        expect(screen.getByText("Item 2").closest("div")).toHaveClass(e("item", { isFocused: true }));

        // Navigate up should skip static item and go back to Item 1
        fireEvent.keyDown(listbox, { code: "ArrowUp" });
        expect(screen.getByText("Item 1").closest("div")).toHaveClass(e("item", { isFocused: true }));
    });

    it("should apply maxWidth style when provided", () => {
        const maxWidth = 300;
        renderListbox({ maxWidth });

        const listboxContainer = document.querySelector(`.${b()}`);
        expect(listboxContainer).toHaveStyle({ maxWidth: `${maxWidth}px` });
    });

    it.each([
        { supportedViews: undefined, isMobile: true },
        { supportedViews: ["desktop"], isMobile: false },
    ])("should apply mobile layout on mobile device for $supportedViews", ({ supportedViews, isMobile }) => {
        window.happyDOM.setViewport(MOBILE_VIEWPORT);
        renderListbox({ supportedViews });

        expect(document.querySelector(`.${b()}`)).toHaveClass(b({ mobile: isMobile }), { exact: true });
    });

    it("should call onUnhandledKeyDown for unhandled key events", () => {
        const onUnhandledKeyDown = vi.fn();
        renderListbox({ onUnhandledKeyDown });

        const listbox = screen.getByRole("listbox");

        // Press a character key
        fireEvent.keyDown(listbox, { key: "a" });

        expect(onUnhandledKeyDown).toHaveBeenCalled();
        expect(onUnhandledKeyDown.mock.calls[0][0].key).toBe("a");
        expect(onUnhandledKeyDown.mock.calls[0][1]).toHaveProperty("items", mockItems);
    });

    it("should handle keyboard navigation at list boundaries", () => {
        renderListbox();

        const listbox = screen.getByRole("listbox");

        // Initial focus is on first item
        expect(screen.getByText("Item 1").closest("div")).toHaveClass(e("item", { isFocused: true }));

        // Try to navigate up from first item (should stay on first item)
        fireEvent.keyDown(listbox, { code: "ArrowUp" });
        expect(screen.getByText("Item 1").closest("div")).toHaveClass(e("item", { isFocused: true }));

        // Navigate to last item
        fireEvent.keyDown(listbox, { code: "End" });
        expect(screen.getByText("Item 4").closest("div")).toHaveClass(e("item", { isFocused: true }));

        // Try to navigate down from last item (should stay on last item)
        fireEvent.keyDown(listbox, { code: "ArrowDown" });
        expect(screen.getByText("Item 4").closest("div")).toHaveClass(e("item", { isFocused: true }));
    });

    it("should handle disabled items at list boundaries", () => {
        const itemsWithDisabledEnds: IUiListboxItem<string>[] = [
            { type: "interactive", id: "item1", stringTitle: "Item 1", isDisabled: true, data: "data1" },
            { type: "interactive", id: "item2", stringTitle: "Item 2", data: "data2" },
            { type: "interactive", id: "item3", stringTitle: "Item 3", data: "data3" },
            { type: "interactive", id: "item4", stringTitle: "Item 4", isDisabled: true, data: "data4" },
        ];

        renderListbox({ items: itemsWithDisabledEnds });

        const listbox = screen.getByRole("listbox");

        // Initial focus should be on first non-disabled item (Item 2)
        expect(screen.getByText("Item 2").closest("div")).toHaveClass(e("item", { isFocused: true }));

        // Navigate to last non-disabled item
        fireEvent.keyDown(listbox, { code: "End" });
        expect(screen.getByText("Item 3").closest("div")).toHaveClass(e("item", { isFocused: true }));
    });

    it("should allow focusing disabled items when isDisabledFocusable is true", () => {
        const itemsWithDisabled: IUiListboxItem<string>[] = [
            { type: "interactive", id: "item1", stringTitle: "Item 1", data: "data1" },
            { type: "interactive", id: "item2", stringTitle: "Item 2", isDisabled: true, data: "data2" },
            { type: "interactive", id: "item3", stringTitle: "Item 3", data: "data3" },
        ];

        renderListbox({
            items: itemsWithDisabled,
            isDisabledFocusable: true,
        });

        const listbox = screen.getByRole("listbox");

        // Initial focus should be on first item
        expect(screen.getByText("Item 1").closest("div")).toHaveClass(e("item", { isFocused: true }));

        // Navigate down should include disabled item
        fireEvent.keyDown(listbox, { code: "ArrowDown" });
        expect(screen.getByText("Item 2").closest("div")).toHaveClass(e("item", { isFocused: true }));

        // Disabled item should still be disabled (not selectable)
        fireEvent.click(screen.getByText("Item 2"));
        // onSelect should not be called for disabled items even when focusable
        expect(screen.getByText("Item 2").closest("div")).toHaveClass(e("item", { isDisabled: true }));

        // Navigate down again
        fireEvent.keyDown(listbox, { code: "ArrowDown" });
        expect(screen.getByText("Item 3").closest("div")).toHaveClass(e("item", { isFocused: true }));
    });

    it("should handle character search with disabled items", () => {
        const items: IUiListboxItem<string>[] = [
            { type: "interactive", id: "apple", stringTitle: "Apple", data: "apple-data" },
            {
                type: "interactive",
                id: "apricot",
                stringTitle: "Apricot",
                isDisabled: true,
                data: "apricot-data",
            },
            { type: "interactive", id: "banana", stringTitle: "Banana", data: "banana-data" },
        ];

        renderListbox({ items });

        const listbox = screen.getByRole("listbox");

        // Type 'a' to navigate to Apple
        fireEvent.keyDown(listbox, { key: "a" });
        expect(screen.getByText("Apple").closest("div")).toHaveClass(e("item", { isFocused: true }));

        // Type 'a' again - should skip disabled Apricot and not change focus
        fireEvent.keyDown(listbox, { key: "a" });
        expect(screen.getByText("Apple").closest("div")).toHaveClass(e("item", { isFocused: true }));
    });

    it("should maintain proper aria attributes", () => {
        renderListbox();

        const listbox = screen.getByRole("listbox");

        // Check that listbox has proper ARIA attributes
        expect(listbox).toHaveAttribute("id", "test-dropdown-list");
        expect(listbox).toHaveAttribute("aria-labelledby", "test-dropdown-button");
        expect(listbox).toHaveAttribute("role", "listbox");

        // Check that items have proper ARIA attributes
        const items = screen.getAllByRole("option");
        expect(items.length).toBe(mockItems.length);

        // First item should have aria-selected="false" by default
        expect(items[0]).toHaveAttribute("aria-selected", "false");

        // Disabled item should have aria-disabled="true"
        expect(items[2]).toHaveAttribute("aria-disabled", "true");
    });

    it("should not assign role='option' to static items", () => {
        const mixedItems: IUiListboxItem<string, string>[] = [
            { type: "interactive", id: "item1", stringTitle: "Item 1", data: "data1" },
            { type: "static", data: "Static Item" },
            { type: "interactive", id: "item2", stringTitle: "Item 2", data: "data2" },
        ];

        renderListbox({ items: mixedItems });

        // Only interactive items should have role="option"
        const options = screen.getAllByRole("option");
        expect(options.length).toBe(2); // Only the interactive items

        // Static item should be in the document but not have role="option"
        expect(screen.getByText("Static Item")).toBeInTheDocument();
    });

    it("should not close on select when shouldCloseOnSelect is false", () => {
        const onSelect = vi.fn();
        const onClose = vi.fn();

        renderListbox({
            onSelect,
            onClose,
            shouldCloseOnSelect: false,
        });

        // Click on an item
        fireEvent.click(screen.getByText("Item 1"));

        // onSelect should be called
        expect(onSelect).toHaveBeenCalledWith(mockItems[0], {
            newTab: false,
            type: "mouse",
        });

        // onClose should not be called
        expect(onClose).not.toHaveBeenCalled();
    });

    it("should add itemClassName to items", () => {
        renderListbox({
            itemDataTestId: "test-item-class",
            items: [
                { type: "interactive", id: "item1", stringTitle: "Item 1", data: "data1" },
                { type: "static", data: "Static Item" },
            ],
        });

        const items = screen.getByRole("listbox").querySelectorAll("[data-testid='test-item-class']");
        expect(items).toHaveLength(2);
    });

    it("should add data-testid to items", () => {
        renderListbox({
            itemDataTestId: "item-data-test-id",
            items: [
                { type: "interactive", id: "item1", stringTitle: "Item 1", data: "data1" },
                { type: "static", data: "Static Item" },
            ],
        });

        const items = screen.getByRole("listbox").querySelectorAll("[data-testid]");
        expect(items).toHaveLength(2);
    });

    it("should not select an item when the option element itself is clicked by default (shouldSelectOnOptionClick = false)", async () => {
        const items: IUiListboxItem<string>[] = [
            { type: "interactive", id: "item-1", stringTitle: "Item #1", data: "data-1" },
        ];
        const onSelect = vi.fn();
        const { user } = render(<UiListbox {...requiredProps} items={items} onSelect={onSelect} />);

        await user.click(screen.getByRole("option", { name: "Item #1" }));

        expect(onSelect).not.toHaveBeenCalled();
    });

    it("should select an item when the option element itself is clicked", async () => {
        const items: IUiListboxItem<string>[] = [
            { type: "interactive", id: "item-1", stringTitle: "Item #1", data: "data-1" },
        ];
        const onSelect = vi.fn();
        const { user } = render(
            <UiListbox {...requiredProps} items={items} onSelect={onSelect} shouldSelectOnOptionClick />,
        );

        /**
         * UiListbox by default attaches click event listener to a `<div>` inside of `<li>` (DefaultUiListboxInteractiveItemComponent),
         * not on the <li> option itself. However, Testing Library, unlike real browser (e.g. via Vitest Browser Mode), dispatches click
         * event on the <li> itself (and does not do hit testing on children elements) and then the clicking on the option does nothing in tests.
         * So change this behavior with the `shouldSelectOnOptionClick` and apply click listener to `<li>` instead.
         */
        await user.click(screen.getByRole("option", { name: "Item #1" }));

        expect(onSelect.mock.calls).toEqual([[items[0], { type: "mouse", newTab: false }]]);
    });

    it("should select an item once when an item component calls onSelect too", async () => {
        const items: IUiListboxItem<string>[] = [
            { type: "interactive", id: "item-1", stringTitle: "Item #1", data: "data-1" },
        ];
        const onSelect = vi.fn();
        const { user } = render(
            <UiListbox
                {...requiredProps}
                items={items}
                onSelect={onSelect}
                shouldSelectOnOptionClick
                // NOTE: Like existing custom item components, which attach `onSelect` themselves
                InteractiveItemComponent={({ item, onSelect }: IUiListboxInteractiveItemProps<string>) => (
                    <div onClick={onSelect}>{item.stringTitle}</div>
                )}
            />,
        );

        await user.click(screen.getByText("Item #1"));

        expect(onSelect.mock.calls).toEqual([[items[0], { type: "mouse", newTab: false }]]);
    });

    it("should not select a disabled item", async () => {
        const items: IUiListboxItem<string>[] = [
            {
                type: "interactive",
                id: "item-1",
                stringTitle: "Item #1",
                isDisabled: true,
                data: "data-1",
            },
        ];
        const onSelect = vi.fn();
        const { user } = render(
            <UiListbox {...requiredProps} items={items} onSelect={onSelect} shouldSelectOnOptionClick />,
        );

        await user.click(screen.getByRole("option", { name: "Item #1" }));

        expect(onSelect).not.toHaveBeenCalled();
    });

    it("should not be reachable by tab when virtual focus is enabled", async () => {
        const items: IUiListboxItem<string>[] = [
            { type: "interactive", id: "item-1", stringTitle: "Item #1", data: "data-1" },
        ];
        const focusedItemId = "item-1";
        const { user } = render(<UiListbox {...requiredProps} items={items} focusedItemId={focusedItemId} />);

        await user.tab();

        expect(screen.getByRole("listbox")).not.toHaveFocus();
    });

    it("should not apply aria-activedescendant on list when virtual focus is enabled", () => {
        const items: IUiListboxItem<string>[] = [
            { type: "interactive", id: "item-1", stringTitle: "Item #1", data: "data-1" },
        ];
        const focusedItemId = "item-1";
        render(<UiListbox {...requiredProps} items={items} focusedItemId={focusedItemId} />);

        expect(screen.getByRole("listbox")).not.toHaveAttribute("aria-activedescendant");
    });

    it("should report the hovered item when virtual focus is enabled", async () => {
        const items: IUiListboxItem<string>[] = [
            { type: "interactive", id: "item-1", stringTitle: "Item #1", data: "data-1" },
            { type: "interactive", id: "item-2", stringTitle: "Item #2", data: "data-2" },
            { type: "interactive", id: "item-3", stringTitle: "Item #3", isDisabled: true, data: "data-3" },
        ];
        const focusedItemId = "item-1";
        const onFocusedItemIdChange = vi.fn<(itemId: string) => void>();
        const { user } = render(
            <UiListbox
                {...requiredProps}
                items={items}
                focusedItemId={focusedItemId}
                onFocusedItemIdChange={onFocusedItemIdChange}
            />,
        );

        // NOTE: Like the arrow keys, hovering skips disabled items. Each move has its own position, as
        // `user.hover` moves to 0,0 every time, and a move to the same position (content moving under a resting
        // mouse) is ignored
        await user.pointer({
            target: screen.getByRole("option", { name: "Item #2" }),
            coords: { clientX: 10, clientY: 40 },
        });
        await user.pointer({
            target: screen.getByRole("option", { name: "Item #3" }),
            coords: { clientX: 10, clientY: 70 },
        });

        expect(onFocusedItemIdChange.mock.calls).toEqual([["item-2"]]);
    });

    it("should set the language of an item on its option", () => {
        const items: IUiListboxItem<string>[] = [
            { type: "interactive", id: "item-1", stringTitle: "Item #1", lang: "de", data: "data-1" },
        ];
        render(<UiListbox {...requiredProps} items={items} />);

        expect(screen.getByRole("option", { name: "Item #1" })).toHaveAttribute("lang", "de");
    });
});

describe("getNextFocusableItemId", () => {
    it("should move to the next item", () => {
        const items: IUiListboxItem<string>[] = [
            { type: "interactive", id: "item-1", stringTitle: "Item #1", data: "data-1" },
            { type: "interactive", id: "item-2", stringTitle: "Item #2", data: "data-2" },
        ];
        const expected = "item-2";

        const actual = getNextFocusableItemId({ items, focusedItemId: "item-1", direction: "down" });

        expect(actual).toEqual(expected);
    });

    it("should move to the previous item", () => {
        const items: IUiListboxItem<string>[] = [
            { type: "interactive", id: "item-1", stringTitle: "Item #1", data: "data-1" },
            { type: "interactive", id: "item-2", stringTitle: "Item #2", data: "data-2" },
        ];
        const expected = "item-1";

        const actual = getNextFocusableItemId({ items, focusedItemId: "item-2", direction: "up" });

        expect(actual).toEqual(expected);
    });

    it("should stay at the last item", () => {
        const items: IUiListboxItem<string>[] = [
            { type: "interactive", id: "item-1", stringTitle: "Item #1", data: "data-1" },
            { type: "interactive", id: "item-2", stringTitle: "Item #2", data: "data-2" },
        ];
        const expected = "item-2";

        const actual = getNextFocusableItemId({ items, focusedItemId: "item-2", direction: "down" });

        expect(actual).toEqual(expected);
    });

    it("should start at the first item when moving down without a focused item", () => {
        const items: IUiListboxItem<string>[] = [
            { type: "interactive", id: "item-1", stringTitle: "Item #1", data: "data-1" },
            { type: "interactive", id: "item-2", stringTitle: "Item #2", data: "data-2" },
        ];
        const expected = "item-1";

        const actual = getNextFocusableItemId({ items, focusedItemId: null, direction: "down" });

        expect(actual).toEqual(expected);
    });

    it("should start at the last item when moving up without a focused item", () => {
        const items: IUiListboxItem<string>[] = [
            { type: "interactive", id: "item-1", stringTitle: "Item #1", data: "data-1" },
            { type: "interactive", id: "item-2", stringTitle: "Item #2", data: "data-2" },
        ];
        const expected = "item-2";

        const actual = getNextFocusableItemId({ items, focusedItemId: null, direction: "up" });

        expect(actual).toEqual(expected);
    });

    it("should skip separators and disabled items", () => {
        const items: IUiListboxItem<string>[] = [
            { type: "interactive", id: "item-1", stringTitle: "Item #1", data: "data-1" },
            { type: "separator" },
            { type: "interactive", id: "item-2", stringTitle: "Item #2", isDisabled: true, data: "data-2" },
            { type: "interactive", id: "item-3", stringTitle: "Item #3", data: "data-3" },
        ];
        const expected = "item-3";

        const actual = getNextFocusableItemId({ items, focusedItemId: "item-1", direction: "down" });

        expect(actual).toEqual(expected);
    });

    it("should return null when no item can be focused", () => {
        const items: IUiListboxItem<string>[] = [];
        const expected = null;

        const actual = getNextFocusableItemId({ items, focusedItemId: null, direction: "down" });

        expect(actual).toEqual(expected);
    });
});

describe("UiListbox active option on open", () => {
    const items: IUiListboxItem<string>[] = [
        { type: "interactive", id: "item-1", stringTitle: "Item #1", data: "data-1" },
        { type: "interactive", id: "item-2", stringTitle: "Item #2", data: "data-2" },
        { type: "interactive", id: "item-3", stringTitle: "Item #3", data: "data-3" },
    ];
    const nextFrame = () => act(() => vi.advanceTimersToNextFrame());

    beforeEach(() => {
        vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame"] });
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    it("is visible at once and has no active option before it has focus", () => {
        render(<UiListbox {...requiredProps} items={items} selectedItemId="item-2" />);
        nextFrame();

        const listbox = screen.getByRole("listbox");
        expect(listbox).toBeVisible();
        expect(listbox).not.toHaveAttribute("aria-activedescendant");
    });

    it("sets the selected option as active a frame after the first focus", () => {
        render(<UiListbox {...requiredProps} items={items} selectedItemId="item-2" />);
        const listbox = screen.getByRole("listbox");

        act(() => listbox.focus());
        expect(listbox).not.toHaveAttribute("aria-activedescendant");

        nextFrame();
        expect(listbox).toHaveAttribute(
            "aria-activedescendant",
            screen.getByRole("option", { name: "Item #2" }).id,
        );
    });

    it("moves the active option at once after that", () => {
        render(<UiListbox {...requiredProps} items={items} selectedItemId="item-2" />);
        const listbox = screen.getByRole("listbox");
        act(() => listbox.focus());
        nextFrame();

        fireEvent.keyDown(listbox, { code: "ArrowDown" });

        expect(listbox).toHaveAttribute(
            "aria-activedescendant",
            screen.getByRole("option", { name: "Item #3" }).id,
        );
    });

    it("keeps the active option when the focus leaves and comes back", () => {
        render(<UiListbox {...requiredProps} items={items} selectedItemId="item-2" />);
        const listbox = screen.getByRole("listbox");
        act(() => listbox.focus());
        nextFrame();

        act(() => listbox.blur());
        act(() => listbox.focus());

        expect(listbox).toHaveAttribute(
            "aria-activedescendant",
            screen.getByRole("option", { name: "Item #2" }).id,
        );
    });

    it("leaves no frame behind when it unmounts before the frame", () => {
        const { unmount } = render(<UiListbox {...requiredProps} items={items} selectedItemId="item-2" />);
        act(() => screen.getByRole("listbox").focus());

        unmount();

        expect(vi.getTimerCount()).toBe(0);
    });

    it("never sets an active option with virtual focus", () => {
        render(<UiListbox {...requiredProps} items={items} focusedItemId="item-2" />);
        const listbox = screen.getByRole("listbox");

        fireEvent.focusIn(listbox);
        expect(vi.getTimerCount()).toBe(0);

        nextFrame();
        expect(listbox).not.toHaveAttribute("aria-activedescendant");
    });
});

describe("UiListbox scrolling to the focused option", () => {
    const OPTION_HEIGHT = 40;
    const LIST_HEIGHT = 100;
    const items: IUiListboxItem<string>[] = Array.from({ length: 10 }, (_, index) => ({
        type: "interactive",
        id: `item-${index}`,
        stringTitle: `Item #${index}`,
        data: `data-${index}`,
    }));
    const nextFrame = () => act(() => vi.advanceTimersToNextFrame());

    // happy-dom has no layout: the list is LIST_HEIGHT tall, and each option is OPTION_HEIGHT tall,
    // stacked in item order and moved up by the list's scrollTop
    function stubListLayout() {
        const spy = vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (
            this: Element,
        ) {
            const list = document.querySelector<HTMLElement>("[data-testid='list']");
            if (!list) {
                return new DOMRect();
            }
            if (this === list) {
                return DOMRect.fromRect({ x: 0, y: 0, width: 200, height: LIST_HEIGHT });
            }
            const index = Array.from(list.querySelectorAll("[role=option]")).indexOf(this);
            if (index < 0) {
                return new DOMRect();
            }
            const top = index * OPTION_HEIGHT - list.scrollTop;
            return DOMRect.fromRect({ x: 0, y: top, width: 200, height: OPTION_HEIGHT });
        });
        onTestFinished(() => spy.mockRestore());
    }

    function spyOnNativeScroll() {
        const spy = vi.spyOn(HTMLElement.prototype, "scrollIntoView");
        onTestFinished(() => spy.mockRestore());
        return spy;
    }

    beforeEach(() => {
        vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame"] });
        stubListLayout();
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    it("scrolls only the list to the selected option when it mounts", () => {
        const nativeScroll = spyOnNativeScroll();

        render(<UiListbox {...requiredProps} items={items} selectedItemId="item-9" dataTestId="list" />);

        expect(screen.getByTestId("list").scrollTop).toBe(10 * OPTION_HEIGHT - LIST_HEIGHT);
        expect(nativeScroll).not.toHaveBeenCalled();
    });

    it("scrolls only the list to the focused option when the options are replaced", () => {
        const otherItems = items.map((item) => ({ ...item, id: `other-${item.id}` }));
        const { rerender } = render(
            <UiListbox {...requiredProps} items={items} selectedItemId="item-9" dataTestId="list" />,
        );
        const list = screen.getByTestId("list");
        list.scrollTop = 0;
        const nativeScroll = spyOnNativeScroll();

        rerender(
            <IntlWrapper>
                <UiListbox {...requiredProps} items={otherItems} dataTestId="list" />
            </IntlWrapper>,
        );

        expect(list.scrollTop).toBe(10 * OPTION_HEIGHT - LIST_HEIGHT);
        expect(nativeScroll).not.toHaveBeenCalled();
    });

    it("keeps the list scrolled where it is when the same options come in a new array", () => {
        const { rerender } = render(
            <UiListbox {...requiredProps} items={items} selectedItemId="item-9" dataTestId="list" />,
        );
        const list = screen.getByTestId("list");
        list.scrollTop = 0;
        const nativeScroll = spyOnNativeScroll();

        rerender(
            <IntlWrapper>
                <UiListbox {...requiredProps} items={[...items]} selectedItemId="item-9" dataTestId="list" />
            </IntlWrapper>,
        );

        expect(list.scrollTop).toBe(0);
        expect(nativeScroll).not.toHaveBeenCalled();
    });

    it("keeps the list scrolled where it is when an option is pressed", () => {
        render(<UiListbox {...requiredProps} items={items} dataTestId="list" />);
        const list = screen.getByTestId("list");
        list.scrollTop = 200;
        const nativeScroll = spyOnNativeScroll();
        const option = screen.getByRole("option", { name: "Item #6" });

        fireEvent.mouseDown(option);
        act(() => screen.getByRole("listbox").focus());
        nextFrame();
        fireEvent.mouseUp(option);
        fireEvent.click(option);

        expect(list.scrollTop).toBe(200);
        expect(nativeScroll).not.toHaveBeenCalled();
    });

    it("scrolls to the option the arrow keys move to", () => {
        render(<UiListbox {...requiredProps} items={items} dataTestId="list" />);
        const listbox = screen.getByRole("listbox");
        act(() => listbox.focus());
        nextFrame();
        const nativeScroll = spyOnNativeScroll();

        fireEvent.keyDown(listbox, { code: "ArrowDown" });

        expect(nativeScroll).toHaveBeenCalledTimes(1);
        expect(nativeScroll).toHaveBeenCalledWith({ block: "nearest" });
        expect(nativeScroll.mock.contexts[0]).toBe(screen.getByRole("option", { name: "Item #1" }));
    });

    it("leaves the scroll to the outside highlight with virtual focus", () => {
        render(
            <UiListbox
                {...requiredProps}
                items={items}
                selectedItemId="item-9"
                focusedItemId="item-0"
                dataTestId="list"
            />,
        );

        expect(screen.getByTestId("list").scrollTop).toBe(0);
    });

    it("scrolls nowhere when the options shrink past the focused one", () => {
        const { rerender } = render(
            <UiListbox {...requiredProps} items={items} selectedItemId="item-9" dataTestId="list" />,
        );
        const list = screen.getByTestId("list");
        list.scrollTop = 10;
        const nativeScroll = spyOnNativeScroll();

        rerender(
            <IntlWrapper>
                <UiListbox {...requiredProps} items={items.slice(0, 3)} dataTestId="list" />
            </IntlWrapper>,
        );

        expect(list.scrollTop).toBe(10);
        expect(nativeScroll).not.toHaveBeenCalled();
    });

    it("scrolls nowhere when no option can take focus", () => {
        const disabledItems = items.slice(0, 3).map((item) => ({ ...item, isDisabled: true }));
        const nativeScroll = spyOnNativeScroll();

        render(<UiListbox {...requiredProps} items={disabledItems} dataTestId="list" />);
        const listbox = screen.getByRole("listbox");
        act(() => listbox.focus());
        nextFrame();
        fireEvent.keyDown(listbox, { code: "ArrowDown" });

        expect(screen.getByTestId("list").scrollTop).toBe(0);
        expect(nativeScroll).not.toHaveBeenCalled();
    });
});
