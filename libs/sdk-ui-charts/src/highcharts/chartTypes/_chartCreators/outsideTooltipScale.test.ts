// (C) 2026 GoodData Corporation

import Highcharts from "highcharts/esm/highcharts.js";
import { describe, expect, it, onTestFinished } from "vitest";

function hoverChartDrawnAt(drawnWidth: number): HTMLElement | null {
    const host = document.createElement("div");
    document.body.appendChild(host);
    const chart = new Highcharts.Chart(host, {
        chart: { width: 400, height: 200, animation: false },
        accessibility: { enabled: false },
        tooltip: { outside: true, animation: false, showDelay: 0, useHTML: true, formatter: () => "Revenue" },
        series: [{ type: "column", data: [1, 2, 3], clip: false }],
    });
    onTestFinished(() => {
        chart.destroy();
        host.remove();
    });
    const { container } = chart;
    Object.defineProperty(container, "offsetWidth", { value: 400 });
    Object.defineProperty(container, "offsetHeight", { value: 200 });
    container.getBoundingClientRect = () => new DOMRect(0, 0, drawnWidth, drawnWidth / 2);
    container.dispatchEvent(new MouseEvent("mouseenter"));

    chart.tooltip?.refresh(chart.series[0].points[1]);

    return document.querySelector<HTMLElement>(".highcharts-tooltip-container");
}

describe("Highcharts' outside tooltip container", () => {
    it("is scaled by Highcharts to match a chart a transform scales", () => {
        expect(hoverChartDrawnAt(200)?.style.transform).toBe("scale(0.5, 0.5)");
    });

    it("is scaled by Highcharts, unrounded, on a chart drawn a fraction of a pixel wider", () => {
        expect(hoverChartDrawnAt(400.6)?.style.transform).toBe("scale(1.0015, 1.0015)");
    });

    it("is not transformed on a chart drawn at its layout size", () => {
        expect(hoverChartDrawnAt(400)?.style.transform).toBe("");
    });
});
