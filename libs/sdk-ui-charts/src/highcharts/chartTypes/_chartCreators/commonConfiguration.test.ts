// (C) 2026 GoodData Corporation

import Highcharts from "highcharts/esm/highcharts.js";
import "highcharts/esm/modules/accessibility.js";
import { describe, expect, it, onTestFinished, vi } from "vitest";

import { createIntlMock } from "@gooddata/sdk-ui";

import { getPointValueDescription } from "./commonConfiguration.js";
import { getHighchartsOptions } from "./highChartsCreators.js";
import { makeCtx, makeDrillConfig } from "./highchartsOptions.test.utils.js";

describe("getPointValueDescription", () => {
    const intl = createIntlMock();

    it("should describe a regular point by its y value", () => {
        const point = { y: 158105, format: "#,##0.00", series: { type: "line" } };

        expect(getPointValueDescription(point, {}, intl)).toBe("158,105.00");
    });

    it("should describe a range point by both its lower and upper bound", () => {
        const point = {
            y: -70026296,
            low: -70026296,
            high: 29931930,
            format: "#,##0.00",
            series: { type: "arearange" },
        };

        expect(getPointValueDescription(point, {}, intl)).toBe("-70,026,296.00 to 29,931,930.00");
    });

    it("should describe a spline range point by both its bounds", () => {
        const point = { low: 1, high: 2, format: "#,##0.00", series: { type: "areasplinerange" } };

        expect(getPointValueDescription(point, {}, intl)).toBe("1.00 to 2.00");
    });

    it("should not describe a line point with only the anomaly high value as a range", () => {
        const point = { y: 5, high: 5, format: "#,##0.00", series: { type: "line" } };

        expect(getPointValueDescription(point, {}, intl)).toBe("5.00");
    });

    it("should describe null points explicitly instead of with an empty value", () => {
        const linePoint = { y: null, isNull: true, series: { type: "line" } };
        const rangePoint = { low: null, high: null, isNull: true, series: { type: "arearange" } };

        expect(getPointValueDescription(linePoint, {}, intl)).toBe("no value");
        expect(getPointValueDescription(rangePoint, {}, intl)).toBe("no value");
    });
});

function createCustomTooltipChart(onDrill = vi.fn<() => void>()) {
    const host = document.createElement("div");
    document.body.appendChild(host);
    const { chart: chartOptions } = getHighchartsOptions(
        makeCtx({
            chartOptions: { type: "column", data: { series: [] } },
            chartConfig: {
                type: "column",
                customTooltip: { enabled: true, content: "Tier: Gold", placement: "above" },
            },
            drillConfig: makeDrillConfig({ onDrill }),
        }),
    );
    const chart = new Highcharts.Chart(host, {
        chart: { events: chartOptions?.events },
        series: [{ type: "column", data: [1, 2] }],
    });
    onTestFinished(() => {
        chart.destroy();
        host.remove();
    });
    return chart;
}

describe("custom tooltip of a Highcharts chart", () => {
    it("describes the focused data point by the custom tooltip text", () => {
        const chart = createCustomTooltipChart();
        // happy-dom does not lay out the chart, so the point does not get its element drawn
        const point = chart.series[0].points[1];
        point.graphic = chart.renderer.rect(0, 0, 10, 10).attr({ tabindex: -1 }).add();

        point.graphic!.element.focus();

        const descriptionId = point.graphic!.element.getAttribute("aria-describedby");
        expect(descriptionId && document.getElementById(descriptionId)?.textContent).toBe("Tier: Gold.");
    });

    it("moves focus from the focused data point to the link in its custom tooltip on Tab", () => {
        const chart = createCustomTooltipChart();
        const point = chart.series[0].points[1];
        point.graphic = chart.renderer.rect(0, 0, 10, 10).attr({ tabindex: -1 }).add();
        point.highlight();
        // happy-dom does not lay out the chart, so Highcharts cannot show the tooltip of the point
        const tooltipContainer = document.createElement("div");
        tooltipContainer.innerHTML = '<a href="https://example.com">Details</a>';
        document.body.appendChild(tooltipContainer);
        onTestFinished(() => tooltipContainer.remove());
        Object.assign(chart.tooltip, { isHidden: false, container: tooltipContainer });

        point.graphic!.element.dispatchEvent(
            new KeyboardEvent("keydown", { key: "Tab", bubbles: true, cancelable: true }),
        );

        expect(document.activeElement?.textContent).toBe("Details");
    });

    it("shows the custom tooltip of a tapped drillable point before it drills", () => {
        const onDrill = vi.fn<() => void>();
        const chart = createCustomTooltipChart(onDrill);
        const point = chart.series[0].points[1];
        const tapToDrill = () => {
            chart.container.dispatchEvent(new PointerEvent("pointerdown", { pointerType: "touch" }));
            // happy-dom does not lay out the chart, so Highcharts cannot show the tooltip on touchstart
            chart.hoverPoint = point;
            Object.assign(chart.tooltip, { isHidden: false });
            Highcharts.fireEvent(chart, "drilldown", { point, originalEvent: new MouseEvent("click") });
        };

        // drill events are debounced
        vi.useFakeTimers();
        onTestFinished(() => {
            vi.useRealTimers();
        });

        tapToDrill();
        vi.runAllTimers();
        expect(onDrill).not.toHaveBeenCalled();

        tapToDrill();
        vi.runAllTimers();
        expect(onDrill).toHaveBeenCalledTimes(1);
    });
});

