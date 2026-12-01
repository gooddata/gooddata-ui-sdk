// (C) 2007-2026 GoodData Corporation

import { render } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ReferenceMd, ReferenceRecordings } from "@gooddata/reference-workspace";
import { type ScenarioRecording } from "@gooddata/sdk-backend-mockingbird";
import { measureLocalId } from "@gooddata/sdk-model";
import { DataViewFacade, IntlWrapper, VisualizationTypes, withIntlForTest } from "@gooddata/sdk-ui";
import { OverlayZIndexContext } from "@gooddata/sdk-ui-kit";

import { type IChartConfig } from "../interfaces/chartConfig.js";
import { PieChartWithMetricsOnlyFundata } from "../testUtils/fixturesData/PieChartWithMetricsOnlyFundata.fixture.js";
import { localDataView } from "../testUtils/localDataView.fixture.js";
import { recordedDataFacade } from "../testUtils/recordings.fixture.js";

import { HighChartsRenderer } from "./adapter/HighChartsRenderer.js";
import { ChartTransformation } from "./ChartTransformation.js";
import { BOTTOM, MIDDLE, TOP } from "./constants/alignments.js";
import { type ISeriesItem } from "./typings/unsafe.js";

const BarChartNoAttributes = recordedDataFacade(
    ReferenceRecordings.Scenarios.BarChart.SingleMeasure as unknown as ScenarioRecording,
);
const BarChartView = recordedDataFacade(
    ReferenceRecordings.Scenarios.BarChart.SingleMeasureWithViewBy as unknown as ScenarioRecording,
);
const BarChartMultipleMeasures = recordedDataFacade(
    ReferenceRecordings.Scenarios.BarChart.ArithmeticMeasures as unknown as ScenarioRecording,
);
const BarChartTwoMeasures = recordedDataFacade(
    ReferenceRecordings.Scenarios.BarChart.TwoMeasuresWithViewBy as unknown as ScenarioRecording,
);
const BarChartViewAndStack = recordedDataFacade(
    ReferenceRecordings.Scenarios.BarChart.SingleMeasureWithViewByAndStackBy as unknown as ScenarioRecording,
);
const PieChartSingleMeasure = recordedDataFacade(
    ReferenceRecordings.Scenarios.PieChart.SingleMeasure as unknown as ScenarioRecording,
);
const pieChartWithMetricsOnlyFundata = DataViewFacade.for(localDataView(PieChartWithMetricsOnlyFundata));

const customColorPalette = [
    {
        guid: "black",
        fill: {
            r: 0,
            g: 0,
            b: 0,
        },
    },
    {
        guid: "red",
        fill: {
            r: 255,
            g: 0,
            b: 0,
        },
    },
];

/**
 * This mock enables us to test props as parameters of the called chart function
 */
vi.mock("./adapter/HighChartsRenderer", () => ({
    HighChartsRenderer: vi.fn(() => null),
    // ChartTransformation only forwards these to HighChartsRenderer, which is stubbed out above, so they
    // are never invoked. Stubbing them (instead of spreading importActual) keeps the real module - and its
    // highcharts-react/react-measure dependencies - out of the test's import graph.
    renderChart: vi.fn(),
    renderLegend: vi.fn(),
}));

/**
 * Created once for the whole file: withIntlForTest builds a brand new component type (and with it a
 * fresh IntlProvider / message cache) on every call, so building it per test only adds work.
 */
const WrappedChartTransformation = withIntlForTest(ChartTransformation);

