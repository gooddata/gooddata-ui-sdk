// (C) 2026 GoodData Corporation

import { screen, within } from "@testing-library/react";
import { PointerEventsCheckLevel, userEvent } from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { loadDashboard, render } from "../../../../test/render.js";
import { MOBILE_VIEWPORT, TABLET_VIEWPORT } from "../../../../test/viewport.js";
import { SimpleDashboardWithReferences } from "../../../tests/SimpleDashboard.test.helpers.js";

import { DashboardHeader, DashboardTabsWrapper, FilterBarWrapper } from "./DashboardHeader.js";

type SetupState = NonNullable<Parameters<typeof render>[1]>["state"];

const tabsState = () => ({
    activeTabLocalIdentifier: "100",
    tabs: [
        { localIdentifier: "100", title: "Tab 1" },
        { localIdentifier: "200", title: "Tab 2" },
    ],
});

function setup(state: SetupState) {
    /**
     * `delay: null` makes the user events resolve without waiting for a real timer between every single
     * keystroke / pointer event and `PointerEventsCheckLevel.Never` skips the repeated (and in jsdom
     * rather expensive) `getComputedStyle` based pointer-events checks. Neither of them is needed here,
     * as the tab renaming is not driven by any timers.
     */
    const user = userEvent.setup({ delay: null, pointerEventsCheck: PointerEventsCheckLevel.Never });

    render(<DashboardTabsWrapper />, { state });

    return { user };
}

describe("DashboardTabsWrapper", () => {
    it("should show tabs while AI is waiting for user input", () => {
        setup({
            config: { config: { aiMode: "waiting" } },
            tabs: tabsState(),
        });

        expect(screen.queryAllByRole("tab").length).toBe(2);
    });

    it("should show tabs while AI is building", () => {
        setup({
            config: { config: { aiMode: "building" } },
            tabs: tabsState(),
        });

        expect(screen.queryAllByRole("tab").length).toBe(2);
    });

    it("should support double-click tab renaming in edit mode", async () => {
        const { user } = setup({ renderMode: { renderMode: "edit" }, tabs: tabsState() });

        await user.dblClick(screen.getByRole("tab", { name: "Tab 2" }));

        const input = screen.getByDisplayValue("Tab 2");
        expect(input).toBeVisible();

        await user.clear(input);
        await user.type(input, "Tab 2 (renamed){enter}");

        expect(screen.getByRole("tab", { name: "Tab 2 (renamed)" })).toBeVisible();
        expect(screen.queryByDisplayValue("Tab 2 (renamed)")).not.toBeInTheDocument();
    });

    it("should not allow double-click tab renaming in non-edit mode", async () => {
        const { user } = setup({ tabs: tabsState() });

        await user.dblClick(screen.getByRole("tab", { name: "Tab 2" }));

        expect(screen.queryByDisplayValue("Tab 2")).not.toBeInTheDocument();
    });

    it("should show add tab button in edit mode when user can create dashboards", () => {
        setup({
            renderMode: { renderMode: "edit" },
            permissions: { permissions: { canCreateAnalyticalDashboard: true } },
            tabs: tabsState(),
        });

        expect(screen.getByTestId("s-tab-add-new")).toBeInTheDocument();
    });

    it("should hide add tab button in edit mode when user cannot create dashboards", () => {
        setup({
            renderMode: { renderMode: "edit" },
            permissions: { permissions: { canCreateAnalyticalDashboard: false } },
            tabs: tabsState(),
        });

        expect(screen.queryByTestId("s-tab-add-new")).not.toBeInTheDocument();
    });

    it("should return focus back to original tab after tab renaming", async () => {
        const { user } = setup({ renderMode: { renderMode: "edit" }, tabs: tabsState() });

        await user.dblClick(screen.getByRole("tab", { name: "Tab 2" }));
        await user.type(screen.getByDisplayValue("Tab 2"), "{enter}");

        expect(screen.getByRole("tab", { name: "Tab 2" })).toHaveFocus();
    });
});

