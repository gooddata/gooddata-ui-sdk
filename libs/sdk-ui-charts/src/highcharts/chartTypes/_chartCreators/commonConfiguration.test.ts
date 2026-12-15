// (C) 2026 GoodData Corporation

import Highcharts from "highcharts/esm/highcharts.js";
import "highcharts/esm/modules/accessibility.js";
import { describe, expect, it, onTestFinished } from "vitest";

import { createIntlMock } from "@gooddata/sdk-ui";

import { getPointValueDescription } from "./commonConfiguration.js";
import { getHighchartsOptions } from "./highChartsCreators.js";
import { makeCtx } from "./highchartsOptions.test.utils.js";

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

describe("custom tooltip description of a Highcharts chart", () => {
    it("describes the focused data point by the custom tooltip text", () => {
        const host = document.createElement("div");
        document.body.appendChild(host);
        const { chart: chartOptions } = getHighchartsOptions(
            makeCtx({
                chartOptions: { type: "column", data: { series: [] } },
                chartConfig: {
                    type: "column",
                    customTooltip: { enabled: true, content: "Tier: Gold", placement: "above" },
                },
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
        // happy-dom does not lay out the chart, so the point does not get its element drawn
        const point = chart.series[0].points[1];
        point.graphic = chart.renderer.rect(0, 0, 10, 10).attr({ tabindex: -1 }).add();

        point.graphic.element.focus();

        const descriptionId = point.graphic.element.getAttribute("aria-describedby");
        expect(descriptionId && document.getElementById(descriptionId)?.textContent).toBe("Tier: Gold.");
    });
});
