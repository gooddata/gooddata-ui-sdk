// (C) 2026 GoodData Corporation

import Highcharts from "highcharts/esm/highcharts.js";
import { describe, expect, it, onTestFinished, vi } from "vitest";

import { type IChartConfig } from "../../../../interfaces/chartConfig.js";

import { isTooltipShown } from "./chartTooltip.js";
import { type ILinksChart, setupCustomTooltipLinks } from "./links.js";

const SVG_NS = "http://www.w3.org/2000/svg";
const CONFIG: IChartConfig = {
    customTooltip: { enabled: true, content: "[Details](https://example.com/details)" },
};

function createChart() {
    const container = document.createElement("div");
    const pointElement = document.createElementNS(SVG_NS, "rect");
    pointElement.setAttribute("tabindex", "-1");
    container.appendChild(pointElement);

    const tooltipContainer = document.createElement("div");
    tooltipContainer.innerHTML =
        '<a href="https://example.com/details">Details</a><a href="https://example.com/report">Report</a>';

    document.body.append(container, tooltipContainer);
    onTestFinished(() => {
        container.remove();
        tooltipContainer.remove();
    });

    const highlight = vi.fn<() => void>(() => pointElement.focus());
    const move = vi.fn<(direction: number) => boolean>(() => false);
    const hide = vi.fn<() => void>();
    const chart = {
        container,
        highlightedPoint: { graphic: { element: pointElement }, highlight },
        tooltip: { isHidden: false, container: tooltipContainer, hide },
        accessibility: { keyboardNavigation: { move } },
    } satisfies ILinksChart;
    const [details, report] = Array.from(tooltipContainer.querySelectorAll("a"));

    return { chart, pointElement, details, report, highlight, move, hide };
}

function press(key: string, shiftKey = false) {
    const target = document.activeElement ?? document.body;
    const event = new KeyboardEvent("keydown", { key, shiftKey, bubbles: true, cancelable: true });
    target.dispatchEvent(event);
    return event;
}

function focusLinks(chart: ILinksChart, pointElement: SVGElement) {
    setupCustomTooltipLinks(chart, CONFIG);
    pointElement.focus();
    press("Tab");
}

