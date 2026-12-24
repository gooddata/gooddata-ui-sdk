// (C) 2026 GoodData Corporation

import { type ReactNode } from "react";

import { fireEvent, render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createPortal } from "react-dom";
import { describe, expect, it, vi } from "vitest";

import { SELECT_ITEM_ACTION } from "../hooks/useListWithActionsKeyboardNavigation.js";
import { ScopedIdStore, useScopedIdStoreValue } from "../hooks/useScopedId.js";

import { type IUiPagedVirtualListProps, UiPagedVirtualList } from "./UiPagedVirtualList.js";

const items = ["Item 1", "Item 2", "Item 3"];

const manyItems = Array.from({ length: 50 }, (_, index) => `Row ${index}`);

const identity = (item: string) => item;

function Listbox({
    listboxProps,
    listItems = items,
    getIsItemDisabled,
}: {
    listboxProps?: IUiPagedVirtualListProps<string>["listboxProps"];
    listItems?: string[];
    getIsItemDisabled?: (item: string) => boolean;
}) {
    const scopedIdStoreValue = useScopedIdStoreValue(identity);

    return (
        <ScopedIdStore value={scopedIdStoreValue}>
            <UiPagedVirtualList<string>
                maxHeight={100}
                items={listItems}
                itemHeight={20}
                itemsGap={0}
                itemPadding={0}
                skeletonItemsCount={0}
                representAs="listbox"
                listboxProps={{ "aria-label": "Items", ...listboxProps }}
                getIsItemDisabled={getIsItemDisabled}
            >
                {(item) => <div>{item}</div>}
            </UiPagedVirtualList>
        </ScopedIdStore>
    );
}

