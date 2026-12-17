// (C) 2026 GoodData Corporation

import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { expectUnavailable } from "../../../test/disabledButtonContract.test.utils.js";

import { type IUiStackedDisclosureProps, UiStackedDisclosure } from "./UiStackedDisclosure.js";

function renderDisclosure(props: Partial<IUiStackedDisclosureProps> = {}) {
    return render(
        <UiStackedDisclosure
            expandLabel="2 more examples"
            collapseLabel="Show fewer"
            dataTestId="disclosure"
            {...props}
        >
            <button type="button">First</button>
            <button type="button">Second</button>
            <button type="button">Third</button>
        </UiStackedDisclosure>,
    );
}

const hiddenContainer = () => screen.getByText("Second").closest("[inert]");

describe("UiStackedDisclosure", () => {
    it("keeps the remaining items inert while it is collapsed", () => {
        renderDisclosure();

        const toggle = screen.getByRole("button", { name: "2 more examples" });
        expect(toggle).toHaveAttribute("aria-expanded", "false");
        expect(hiddenContainer()).not.toBeNull();
        expect(screen.getByText("First").closest("[inert]")).toBeNull();
    });

    it("points the control at the surface that holds the items", () => {
        renderDisclosure();

        const controlled = screen
            .getByRole("button", { name: "2 more examples" })
            .getAttribute("aria-controls");
        expect(document.getElementById(controlled!)).toContainElement(screen.getByText("Third"));
    });

    it("expands, changes the label and moves focus to the first revealed item", () => {
        const onExpandedChange = vi.fn<(isExpanded: boolean) => void>();
        renderDisclosure({ onExpandedChange });

        fireEvent.click(screen.getByRole("button", { name: "2 more examples" }));

        expect(onExpandedChange).toHaveBeenCalledWith(true);
        expect(screen.getByRole("button", { name: "Show fewer" })).toHaveAttribute("aria-expanded", "true");
        expect(hiddenContainer()).toBeNull();
        expect(screen.getByText("Second")).toHaveFocus();
    });

    it("skips a revealed item that is out of the tab order", () => {
        render(
            <UiStackedDisclosure expandLabel="2 more examples" collapseLabel="Show fewer">
                <button type="button">First</button>
                <button type="button" tabIndex={-1}>
                    Second
                </button>
                <button type="button">Third</button>
            </UiStackedDisclosure>,
        );

        fireEvent.click(screen.getByRole("button", { name: "2 more examples" }));

        expect(screen.getByText("Third")).toHaveFocus();
    });

    it("skips a revealed item that is disabled", () => {
        render(
            <UiStackedDisclosure expandLabel="2 more examples" collapseLabel="Show fewer">
                <button type="button">First</button>
                <button type="button" aria-disabled="true">
                    Second
                </button>
                <button type="button">Third</button>
            </UiStackedDisclosure>,
        );

        fireEvent.click(screen.getByRole("button", { name: "2 more examples" }));

        expect(screen.getByText("Third")).toHaveFocus();
    });

    it("collapses again and makes the remaining items inert", () => {
        renderDisclosure({ defaultExpanded: true });

        fireEvent.click(screen.getByRole("button", { name: "Show fewer" }));

        expect(screen.getByRole("button", { name: "2 more examples" })).toHaveAttribute(
            "aria-expanded",
            "false",
        );
        expect(hiddenContainer()).not.toBeNull();
    });

    it("moves focus to the control when a controlled parent collapses the focused items", () => {
        const { rerender } = renderDisclosure({ isExpanded: true });
        screen.getByText("Second").focus();

        rerender(
            <UiStackedDisclosure expandLabel="2 more examples" collapseLabel="Show fewer" isExpanded={false}>
                <button type="button">First</button>
                <button type="button">Second</button>
                <button type="button">Third</button>
            </UiStackedDisclosure>,
        );

        expect(screen.getByRole("button", { name: "2 more examples" })).toHaveFocus();
    });

    it("stays collapsed when a controlled parent rejects the change", () => {
        renderDisclosure({ isExpanded: false });

        fireEvent.click(screen.getByRole("button", { name: "2 more examples" }));
        fireEvent.click(screen.getByRole("button", { name: "2 more examples" }));

        expect(screen.getByText("Second")).not.toHaveFocus();
        expect(screen.getByRole("button", { name: "2 more examples" })).toHaveAttribute(
            "aria-expanded",
            "false",
        );
        expect(hiddenContainer()).not.toBeNull();
    });

    it("shows the requested number of items while it is collapsed", () => {
        renderDisclosure({ visibleCount: 2 });

        expect(screen.getByText("Second").closest("[inert]")).toBeNull();
        expect(screen.getByText("Third").closest("[inert]")).not.toBeNull();
    });

    it("renders no control when every item is visible", () => {
        renderDisclosure({ visibleCount: 3 });

        expect(screen.queryByRole("button", { name: "2 more examples" })).not.toBeInTheDocument();
    });

    it("uses the accessible names of the control from the accessibility config", () => {
        renderDisclosure({
            accessibilityConfig: {
                ariaLabel: "Examples",
                expandAriaLabel: "Show 2 more examples",
                collapseAriaLabel: "Show fewer examples",
            },
        });

        expect(screen.getByRole("group", { name: "Examples" })).toBeInTheDocument();
        fireEvent.click(screen.getByRole("button", { name: "Show 2 more examples" }));
        expect(screen.getByRole("button", { name: "Show fewer examples" })).toBeInTheDocument();
    });

    it("is busy, stays in the accessibility tree and disables the control while it loads", () => {
        renderDisclosure({ isLoading: true });

        const root = screen.getByTestId("disclosure");
        expect(root).toHaveAttribute("aria-busy", "true");
        expect(root).not.toHaveAttribute("inert");
        expectUnavailable(screen.getByRole("button", { name: "2 more examples" }));
    });
});
