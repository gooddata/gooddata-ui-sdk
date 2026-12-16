// (C) 2026 GoodData Corporation

import { render } from "@testing-library/react";
import Highcharts from "highcharts/esm/highcharts.js";
import { describe, expect, it } from "vitest";

import { withIntlForTest } from "@gooddata/sdk-ui";

import { BarChartWith3MetricsAndViewByAttribute } from "../testUtils/fixturesData/BarChartWith3MetricsAndViewByAttribute.fixture.js";
import { localDataView } from "../testUtils/localDataView.fixture.js";

import { ChartTransformation, type IChartTransformationProps } from "./ChartTransformation.js";

const WrappedChartTransformation = withIntlForTest(ChartTransformation);

function createProps(content: string, enableAccessibleTooltip = false): IChartTransformationProps {
    return {
        config: {
            type: "column",
            customTooltip: { enabled: true, content, placement: "above" },
            enableAccessibleTooltip,
        },
        dataView: localDataView(BarChartWith3MetricsAndViewByAttribute),
        drillableItems: [],
        locale: "en-US",
        height: 400,
        width: 600,
        onDrill: () => true,
        onLegendReady: () => {},
        afterRender: () => {},
        onDataTooLarge: () => {},
        onNegativeValues: null,
    };
}

function focusPointAndGetDescription(host: HTMLElement, pointIndex: number) {
    const chart = Highcharts.charts.find((chart) => chart && host.contains(chart.container));
    const point = chart?.series[0].points[pointIndex];
    if (!chart || !point) {
        throw new Error("The chart is not rendered.");
    }
    // happy-dom does not lay out the chart, so the point does not get its element drawn
    point.graphic = chart.renderer.rect(0, 0, 10, 10).attr({ tabindex: -1 }).add();
    point.graphic.element.focus();

    const descriptionId = point.graphic.element.getAttribute("aria-describedby");
    return descriptionId === null ? null : document.getElementById(descriptionId)?.textContent;
}

describe("ChartTransformation custom tooltip description", () => {
    it("describes points by the current custom tooltip text after it is edited or cleared", () => {
        const { container, rerender } = render(<WrappedChartTransformation {...createProps("Tier: Gold")} />);
        expect(focusPointAndGetDescription(container, 0)).toBe("Tier: Gold.");

        rerender(<WrappedChartTransformation {...createProps("Tier: Silver")} />);
        expect(focusPointAndGetDescription(container, 1)).toBe("Tier: Silver.");

        rerender(<WrappedChartTransformation {...createProps("")} />);
        expect(focusPointAndGetDescription(container, 2)).toBeNull();
    });

    it.each([false, true])(
        "describes points by a custom tooltip turned on after the chart is shown, accessible tooltip %s",
        (enableAccessibleTooltip) => {
            const { container, rerender } = render(
                <WrappedChartTransformation {...createProps("", enableAccessibleTooltip)} />,
            );
            expect(focusPointAndGetDescription(container, 0)).toBeNull();

            rerender(<WrappedChartTransformation {...createProps("Tier: Gold", enableAccessibleTooltip)} />);
            expect(focusPointAndGetDescription(container, 1)).toBe("Tier: Gold.");
        },
    );
});
