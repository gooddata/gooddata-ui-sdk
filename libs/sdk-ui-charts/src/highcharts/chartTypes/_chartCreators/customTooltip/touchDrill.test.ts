// (C) 2026 GoodData Corporation

import { describe, expect, it, onTestFinished } from "vitest";

import { type IChartConfig } from "../../../../interfaces/chartConfig.js";

import {
    type ITouchDrillChart,
    setupCustomTooltipTouchDrill,
    shouldShowTooltipBeforeDrill,
} from "./touchDrill.js";

const CONFIG: IChartConfig = { customTooltip: { enabled: true, content: "Tier: Gold" } };
const POINT = { x: 1 };
const OTHER_POINT = { x: 2 };

function createChart(config: IChartConfig = CONFIG) {
    const container = document.createElement("div");
    document.body.appendChild(container);
    onTestFinished(() => container.remove());

    const chart: ITouchDrillChart = { container, tooltip: { isHidden: true } };
    setupCustomTooltipTouchDrill(chart, config);
    return chart;
}

// Highcharts shows the tooltip of the tapped point between the pointerdown and the click that drills
function tap(chart: ITouchDrillChart, point: object, pointerType = "touch") {
    chart.container?.dispatchEvent(new PointerEvent("pointerdown", { pointerType }));
    chart.hoverPoint = point;
    chart.tooltip = { isHidden: false };
    return { target: chart, point, originalEvent: new MouseEvent("click") };
}

describe("shouldShowTooltipBeforeDrill", () => {
    it.each(["touch", "pen"])("shows the tooltip on the first %s tap on a point", (pointerType) => {
        const chart = createChart();

        expect(shouldShowTooltipBeforeDrill(tap(chart, POINT, pointerType))).toBe(true);
    });

    it("drills on a tap on the point whose tooltip is shown", () => {
        const chart = createChart();
        tap(chart, POINT);

        expect(shouldShowTooltipBeforeDrill(tap(chart, POINT))).toBe(false);
    });

    it("shows the tooltip first when another point's tooltip is shown", () => {
        const chart = createChart();
        tap(chart, OTHER_POINT);

        expect(shouldShowTooltipBeforeDrill(tap(chart, POINT))).toBe(true);
    });

    it("drills on a mouse click", () => {
        const chart = createChart();

        expect(shouldShowTooltipBeforeDrill(tap(chart, POINT, "mouse"))).toBe(false);
    });

    it("drills by keyboard after a tap", () => {
        const chart = createChart();
        tap(chart, OTHER_POINT);
        // the point focused by keyboard shows its tooltip
        chart.hoverPoint = POINT;

        expect(
            shouldShowTooltipBeforeDrill({ target: chart, point: POINT, originalEvent: { chartX: 1 } }),
        ).toBe(false);
    });

    it("drills when the tooltip does not show", () => {
        const chart = createChart();
        const event = tap(chart, POINT);
        chart.tooltip = { isHidden: true };

        expect(shouldShowTooltipBeforeDrill(event)).toBe(false);
    });

    it("drills on a tap on an axis label", () => {
        const chart = createChart();

        expect(shouldShowTooltipBeforeDrill({ ...tap(chart, POINT), points: [] })).toBe(false);
    });

    it("drills when the custom tooltip has no content", () => {
        const chart = createChart({ customTooltip: { enabled: true, content: "" } });

        expect(shouldShowTooltipBeforeDrill(tap(chart, POINT))).toBe(false);
    });
});
