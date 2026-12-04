// (C) 2026 GoodData Corporation

import { createRef } from "react";

import { render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { Chart } from "./Chart.js";
import { registerTextSpacingReflow } from "./textSpacingReflow.js";

vi.mock("./textSpacingReflow.js", { spy: true });

describe("Chart text spacing lifecycle", () => {
    afterEach(() => {
        vi.mocked(registerTextSpacingReflow).mockRestore();
    });

    it("unregisters replaced charts and the final chart on unmount", () => {
        const unregisterFirst = vi.fn();
        const unregisterSecond = vi.fn();
        const register = vi
            .mocked(registerTextSpacingReflow)
            .mockReturnValueOnce(unregisterFirst)
            .mockReturnValueOnce(unregisterSecond);
        const ref = createRef<Chart>();
        const { rerender, unmount } = render(<Chart ref={ref} config={{ title: { text: "First" } }} />);
        const firstChart = ref.current?.getChart();
        expect(firstChart).toBeDefined();
        expect(register).toHaveBeenNthCalledWith(1, firstChart);

        rerender(<Chart ref={ref} config={{ title: { text: "Second" } }} />);
        const secondChart = ref.current?.getChart();
        expect(secondChart).toBeDefined();
        expect(secondChart).not.toBe(firstChart);
        expect(unregisterFirst).toHaveBeenCalledTimes(1);
        expect(register).toHaveBeenNthCalledWith(2, secondChart);
        expect(unregisterFirst.mock.invocationCallOrder[0]).toBeLessThan(
            register.mock.invocationCallOrder[1],
        );
        expect(unregisterSecond).not.toHaveBeenCalled();

        unmount();
        expect(unregisterFirst).toHaveBeenCalledTimes(1);
        expect(unregisterSecond).toHaveBeenCalledTimes(1);
    });
});
