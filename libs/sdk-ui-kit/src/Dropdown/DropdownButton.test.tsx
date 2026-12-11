// (C) 2026 GoodData Corporation

import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { DropdownButton } from "./DropdownButton.js";

describe("DropdownButton", () => {
    describe.each([
        ["without a dropdownId", undefined],
        ["with a dropdownId", "region-dropdown"],
    ])("aria-invalid %s", (_, dropdownId) => {
        it("should render aria-invalid from accessibilityConfig", () => {
            render(
                <DropdownButton
                    value="Region"
                    dropdownId={dropdownId}
                    accessibilityConfig={{ ariaInvalid: true }}
                />,
            );

            expect(screen.getByRole("combobox")).toHaveAttribute("aria-invalid", "true");
        });

        it("should not render aria-invalid when not set", () => {
            render(<DropdownButton value="Region" dropdownId={dropdownId} />);

            expect(screen.getByRole("combobox")).not.toHaveAttribute("aria-invalid");
        });
    });
});
