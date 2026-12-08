// (C) 2026 GoodData Corporation

import { fireEvent, screen, render as testingLibraryRender, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { withIntl } from "@gooddata/sdk-ui";

import { render } from "../../test/render.js";

import { type ITimezoneSelectProps, TimezoneSelect } from "./TimezoneSelect.js";

const requiredProps = {
    onChange: () => {},
    searchPlaceholder: "Search placeholder",
    accessibilityConfig: { ariaLabel: "Label" },
    noMatchLabel: "No match",
} satisfies ITimezoneSelectProps;

function renderSelect(props: Partial<ITimezoneSelectProps> = {}) {
    const Wrapped = withIntl<ITimezoneSelectProps>(TimezoneSelect);
    return testingLibraryRender(<Wrapped {...requiredProps} {...props} />);
}

function openDropdown() {
    fireEvent.click(screen.getByRole("button"));
}

describe("TimezoneSelect search accessibility", () => {
    it("renders a polite status region for search results", async () => {
        renderSelect();
        openDropdown();

        const status = await screen.findByRole("status");
        expect(status).toHaveAttribute("aria-live", "polite");
        // no announcement before the user searches
        expect(status).toBeEmptyDOMElement();
    });

    it("announces the number of matches after a search", async () => {
        renderSelect();
        openDropdown();

        fireEvent.change(await screen.findByRole("textbox"), { target: { value: "Prague" } });

        // the announcement is debounced to let screen readers finish reading typed letters
        await waitFor(
            () => {
                expect(screen.getByRole("status").textContent).toBe("1 result: Prague");
            },
            { timeout: 3000 },
        );
    });

    it("announces when the search has no results", async () => {
        renderSelect();
        openDropdown();

        fireEvent.change(await screen.findByRole("textbox"), { target: { value: "xxxxxx" } });

        await waitFor(
            () => {
                expect(screen.getByRole("status").textContent).toBe("No results match.");
            },
            { timeout: 3000 },
        );
    });
});

describe("TimezoneSelect", () => {
    it("should show a button that opens a dialog with a search field and a list of time zones", async () => {
        const { user } = render(<TimezoneSelect {...requiredProps} />);

        expect(screen.getByRole("button", { expanded: false })).toHaveAttribute("aria-haspopup", "dialog");
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

        await user.click(screen.getByRole("button"));

        // NOTE: The dialog shows once it's positioned, a moment after it renders
        const dialog = await screen.findByRole("dialog", { name: "Select time zone" });
        expect(dialog).toBeVisible();
        expect(screen.getByRole("button", { expanded: true })).toBeVisible();
        expect(within(dialog).getByRole("textbox", { name: "Search time zones" })).toBeVisible();
        expect(within(dialog).getByRole("listbox")).toBeVisible();
        expect(within(dialog).getByRole("option", { name: "Prague" })).toBeVisible();
    });

    it("should name the button by ariaLabel and the selected time zone", () => {
        render(
            <TimezoneSelect
                {...requiredProps}
                accessibilityConfig={{ ariaLabel: "Time zone" }}
                value="Europe/Prague"
            />,
        );

        expect(screen.getByRole("button", { name: "Time zone Prague" })).toBeVisible();
    });

    it("should name the button by ariaLabelledBy over ariaLabel, and the selected time zone", () => {
        render(
            <>
                <span id="label-id">Timezone aria labelled by</span>
                <TimezoneSelect
                    {...requiredProps}
                    accessibilityConfig={{ ariaLabel: "Timezone aria label", ariaLabelledBy: "label-id" }}
                    value="Europe/Prague"
                />
            </>,
        );

        expect(screen.getByRole("button", { name: "Timezone aria labelled by Prague" })).toBeVisible();
    });

    it("should name the button by its label alone when no time zone is selected", () => {
        render(
            <>
                <span id="label-id">Time zone</span>
                <TimezoneSelect
                    {...requiredProps}
                    accessibilityConfig={{ ariaLabelledBy: "label-id" }}
                    value={undefined}
                />
            </>,
        );

        expect(screen.getByRole("button", { name: "Time zone" })).toBeVisible();
    });

    it("should name the list by ariaLabel, not by the button", async () => {
        const { user } = render(
            <TimezoneSelect
                {...requiredProps}
                accessibilityConfig={{ ariaLabel: "Time zone" }}
                value="Europe/Prague"
            />,
        );

        await user.click(screen.getByRole("button", { name: "Time zone Prague" }));

        expect(await screen.findByRole("listbox", { name: "Time zone" })).toBeVisible();
    });

    it("should name the list by ariaLabelledBy over ariaLabel, like native elements", async () => {
        const { user } = render(
            <>
                <span id="label-id">Timezone aria labelled by</span>
                <TimezoneSelect
                    {...requiredProps}
                    accessibilityConfig={{ ariaLabel: "Timezone aria label", ariaLabelledBy: "label-id" }}
                />
            </>,
        );

        await user.click(screen.getByRole("button", { name: "Timezone aria labelled by" }));

        expect(await screen.findByRole("listbox", { name: "Timezone aria labelled by" })).toBeVisible();
    });

    it("should connect the button to the dialog it opens", async () => {
        const { user } = render(<TimezoneSelect {...requiredProps} />);

        // NOTE: The dialog is rendered only while open, so the button points at it only then
        expect(screen.getByRole("button")).not.toHaveAttribute("aria-controls");

        await user.click(screen.getByRole("button"));

        expect(screen.getByRole("button")).toHaveAttribute(
            "aria-controls",
            (await screen.findByRole("dialog")).id,
        );
    });

    it("should return focus to the button after selecting a time zone", async () => {
        const { user } = render(<TimezoneSelect {...requiredProps} />);

        await user.click(screen.getByRole("button"));
        await user.click(await screen.findByRole("option", { name: "Berlin" }));

        expect(screen.getByRole("button")).toHaveFocus();
    });
});
