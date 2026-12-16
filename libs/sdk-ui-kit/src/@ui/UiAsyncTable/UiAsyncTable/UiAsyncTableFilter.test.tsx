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
                .getAllByRole("menuitem")
                .map((item) => item.textContent),
        ).toEqual(["Sales", "Marketing"]);
    });

    it("reads All and marks the All option when a single-select filter with it selects nothing", async () => {
        renderFilter({ hasAllOption: true, selected: [] });

        fireEvent.click(screen.getByRole("button", { name: "Workspace: All" }));

        const dialog = await screen.findByRole("dialog");
        const items = within(dialog).getAllByRole("menuitem");
        expect(items.map((item) => item.textContent)).toEqual(["All", "Sales", "Marketing"]);
        expect(items[0]).toHaveClass("gd-ui-kit-async-table__dropdown-item--selected");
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
                .getAllByRole("menuitem")
                .map((item) => item.textContent),
        ).toEqual(["All"]);

        fireEvent.click(within(dialog).getByText("All"));

        expect(onItemsSelect).toHaveBeenCalledWith([]);
    });

    it("picks the highlighted option on Enter in a single-select filter", async () => {
        const { onItemsSelect } = renderFilter();

        fireEvent.click(screen.getByRole("button", { name: "Workspace: Sales" }));

        const list = within(await screen.findByRole("dialog")).getByRole("list");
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
});
