// (C) 2026 GoodData Corporation

import Highcharts from "highcharts/esm/highcharts.js";
import "highcharts/esm/modules/accessibility.js";
import { describe, expect, it, onTestFinished } from "vitest";

import { setupCustomTooltipLinks } from "../../chartTypes/_chartCreators/customTooltip/links.js";

import { initAccessibleTooltipPluginOnce } from "./accessibleTooltip.js";

function createChart() {
    initAccessibleTooltipPluginOnce(Highcharts);
    const host = document.createElement("div");
    document.body.appendChild(host);
    const chart = new Highcharts.Chart(host, {
        chart: { width: 400, height: 300, animation: false },
        tooltip: {
            outside: true,
            animation: false,
            useHTML: true,
            formatter: (tooltip) => {
                const x = tooltip.chart.hoverPoint?.x;
                return `<a href="https://example.com/${x}">Point ${x}</a>`;
            },
        },
        series: [{ type: "column", data: [1, 2], clip: false }],
    });
    onTestFinished(() => {
        chart.destroy();
        host.remove();
    });
    const [first, second] = chart.series[0].points;
    // happy-dom does not lay out the chart, so the points do not get their elements drawn
    for (const point of [first, second]) {
        point.graphic = chart.renderer.rect(0, 0, 10, 10).attr({ tabindex: -1 }).add();
    }
    const getTooltipText = () => document.querySelector(".highcharts-tooltip-container a")?.textContent;
    return { chart, first, second, getTooltipText };
}

// added by the accessibility module, which keyboard navigation calls on the point it moves to
function hasHighlight(point: object): point is { highlight: () => void } {
    return "highlight" in point && typeof point.highlight === "function";
}

describe("accessible tooltip", () => {
    it("shows the tooltip of a point reached by keyboard at once", () => {
        const { first, second, getTooltipText } = createChart();

        // without a browser event, as keyboard navigation calls it
        first.onMouseOver();
        second.onMouseOver();

        expect(getTooltipText()).toBe("Point 1");
    });

    it("keeps the tooltip of the previous point while the pointer moves to another one", () => {
        const { chart, first, second, getTooltipText } = createChart();

        first.onMouseOver(chart.pointer.normalize(new MouseEvent("mousemove")));
        second.onMouseOver(chart.pointer.normalize(new MouseEvent("mousemove")));

        expect(getTooltipText()).toBe("Point 0");
    });

    it("keeps focus on the link of the point reached by keyboard right before Tab", async () => {
        const { chart, first, second } = createChart();
        setupCustomTooltipLinks(chart, { customTooltip: { enabled: true, content: "[Details](x)" } });
        if (!hasHighlight(first) || !hasHighlight(second)) {
            throw new Error("The accessibility module is not loaded.");
        }

        first.highlight();
        second.highlight();
        document.activeElement?.dispatchEvent(
            new KeyboardEvent("keydown", { key: "Tab", bubbles: true, cancelable: true }),
        );
        await new Promise((resolve) => setTimeout(resolve, 350));

        expect(document.activeElement?.getAttribute("href")).toBe("https://example.com/1");
    });
});