describe("UiPagedVirtualList", () => {
    it.each(["list", "listbox", "grid"] as const)(
        "does not suppress native scroll-container focus for a standalone %s",
        (representAs) => {
            render(
                <UiPagedVirtualList
                    maxHeight={100}
                    items={manyItems}
                    itemHeight={20}
                    itemsGap={0}
                    itemPadding={0}
                    skeletonItemsCount={0}
                    representAs={representAs}
                >
                    {(item) => <span>{item}</span>}
                </UiPagedVirtualList>,
            );
            const list = screen.getByRole(representAs);
            expect(screen.queryByRole("rowgroup")).toBeNull();
            expect(list.parentElement).not.toHaveAttribute("tabindex");
            expect(list.getAttribute("tabindex")).toBe(representAs === "list" ? null : "0");
        },
    );

    it("renders a list with list items when representAs is not set", () => {
        render(
            <UiPagedVirtualList
                maxHeight={100}
                items={items}
                itemHeight={20}
                itemsGap={0}
                itemPadding={0}
                skeletonItemsCount={0}
                listboxProps={{ "aria-label": "Items" }}
            >
                {(item) => <span>{item}</span>}
            </UiPagedVirtualList>,
        );

        expect(screen.getByRole("list", { name: "Items" })).toHaveAttribute("tabindex", "0");
        expect(screen.getAllByRole("listitem")).toHaveLength(items.length);
        expect(screen.queryByRole("rowgroup")).toBeNull();
    });

    it("exposes item position and set size on default list items", () => {
        render(
            <UiPagedVirtualList
                maxHeight={100}
                items={items}
                itemHeight={20}
                itemsGap={0}
                itemPadding={0}
                skeletonItemsCount={0}
                listboxProps={{ "aria-label": "Items" }}
            >
                {(item) => <span>{item}</span>}
            </UiPagedVirtualList>,
        );

        screen.getAllByRole("listitem").forEach((el, index) => {
            expect(el).toHaveAttribute("aria-posinset", String(index + 1));
            expect(el).toHaveAttribute("aria-setsize", String(items.length));
        });
    });

    it("keeps the rows of a loading page out of a listbox, counting only the options", () => {
        const { container } = render(
            <UiPagedVirtualList<string>
                maxHeight={200}
                items={items}
                itemHeight={20}
                itemsGap={0}
                itemPadding={0}
                skeletonItemsCount={2}
                hasNextPage
                representAs="listbox"
                listboxProps={{ "aria-label": "Items" }}
            >
                {(item) => <span>{item}</span>}
            </UiPagedVirtualList>,
        );

        const options = within(screen.getByRole("listbox", { name: "Items" })).getAllByRole("option");
        expect(options.map((option) => option.textContent)).toEqual(items);
        options.forEach((option, index) => {
            expect(option).toHaveAttribute("aria-posinset", String(index + 1));
            expect(option).toHaveAttribute("aria-setsize", "-1");
        });
        const rows = container.querySelectorAll(".gd-ui-kit-paged-virtual-list__item");
        const placeholders = Array.from(rows).slice(items.length);
        expect(placeholders).toHaveLength(2);
        placeholders.forEach((placeholder) => {
            expect(placeholder).toHaveAttribute("aria-hidden", "true");
            expect(placeholder).not.toHaveAttribute("role");
            expect(placeholder).not.toHaveAttribute("aria-posinset");
        });
    });

    it("keeps a listbox's first-load rows out of the tree", () => {
        const { container } = render(
            <UiPagedVirtualList<string>
                maxHeight={200}
                items={[]}
                itemHeight={20}
                itemsGap={0}
                itemPadding={0}
                skeletonItemsCount={2}
                isLoading
                representAs="listbox"
                listboxProps={{ "aria-label": "Items" }}
            >
                {(item) => <span>{item}</span>}
            </UiPagedVirtualList>,
        );

        expect(within(screen.getByRole("listbox", { name: "Items" })).queryAllByRole("option")).toEqual([]);
        const rows = Array.from(container.querySelectorAll(".gd-ui-kit-paged-virtual-list__item"));
        expect(rows.length).toBeGreaterThan(0);
        rows.forEach((row) => {
            expect(row).toHaveAttribute("aria-hidden", "true");
            expect(row).not.toHaveAttribute("role");
        });
    });

    it("reports an unknown set size while more pages can be loaded", () => {
        render(
            <UiPagedVirtualList
                maxHeight={100}
                items={items}
                itemHeight={20}
                itemsGap={0}
                itemPadding={0}
                skeletonItemsCount={0}
                hasNextPage
                listboxProps={{ "aria-label": "Items" }}
            >
                {(item) => <span>{item}</span>}
            </UiPagedVirtualList>,
        );

        screen.getAllByRole("listitem").forEach((el) => {
            expect(el).toHaveAttribute("aria-setsize", "-1");
        });
    });

    it("renders item wrappers without a role when hasRolelessItems is set", () => {
        render(
            <UiPagedVirtualList
                maxHeight={100}
                items={items}
                itemHeight={20}
                itemsGap={0}
                itemPadding={0}
                skeletonItemsCount={0}
                hasRolelessItems
                listboxProps={{ "aria-label": "Items" }}
            >
                {(item) => <span role="listitem">{item}</span>}
            </UiPagedVirtualList>,
        );

        expect(screen.getByRole("list", { name: "Items" })).toBeInTheDocument();
        expect(screen.getAllByRole("listitem")).toHaveLength(items.length);
    });

    it("renders skeleton rows as list items when hasRolelessItems is set", () => {
        render(
            <UiPagedVirtualList<string>
                maxHeight={100}
                itemHeight={20}
                itemsGap={0}
                itemPadding={0}
                isLoading
                skeletonItemsCount={3}
                hasRolelessItems
                listboxProps={{ "aria-label": "Items" }}
            >
                {(item) => <span>{item}</span>}
            </UiPagedVirtualList>,
        );

        expect(within(screen.getByRole("list", { name: "Items" })).getAllByRole("listitem")).toHaveLength(3);
    });

    it("keeps keyboard navigation when representAs is not set", async () => {
        const onKeyDownSelect = vi.fn();
        render(
            <UiPagedVirtualList
                maxHeight={100}
                items={items}
                itemHeight={20}
                itemsGap={0}
                itemPadding={0}
                skeletonItemsCount={0}
                listboxProps={{ "aria-label": "Items" }}
                onKeyDownSelect={onKeyDownSelect}
            >
                {(item) => <span>{item}</span>}
            </UiPagedVirtualList>,
        );

        await userEvent.tab();
        expect(document.activeElement).toBe(screen.getByRole("list", { name: "Items" }));
        await userEvent.keyboard("{ArrowDown}{Enter}");
        expect(onKeyDownSelect).toHaveBeenCalledWith(items[1]);
    });

    it("marks the disabled options of a listbox", () => {
        render(<Listbox getIsItemDisabled={(item) => item === "Item 2"} />);

        expect(screen.getByRole("option", { name: "Item 2" })).toHaveAttribute("aria-disabled", "true");
        expect(screen.getByRole("option", { name: "Item 1" })).toHaveAttribute("aria-disabled", "false");
    });

    it("adds the list padding above the first item and below the last item", () => {
        render(
            <UiPagedVirtualList
                maxHeight={500}
                items={items}
                itemHeight={20}
                itemsGap={0}
                itemPadding={0}
                listPadding={10}
                skeletonItemsCount={0}
                representAs="list"
            >
                {(item) => <span>{item}</span>}
            </UiPagedVirtualList>,
        );
        const list = screen.getByRole("list");

        expect(list.parentElement).toHaveStyle({ height: "80px" });
        expect(list).toHaveStyle({ height: "80px" });
        expect(screen.getAllByRole("listitem")[0]).toHaveStyle({
            transform: "translateY(10px)",
        });
    });

    it("gives every list item its position in the whole list, not only in the rendered rows", () => {
        render(
            <UiPagedVirtualList
                maxHeight={100}
                items={manyItems}
                itemHeight={20}
                itemsGap={0}
                itemPadding={0}
                skeletonItemsCount={0}
                representAs="list"
            >
                {(item) => <span>{item}</span>}
            </UiPagedVirtualList>,
        );
        const listItems = screen.getAllByRole("listitem");

        expect(listItems.length).toBeLessThan(manyItems.length);
        listItems.forEach((listItem, index) => {
            expect(listItem).toHaveAttribute("aria-posinset", String(index + 1));
            expect(listItem).toHaveAttribute("aria-setsize", String(manyItems.length));
        });
    });

    it("points aria-activedescendant at the keyboard-active option and moves it with the arrows", () => {
        render(<Listbox />);

        const listbox = screen.getByRole("listbox");
        const optionIds = () => screen.getAllByRole("option").map((option) => option.id);

        expect(optionIds()[0]).toMatch(/-selectItem$/);
        expect(listbox).toHaveAttribute("aria-activedescendant", optionIds()[0]);

        fireEvent.keyDown(listbox, { code: "ArrowDown" });
        expect(listbox).toHaveAttribute("aria-activedescendant", optionIds()[1]);

        fireEvent.keyDown(listbox, { code: "ArrowUp" });
        expect(listbox).toHaveAttribute("aria-activedescendant", optionIds()[0]);
    });

    it("leaves aria-activedescendant out while the active row is outside the virtual window", () => {
        render(<Listbox listItems={manyItems} />);

        const listbox = screen.getByRole("listbox");

        fireEvent.keyDown(listbox, { code: "End" });

        expect(screen.queryByText(manyItems.at(-1)!)).not.toBeInTheDocument();
        expect(listbox).not.toHaveAttribute("aria-activedescendant");
    });

    it("lets a consumer that drives the active option itself set the attribute, or clear it", () => {
        const { unmount } = render(<Listbox listboxProps={{ "aria-activedescendant": "consumer-option" }} />);

        expect(screen.getByRole("listbox")).toHaveAttribute("aria-activedescendant", "consumer-option");
        unmount();

        render(<Listbox listboxProps={{ "aria-activedescendant": undefined }} />);

        expect(screen.getByRole("listbox")).not.toHaveAttribute("aria-activedescendant");
    });
});

