// (C) 2026 GoodData Corporation

// @vitest-environment node

import Highcharts from "highcharts/esm/highcharts.js";
import { beforeAll, describe, expect, it, vi } from "vitest";

import { type UnsafeInternals } from "../../../typings/unsafe.js";

import { groupedCategories } from "./grouped-categories.js";

function buildCategories(categories: unknown[]): Array<{ name: unknown }> {
    const axisProto: UnsafeInternals = (Highcharts as UnsafeInternals).Axis.prototype;
    const fakeAxis: UnsafeInternals = {
        options: { labels: {} },
        isXAxis: true,
        side: 0,
        categories: [],
    };
    axisProto.setupGroups.call(fakeAxis, { categories });
    const typedAxis = fakeAxis as { categories: Array<{ name: unknown }> };
    return typedAxis.categories;
}

function fakeLabel() {
    return { attr: vi.fn(), css: vi.fn() };
}

/**
 * Horizontal axis with one level of parent labels, two leaves per parent.
 */
function buildGroupedAxis(parentLabelWidths: number[], axisLength: number, labels: object = {}) {
    const axisProto: UnsafeInternals = (Highcharts as UnsafeInternals).Axis.prototype;
    const leafCount = parentLabelWidths.length * 2;
    const groups = parentLabelWidths.map((width, index) => ({
        categories: ["a", "b"],
        tick: {
            label: fakeLabel(),
            startAt: index * 2,
            leaves: 2,
            labelNaturalSize: { width, height: 15 },
        } as UnsafeInternals,
    }));
    const axis: UnsafeInternals = {
        isGrouped: true,
        horiz: true,
        options: { labels: { autoRotation: [-45], ...labels } },
        chart: { chartHeight: 250 },
        categoriesTree: groups,
        min: 0,
        max: leafCount - 1,
        transA: axisLength / leafCount,
        labelsSizes: [30, 25],
        directionFactor: 1,
        groupSize: axisProto.groupSize,
    };
    axisProto.layoutGroupedLabels.call(axis);
    return { axis, ticks: groups.map((group) => group.tick) };
}

describe("groupedCategories", () => {
    beforeAll(() => {
        groupedCategories(Highcharts);
    });

    it("resolves a plain string category to itself", () => {
        const [category] = buildCategories(["Plain"]);
        expect(category.name).toBe("Plain");
    });

    it("resolves an object category's name when it is non-empty", () => {
        const [category] = buildCategories([{ name: "Status", categories: undefined }]);
        expect(category.name).toBe("Status");
    });

    it("resolves an empty-string object category name to an empty string, not the wrapping object", () => {
        const [category] = buildCategories([{ name: "", categories: undefined }]);
        expect(category.name).toBe("");
    });

    it("resolves an undefined object category name to an empty string", () => {
        const [category] = buildCategories([{ name: undefined, categories: undefined }]);
        expect(category.name).toBe("");
    });

    describe("parent labels on a horizontal axis", () => {
        it("leaves labels that fit their groups untouched", () => {
            const { axis, ticks } = buildGroupedAxis([60, 60], 400);

            expect(ticks[0].label.attr).not.toHaveBeenCalled();
            expect(ticks[0].label.css).not.toHaveBeenCalled();
            expect(axis.labelsSizes).toEqual([30, 25]);
        });

        it("rotates labels that do not fit their groups and reserves their height", () => {
            const { axis, ticks } = buildGroupedAxis([60, 60], 100);

            ticks.forEach((tick) => {
                expect(tick.label.attr).toHaveBeenCalledWith({ rotation: -45, align: "right" });
                expect(tick.hiddenByLayout).toBe(false);
            });
            expect(axis.labelsSizes[0]).toBe(30);
            expect(axis.labelsSizes[1]).toBeCloseTo((60 + 15) * Math.SQRT1_2 + 10);
        });

        it("turns labels back to horizontal once they fit again", () => {
            const { axis, ticks } = buildGroupedAxis([60, 60], 100);
            axis.transA = 100;
            (Highcharts as UnsafeInternals).Axis.prototype.layoutGroupedLabels.call(axis);

            expect(ticks[0].label.attr).toHaveBeenLastCalledWith({ rotation: 0, align: "center" });
            expect(axis.labelsSizes).toEqual([30, 25]);
        });

        it("hides labels that would overlap even when rotated", () => {
            const { ticks } = buildGroupedAxis([60, 60, 60], 60);

            expect(ticks.map((tick) => tick.hiddenByLayout)).toEqual([false, true, false]);
        });

        it("ellipsizes labels longer than half of the chart height", () => {
            const { ticks } = buildGroupedAxis([200, 60], 100);

            ticks.forEach((tick) => {
                expect(tick.label.css).toHaveBeenCalledWith({ width: "82.5px", lineClamp: 1 });
            });
        });

        it("keeps explicit rotation as is", () => {
            const { axis, ticks } = buildGroupedAxis([60, 60], 100, { rotation: 0 });

            expect(ticks[0].label.attr).not.toHaveBeenCalled();
            expect(axis.labelsSizes).toEqual([30, 25]);
        });

        it("keeps explicit rotation of the level as is", () => {
            const { axis, ticks } = buildGroupedAxis([60, 60], 100, { groupedOptions: [{ rotation: 0 }] });

            expect(ticks[0].label.attr).not.toHaveBeenCalled();
            expect(axis.labelsSizes).toEqual([30, 25]);
        });

        it("does not touch a vertical axis", () => {
            const axisProto: UnsafeInternals = (Highcharts as UnsafeInternals).Axis.prototype;
            const { axis, ticks } = buildGroupedAxis([60, 60], 400);
            axis.horiz = false;
            axis.transA = 10;
            axisProto.layoutGroupedLabels.call(axis);

            expect(ticks[0].label.attr).not.toHaveBeenCalled();
        });
    });
});