describe("ChartTransformation", () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    const defaultProps = {
        dataView: BarChartNoAttributes.dataView,
        config: {
            type: "column",
            legend: {
                enabled: true,
                position: "right",
            },
            legendLayout: "horizontal",
        },
        onDataTooLarge: () => {},
        onNegativeValues: () => {},
    };

    function createComponent(customProps: any = {}) {
        const props = { ...defaultProps, ...customProps };
        return <WrappedChartTransformation {...props} />;
    }

    it("should use custom renderer", () => {
        const renderer = vi.fn().mockReturnValue(<div />);
        render(createComponent({ renderer }));
        expect(renderer).toHaveBeenCalledTimes(1);
    });

    it("should use highcharts renderer", () => {
        render(createComponent());
        expect(HighChartsRenderer).toHaveBeenCalledTimes(1);
    });

    it.each([["solid"], ["pattern"], ["outline"], [undefined]])(
        "should use custom color palette with %s fill",
        (fill) => {
            let colors: { color: string; borderColor: string }[] = [];
            const renderer = (params: any) => {
                colors = params.chartOptions.data.series.map((series: ISeriesItem) => ({
                    color: series.color,
                    borderColor: series.borderColor,
                }));
                return <div />;
            };
            const componentProps = {
                renderer,
                dataView: BarChartViewAndStack.dataView,
                config: {
                    ...defaultProps.config,
                    colorPalette: customColorPalette,
                    fill: fill,
                },
            };
            render(createComponent(componentProps));
            expect(colors).toMatchSnapshot();
        },
    );

    describe("tooltip z-index", () => {
        function renderTooltipZIndex(config: IChartConfig, containingOverlayZIndex?: number) {
            const renderer = vi.fn().mockReturnValue(<div />);
            render(
                <OverlayZIndexContext.Provider value={containingOverlayZIndex}>
                    {createComponent({ renderer, config: { ...defaultProps.config, ...config } })}
                </OverlayZIndexContext.Provider>,
            );
            return renderer.mock.calls[0][0].hcOptions.tooltip.style.zIndex;
        }

        it("should use the charts default outside of any overlay", () => {
            expect(renderTooltipZIndex({})).toBe(3005);
        });

        it("should place the tooltip one above the containing overlay", () => {
            expect(renderTooltipZIndex({}, 5001)).toBe(5002);
        });

        it("should prefer the z-index from the chart config over the containing overlay", () => {
            expect(renderTooltipZIndex({ tooltip: { zIndex: 42 } }, 5001)).toBe(42);
        });
    });

    describe("Legend config", () => {
        const defaultConfig = {
            type: "column",
            legend: {
                enabled: true,
            },
        };
        let pushData: any;
        function createChartRendererProps(executionData = BarChartViewAndStack, config: IChartConfig = {}) {
            const renderer = vi.fn().mockReturnValue(<div />);
            pushData = vi.fn();
            render(
                createComponent({
                    renderer,
                    // oxlint-disable-next-line @typescript-eslint/no-misused-spread
                    ...executionData,
                    config: {
                        ...config,
                        type: config.type || defaultConfig.type,
                    },
                    pushData,
                }),
            );
            return renderer.mock.calls[0][0];
        }

        it("should be always disabled for single series and push this info out", () => {
            const passedProps = createChartRendererProps(BarChartView);
            expect(passedProps.legend.enabled).toEqual(false);

            expect(pushData).toMatchSnapshot();
        });

        it("should be enabled & on the top by default and push this info out", () => {
            const passedProps = createChartRendererProps(BarChartMultipleMeasures);
            expect(passedProps.legend.enabled).toEqual(true);
            expect(passedProps.legend.position).toEqual(TOP);

            expect(pushData).toMatchSnapshot();
        });

        it("should be able to disable default", () => {
            const passedProps = createChartRendererProps(BarChartMultipleMeasures, {
                legend: {
                    enabled: false,
                },
            });
            expect(passedProps.legend.enabled).toEqual(false);
        });
    });

    describe("onDataTooLarge", () => {
        // Only the wiring is under test here: the transformation builds the full chart options before it
        // validates them, so every extra series costs time. The limit itself is covered in chartLimits.test.ts.
        it.each([1001])(
            "rejects a line chart with %i segments before invoking its renderer",
            (seriesCount) => {
                const { dataView } = recordedDataFacade(
                    ReferenceRecordings.Scenarios.LineChart
                        .SingleMeasureWithTrendByAndSegmentBy as unknown as ScenarioRecording,
                );
                const onDataTooLarge = vi.fn();
                const renderer = vi.fn().mockReturnValue(<div />);
                const segmentHeaders = Array.from({ length: seriesCount }, (_, index) => ({
                    attributeHeaderItem: { uri: `segment-${index}`, name: `Segment ${index}` },
                }));

                render(
                    createComponent({
                        dataView: localDataView({
                            definition: dataView.definition,
                            response: { executionResponse: { dimensions: dataView.result.dimensions } },
                            result: {
                                executionResult: {
                                    data: Array.from({ length: seriesCount }, () => dataView.data[0]),
                                    headerItems: [[segmentHeaders], dataView.headerItems[1]],
                                    paging: {
                                        count: [seriesCount, dataView.count[1]],
                                        offset: [0, 0],
                                        total: [seriesCount, dataView.totalCount[1]],
                                    },
                                },
                            },
                        }),
                        config: { type: VisualizationTypes.LINE },
                        onDataTooLarge,
                        renderer,
                    }),
                );

                expect(onDataTooLarge).toHaveBeenCalledExactlyOnceWith(
                    expect.anything(),
                    `Series limit: 1000 actual: ${seriesCount}.`,
                );
                expect(renderer).not.toHaveBeenCalled();
            },
        );

        it("should be invoked if data series is over limit", () => {
            const onDataTooLarge = vi.fn();
            const props = {
                // oxlint-disable-next-line @typescript-eslint/no-misused-spread
                ...BarChartMultipleMeasures,
                onDataTooLarge,
                config: {
                    ...defaultProps.config,
                    limits: {
                        series: 1,
                    },
                },
            };
            render(createComponent(props));
            expect(onDataTooLarge).toHaveBeenCalledTimes(1);
        });

        it("should be invoked if data categories is over limit", () => {
            const onDataTooLarge = vi.fn();
            const props = {
                // oxlint-disable-next-line @typescript-eslint/no-misused-spread
                ...BarChartMultipleMeasures,
                onDataTooLarge,
                config: {
                    ...defaultProps.config,
                    limits: {
                        categories: 1,
                    },
                },
            };
            render(createComponent(props));
            expect(onDataTooLarge).toHaveBeenCalledTimes(1);
        });

        it("should be invoked on component mount", () => {
            const onDataTooLarge = vi.fn();
            const props = {
                // oxlint-disable-next-line @typescript-eslint/no-misused-spread
                ...BarChartMultipleMeasures,
                onDataTooLarge,
                config: {
                    ...defaultProps.config,
                    limits: {
                        series: 1,
                    },
                },
            };
            render(createComponent(props));
            expect(HighChartsRenderer).toHaveBeenCalledTimes(0);
            expect(onDataTooLarge).toHaveBeenCalledTimes(1);
        });
    });

    describe("onNegativeValues", () => {
        const pieChartPropsWithNegativeValue = {
            dataView: pieChartWithMetricsOnlyFundata.dataView,
            config: {
                ...defaultProps.config,
                type: "pie",
            },
        };

        it("should be invoked if pie chart data contains a negative value", () => {
            const onNegativeValues = vi.fn();
            const props = {
                onNegativeValues,
                ...pieChartPropsWithNegativeValue,
            };
            render(createComponent(props));
            expect(onNegativeValues).toHaveBeenCalledTimes(1);
        });

        it("should not be invoke on other than pie charts", () => {
            const onNegativeValues = vi.fn();
            const props = {
                onNegativeValues,
                ...pieChartPropsWithNegativeValue,
                config: {
                    ...defaultProps.config,
                    type: "column",
                },
            };
            render(createComponent(props));
            expect(onNegativeValues).toHaveBeenCalledTimes(0);
        });

        it("should not be invoked if data is too large as well", () => {
            const onNegativeValues = vi.fn();
            const props = {
                onNegativeValues,
                ...pieChartPropsWithNegativeValue,
                config: {
                    ...defaultProps.config,
                    type: "pie",
                    limits: {
                        categories: 1,
                    },
                },
            };
            render(createComponent(props));
            expect(onNegativeValues).toHaveBeenCalledTimes(0);
        });

        it("should be invoked on component mount", () => {
            const onNegativeValues = vi.fn();
            const props = {
                onNegativeValues,
                ...pieChartPropsWithNegativeValue,
            };
            render(createComponent(props));
            expect(HighChartsRenderer).toHaveBeenCalledTimes(0);
            expect(onNegativeValues).toHaveBeenCalledTimes(1);
        });
    });

    const AlignableCharts: Array<[string]> = [[VisualizationTypes.PIE], [VisualizationTypes.DONUT]];

    describe.each(AlignableCharts)("%s chart alignments", (type: string) => {
        function renderComponent(chartConfig: IChartConfig) {
            const props = {
                // oxlint-disable-next-line @typescript-eslint/no-misused-spread
                ...PieChartSingleMeasure,
                config: {
                    type,
                    ...chartConfig,
                },
                onDataTooLarge: () => {},
            };
            return render(createComponent(props));
        }

        it.each([[TOP], [MIDDLE], [BOTTOM]])("should props.verticalAlign be %s", (verticalAlign: string) => {
            renderComponent({ chart: { verticalAlign } });
            expect(HighChartsRenderer).toHaveBeenCalledWith(
                expect.objectContaining({ chartOptions: expect.objectContaining({ verticalAlign }) }),
                undefined,
            );
        });

        it("should props.verticalAlign be undefined", () => {
            renderComponent({});
            expect(HighChartsRenderer).toHaveBeenCalledWith(
                expect.objectContaining({
                    chartOptions: expect.objectContaining({ verticalAlign: undefined }),
                }),
                undefined,
            );
        });
    });

    describe("axis labels alignment on dual bar chart", () => {
        function createComponent(chartConfig: IChartConfig) {
            const props = {
                dataView: BarChartTwoMeasures.dataView,
                config: {
                    type: VisualizationTypes.BAR,
                    ...chartConfig,
                },
                onDataTooLarge: () => {},
            };
            return render(
                <IntlWrapper>
                    <ChartTransformation {...(props as any)} />
                </IntlWrapper>,
            );
        }

        it("should align secondary Y axis labels to left", () => {
            const chartConfig: IChartConfig = {
                secondary_xaxis: {
                    measures: [measureLocalId(ReferenceMd.Won)],
                    rotation: "90",
                },
            };
            createComponent(chartConfig);

            expect(HighChartsRenderer).toHaveBeenCalledWith(
                expect.objectContaining({
                    hcOptions: expect.objectContaining({
                        yAxis: expect.arrayContaining([
                            expect.anything(),
                            expect.objectContaining({
                                labels: expect.objectContaining({ align: "left", y: undefined }),
                            }),
                        ]),
                    }),
                }),
                undefined,
            );
        });

        it("should align Y axis label to right and secondary Y axis labels to left", () => {
            const chartConfig: IChartConfig = {
                xaxis: {
                    rotation: "90",
                },
                secondary_xaxis: {
                    measures: [measureLocalId(ReferenceMd.Won)],
                    rotation: "90",
                },
            };
            createComponent(chartConfig);

            expect(HighChartsRenderer).toHaveBeenCalledWith(
                expect.objectContaining({
                    hcOptions: expect.objectContaining({
                        yAxis: expect.arrayContaining([
                            expect.objectContaining({
                                labels: expect.objectContaining({ align: "right", y: 8 }),
                            }),
                            expect.objectContaining({
                                labels: expect.objectContaining({ align: "left", y: undefined }),
                            }),
                        ]),
                    }),
                }),
                undefined,
            );
        });

        it("should not align secondary Y axis labels to left on other charts", () => {
            const chartConfig: IChartConfig = {
                type: VisualizationTypes.COLUMN,
                secondary_yaxis: {
                    measures: [measureLocalId(ReferenceMd.Won)],
                    rotation: "90",
                },
            };
            createComponent(chartConfig);

            expect(HighChartsRenderer).toHaveBeenCalledWith(
                expect.objectContaining({
                    hcOptions: expect.objectContaining({
                        yAxis: expect.arrayContaining([
                            expect.anything(),
                            expect.objectContaining({
                                labels: expect.not.objectContaining({ align: "left" }),
                            }),
                        ]),
                    }),
                }),
                undefined,
            );
        });
    });
});
