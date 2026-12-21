// (C) 2026 GoodData Corporation

import Highcharts from "highcharts/esm/highcharts.js";
import "highcharts/esm/modules/accessibility.js";
import "highcharts/esm/modules/sankey.js";
import "highcharts/esm/modules/dependency-wheel.js";
import { type IntlShape } from "react-intl";
import { describe, expect, it, onTestFinished, vi } from "vitest";

import { ReferenceRecordings } from "@gooddata/reference-workspace";
import { type ScenarioRecording } from "@gooddata/sdk-backend-mockingbird";
import { createIntlMock } from "@gooddata/sdk-ui";

import { recordedDataFacade } from "../../../testUtils/recordings.fixture.js";
import { type HighchartsOptions } from "../../lib/index.js";
import { getHighchartsOptions } from "../_chartCreators/highChartsCreators.js";
import { makeCtx } from "../_chartCreators/highchartsOptions.test.utils.js";
import { generateChartOptions } from "../_util/chartOptions.test.helpers.js";

type IAnyPoint = any;

interface ISankeyChartUnderTest {
    chart: Highcharts.Chart;
    describePoint: (point: IAnyPoint) => string;
    intl: IntlShape;
    destroy: () => void;
}

function createChart(type: "sankey" | "dependencywheel"): ISankeyChartUnderTest {
    const recording =
        type === "sankey"
            ? ReferenceRecordings.Scenarios.SankeyChart.MeasureAttributeFromAndAttributeTo
            : ReferenceRecordings.Scenarios.DependencyWheelChart.MeasureAttributeFromAndAttributeTo;
    const dv = recordedDataFacade(recording as unknown as ScenarioRecording);
    const chartOptions = generateChartOptions(dv, { type });
    const intl = createIntlMock();
    const options = getHighchartsOptions(makeCtx({ chartOptions, chartConfig: { type }, intl }));
    const container = document.createElement("div");
    document.body.appendChild(container);
    const chart = new Highcharts.Chart(container, {
        ...(options as HighchartsOptions),
        chart: { ...(options.chart as object), width: 800, height: 600, animation: false, type },
        series: chartOptions.data!.series!.map((series: object) => ({ ...series, type })) as any,
    });
    // happy-dom has no layout, so Highcharts draws no link or node graphics: add them like commonConfiguration.test.ts
    const series = chart.series[0] as IAnyPoint;
    [...series.points, ...series.nodes].forEach((item: IAnyPoint) => {
        if (!item.graphic) {
            item.graphic = chart.renderer.rect(0, 0, 10, 10).add(series.group);
        }
    });
    const getBBox = vi
        .spyOn(Highcharts.SVGElement.prototype, "getBBox")
        .mockReturnValue({ x: 0, y: 0, width: 10, height: 10 } as never);
    onTestFinished(() => getBBox.mockRestore());
    (Highcharts as any).fireEvent(chart, "render");
    return {
        chart,
        intl,
        describePoint: (point) => (options.accessibility!.point!.descriptionFormatter as any)(point),
        destroy: () => {
            chart.destroy();
            container.remove();
        },
    };
}

describe.each(["sankey", "dependencywheel"] as const)("%s chart accessibility", (type) => {
    it("describes each link by source, target, metric and formatted value", () => {
        const { chart, describePoint, destroy } = createChart(type);
        try {
            const links = chart.series[0].points as IAnyPoint[];
            const link = links[0];
            const description = describePoint(link);

            expect(description).toContain(`${link.fromNode.name} → ${link.toNode.name}, `);
            expect(description).toMatch(/: [^.]*\d/);
            // links from one source to different targets must be distinguishable
            const siblings = links.filter((l) => l.fromNode === link.fromNode && l.toNode !== link.toNode);
            expect(siblings.length).toBeGreaterThan(0);
            expect(new Set([link, ...siblings].map(describePoint)).size).toBe(siblings.length + 1);
        } finally {
            destroy();
        }
    });

    it("moves through nodes and their links with the arrow keys in a documented order", () => {
        const { chart, destroy } = createChart(type);
        try {
            const series = chart.series[0] as IAnyPoint;
            const order: IAnyPoint[] = series.nodeColumns
                .flat()
                .flatMap((node: IAnyPoint) => [node, ...node.linksFrom])
                .filter((item: IAnyPoint) => item.graphic);
            expect(order.length).toBeGreaterThan(series.points.length);
            expect(order[0].isNode).toBe(true);
            expect(order[0].column ?? 0).toBe(0);
            const press = (key: string) => {
                document.activeElement!.dispatchEvent(
                    new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }),
                );
                return (chart as IAnyPoint).highlightedPoint as IAnyPoint;
            };

            order[0].highlight();
            const visited: IAnyPoint[] = [];
            for (let i = 0; i < order.length; i++) {
                visited.push(press("ArrowRight"));
                expect(document.activeElement).toBe((chart as IAnyPoint).highlightedPoint!.graphic!.element);
            }
            expect(visited).toEqual([...order.slice(1), order[0]]);

            order[1].highlight();
            expect(press("ArrowLeft")).toBe(order[0]);
            expect(press("End")).toBe(order.at(-1));
            expect(press("Home")).toBe(order[0]);
        } finally {
            destroy();
        }
    });

    it("labels every node with its name and totals", () => {
        const { chart, destroy } = createChart(type);
        try {
            const nodes = ((chart.series[0] as IAnyPoint).nodes as IAnyPoint[]).filter((n) => n.graphic);
            expect(nodes.length).toBeGreaterThan(0);
            for (const node of nodes) {
                const element = node.graphic.element as SVGElement;
                const label = element.getAttribute("aria-label")!;
                expect(element.getAttribute("tabindex")).toBe("-1");
                expect(element.getAttribute("role")).toBe("img");
                expect(label.startsWith(`${node.name}, `)).toBe(true);
                const hasIncoming = label.includes("incoming ");
                const hasOutgoing = label.includes("outgoing ");
                expect(hasIncoming).toBe(type === "dependencywheel" || node.linksTo.length > 0);
                expect(hasOutgoing).toBe(type === "dependencywheel" || node.linksFrom.length > 0);
                expect(label).toMatch(/\d/);
            }
        } finally {
            destroy();
        }
    });
});
