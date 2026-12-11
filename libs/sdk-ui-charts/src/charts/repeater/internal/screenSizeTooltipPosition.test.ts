// (C) 2026 GoodData Corporation

import type Highcharts from "highcharts/esm/highcharts.js";
import { describe, expect, it, vi } from "vitest";

import { positionScreenSizeTooltip } from "./screenSizeTooltipPosition.js";

const CHART = { width: 400, height: 200 };

function tooltipOfChartDrawnAt(drawn: { width: number; height: number }) {
    const position = { x: 100, y: 40 };
    const getPosition = vi.fn(() => position);
    const container = {
        offsetWidth: CHART.width,
        offsetHeight: CHART.height,
        getBoundingClientRect: () => new DOMRect(0, 0, drawn.width, drawn.height),
    };
    const tooltip = { chart: { container }, getPosition } as unknown as Highcharts.Tooltip;
    return { tooltip, getPosition, position };
}

const point = { plotX: 30, plotY: 20 } as Highcharts.TooltipPositionerPointObject;

describe("positionScreenSizeTooltip", () => {
    it.each([
        ["drawn at its own size", CHART],
        [
            "whose drawn size differs from its layout size by a fraction of a pixel",
            { width: 400.6, height: 199.5 },
        ],
    ])("places the tooltip where Highcharts does on a chart %s", (_, drawn) => {
        const { tooltip, getPosition, position } = tooltipOfChartDrawnAt(drawn);

        expect(positionScreenSizeTooltip.call(tooltip, 60, 30, point)).toBe(position);
        expect(getPosition).toHaveBeenCalledWith(60, 30, point);
    });

    it("places the tooltip for its screen size on a chart a transform scales", () => {
        const { tooltip, getPosition } = tooltipOfChartDrawnAt({ width: 200, height: 100 });

        // Highcharts places a box of the label's size in the chart's pixels, 120x60, and scales it
        // around its centre; the label is not scaled, so it is moved by half the difference.
        expect(positionScreenSizeTooltip.call(tooltip, 60, 30, point)).toEqual({ x: 130, y: 55 });
        expect(getPosition).toHaveBeenCalledWith(120, 60, point);
    });
});
