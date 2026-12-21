// (C) 2026 GoodData Corporation

// @vitest-environment node

import { describe, expect, it } from "vitest";

import type { IColorStrategy } from "@gooddata/sdk-ui-vis-commons";

import { CROSS_FILTER_UNSELECTED_OPACITY, SELECTED_FEATURE_PROPERTY } from "../common/constants.js";
import { getPushpinColors } from "../pushpin/coloring/palette.js";

import { getAreaAreaColors } from "./coloring/palette.js";
import { createAreaFillLayer } from "./layers.js";

// Single measure colour #456200, as in the ATEAM-310 audit dashboard.
const colorStrategy = {
    getColorAssignment: () => [{ headerItem: { measureHeaderItem: { localIdentifier: "m" } } }],
    getFullColorAssignment: () => [],
    getColorByIndex: () => "rgb(69,98,0)",
} as unknown as IColorStrategy;

function alphaOf(color: string): number {
    const match = /^rgba\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*,\s*([\d.]+)\s*\)$/.exec(color);
    return match ? Number(match[1]) : 1;
}

describe("geo area fill opacity (ATEAM-310)", () => {
    it("applies the configured fill opacity once: colour alpha x fill-opacity equals 0.7 by default", () => {
        const [, , maxColor] = getAreaAreaColors([1, 2, 3], [], colorStrategy).map((c) => c.fill);
        const layer = createAreaFillLayer("src", {});
        const fillOpacity = layer.paint?.["fill-opacity"] as number;

        expect(fillOpacity).toBe(0.7);
        expect(alphaOf(maxColor) * fillOpacity).toBeCloseTo(0.7, 5);
    });

    it("renders the solid palette colour when areas.fillOpacity is 1", () => {
        const [, , maxColor] = getAreaAreaColors([1, 2, 3], [], colorStrategy).map((c) => c.fill);
        const layer = createAreaFillLayer("src", { areas: { fillOpacity: 1 } });

        expect(alphaOf(maxColor) * (layer.paint?.["fill-opacity"] as number)).toBeCloseTo(1, 5);
    });

    it("keeps pushpin colours at a single 0.7 alpha", () => {
        const [, , maxColor] = getPushpinColors([1, 2, 3], [], colorStrategy).map((c) => c.background);

        expect(maxColor).toBe("rgba(69,98,0,0.7)");
    });

    const segmentStrategy = {
        getColorAssignment: () => [
            {
                headerItem: {
                    attributeHeaderItem: { uri: "/seg/1", name: "A" },
                    type: "attributeHeaderItem",
                },
            },
        ],
        getFullColorAssignment: () => [],
        getColorByIndex: () => "rgb(69,98,0)",
    } as unknown as IColorStrategy;

    it("passes solid colours to the area layer for segment colouring", () => {
        expect(getAreaAreaColors([], ["/seg/1"], segmentStrategy)[0].fill).toBe("rgb(69,98,0)");
    });

    it("passes a solid default colour when there is no colour or segment data", () => {
        expect(getAreaAreaColors([], [], colorStrategy)[0].fill).toBe("rgb(69,98,0)");
    });

    it.each([
        [undefined, 0.7],
        [0.5, 0.5],
    ])("fades unselected areas from the configured fill opacity %s", (configured, effective) => {
        const layer = createAreaFillLayer("src", {
            selectedPoints: [{ id: "x" }],
            areas: configured === undefined ? undefined : { fillOpacity: configured },
        } as never);

        expect(layer.paint?.["fill-opacity"]).toEqual([
            "case",
            ["boolean", ["get", SELECTED_FEATURE_PROPERTY], false],
            effective,
            effective * CROSS_FILTER_UNSELECTED_OPACITY,
        ]);
    });

    it("keeps pushpin segment colours at 0.7 alpha", () => {
        expect(getPushpinColors([], ["/seg/1"], segmentStrategy)[0].background).toBe("rgba(69,98,0,0.7)");
    });
});
