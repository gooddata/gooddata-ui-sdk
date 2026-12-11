// (C) 2026 GoodData Corporation

import { type ChangeEvent } from "react";

import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { UiToggle } from "./UiToggle.js";

describe("UiToggle", () => {
    it("renders a switch named by its label", () => {
        render(<UiToggle checked={false} label="Custom date format" />);
        expect(screen.getByRole("switch", { name: "Custom date format" })).not.toBeChecked();
    });

    it("reports the next state on click", () => {
        const onChange = vi.fn((event: ChangeEvent<HTMLInputElement>) => event.target.checked);
        render(<UiToggle checked={false} label="Custom" onChange={onChange} />);
        fireEvent.click(screen.getByRole("switch"));
        expect(onChange).toHaveReturnedWith(true);
    });

    it("toggles when the label is clicked", () => {
        const onChange = vi.fn((event: ChangeEvent<HTMLInputElement>) => event.target.checked);
        render(<UiToggle checked label="Custom" onChange={onChange} />);
        fireEvent.click(screen.getByText("Custom"));
        expect(onChange).toHaveReturnedWith(false);
    });

    it("does not change when disabled", () => {
        const onChange = vi.fn((event: ChangeEvent<HTMLInputElement>) => event.target.checked);
        render(<UiToggle checked label="Custom" disabled onChange={onChange} />);
        const toggle = screen.getByRole("switch");
        expect(toggle).toBeDisabled();
        fireEvent.click(toggle);
        expect(onChange).not.toHaveBeenCalled();
    });

    it("keeps the switch role with an accessibility config", () => {
        render(<UiToggle checked accessibilityConfig={{ ariaLabel: "Notifications" }} />);
        expect(screen.getByRole("switch", { name: "Notifications" })).toBeChecked();
    });
});
