// (C) 2026 GoodData Corporation

import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { UiChip } from "./UiChip.js";

describe("UiChip", () => {
    it("does not collapse the trigger when its label changes while the chip is hidden", () => {
        const measure = vi.spyOn(HTMLElement.prototype, "getBoundingClientRect");
        measure.mockReturnValue({ width: 150 } as DOMRect);
        const { rerender } = render(<UiChip label="Old dashboard" />);

        measure.mockReturnValue({ width: 0 } as DOMRect);
        rerender(<UiChip label="New dashboard" />);

        expect(screen.getByRole("button").style.width).not.toBe("0px");
        measure.mockRestore();
    });
});
