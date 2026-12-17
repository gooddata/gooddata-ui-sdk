// (C) 2026 GoodData Corporation

import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { AutomationAddFilterButton } from "./AutomationAddFilterButton.js";

function renderBetweenFields(isDisabled: boolean) {
    const onClick = vi.fn();
    const buttonRef = vi.fn();
    render(
        <>
            <input aria-label="Before" />
            <AutomationAddFilterButton
                label="Add filter"
                isDisabled={isDisabled}
                isOpen={false}
                dropdownId="dropdown"
                buttonRef={buttonRef}
                onClick={onClick}
            />
            <input aria-label="After" />
        </>,
    );
    return { onClick, buttonRef, button: screen.getByRole("button", { name: "Add filter" }) };
}

describe("AutomationAddFilterButton", () => {
    it("takes a single Tab stop, explains itself and registers its ref while disabled", async () => {
        const user = userEvent.setup();
        const { onClick, buttonRef, button } = renderBetweenFields(true);

        await user.click(screen.getByRole("textbox", { name: "Before" }));
        await user.tab();

        expect(button).toHaveFocus();
        expect(button).toHaveAttribute("aria-disabled", "true");
        expect(await screen.findByRole("tooltip")).toHaveTextContent("Add filter");
        expect(buttonRef).toHaveBeenLastCalledWith(button);

        await user.tab();
        expect(screen.getByRole("textbox", { name: "After" })).toHaveFocus();

        await user.click(button);
        expect(onClick).not.toHaveBeenCalled();
    });

    it("opens on click while enabled", async () => {
        const user = userEvent.setup();
        const { onClick, buttonRef, button } = renderBetweenFields(false);

        await user.click(button);

        expect(onClick).toHaveBeenCalledTimes(1);
        expect(buttonRef).toHaveBeenLastCalledWith(button);
    });
});
