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

    it("does not fix the trigger width when isFixedWidth is false", () => {
        const measure = vi.spyOn(HTMLElement.prototype, "getBoundingClientRect");
        measure.mockReturnValue({ width: 150 } as DOMRect);
        render(<UiChip label="Table A" isFixedWidth={false} />);

        expect(screen.getByRole("button").style.width).toBe("");
        measure.mockRestore();
    });

    it("fixes the trigger width by default", () => {
        const measure = vi.spyOn(HTMLElement.prototype, "getBoundingClientRect");
        measure.mockReturnValue({ width: 150 } as DOMRect);
        render(<UiChip label="Table A" />);

        expect(screen.getByRole("button").style.width).toBe("150px");
        measure.mockRestore();
    });
});
