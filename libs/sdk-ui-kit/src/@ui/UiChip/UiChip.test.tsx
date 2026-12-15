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

    it("measures the width again when the chip is enabled", () => {
        const measure = vi.spyOn(HTMLElement.prototype, "getBoundingClientRect");
        measure.mockReturnValue({ width: 100 } as DOMRect);
        const { rerender } = render(<UiChip label="Table A" isDisabled />);

        measure.mockReturnValue({ width: 113 } as DOMRect);
        rerender(<UiChip label="Table A" />);

        expect(screen.getByRole("button").style.width).toBe("113px");
        measure.mockRestore();
    });

    it("measures the width again when the chip becomes deletable", () => {
        const measure = vi.spyOn(HTMLElement.prototype, "getBoundingClientRect");
        measure.mockReturnValue({ width: 100 } as DOMRect);
        const { rerender } = render(<UiChip label="Table A" />);

        measure.mockReturnValue({ width: 101 } as DOMRect);
        rerender(<UiChip label="Table A" isDeletable />);

        expect(screen.getByRole("button", { name: "Table A" }).style.width).toBe("101px");
        measure.mockRestore();
    });

    it("measures the width again when the chip becomes actionable", () => {
        const measure = vi.spyOn(HTMLElement.prototype, "getBoundingClientRect");
        measure.mockReturnValue({ width: 100 } as DOMRect);
        const { rerender } = render(<UiChip label="Table A" />);

        measure.mockReturnValue({ width: 101 } as DOMRect);
        rerender(<UiChip label="Table A" isActionable />);

        expect(screen.getByRole("button", { name: "Table A" }).style.width).toBe("101px");
        measure.mockRestore();
    });

    it("keeps the fixed width when a new measurement equals the old one", () => {
        const measure = vi.spyOn(HTMLElement.prototype, "getBoundingClientRect");
        measure.mockReturnValue({ width: 150 } as DOMRect);
        const { rerender } = render(<UiChip label="Table A" iconBefore="date" />);

        rerender(<UiChip label="Table A" iconBefore="user" />);

        expect(screen.getByRole("button").style.width).toBe("150px");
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
