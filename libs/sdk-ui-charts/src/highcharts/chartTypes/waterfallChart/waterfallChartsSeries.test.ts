// (C) 2023-2026 GoodData Corporation

// @vitest-environment node

import { describe, expect, it } from "vitest";

import { ReferenceRecordings } from "@gooddata/reference-workspace";
import { type ScenarioRecording } from "@gooddata/sdk-backend-mockingbird";
import { DefaultColorPalette } from "@gooddata/sdk-ui";
import { type ChartFillType } from "@gooddata/sdk-ui-vis-commons";

import { recordedDataFacade } from "../../../testUtils/recordings.fixture.js";
import { getMVS } from "../_util/chartOptions.test.helpers.js";

import { WaterfallChartColorStrategy } from "./waterfallChartColoring.js";
import { getWaterfallChartSeries } from "./waterfallChartsSeries.js";

const emptyHeaderTitle = "(empty title)";

describe("waterfallChartsSeries", () => {
    describe.each([["solid"], ["outline"], ["pattern"]])("%s chart fill", (chartFill) => {
        it("should render the series correctly when one metric", () => {
            const dv = recordedDataFacade(
                ReferenceRecordings.Scenarios.WaterfallChart.SingleMeasure as unknown as ScenarioRecording,
            );
            const { measureGroup, viewByAttribute } = getMVS(dv);
            const colorStrategy = new WaterfallChartColorStrategy(
                DefaultColorPalette,
                undefined,
                undefined,
                undefined,
                dv,
            );
            const chartSeries = getWaterfallChartSeries(
                dv,
                measureGroup,
                viewByAttribute,
                colorStrategy,
                emptyHeaderTitle,
                { type: chartFill as ChartFillType },
                undefined,
            );

            expect(chartSeries).toMatchSnapshot();
        });

        it("should render the series correctly when one metric and view by", () => {
            const dv = recordedDataFacade(
                ReferenceRecordings.Scenarios.WaterfallChart
                    .SingleMeasureWithViewBy as unknown as ScenarioRecording,
            );
            const { measureGroup, viewByAttribute } = getMVS(dv);
            const colorStrategy = new WaterfallChartColorStrategy(
                DefaultColorPalette,
                undefined,
                undefined,
                undefined,
                dv,
            );
            const chartSeries = getWaterfallChartSeries(
                dv,
                measureGroup,
                viewByAttribute,
                colorStrategy,
                emptyHeaderTitle,
                { type: chartFill as ChartFillType },
                undefined,
            );

            expect(chartSeries).toMatchSnapshot();
        });

        it("should render the series correctly when only metrics", () => {
            const dv = recordedDataFacade(
                ReferenceRecordings.Scenarios.WaterfallChart.MultiMeasures as unknown as ScenarioRecording,
            );
            const { measureGroup, viewByAttribute } = getMVS(dv);
            const colorStrategy = new WaterfallChartColorStrategy(
                DefaultColorPalette,
                undefined,
                undefined,
                undefined,
                dv,
            );
            const chartSeries = getWaterfallChartSeries(
                dv,
                measureGroup,
                viewByAttribute,
                colorStrategy,
                emptyHeaderTitle,
                { type: chartFill as ChartFillType },
                undefined,
            );

            expect(chartSeries).toMatchSnapshot();
        });

        it("should each metrics have different format", () => {
            const dv = recordedDataFacade(
                ReferenceRecordings.Scenarios.WaterfallChart.MultiMeasures as unknown as ScenarioRecording,
            );
            const { measureGroup, viewByAttribute } = getMVS(dv);
            measureGroup.items[0].measureHeaderItem.format = "#,##0.0";
            measureGroup.items[2].measureHeaderItem.format = "#,##0.00%";
            const colorStrategy = new WaterfallChartColorStrategy(
                DefaultColorPalette,
                undefined,
                undefined,
                undefined,
                dv,
            );
            const chartSeries = getWaterfallChartSeries(
                dv,
                measureGroup,
                viewByAttribute,
                colorStrategy,
                emptyHeaderTitle,
                { type: chartFill as ChartFillType },
                undefined,
            );

            expect(chartSeries[0].data[0].format).toBe("#,##0.0");
            expect(chartSeries[0].data[2].format).toBe("#,##0.00%");
        });
    });
});