it("keeps a parent-managed active row mounted outside the virtual window", () => {
    render(
        <div role="grid" tabIndex={0} aria-activedescendant="row-49">
            <UiPagedVirtualList
                maxHeight={100}
                items={manyItems}
                itemHeight={20}
                itemsGap={0}
                itemPadding={0}
                skeletonItemsCount={0}
                tabIndex={-1}
                focusedItem={manyItems[49]}
                representAs="grid"
                listboxProps={{
                    "aria-activedescendant": "row-49",
                    "aria-busy": false,
                }}
            >
                {(item, index) => (
                    <div role="row" id={`row-${index}`}>
                        {item}
                    </div>
                )}
            </UiPagedVirtualList>
        </div>,
    );
    const grid = screen.getByRole("grid");
    const rowgroup = screen.getByRole("rowgroup");
    const activeRow = document.getElementById(grid.getAttribute("aria-activedescendant") ?? "");
    expect(activeRow).toBe(screen.getByText("Row 49"));
    expect(grid.contains(activeRow)).toBe(true);
    expect([...grid.querySelectorAll("[tabindex]")].map((element) => element.getAttribute("role"))).toEqual([
        "rowgroup",
    ]);
    expect(rowgroup).toHaveAttribute("tabindex", "-1");
    expect(rowgroup).toHaveAttribute("aria-busy", "false");
    expect(rowgroup).not.toHaveAttribute("aria-activedescendant");
});

