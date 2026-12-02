// (C) 2026 GoodData Corporation

import { describe, expect, it } from "vitest";

import { type IGroupedLabelBox, layoutGroupedLabels } from "./groupedLabelsLayout.js";

const options = { autoRotation: -45, chartHeight: 250 };

function labels(span: number, widths: number[]): IGroupedLabelBox[] {
    return widths.map((width, index) => ({ width, height: 15, span, center: span * (index + 0.5) }));
}

describe("layoutGroupedLabels", () => {
    it("keeps labels horizontal when each fits its group", () => {
        expect(layoutGroupedLabels(labels(70, [70, 40, 55]), options)).toEqual({
            rotation: 0,
            size: 15,
            maxWidth: undefined,
            hidden: [false, false, false],
        });
    });

    it("rotates the whole level when one label is wider than its group", () => {
        const layout = layoutGroupedLabels(labels(70, [40, 71, 40]), options);

        expect(layout.rotation).toBe(-45);
        expect(layout.hidden).toEqual([false, false, false]);
    });

    it("reserves the height of the longest rotated label", () => {
        const layout = layoutGroupedLabels(labels(30, [50, 60]), options);

        expect(layout.size).toBeCloseTo((60 + 15) * Math.SQRT1_2);
        expect(layout.maxWidth).toBeUndefined();
    });

    it("ellipsizes labels longer than half of the chart height to a third of it", () => {
        const layout = layoutGroupedLabels(labels(30, [200, 40]), options);

        expect(layout.maxWidth).toBeCloseTo(82.5);
        expect(layout.size).toBeCloseTo((82.5 + 15) * Math.SQRT1_2);
    });

    it("hides labels that would overlap the previous visible one even when rotated", () => {
        // rotated 15px lines need 15 / sin(45°) ≈ 21.2px between them
        const layout = layoutGroupedLabels(labels(10, [50, 50, 50, 50, 50, 50, 50]), options);

        expect(layout.hidden).toEqual([false, true, true, false, true, true, false]);
    });

    it("keeps labels horizontal when the automatic rotation is zero", () => {
        const layout = layoutGroupedLabels(labels(30, [50, 60]), { ...options, autoRotation: 0 });

        expect(layout.rotation).toBe(0);
        expect(layout.size).toBe(15);
    });

    it("handles a level without labels", () => {
        expect(layoutGroupedLabels([], options)).toEqual({
            rotation: 0,
            size: 0,
            maxWidth: undefined,
            hidden: [],
        });
    });
});