describe("focus border of a Highcharts chart after a redraw", () => {
    // the keyboard navigation of the Highcharts accessibility module has no public typings
    function moveKeyboardFocus(chart: Highcharts.Chart, direction: number) {
        (
            chart as Highcharts.Chart & { accessibility: { keyboardNavigation: { move(d: number): void } } }
        ).accessibility.keyboardNavigation.move(direction);
    }

    function createFocusedPointChart() {
        const chart = createCustomTooltipChart();
        const point = chart.series[0].points[1];
        // happy-dom does not lay out the chart, so the point does not get its element drawn
        point.graphic = chart.renderer.rect(0, 0, 10, 10).attr({ tabindex: -1 }).add();
        // happy-dom has no layout, so Highcharts cannot measure the element it draws the border around
        const getBBox = vi
            .spyOn(Highcharts.SVGElement.prototype, "getBBox")
            .mockReturnValue({ x: 0, y: 0, width: 10, height: 10 } as never);
        onTestFinished(() => getBBox.mockRestore());
        point.highlight();
        return { chart, point };
    }

    function focusOutsideButton() {
        const button = document.createElement("button");
        document.body.appendChild(button);
        onTestFinished(() => button.remove());
        button.focus();
        return button;
    }

    function resize(chart: Highcharts.Chart) {
        // a resize of the container ends with this event, see setSize of Highcharts.
        // happy-dom has no layout, so a real setSize cannot redraw the chart.
        Highcharts.fireEvent(chart, "endResize");
    }

    it("does not bring the focus border back on resize after focus left the chart with Shift+Tab", () => {
        const { chart } = createFocusedPointChart();
        // what Shift+Tab does in the keyboard navigation of Highcharts: the border goes, focusElement stays
        moveKeyboardFocus(chart, -1);
        const button = focusOutsideButton();
        expect(chart.container.querySelector(".highcharts-focus-border")).toBeNull();

        resize(chart);

        expect(document.activeElement).toBe(button);
        expect(chart.container.querySelector(".highcharts-focus-border")).toBeNull();
    });

    it("keeps the focus border on resize while the point has focus", () => {
        const { chart, point } = createFocusedPointChart();
        expect(document.activeElement).toBe(point.graphic!.element);

        resize(chart);

        expect(document.activeElement).toBe(point.graphic!.element);
        expect(chart.container.querySelectorAll(".highcharts-focus-border")).toHaveLength(1);
    });

    it("draws the focus border again when focus returns to the chart and it resizes", () => {
        const { chart, point } = createFocusedPointChart();
        moveKeyboardFocus(chart, -1);
        focusOutsideButton();
        point.highlight();

        resize(chart);

        expect(document.activeElement).toBe(point.graphic!.element);
        expect(chart.container.querySelectorAll(".highcharts-focus-border")).toHaveLength(1);
    });

    it("keeps the focus border on resize while the point has focus inside a shadow root", () => {
        const chart = createCustomTooltipChart();
        const host = document.createElement("div");
        document.body.appendChild(host);
        onTestFinished(() => host.remove());
        host.attachShadow({ mode: "open" }).appendChild(chart.container.parentElement!);
        const point = chart.series[0].points[1];
        point.graphic = chart.renderer.rect(0, 0, 10, 10).attr({ tabindex: -1 }).add();
        const getBBox = vi
            .spyOn(Highcharts.SVGElement.prototype, "getBBox")
            .mockReturnValue({ x: 0, y: 0, width: 10, height: 10 } as never);
        onTestFinished(() => getBBox.mockRestore());
        point.highlight();
        expect(host.shadowRoot!.activeElement).toBe(point.graphic!.element);

        resize(chart);

        expect(chart.container.querySelectorAll(".highcharts-focus-border")).toHaveLength(1);
    });
});
