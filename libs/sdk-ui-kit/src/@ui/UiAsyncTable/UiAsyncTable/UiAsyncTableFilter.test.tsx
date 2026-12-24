// (C) 2026 GoodData Corporation

import { fireEvent, render, screen, within } from "@testing-library/react";
import { IntlProvider } from "react-intl";
import { describe, expect, it, vi } from "vitest";

import { DEFAULT_LANGUAGE, DEFAULT_MESSAGES } from "@gooddata/sdk-ui";

import { type IUiAsyncTableFilterProps } from "../types.js";

import { UiAsyncTableFilter } from "./UiAsyncTableFilter.js";

const SALES = { value: "sales", label: "Sales" };
const MARKETING = { value: "marketing", label: "Marketing" };

function renderFilter(props: Partial<IUiAsyncTableFilterProps> = {}) {
    const onItemsSelect = vi.fn();
    render(
        <IntlProvider locale={DEFAULT_LANGUAGE} messages={DEFAULT_MESSAGES[DEFAULT_LANGUAGE]}>
            <UiAsyncTableFilter
                label="Workspace"
                options={[SALES, MARKETING]}
                selected={[SALES]}
                onItemsSelect={onItemsSelect}
                {...props}
            />
        </IntlProvider>,
    );
    return { onItemsSelect };
}

