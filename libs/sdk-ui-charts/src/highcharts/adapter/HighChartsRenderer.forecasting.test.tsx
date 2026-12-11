// (C) 2026 GoodData Corporation

import { render } from "@testing-library/react";
import { describe, expect, it, onTestFinished, vi } from "vitest";

import { withIntlForTest } from "@gooddata/sdk-ui";

import { type IChartOptions } from "../typings/unsafe.js";

import { type IChartProps } from "./Chart.js";
import { HighChartsRenderer } from "./HighChartsRenderer.js";
import { buildLegendOptions } from "./legendBuilder.js";

const WrappedRenderer = withIntlForTest(HighChartsRenderer);

const SERIES_SELECTOR = ".highcharts-series.highcharts-series-1";
const CONTAINER_SELECTOR = ".viz-line-family-chart-wrap";
const LAYOUT_WIDTH = 600;

function renderLoadingSeries() {
    return <div className="highcharts-series highcharts-series-1" />;
}

function createProps() {
    const series = [
        {
            type: "line" as const,
            name: "Forecast",
            legendIndex: 1,
            data: [{ y: 1 }, { y: 2, loading: true }],
        },
    ];
    const chartOptions: IChartOptions = { type: "line", data: { series } };
    const hcOptions: IChartProps["config"] = {
        chart: { type: "line" },
        series,
        xAxis: [{}],
        yAxis: [{}],
    };
    return {
        chartOptions,
        hcOptions,
        legend: buildLegendOptions({ legend: { enabled: false } }, chartOptions, undefined),
        chartRenderer: renderLoadingSeries,
        height: 400,
        width: LAYOUT_WIDTH,
        contentRect: {
            client: { width: LAYOUT_WIDTH, height: 400, top: 0, left: 0, right: LAYOUT_WIDTH, bottom: 400 },
        },
    };
}

function stubDrawnChart(scale: number) {
    const layoutRect = Element.prototype.getBoundingClientRect;
    const rect = vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (
        this: Element,
    ) {
        if (this.matches(CONTAINER_SELECTOR)) {
            return new DOMRect(10, 0, LAYOUT_WIDTH * scale, 400 * scale);
        }
        if (this.matches(SERIES_SELECTOR)) {
            return new DOMRect(10, 0, 200 * scale, 400 * scale);
        }
        return layoutRect.call(this);
    });
    const layoutWidth = vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockImplementation(function (
        this: HTMLElement,
    ) {
        return this.matches(CONTAINER_SELECTOR) ? LAYOUT_WIDTH : 0;
    });
    onTestFinished(() => {
        rect.mockRestore();
        layoutWidth.mockRestore();
    });
}

function forecastingOverlay(): HTMLElement | null {
    const { rerender } = render(<WrappedRenderer {...createProps()} />);
    // The overlay reads the container ref, which is empty on the first render.
    rerender(<WrappedRenderer {...createProps()} />);
    return document.querySelector<HTMLElement>(".gd-chart-forecasting");
}

describe("HighChartsRenderer forecasting overlay", () => {
    it.each([
        ["drawn at its layout size", 1],
        ["a transform scales down", 0.5],
        ["a transform scales up", 1.25],
    ])("covers the chart right of the loaded data on a chart %s", (_, scale) => {
        stubDrawnChart(scale);

        const overlay = forecastingOverlay();

        expect(overlay?.style.left).toBe("200px");
        expect(overlay?.style.width).toBe("400px");
    });
});