it("loads the next grid page when scrolling near the end, even with the last row already pinned", () => {
    const loadNextPage = vi.fn();

    render(
        <UiPagedVirtualList
            maxHeight={100}
            items={manyItems}
            focusedItem={manyItems.at(-1)}
            itemHeight={20}
            itemsGap={0}
            itemPadding={0}
            skeletonItemsCount={0}
            tabIndex={-1}
            representAs="grid"
            hasNextPage
            loadNextPage={loadNextPage}
        >
            {(item) => <div role="row">{item}</div>}
        </UiPagedVirtualList>,
    );

    expect(screen.getByText("Row 49")).toBeInTheDocument();
    expect(loadNextPage).not.toHaveBeenCalled();

    fireEvent.scroll(screen.getByRole("rowgroup"), {
        target: { scrollTop: 900 },
    });

    expect(loadNextPage).toHaveBeenCalledOnce();
});

describe("UiPagedVirtualList nested interactive controls", () => {
    function renderListWithButtons(onClick: (item: string) => void, onConfirm: () => void) {
        render(
            <UiPagedVirtualList<string>
                maxHeight={100}
                items={items}
                itemHeight={20}
                itemsGap={0}
                itemPadding={0}
                skeletonItemsCount={0}
                onKeyDownConfirm={onConfirm}
            >
                {(item) => (
                    <button type="button" onClick={() => onClick(item)}>
                        Actions {item}
                    </button>
                )}
            </UiPagedVirtualList>,
        );
    }

    it.each([
        ["Enter", "{Enter}"],
        ["Space", " "],
    ])("lets %s activate a button inside a row", async (_name, key) => {
        const onClick = vi.fn();
        const onConfirm = vi.fn();
        renderListWithButtons(onClick, onConfirm);

        const button = screen.getByRole("button", { name: "Actions Item 2" });
        button.focus();
        expect(document.activeElement).toBe(button);

        await userEvent.keyboard(key);

        expect(onClick).toHaveBeenCalledTimes(1);
        expect(onClick).toHaveBeenCalledWith("Item 2");
        expect(onConfirm).not.toHaveBeenCalled();
    });

    function renderList(
        renderItem: (item: string) => ReactNode,
        props: Partial<IUiPagedVirtualListProps<string>> = {},
    ) {
        render(
            <UiPagedVirtualList<string>
                maxHeight={100}
                items={items}
                itemHeight={20}
                itemsGap={0}
                itemPadding={0}
                skeletonItemsCount={0}
                {...props}
            >
                {renderItem}
            </UiPagedVirtualList>,
        );
    }

    it("lets Enter activate a button rendered in a portal from a row", async () => {
        const onClick = vi.fn();
        const onConfirm = vi.fn();
        renderList(
            (item) =>
                createPortal(<button onClick={() => onClick(item)}>Got it {item}</button>, document.body),
            {
                onKeyDownConfirm: onConfirm,
            },
        );

        const button = screen.getByRole("button", { name: "Got it Item 2" });
        button.focus();
        await userEvent.keyboard("{Enter}");

        expect(onClick).toHaveBeenCalledTimes(1);
        expect(onConfirm).not.toHaveBeenCalled();
    });

    it("lets Enter follow a link inside a row", async () => {
        const onClick = vi.fn();
        const onConfirm = vi.fn();
        renderList(
            (item) => (
                <a
                    href="#x"
                    onClick={(e) => {
                        e.preventDefault();
                        onClick(item);
                    }}
                >
                    Learn more {item}
                </a>
            ),
            { onKeyDownConfirm: onConfirm },
        );

        const link = screen.getByRole("link", { name: "Learn more Item 2" });
        link.focus();
        await userEvent.keyboard("{Enter}");

        expect(onClick).toHaveBeenCalledTimes(1);
        expect(onClick).toHaveBeenCalledWith("Item 2");
        expect(onConfirm).not.toHaveBeenCalled();
    });

    it("lets Space select the row from a focused link, which only reacts to Enter", async () => {
        const onSelect = vi.fn();
        renderList((item) => <a href="#x">Learn more {item}</a>, { onKeyDownSelect: onSelect });

        screen.getByRole("link", { name: "Learn more Item 2" }).focus();
        await userEvent.keyboard(" ");

        expect(onSelect).toHaveBeenCalledTimes(1);
    });

    it("lets Enter confirm the row from a focused checkbox, which only reacts to Space", async () => {
        const onConfirm = vi.fn();
        renderList((item) => <input type="checkbox" aria-label={`Check ${item}`} />, {
            onKeyDownConfirm: onConfirm,
        });

        screen.getByRole("checkbox", { name: "Check Item 2" }).focus();
        await userEvent.keyboard("{Enter}");

        expect(onConfirm).toHaveBeenCalledTimes(1);
    });

    it("still confirms and selects when the list itself has focus", async () => {
        const onConfirm = vi.fn();
        const onSelect = vi.fn();
        renderList((item) => <div>{item}</div>, { onKeyDownConfirm: onConfirm, onKeyDownSelect: onSelect });

        const list = document.querySelector<HTMLElement>("[tabindex='0']")!;
        list.focus();
        expect(document.activeElement).toBe(list);

        await userEvent.keyboard("{Enter}");
        expect(onConfirm).toHaveBeenCalledTimes(1);
        expect(onConfirm).toHaveBeenCalledWith("Item 1");

        await userEvent.keyboard(" ");
        expect(onSelect).toHaveBeenCalledTimes(1);
    });

    it.each([
        ["Escape", "{Escape}"],
        ["Enter", "{Enter}"],
        ["Space", " "],
    ])("keeps focus on a nested link when %s is pressed", async (_name, key) => {
        const closeDropdown = vi.fn();
        // An unprevented link click moves window.location for the test files that run after this one.
        renderList(
            (item) => (
                <a href="#x" onClick={(e) => e.preventDefault()}>
                    Learn more {item}
                </a>
            ),
            { closeDropdown },
        );

        const link = screen.getByRole("link", { name: "Learn more Item 2" });
        link.focus();
        await userEvent.keyboard(key);

        expect(document.activeElement).toBe(link);
    });

    it("lets a nested text input keep the arrows, Home and End", () => {
        renderList((item) => <input type="text" aria-label={`Name ${item}`} defaultValue={item} />);

        const input = screen.getByRole("textbox", { name: "Name Item 2" });
        input.focus();
        for (const code of ["ArrowDown", "ArrowUp", "Home", "End"]) {
            const isNotPrevented = fireEvent.keyDown(input, { key: code, code });

            expect(isNotPrevented).toBe(true);
            expect(document.activeElement).toBe(input);
        }
    });

    it("keeps arrow navigation when focus is on a nested button", async () => {
        function ListboxWithButtons() {
            const scopedIdStoreValue = useScopedIdStoreValue(identity);
            return (
                <ScopedIdStore value={scopedIdStoreValue}>
                    <UiPagedVirtualList<string>
                        maxHeight={100}
                        items={items}
                        itemHeight={20}
                        itemsGap={0}
                        itemPadding={0}
                        skeletonItemsCount={0}
                        representAs="listbox"
                        listboxProps={{ "aria-label": "Items" }}
                    >
                        {(item) => (
                            <button type="button" onClick={vi.fn()}>
                                Actions {item}
                            </button>
                        )}
                    </UiPagedVirtualList>
                </ScopedIdStore>
            );
        }
        render(<ListboxWithButtons />);

        const listbox = screen.getByRole("listbox");
        const optionIds = () => screen.getAllByRole("option").map((option) => option.id);
        expect(listbox).toHaveAttribute("aria-activedescendant", optionIds()[0]);

        screen.getByRole("button", { name: "Actions Item 1" }).focus();
        await userEvent.keyboard("{ArrowDown}");

        expect(listbox).toHaveAttribute("aria-activedescendant", optionIds()[1]);
        expect(document.activeElement).toBe(listbox);
    });

    it("keeps list handling for a tabIndex -1 checkbox and a plain focused wrapper in a row", async () => {
        const onConfirm = vi.fn();
        const onSelect = vi.fn();
        render(
            <UiPagedVirtualList<string>
                maxHeight={100}
                items={items}
                itemHeight={20}
                itemsGap={0}
                itemPadding={0}
                skeletonItemsCount={0}
                onKeyDownConfirm={onConfirm}
                onKeyDownSelect={onSelect}
            >
                {(item) => (
                    <div tabIndex={-1} data-testid={`wrapper-${item}`}>
                        <input type="checkbox" tabIndex={-1} aria-label={`Check ${item}`} />
                    </div>
                )}
            </UiPagedVirtualList>,
        );

        screen.getByLabelText(`Check ${items[0]}`).focus();
        await userEvent.keyboard("{Enter}");
        expect(onConfirm).toHaveBeenCalledTimes(1);

        screen.getByTestId(`wrapper-${items[0]}`).focus();
        await userEvent.keyboard("{Enter}");
        expect(onConfirm).toHaveBeenCalledTimes(2);
        await userEvent.keyboard(" ");
        expect(onSelect).toHaveBeenCalledTimes(1);
    });

    it("still confirms and selects when the focused option row itself is the target", async () => {
        const onConfirm = vi.fn();
        const onSelect = vi.fn();
        function Listbox() {
            const scopedIdStoreValue = useScopedIdStoreValue(identity);
            return (
                <ScopedIdStore value={scopedIdStoreValue}>
                    <UiPagedVirtualList<string>
                        maxHeight={100}
                        items={items}
                        itemHeight={20}
                        itemsGap={0}
                        itemPadding={0}
                        skeletonItemsCount={0}
                        representAs="listbox"
                        listboxProps={{ "aria-label": "Items" }}
                        focusedItem={items[0]}
                        focusedAction={SELECT_ITEM_ACTION}
                        onKeyDownConfirm={onConfirm}
                        onKeyDownSelect={onSelect}
                    >
                        {(item) => <span>{item}</span>}
                    </UiPagedVirtualList>
                </ScopedIdStore>
            );
        }
        render(<Listbox />);

        const option = screen.getAllByRole("option")[0];
        option.focus();
        expect(document.activeElement).toBe(option);

        await userEvent.keyboard("{Enter}");
        expect(onConfirm).toHaveBeenCalledTimes(1);

        await userEvent.keyboard(" ");
        expect(onSelect).toHaveBeenCalledTimes(1);
    });
});