describe("UiAsyncTableFilter", () => {
    it("shows the filter as a chip by default", () => {
        renderFilter();

        const trigger = screen.getByRole("button", { name: "Workspace: Sales" });
        expect(trigger.closest(".gd-ui-kit-chip")).not.toBeNull();
        expect(trigger).not.toHaveClass("gd-ui-kit-button");
    });

    it("names the chip's reset button after the filter", () => {
        const onChipReset = vi.fn();
        renderFilter({ onChipReset });

        fireEvent.click(screen.getByRole("button", { name: "Reset Workspace filter" }));

        expect(onChipReset).toHaveBeenCalledTimes(1);
    });

    it("shows the filter as a small secondary button with an arrow when it has button props", () => {
        renderFilter({ buttonProps: {} });

        const button = screen.getByRole("button", { name: "Workspace: Sales" });
        expect(button).toHaveClass("gd-ui-kit-button--size-small", "gd-ui-kit-button--variant-secondary");
        expect(button).toHaveAttribute("type", "button");
        expect(button.querySelectorAll(".gd-ui-kit-icon")).toHaveLength(1);
        expect(button.closest(".gd-ui-kit-chip")).toBeNull();
    });

    it("passes the button props to the button", () => {
        renderFilter({
            buttonProps: {
                size: "medium",
                variant: "tertiary",
                badgeAfter: 2,
                dataTestId: "workspace-filter",
            },
        });

        const button = screen.getByTestId("workspace-filter");
        expect(button).toHaveClass("gd-ui-kit-button--size-medium", "gd-ui-kit-button--variant-tertiary");
        expect(screen.getByTestId("workspace-filter-badge")).toHaveTextContent("(2)");
    });

    it("opens the list from the button and selects the clicked value", async () => {
        const { onItemsSelect } = renderFilter({ buttonProps: {} });

        const button = screen.getByRole("button", { name: "Workspace: Sales" });
        expect(button).toHaveAttribute("aria-expanded", "false");
        expect(button).not.toHaveAttribute("aria-controls");

        fireEvent.click(button);

        const dialog = await screen.findByRole("dialog");
        expect(button).toHaveAttribute("aria-expanded", "true");
        expect(button).toHaveAttribute("aria-controls", dialog.id);
        expect(button).toHaveAttribute("aria-haspopup", "dialog");

        fireEvent.click(screen.getByText("Marketing"));

        expect(onItemsSelect).toHaveBeenCalledWith([MARKETING]);
    });

    it("offers no All option in a single-select filter by default", async () => {
        renderFilter();

        fireEvent.click(screen.getByRole("button", { name: "Workspace: Sales" }));

        const dialog = await screen.findByRole("dialog");
        expect(
            within(dialog)
                .getAllByRole("option")
                .map((item) => item.textContent),
        ).toEqual(["Sales", "Marketing"]);
    });

    it("reads All and marks the All option when a single-select filter with it selects nothing", async () => {
        renderFilter({ hasAllOption: true, selected: [] });

        fireEvent.click(screen.getByRole("button", { name: "Workspace: All" }));

        const dialog = await screen.findByRole("dialog");
        const items = within(dialog).getAllByRole("option");
        expect(items.map((item) => item.textContent)).toEqual(["All", "Sales", "Marketing"]);
        expect(items[0].querySelector(".gd-ui-kit-async-table__dropdown-item--selected")).not.toBeNull();
        expect(dialog.querySelectorAll(".gd-content-divider")).toHaveLength(1);
    });

    it("selects nothing when the All option is picked", async () => {
        const { onItemsSelect } = renderFilter({ hasAllOption: true });

        fireEvent.click(screen.getByRole("button", { name: "Workspace: Sales" }));
        fireEvent.click(within(await screen.findByRole("dialog")).getByText("All"));

        expect(onItemsSelect).toHaveBeenCalledWith([]);
    });

    it("keeps the All option when no other option is offered, so the picked value can be cleared", async () => {
        const { onItemsSelect } = renderFilter({ hasAllOption: true, options: [] });

        fireEvent.click(screen.getByRole("button", { name: "Workspace: Sales" }));

        const dialog = await screen.findByRole("dialog");
        expect(
            within(dialog)
                .getAllByRole("option")
                .map((item) => item.textContent),
        ).toEqual(["All"]);

        fireEvent.click(within(dialog).getByText("All"));

        expect(onItemsSelect).toHaveBeenCalledWith([]);
    });

    it("picks the highlighted option on Enter in a single-select filter", async () => {
        const { onItemsSelect } = renderFilter();

        fireEvent.click(screen.getByRole("button", { name: "Workspace: Sales" }));

        const list = within(await screen.findByRole("dialog")).getByRole("listbox", { name: "Workspace" });
        fireEvent.keyDown(list, { code: "ArrowDown", key: "ArrowDown" });
        fireEvent.keyDown(list, { code: "Enter", key: "Enter" });

        expect(onItemsSelect).toHaveBeenCalledWith([MARKETING]);
    });

    it("keeps the caller's accessibility config but not where it would misdescribe the list", () => {
        renderFilter({
            buttonProps: {
                accessibilityConfig: {
                    ariaLabel: "Filter by workspace",
                    ariaDescribedBy: "workspace-hint",
                    ariaExpanded: true,
                    ariaHaspopup: "menu",
                },
            },
        });

        const button = screen.getByRole("button", { name: "Filter by workspace" });
        expect(button).toHaveAttribute("aria-describedby", "workspace-hint");
        expect(button).toHaveAttribute("aria-expanded", "false");
        expect(button).toHaveAttribute("aria-haspopup", "dialog");
    });

    describe("accessibility semantics of the dropdown", () => {
        async function openMulti() {
            const { onItemsSelect } = renderFilter({ isMultiSelect: true, selected: [SALES] });
            fireEvent.click(screen.getByRole("button", { name: /Workspace/ }));
            const dialog = await screen.findByRole("dialog");
            return { dialog, onItemsSelect };
        }

        it("exposes a named multiselectable listbox of options with their selected state", async () => {
            const { dialog } = await openMulti();

            const listbox = within(dialog).getByRole("listbox", { name: "Workspace" });
            expect(listbox).toHaveAttribute("aria-multiselectable", "true");
            const options = within(listbox).getAllByRole("option");
            expect(options.map((o) => [o.textContent, o.getAttribute("aria-selected")])).toEqual([
                ["All(2)", "false"],
                ["Sales", "true"],
                ["Marketing", "false"],
            ]);
        });

        it("uses no menu, grid or list item roles in the dropdown", async () => {
            const { dialog } = await openMulti();

            for (const role of ["menuitem", "row", "rowgroup", "listitem"]) {
                expect(within(dialog).queryAllByRole(role), role).toEqual([]);
            }
        });

        it("hides the decorative checkbox from assistive technology", async () => {
            const { dialog } = await openMulti();

            expect(within(dialog).queryAllByRole("checkbox")).toEqual([]);
        });

        it("renders no input inside the options", async () => {
            const { dialog } = await openMulti();

            expect(within(dialog).getByRole("listbox").querySelectorAll("input")).toHaveLength(0);
        });

        it("announces the focused option and its new state while toggling with the keyboard", async () => {
            const { dialog, onItemsSelect } = await openMulti();

            const listbox = within(dialog).getByRole("listbox", { name: "Workspace" });
            const all = within(listbox).getByRole("option", { name: /^All/ });
            expect(listbox).toHaveAttribute("aria-activedescendant", all.id);
            fireEvent.keyDown(listbox, { code: "ArrowDown", key: "ArrowDown" });
            fireEvent.keyDown(listbox, { code: "ArrowDown", key: "ArrowDown" });
            const marketing = within(listbox).getByRole("option", { name: "Marketing" });
            expect(marketing.id).not.toBe("");
            expect(listbox).toHaveAttribute("aria-activedescendant", marketing.id);

            fireEvent.keyDown(listbox, { code: "Space", key: " " });
            expect(within(listbox).getByRole("option", { name: "Marketing" })).toHaveAttribute(
                "aria-selected",
                "true",
            );
            expect(onItemsSelect).not.toHaveBeenCalled();

            fireEvent.keyDown(listbox, { code: "Enter", key: "Enter" });
            expect(onItemsSelect).toHaveBeenCalledWith([SALES, MARKETING]);
        });

        it("keeps the list in the Tab order and the search field a plain text field", async () => {
            const { dialog } = await openMulti();

            expect(within(dialog).getByRole("listbox", { name: "Workspace" })).toHaveAttribute(
                "tabindex",
                "0",
            );
            expect(within(dialog).queryByRole("combobox")).toBeNull();
            expect(within(dialog).getByRole("textbox")).toHaveAttribute("aria-label", "Search...");
        });

        it("exposes a single-select dropdown as a listbox of options", async () => {
            renderFilter();
            fireEvent.click(screen.getByRole("button", { name: "Workspace: Sales" }));
            const dialog = await screen.findByRole("dialog");

            const listbox = within(dialog).getByRole("listbox", { name: "Workspace" });
            expect(listbox).not.toHaveAttribute("aria-multiselectable", "true");
            expect(
                within(listbox)
                    .getAllByRole("option")
                    .map((o) => o.getAttribute("aria-selected")),
            ).toEqual(["true", "false"]);
        });

        it("gives the search field an accessible name", async () => {
            const { dialog } = await openMulti();

            // the placeholder alone is no name: the field needs an explicit label
            const search = within(dialog).getByRole("textbox");
            expect(search.getAttribute("aria-label") ?? "").not.toBe("");
        });
    });
});