describe("DashboardHeader", () => {
    it("should return focus to the menu button after closing the time zone dialog with Escape", async () => {
        const { user } = render(<DashboardHeader />, {
            state: {
                config: { config: { settings: { enableTimezoneChange: true } } },
                meta: { descriptor: { timezoneConfig: { allowUserOverrideInViewMode: true } } },
            },
        });

        await user.click(screen.getByRole("button", { name: "More actions" }));
        await user.click(await screen.findByRole("menuitem", { name: "Change time zone" }));
        await screen.findByRole("dialog", { name: "Change time zone" });
        await user.keyboard("{Escape}");

        expect(screen.getByRole("button", { name: "More actions" })).toHaveFocus();
    });

    it("should return focus to the menu button after closing the density dialog with Escape", async () => {
        const { user } = render(<DashboardHeader />, {
            state: { config: { config: { settings: { enableDashboardDensitySetting: true } } } },
        });

        await user.click(screen.getByRole("button", { name: "More actions" }));
        await user.click(await screen.findByRole("menuitem", { name: "Content density" }));
        await screen.findByRole("dialog", { name: "Content density" });
        await user.keyboard("{Escape}");

        expect(screen.getByRole("button", { name: "More actions" })).toHaveFocus();
    });

    it("should return focus to the menu button after closing the delete dialog with Escape", async () => {
        const { user } = render(<DashboardHeader />, { state: { renderMode: { renderMode: "edit" } } });

        await user.click(screen.getByRole("button", { name: "More actions" }));
        await user.click(await screen.findByRole("menuitem", { name: "Delete" }));
        await screen.findByRole("dialog", { name: "Delete dashboard?" });
        await user.keyboard("{Escape}");

        expect(screen.getByRole("button", { name: "More actions" })).toHaveFocus();
    });

    it("should return focus to the menu button after closing the settings dialog with Escape", async () => {
        window.happyDOM.setViewport(TABLET_VIEWPORT);
        const { user } = render(<DashboardHeader />, { state: { renderMode: { renderMode: "edit" } } });

        await user.click(screen.getByRole("button", { name: "More actions" }));
        await user.click(await screen.findByRole("menuitem", { name: "Settings" }));
        await screen.findByRole("dialog", { name: "Dashboard settings" });
        await user.keyboard("{Escape}");

        expect(screen.getByRole("button", { name: "More actions" })).toHaveFocus();
    });

    it("should return focus to the settings button after closing its dialog with Escape", async () => {
        const { user } = render(<DashboardHeader />, { state: { renderMode: { renderMode: "edit" } } });

        await user.click(screen.getByRole("button", { name: "Settings" }));
        await screen.findByRole("dialog", { name: "Dashboard settings" });
        await user.keyboard("{Escape}");

        expect(screen.getByRole("button", { name: "Settings" })).toHaveFocus();
    });

    it("should return focus to the menu button after closing the saved views dialog with Escape", async () => {
        window.happyDOM.setViewport(MOBILE_VIEWPORT);
        const { user } = render(<DashboardHeader />);

        await user.click(screen.getByRole("button", { name: "More actions" }));
        await user.click(await screen.findByRole("menuitem", { name: "Show my views" }));
        await screen.findByRole("dialog", { name: "My saved views" });
        // The first Escape only closes the tooltip of the focused button
        await user.keyboard("{Escape}{Escape}");

        expect(screen.getByRole("button", { name: "More actions" })).toHaveFocus();
    });

    it("should return focus to the menu button after closing the create view dialog with Escape", async () => {
        window.happyDOM.setViewport(MOBILE_VIEWPORT);
        const { user } = render(<DashboardHeader />);

        await user.click(screen.getByRole("button", { name: "More actions" }));
        await user.click(await screen.findByRole("menuitem", { name: "Create view" }));
        await screen.findByRole("dialog", { name: "Create view" });
        await user.keyboard("{Escape}");

        expect(screen.getByRole("button", { name: "More actions" })).toHaveFocus();
    });
});

