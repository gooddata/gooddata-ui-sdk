// (C) 2026 GoodData Corporation

import { useState } from "react";

import { screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { render } from "../../../test/render.js";

import { UiTabs } from "./UiTabs.js";

const requiredProps = {
    tabs: [{ id: "1", label: "Tab 1" }],
    selectedTabId: "1",
    onTabSelect: () => {},
};

describe("UiTabs", () => {
    it("should support double-clicking on tabs", async () => {
        const onTabDoubleClick = vi.fn(() => {});
        const { user } = render(
            <UiTabs
                {...requiredProps}
                tabs={[
                    { id: "100", label: "Tab 1" },
                    { id: "200", label: "Tab 2" },
                ]}
                selectedTabId="100"
                onTabDoubleClick={onTabDoubleClick}
            />,
        );

        await user.dblClick(screen.getByRole("tab", { name: "Tab 2" }));

        expect(onTabDoubleClick).toHaveBeenCalledTimes(1);
        expect(onTabDoubleClick).toHaveBeenCalledWith({ id: "200", label: "Tab 2" });
    });

    it("should expose each tab's position and the total number of tabs", () => {
        const { rerender } = render(
            <UiTabs
                {...requiredProps}
                tabs={[
                    { id: "1", label: "Tab 1" },
                    { id: "2", label: "Tab 2" },
                ]}
            />,
        );

        expect(screen.getByRole("tab", { name: "Tab 1" })).toHaveAttribute("aria-posinset", "1");
        expect(screen.getByRole("tab", { name: "Tab 1" })).toHaveAttribute("aria-setsize", "2");
        expect(screen.getByRole("tab", { name: "Tab 2" })).toHaveAttribute("aria-posinset", "2");
        expect(screen.getByRole("tab", { name: "Tab 2" })).toHaveAttribute("aria-setsize", "2");

        rerender(
            <UiTabs
                {...requiredProps}
                tabs={[
                    { id: "1", label: "Tab 1" },
                    { id: "2", label: "Tab 2" },
                    { id: "3", label: "Tab 3" },
                ]}
            />,
        );

        expect(screen.getByRole("tab", { name: "Tab 1" })).toHaveAttribute("aria-setsize", "3");
        expect(screen.getByRole("tab", { name: "Tab 3" })).toHaveAttribute("aria-posinset", "3");
        expect(screen.getByRole("tab", { name: "Tab 3" })).toHaveAttribute("aria-setsize", "3");
    });

    it("should not render the tab actions trigger when actions contain only a separator", () => {
        render(
            <UiTabs
                {...requiredProps}
                tabs={[{ id: "1", label: "Tab 1", actions: [{ type: "separator" }] }]}
            />,
        );

        expect(screen.queryByTestId("s-tab-actions")).not.toBeInTheDocument();
    });

    it("should render the tab actions trigger when an interactive action survives among separators", () => {
        render(
            <UiTabs
                {...requiredProps}
                tabs={[
                    {
                        id: "1",
                        label: "Tab 1",
                        actions: [
                            { id: "actionOne", label: "Action one" },
                            { type: "separator" },
                            { id: "actionTwo", label: "Action two" },
                        ],
                    },
                ]}
            />,
        );

        expect(screen.getByTestId("s-tab-actions")).toBeInTheDocument();
    });

    it("should have working focus when the selected tab id doesn't match any tab", async () => {
        const { user } = render(
            <>
                <UiTabs
                    {...requiredProps}
                    tabs={[
                        { id: "1", label: "Tab 1" },
                        { id: "2", label: "Tab 2" },
                    ]}
                    selectedTabId="missing"
                />
                <button>After</button>
            </>,
        );

        await user.tab();

        expect(screen.getByRole("tab", { name: "Tab 1" })).toHaveFocus();
    });

    it("should focus the selected tab when focus returns to the tab list after arrowing to another tab", async () => {
        const { user } = render(
            <>
                <UiTabs
                    {...requiredProps}
                    tabs={[
                        { id: "1", label: "Tab 1" },
                        { id: "2", label: "Tab 2" },
                        { id: "3", label: "Tab 3" },
                    ]}
                    selectedTabId="2"
                />
                <button>After</button>
            </>,
        );

        await user.tab();
        await user.keyboard("{ArrowRight}");
        await user.tab(); // Focuses outside of tabs
        await user.tab({ shift: true });

        expect(screen.getByRole("tab", { name: "Tab 2" })).toHaveFocus();
    });

    it("should return focus to the actions button of a non-selected tab when its menu is closed with Escape", async () => {
        const { user } = render(
            <UiTabs
                {...requiredProps}
                tabs={[
                    { id: "1", label: "Tab 1" },
                    { id: "2", label: "Tab 2", actions: [{ id: "rename", label: "Rename" }] },
                ]}
                selectedTabId="1"
            />,
        );

        await user.tab();
        await user.keyboard("{ArrowRight}");
        await user.tab(); // Focuses the actions button of Tab 2
        await user.keyboard("{Enter}");
        await user.keyboard("{Escape}");

        expect(screen.getByRole("button", { name: "Actions for the current tab" })).toHaveFocus();
    });

    it("should focus the actions button of the selected tab when focus returns to the tab list after arrowing to another tab", async () => {
        const { user } = render(
            <>
                <UiTabs
                    {...requiredProps}
                    tabs={[
                        { id: "1", label: "Tab 1", actions: [{ id: "rename", label: "Rename" }] },
                        { id: "2", label: "Tab 2" },
                    ]}
                    selectedTabId="1"
                />
                <button>After</button>
            </>,
        );

        await user.tab();
        await user.keyboard("{ArrowRight}");
        await user.tab(); // Focuses outside of tabs
        await user.tab({ shift: true });

        expect(screen.getByRole("button", { name: "Actions for the current tab" })).toHaveFocus();
    });

    it("should keep focus on the selected tab when a tab is added before it", async () => {
        function TabsWithAddButton() {
            const [tabs, setTabs] = useState([{ id: "2", label: "Tab 2" }]);
            return (
                <>
                    <UiTabs {...requiredProps} tabs={tabs} selectedTabId="2" />
                    <button
                        onMouseDown={(event) => event.preventDefault()} // Keeps focus in the tab list
                        onClick={() => setTabs([{ id: "1", label: "Tab 1" }, ...tabs])}
                    >
                        Add tab
                    </button>
                </>
            );
        }
        const { user } = render(<TabsWithAddButton />);

        await user.tab();
        await user.click(screen.getByRole("button", { name: "Add tab" }));

        expect(screen.getByRole("tab", { name: "Tab 2" })).toHaveFocus();
    });

    describe("all-tabs dropdown", () => {
        const originalScrollWidth = Object.getOwnPropertyDescriptor(Element.prototype, "scrollWidth");
        const originalClientWidth = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "clientWidth");

        beforeEach(() => {
            // Forces the container's overflow check (scrollWidth > clientWidth) to report an overflow in happy-dom.
            Object.defineProperty(Element.prototype, "scrollWidth", { configurable: true, get: () => 200 });
            Object.defineProperty(HTMLElement.prototype, "clientWidth", {
                configurable: true,
                get: () => 100,
            });
        });

        afterEach(() => {
            if (originalScrollWidth) {
                Object.defineProperty(Element.prototype, "scrollWidth", originalScrollWidth);
            } else {
                Reflect.deleteProperty(Element.prototype, "scrollWidth");
            }
            if (originalClientWidth) {
                Object.defineProperty(HTMLElement.prototype, "clientWidth", originalClientWidth);
            } else {
                Reflect.deleteProperty(HTMLElement.prototype, "clientWidth");
            }
        });

        it("should render an actions gridcell only for tabs with interactive actions", async () => {
            const { user } = render(
                <UiTabs
                    {...requiredProps}
                    tabs={[
                        { id: "1", label: "Tab 1", actions: [{ type: "separator" }] },
                        {
                            id: "2",
                            label: "Tab 2",
                            actions: [{ id: "actionOne", label: "Action one" }],
                        },
                    ]}
                />,
            );

            await user.click(await screen.findByRole("button", { name: "Show all tabs" }));

            const rows = screen.getAllByRole("row");
            expect(within(rows[0]).queryAllByRole("gridcell")).toHaveLength(1);
            expect(within(rows[1]).queryAllByRole("gridcell")).toHaveLength(2);
        });

        it("should announce the tab list as the grid the trigger opens", async () => {
            const { user } = render(<UiTabs {...requiredProps} tabs={[{ id: "1", label: "Tab 1" }]} />);

            const trigger = await screen.findByRole("button", { name: "Show all tabs" });
            await user.click(trigger);

            const grid = screen.getByRole("grid");
            expect(trigger).toHaveAttribute("aria-haspopup", "grid");
            expect(trigger).toHaveAttribute("aria-controls", grid.id);
            expect(grid).toHaveAttribute("aria-labelledby", trigger.parentElement!.id);
            expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
        });
    });
});