describe("setupCustomTooltipLinks", () => {
    it("moves focus from the point to the first tooltip link on Tab", () => {
        const { chart, pointElement, details } = createChart();
        const chartKeydown = vi.fn<() => void>();
        chart.container.addEventListener("keydown", chartKeydown);
        setupCustomTooltipLinks(chart, CONFIG);
        pointElement.focus();

        const event = press("Tab");

        expect(document.activeElement).toBe(details);
        expect(event.defaultPrevented).toBe(true);
        expect(chartKeydown).not.toHaveBeenCalled();
    });

    it("moves between the links with the default Tab action", () => {
        const { chart, pointElement, highlight, move } = createChart();
        focusLinks(chart, pointElement);

        expect(press("Tab").defaultPrevented).toBe(false);
        expect(highlight).not.toHaveBeenCalled();
        expect(move).not.toHaveBeenCalled();
    });

    it.each([
        ["Shift+Tab", () => press("Tab", true)],
        ["Escape", () => press("Escape")],
    ])("returns focus to the point on %s in the first link", (_, pressKey) => {
        const { chart, pointElement, highlight } = createChart();
        focusLinks(chart, pointElement);

        pressKey();

        expect(highlight).toHaveBeenCalledTimes(1);
        expect(document.activeElement).toBe(pointElement);
    });

    it("leaves the chart as Highcharts does on Tab in the last link", () => {
        const { chart, pointElement, report, move } = createChart();
        focusLinks(chart, pointElement);
        report.focus();

        const event = press("Tab");

        expect(move).toHaveBeenCalledWith(1);
        expect(event.defaultPrevented).toBe(false);
    });

    it("lets another Highcharts keyboard module take focus on Tab in the last link", () => {
        const { chart, pointElement, report, move } = createChart();
        move.mockReturnValue(true);
        focusLinks(chart, pointElement);
        report.focus();

        expect(press("Tab").defaultPrevented).toBe(true);
    });

    it.each([
        [
            "the tooltip is hidden",
            (chart: ILinksChart) => {
                if (chart.tooltip) {
                    chart.tooltip.isHidden = true;
                }
            },
        ],
        ["no point is highlighted", (chart: ILinksChart) => (chart.highlightedPoint = undefined)],
    ])("leaves Tab to Highcharts when %s", (_, change) => {
        const { chart, pointElement } = createChart();
        change(chart);
        setupCustomTooltipLinks(chart, CONFIG);
        pointElement.focus();

        expect(press("Tab").defaultPrevented).toBe(false);
        expect(document.activeElement).toBe(pointElement);
    });

    it("leaves Tab to Highcharts when the custom tooltip has no content", () => {
        const { chart, pointElement } = createChart();
        setupCustomTooltipLinks(chart, { customTooltip: { enabled: true, content: "" } });
        pointElement.focus();

        expect(press("Tab").defaultPrevented).toBe(false);
    });

    it("cancels the hide Highcharts scheduled when the pointer gets onto the tooltip", async () => {
        const { chart, pointElement } = createChart();
        setupCustomTooltipLinks(chart, CONFIG);
        const hide = vi.fn<() => void>();

        pointElement.dispatchEvent(new PointerEvent("pointerout", { bubbles: true }));
        Object.assign(chart.tooltip, { hideTimer: window.setTimeout(hide, 10) });
        chart.tooltip.container.dispatchEvent(new MouseEvent("mouseenter"));
        await new Promise((resolve) => setTimeout(resolve, 30));

        expect(hide).not.toHaveBeenCalled();
    });

    it("cancels the hide Highcharts scheduled when Tab moves focus to the first link", async () => {
        const { chart, pointElement, details } = createChart();
        setupCustomTooltipLinks(chart, CONFIG);
        const hide = vi.fn<() => void>();
        Object.assign(chart.tooltip, { hideTimer: window.setTimeout(hide, 10) });

        pointElement.focus();
        press("Tab");
        await new Promise((resolve) => setTimeout(resolve, 30));

        expect(hide).not.toHaveBeenCalled();
        expect(document.activeElement).toBe(details);
    });

    it("hides the tooltip when the pointer leaves it for outside the chart", () => {
        const { chart, pointElement, hide } = createChart();
        setupCustomTooltipLinks(chart, CONFIG);

        pointElement.dispatchEvent(new PointerEvent("pointerout", { bubbles: true }));
        chart.tooltip.container.dispatchEvent(new MouseEvent("mouseleave", { relatedTarget: document.body }));

        expect(hide).toHaveBeenCalledTimes(1);
    });

    it("leaves the tooltip to Highcharts when the pointer moves from it back into the chart", () => {
        const { chart, pointElement, hide } = createChart();
        setupCustomTooltipLinks(chart, CONFIG);

        pointElement.dispatchEvent(new PointerEvent("pointerout", { bubbles: true }));
        chart.tooltip.container.dispatchEvent(new MouseEvent("mouseleave", { relatedTarget: pointElement }));

        expect(hide).not.toHaveBeenCalled();
    });

    it("keeps the tooltip open when the pointer leaves it while one of its links has focus", () => {
        const { chart, pointElement, hide } = createChart();
        focusLinks(chart, pointElement);

        chart.tooltip.container.dispatchEvent(new MouseEvent("mouseleave", { relatedTarget: document.body }));

        expect(hide).not.toHaveBeenCalled();
    });

    it("keeps the release of a press in the tooltip from Highcharts", () => {
        const { chart, details, pointElement } = createChart();
        setupCustomTooltipLinks(chart, CONFIG);
        const documentMouseup = vi.fn<() => void>();
        document.addEventListener("mouseup", documentMouseup);
        onTestFinished(() => document.removeEventListener("mouseup", documentMouseup));

        pointElement.dispatchEvent(new PointerEvent("pointerout", { bubbles: true }));
        details.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
        details.dispatchEvent(new MouseEvent("mouseup", { bubbles: true }));

        expect(documentMouseup).not.toHaveBeenCalled();
    });

    it("passes the release of a drag started in the chart to Highcharts", () => {
        const { chart, details, pointElement } = createChart();
        setupCustomTooltipLinks(chart, CONFIG);
        const documentMouseup = vi.fn<() => void>();
        document.addEventListener("mouseup", documentMouseup);
        onTestFinished(() => document.removeEventListener("mouseup", documentMouseup));

        pointElement.dispatchEvent(new PointerEvent("pointerout", { bubbles: true }));
        details.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
        pointElement.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
        details.dispatchEvent(new MouseEvent("mouseup", { bubbles: true }));

        expect(documentMouseup).toHaveBeenCalledTimes(1);
    });
});

describe("setupCustomTooltipLinks on a Highcharts chart", () => {
    it("hides the tooltip the pointer reached from outside the chart once it leaves it", async () => {
        const host = document.createElement("div");
        document.body.appendChild(host);
        const chart = new Highcharts.Chart(host, {
            chart: { width: 400, height: 300, animation: false },
            accessibility: { enabled: false },
            tooltip: {
                outside: true,
                animation: false,
                useHTML: true,
                stickOnContact: true,
                hideDelay: 10,
                formatter: () => '<a href="https://example.com/details">Details</a>',
            },
            series: [{ type: "column", data: [1, 2], clip: false }],
        });
        onTestFinished(() => {
            chart.destroy();
            host.remove();
        });
        setupCustomTooltipLinks(chart, CONFIG);
        const wait = () => new Promise((resolve) => setTimeout(resolve, 30));

        chart.series[0].points[0].onMouseOver(chart.pointer.normalize(new MouseEvent("mousemove")));
        // the pointer leaves the chart for the page, and Highcharts schedules the hide
        chart.container.dispatchEvent(new PointerEvent("pointerout"));
        chart.container.dispatchEvent(new MouseEvent("mouseleave", { relatedTarget: document.body }));
        chart.tooltip?.container?.dispatchEvent(new MouseEvent("mouseenter"));
        await wait();
        expect(isTooltipShown(chart.tooltip)).toBe(true);

        chart.tooltip?.container?.dispatchEvent(
            new MouseEvent("mouseleave", { relatedTarget: document.body }),
        );
        await wait();
        expect(isTooltipShown(chart.tooltip)).toBe(false);
    });
});