describe("FilterBarWrapper", () => {
    it("should describe the `Apply` button by its tooltip", async () => {
        // Note that every dashboard has a 'Date range' filter by default, even an empty one.
        const { user } = render(<FilterBarWrapper />, {
            state: {
                config: { config: { settings: { dashboardFiltersApplyMode: { mode: "ALL_AT_ONCE" } } } },
            },
        });

        await user.click(screen.getByRole("button", { name: /Date range/ }));
        await user.click(await screen.findByRole("option", { name: "This year" }));

        expect(screen.getByRole("button", { name: "Apply", description: "Apply all filters" })).toBeVisible();
    });

    it("should include the `Apply` and `My views` buttons in the `Filters` region", async () => {
        // Note that every dashboard has a 'Date range' filter by default, even an empty one.
        const { user } = render(<FilterBarWrapper />, {
            state: {
                config: { config: { settings: { dashboardFiltersApplyMode: { mode: "ALL_AT_ONCE" } } } },
            },
        });

        await user.click(screen.getByRole("button", { name: /Date range/ }));
        await user.click(await screen.findByRole("option", { name: "This year" }));

        const filters = screen.getByRole("region", { name: "Filters" });
        /**
         * NOTE: The "Show all" button should be asserted here as well. However, its visibility depends on
         * layout checks in the code, and happy-dom (unlike e.g. Vitest Browser Mode) does no layout. Hence
         * it is impossible to assert this without mocking an implementation details. For that reason "Show all"
         * is asserted in e2e tests.
         */
        expect(within(filters).getByRole("button", { name: "Apply" })).toBeVisible();
        expect(within(filters).getByRole("button", { name: "My views" })).toBeVisible();
    });

    it("should enter the filters on Tab after `Apply`", async () => {
        // Note that the simple dashboard renders 'Date range', 'Department' and 'Activity' filters.
        const { user } = render(<FilterBarWrapper />, {
            dashboard: await loadDashboard(SimpleDashboardWithReferences.dashboard),
            state: {
                config: { config: { settings: { dashboardFiltersApplyMode: { mode: "ALL_AT_ONCE" } } } },
            },
        });

        await user.click(screen.getByRole("button", { name: /Date range/ }));
        await user.click(await screen.findByRole("option", { name: "This year" }));
        await user.click(screen.getByRole("button", { name: "Apply", description: "Apply all filters" }));

        expect(screen.getByRole("region", { name: "Filters" })).toHaveFocus();

        await user.tab();

        expect(screen.getByRole("button", { name: /Date range/ })).toHaveFocus();
    });

    it("should be a single Tab stop: Tab and Shift+Tab from any filter leave the bar", async () => {
        // Note that the simple dashboard renders 'Date range', 'Department' and 'Activity' filters.
        const { user } = render(
            <>
                <button>Previous</button>
                <FilterBarWrapper />
            </>,
            { dashboard: await loadDashboard(SimpleDashboardWithReferences.dashboard) },
        );

        await user.tab();
        await user.tab();

        expect(screen.getByRole("button", { name: /Date range/ })).toHaveFocus();

        await user.keyboard("{ArrowRight}");

        expect(screen.getByRole("button", { name: /Department/ })).toHaveFocus();

        // The bar itself moves focus out: no stop on another filter
        await user.tab();

        expect(screen.getByRole("button", { name: "My views" })).toHaveFocus();

        // Shift+Tab enters the bar once and the next Shift+Tab leaves it
        await user.tab({ shift: true });

        expect(screen.getByRole("button", { name: /Department/ })).toHaveFocus();

        await user.tab({ shift: true });

        expect(screen.getByRole("button", { name: "Previous" })).toHaveFocus();

        // Shift+Tab from a filter in the middle leaves the bar as well
        await user.tab();

        expect(screen.getByRole("button", { name: /Department/ })).toHaveFocus();

        await user.tab({ shift: true });

        expect(screen.getByRole("button", { name: "Previous" })).toHaveFocus();
    });

    it("should reach the reset button with the arrow keys", async () => {
        // Note that every dashboard has a 'Date range' filter by default, even an empty one.
        const { user } = render(<FilterBarWrapper />, {
            state: {
                config: { config: { settings: { dashboardFiltersApplyMode: { mode: "ALL_AT_ONCE" } } } },
            },
        });

        await user.click(screen.getByRole("button", { name: /Date range/ }));
        await user.click(await screen.findByRole("option", { name: "This year" }));
        await user.click(screen.getByRole("button", { name: "Apply" }));
        await user.tab();

        expect(screen.getByRole("button", { name: /Date range/ })).toHaveFocus();

        await user.keyboard("{ArrowRight}");

        expect(screen.getByRole("button", { name: "Reset all to defaults" })).toHaveFocus();
    });

    it("should return to the previously focused filter when re-entering the bar with Shift+Tab", async () => {
        // Note that the simple dashboard renders 'Date range', 'Department' and 'Activity' filters.
        const { user } = render(<FilterBarWrapper />, {
            dashboard: await loadDashboard(SimpleDashboardWithReferences.dashboard),
        });

        await user.tab();
        await user.keyboard("{ArrowRight}");
        // Leaves the bar from the 'Department' filter and comes back
        await user.tab();
        await user.tab({ shift: true });

        expect(screen.getByRole("button", { name: /Department/ })).toHaveFocus();
    });

    it("should return to the previously focused filter when re-entering the bar forwards with Tab", async () => {
        // Note that the simple dashboard renders 'Date range', 'Department' and 'Activity' filters.
        const { user } = render(<FilterBarWrapper />, {
            dashboard: await loadDashboard(SimpleDashboardWithReferences.dashboard),
        });

        await user.tab();
        await user.keyboard("{ArrowRight}");
        // Leaves the bar backwards from the 'Department' filter and comes back
        await user.tab({ shift: true });
        await user.tab();

        expect(screen.getByRole("button", { name: /Department/ })).toHaveFocus();
    });

    it("should land on the first filter when entering the bar with Shift+Tab for the first time", async () => {
        // Note that the simple dashboard renders 'Date range', 'Department' and 'Activity' filters.
        const { user } = render(<FilterBarWrapper />, {
            dashboard: await loadDashboard(SimpleDashboardWithReferences.dashboard),
        });

        // Place focus on the "My Views" button
        await user.click(screen.getByRole("button", { name: "My views" }));
        await user.click(screen.getByRole("button", { name: "My views" }));
        await user.tab({ shift: true });

        expect(screen.getByRole("button", { name: /Date range/ })).toHaveFocus();
    });
});
