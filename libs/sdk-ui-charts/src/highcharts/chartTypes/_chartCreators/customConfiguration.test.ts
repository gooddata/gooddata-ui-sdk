// (C) 2007-2026 GoodData Corporation

import { type PlotBarDataLabelsOptions, type PlotBubbleDataLabelsOptions } from "highcharts";
import { describe, expect, it, onTestFinished, vi } from "vitest";

import { VisualizationTypes } from "@gooddata/sdk-ui";
import { _omit, _set } from "@gooddata/util";

import { type IChartConfig, type IDataLabelsConfig } from "../../../interfaces/chartConfig.js";
import {
    type IChartOptions,
    type IPointData,
    type ISeriesDataItem,
    type ITooltipFactory,
    type IUnsafeTooltipPositionerPointObject,
} from "../../typings/unsafe.js";
import {
    supportedStackingAttributesChartTypes,
    supportedTooltipFollowPointerChartTypes,
} from "../_chartOptions/chartCapabilities.js";
import { immutableSet } from "../_util/common.js";

import { makeCtx as makeConfiguratorCtx } from "./configurator.test.utils.js";
import {
    TOOLTIP_PADDING,
    TOOLTIP_VIEWPORT_MARGIN_TOP,
    escapeCategories,
    formatOverlapping,
    formatOverlappingForParentAttribute,
    getCustomizedConfiguration,
    getFormatterProperty,
    getTooltipPositionInChartContainer,
    getTooltipPositionInViewPort,
    percentageDataLabelFormatter,
} from "./customConfiguration.js";
import { getChartHighlightingConfiguration } from "./getChartHighlightingConfiguration.js";
import { makeCtx, makeDrillConfig } from "./highchartsOptions.test.utils.js";

function getData(dataValues: Partial<ISeriesDataItem>[]) {
    return {
        series: [
            {
                color: "rgb(0, 0, 0)",
                name: "<b>aaa</b>",
                data: dataValues,
            },
        ],
    };
}

function getChartZoomConfig(chartConfig: any): void {
    return {
        ...chartConfig,
        zooming: {
            type: "x",
        },
        panKey: "shift",
        panning: {
            enabled: true,
        },
        resetZoomButton: {
            theme: {
                style: {
                    display: "none",
                },
            },
        },
    };
}

/**
 * Many tests here use `result.xAxis[0]` and similar in the code. The trouble is that `xAxis` can also be a non
 * array (i.e. XAxisOptions and not XAxisOptions[]) per Highcharts types, which in turn creates type errors for
 * such expressions. Developers are then resorting to casting the whole result of `getCustomizedConfiguration()`
 * to any, which is not ideal for catching typos/errors or having proper intellisense.
 *
 * The following function asserts that the provided expression is an array and then provides proper typing
 * inference without casting.
 */
function assertArray(value: unknown): asserts value is unknown[] {
    expect(Array.isArray(value)).toBe(true);
}

const chartOptions: IChartOptions = {
    type: VisualizationTypes.LINE,
    yAxes: [{ label: "atitle" }],
    xAxes: [{ label: "xtitle" }],
    data: getData([
        {
            name: "<b>bbb</b>",
            y: 10,
        },
        null as any,
    ]),
};

describe("getCustomizedConfiguration", () => {
    it("should escape series names", () => {
        const result = getCustomizedConfiguration(makeCtx({ chartOptions }));
        expect(result.series![0].name).toEqual("&lt;b&gt;aaa&lt;/b&gt;");
    });

    it("should escape data items in series", () => {
        const result = getCustomizedConfiguration(makeCtx({ chartOptions }));
        const serie: any = result.series![0];
        const point: any = serie.data[0];
        expect(point.name).toEqual("&lt;b&gt;bbb&lt;/b&gt;");
    });

    it('should handle "%" format on axis and use label formatter', () => {
        const chartOptionsWithFormat = immutableSet(chartOptions, "yAxes[0].format", "0.00 %");
        const resultWithoutFormat = getCustomizedConfiguration(makeCtx({ chartOptions }));
        const resultWithFormat = getCustomizedConfiguration(
            makeCtx({ chartOptions: chartOptionsWithFormat }),
        );

        assertArray(resultWithoutFormat.yAxis);
        expect(resultWithoutFormat.yAxis[0].labels!.formatter).toBeUndefined();
        expect(resultWithFormat.yAxis).toMatchObject([{ labels: { formatter: expect.any(Function) } }]);
    });

    it("should set formatter for xAxis labels to prevent overlapping for bar chart with 90 rotation", () => {
        const result = getCustomizedConfiguration(
            makeCtx({
                chartOptions: {
                    ...chartOptions,
                    type: "bar",
                    xAxisProps: {
                        rotation: "90",
                    },
                },
            }),
        );

        expect(result.xAxis).toMatchObject([{ labels: { formatter: formatOverlapping } }]);
    });

    it("should set formatter for xAxis labels to prevent overlapping for stacking bar chart with 90 rotation", () => {
        const result = getCustomizedConfiguration(
            makeCtx({
                chartOptions: {
                    ...chartOptions,
                    isViewByTwoAttributes: true,
                    type: "bar",
                    xAxisProps: {
                        rotation: "90",
                    },
                },
            }),
        );

        expect(result.xAxis).toMatchObject([{ labels: { formatter: formatOverlappingForParentAttribute } }]);
    });

    it("shouldn't set formatter for xAxis by default", () => {
        const result = getCustomizedConfiguration(makeCtx({ chartOptions }));

        assertArray(result.xAxis);
        expect(result.xAxis[0].labels!.formatter).toBeUndefined();
    });

    it("should set connectNulls for stacked Area chart", () => {
        const result = getCustomizedConfiguration(
            makeCtx({
                chartOptions: {
                    ...chartOptions,
                    type: VisualizationTypes.AREA,
                    stacking: "normal",
                },
            }),
        );

        expect(result.plotOptions!.series!.connectNulls).toBeTruthy();
    });

    it("should NOT set connectNulls for NON stacked Area chart", () => {
        const result = getCustomizedConfiguration(
            makeCtx({
                chartOptions: {
                    ...chartOptions,
                    type: VisualizationTypes.AREA,
                    stacking: null,
                },
            }),
        );

        expect(result.plotOptions!.series).toEqual({});
    });

    it("should set load event in configuration", () => {
        const result = getCustomizedConfiguration(makeCtx({ chartOptions }));

        expect(result.chart!.events).toEqual({ load: expect.any(Function) });
    });

    it("should NOT set stacking for the Area chart only has one metric", () => {
        const result = getCustomizedConfiguration(
            makeCtx({
                chartOptions: {
                    ...chartOptions,
                    type: VisualizationTypes.AREA,
                    stacking: "normal",
                },
                chartConfig: { continuousLine: { enabled: true } },
            }),
        );

        expect(result.plotOptions!.series!.stacking).toBeUndefined();
    });

    it("should set stacking for the Area chart has more than one metric", () => {
        const result = getCustomizedConfiguration(
            makeCtx({
                chartOptions: {
                    ...chartOptions,
                    type: VisualizationTypes.AREA,
                    stacking: "normal",
                    data: {
                        series: [
                            {
                                color: "rgb(20,178,226)",
                                data: ["45", "56"],
                                name: "Sum of Value",
                            },
                            {
                                color: "rgb(20,178,226)",
                                data: ["45", "56"],
                                name: "Sum of Value1",
                            },
                        ],
                    },
                },
                chartConfig: { continuousLine: { enabled: true } },
            }),
        );

        expect(result.plotOptions!.series!.stacking).toBe("normal");
    });

    it("should set stacking for the Combo chart has the primary chart type is Area", () => {
        const result = getCustomizedConfiguration(
            makeCtx({
                chartOptions: {
                    ...chartOptions,
                    type: VisualizationTypes.COMBO,
                    stacking: "normal",
                },
                chartConfig: { continuousLine: { enabled: true }, primaryChartType: "area" },
            }),
        );

        expect(result.plotOptions!.series!.stacking).toBe("normal");
    });

    it("should set stacking for the chart if the stackingMeasures is true", () => {
        const result = getCustomizedConfiguration(
            makeCtx({
                chartOptions: {
                    ...chartOptions,
                    type: VisualizationTypes.AREA,
                    stacking: "normal",
                },
                chartConfig: { continuousLine: { enabled: true }, stackMeasures: true },
            }),
        );

        expect(result.plotOptions!.series!.stacking).toBe("normal");
    });

    it("should NOT set stacking for the Combo chart has the secondary chart type is Area", () => {
        const result = getCustomizedConfiguration(
            makeCtx({
                chartOptions: {
                    ...chartOptions,
                    type: VisualizationTypes.COMBO,
                    stacking: "normal",
                },
                chartConfig: { continuousLine: { enabled: true }, secondaryChartType: "area" },
            }),
        );

        expect(result.plotOptions!.series!.stacking).toBeUndefined();
    });

    it("should NOT set connectNulls for stacked Line chart", () => {
        const result = getCustomizedConfiguration(
            makeCtx({
                chartOptions: {
                    ...chartOptions,
                    stacking: "normal",
                },
            }),
        );

        expect(result.plotOptions!.series!.connectNulls).toBeUndefined();
    });

    describe("getAxesConfiguration", () => {
        it("should set Y axis configuration from properties", () => {
            const result = getCustomizedConfiguration(
                makeCtx({
                    chartOptions: {
                        ...chartOptions,
                        yAxisProps: {
                            min: "20",
                            max: "30",
                            labelsEnabled: false,
                            visible: false,
                        },
                    },
                }),
            );

            const expectedResult = {
                min: 20,
                max: 30,
                labels: {
                    enabled: false,
                },
                title: {
                    text: "",
                },
            };
            expect(result.yAxis).toMatchObject([expectedResult]);
        });

        it("should set X axis configurations from properties", () => {
            const result = getCustomizedConfiguration(
                makeCtx({
                    chartOptions: {
                        ...chartOptions,
                        xAxisProps: {
                            visible: false,
                            labelsEnabled: false,
                            rotation: "60",
                        },
                    },
                }),
            );

            const expectedResult = {
                title: {
                    text: null,
                },
                labels: {
                    enabled: false,
                    rotation: -60,
                },
            };

            expect(result.xAxis).toMatchObject([expectedResult]);
        });

        it("should not set chart and X axis configurations when the zooming is disabled", () => {
            const result = getCustomizedConfiguration(
                makeCtx({
                    chartOptions: {
                        ...chartOptions,
                    },
                    chartConfig: {
                        zoomInsight: false,
                    },
                }),
            );

            assertArray(result.xAxis);
            expect(result.xAxis[0].minRange).toBeUndefined();
            expect(_omit(result.chart, "events")).toEqual({});
        });

        it("should set chart and X axis configurations with the minRange = 2 when the zooming is enabled and the categories are larger than 2", () => {
            const result = getCustomizedConfiguration(
                makeCtx({
                    chartOptions: {
                        ...chartOptions,
                        data: {
                            ...chartOptions.data,
                            categories: [["column 1"], ["column 2"], ["column 3"]],
                        },
                    },
                    chartConfig: {
                        zoomInsight: true,
                    },
                }),
            );
            const expectedResult = {
                minRange: 2,
            };
            const chartResult = getChartZoomConfig(result.chart);

            expect(result.xAxis).toMatchObject([expectedResult]);
            expect(result.chart).toEqual(chartResult);
        });

        it("should set chart and X axis configurations with the minRange is default value (undefined) when the zooming is enabled and the categories <= 2", () => {
            const result = getCustomizedConfiguration(
                makeCtx({
                    chartOptions: {
                        ...chartOptions,
                        data: {
                            ...chartOptions.data,
                            categories: [["column 1", "column 2"]],
                        },
                    },
                    chartConfig: {
                        zoomInsight: true,
                    },
                }),
            );
            const chartResult = getChartZoomConfig(result.chart);

            assertArray(result.xAxis);
            expect(result.xAxis[0].minRange).toBeUndefined();
            expect(result.chart).toEqual(chartResult);
        });

        it("should set X axis configurations with style", () => {
            const result = getCustomizedConfiguration(makeCtx({ chartOptions }));
            assertArray(result.xAxis);
            expect(result.xAxis[0].title?.style).toEqual({
                color: "#6a737d",
                font: '14px gdcustomfont, Avenir, "Helvetica Neue", Arial, sans-serif',
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
            });
        });

        it("should enable axis label for scatter plot when x and y are not set", () => {
            const result = getCustomizedConfiguration(
                makeCtx({
                    chartOptions: {
                        ...chartOptions,
                        type: VisualizationTypes.SCATTER,
                    },
                }),
            );

            const expectedXAxisResult = {
                labels: {
                    enabled: true,
                },
            };
            const expectedYAxisResult = {
                labels: {
                    enabled: true,
                },
            };

            expect(result.xAxis).toMatchObject([expectedXAxisResult]);
            expect(result.yAxis).toMatchObject([expectedYAxisResult]);
        });

        it("should disable xAxis labels when x axis is disabled in scatter", () => {
            const result = getCustomizedConfiguration(
                makeCtx({
                    chartOptions: {
                        ...chartOptions,
                        xAxisProps: {
                            visible: false,
                        },
                        type: VisualizationTypes.SCATTER,
                    },
                }),
            );

            const expectedXAxisResult = {
                labels: {
                    enabled: false,
                },
            };
            const expectedYAxisResult = {
                labels: {
                    enabled: true,
                },
            };

            expect(result.xAxis).toMatchObject([expectedXAxisResult]);
            expect(result.yAxis).toMatchObject([expectedYAxisResult]);
        });

        it("should disable labels when labels are disabled in bubble", () => {
            const result = getCustomizedConfiguration(
                makeCtx({
                    chartOptions: {
                        ...chartOptions,
                        xAxisProps: {
                            labelsEnabled: false,
                        },
                        type: VisualizationTypes.BUBBLE,
                    },
                }),
            );

            const expectedXAxisResult = {
                labels: {
                    enabled: false,
                },
            };
            const expectedYAxisResult = {
                labels: {
                    enabled: true,
                },
            };

            expect(result.xAxis).toMatchObject([expectedXAxisResult]);
            expect(result.yAxis).toMatchObject([expectedYAxisResult]);
        });

        it("should enable labels for heatmap when categories are not empty", () => {
            const result = getCustomizedConfiguration(
                makeCtx({
                    chartOptions: {
                        ...chartOptions,
                        data: {
                            ...chartOptions.data,
                            categories: [["c1", "c2"]],
                        },
                        type: VisualizationTypes.HEATMAP,
                    },
                }),
            );

            const expectedXAxisResult = {
                labels: {
                    enabled: true,
                },
            };
            const expectedYAxisResult = {
                labels: {
                    enabled: true,
                },
            };

            expect(result.xAxis).toMatchObject([expectedXAxisResult]);
            expect(result.yAxis).toMatchObject([expectedYAxisResult]);
        });

        it("should disable lables for heatmap when categories are empty", () => {
            const result = getCustomizedConfiguration(
                makeCtx({
                    chartOptions: {
                        ...chartOptions,
                        data: {
                            ...chartOptions.data,
                            categories: [],
                        },
                        type: VisualizationTypes.HEATMAP,
                    },
                }),
            );

            const expectedXAxisResult = {
                labels: {
                    enabled: false,
                },
            };
            const expectedYAxisResult = {
                labels: {
                    enabled: false,
                },
            };

            expect(result.xAxis).toMatchObject([expectedXAxisResult]);
            expect(result.yAxis).toMatchObject([expectedYAxisResult]);
        });

        it("should set extremes for y axis when x axis scale changed", () => {
            const result = getCustomizedConfiguration(
                makeCtx({
                    chartOptions: {
                        ...chartOptions,
                        xAxisProps: {
                            min: "20",
                            max: "30",
                        },
                    },
                }),
            );

            const expectedPlotOptions = {
                getExtremesFromAll: true,
            };
            expect(result.plotOptions!.series).toEqual(expectedPlotOptions);
        });

        it("should set axis line width to 1 in scatter plot when axis is enabled", () => {
            const result = getCustomizedConfiguration(
                makeCtx({
                    chartOptions: {
                        ...chartOptions,
                        yAxisProps: {
                            visible: true,
                        },
                        xAxisProps: {
                            visible: true,
                        },
                        type: VisualizationTypes.SCATTER,
                    },
                }),
            );

            assertArray(result.xAxis);
            assertArray(result.yAxis);
            expect(result.xAxis[0].lineWidth).toEqual(1);
            expect(result.yAxis[0].lineWidth).toEqual(1);
        });

        it("should not set axis line when in column and axis is enabled", () => {
            const result = getCustomizedConfiguration(
                makeCtx({
                    chartOptions: {
                        ...chartOptions,
                        yAxisProps: {
                            visible: true,
                        },
                        xAxisProps: {
                            visible: true,
                        },
                        type: VisualizationTypes.COLUMN,
                    },
                }),
            );

            assertArray(result.xAxis);
            assertArray(result.yAxis);
            expect(result.xAxis[0].lineWidth).toBeUndefined();
            expect(result.yAxis[0].lineWidth).toBeUndefined();
        });

        it("should set axis line width to 0 when axis is disabled", () => {
            const result = getCustomizedConfiguration(
                makeCtx({
                    chartOptions: {
                        ...chartOptions,
                        yAxisProps: {
                            visible: false,
                        },
                        xAxisProps: {
                            visible: false,
                        },
                    },
                }),
            );

            expect(result.xAxis).toMatchObject([{ lineWidth: 0 }]);
            expect(result.yAxis).toMatchObject([{ lineWidth: 0 }]);
        });

        it("should set attribute axis title when chart config 'enableJoinedAttributeAxisName' is true", () => {
            const result = getCustomizedConfiguration(
                makeCtx({
                    chartOptions: {
                        ...chartOptions,
                        type: VisualizationTypes.BAR,
                        isViewByTwoAttributes: true,
                    },
                    chartConfig: {
                        enableJoinedAttributeAxisName: true,
                    },
                }),
            );

            expect(result.xAxis).toMatchObject([{ title: { text: chartOptions.xAxes![0].label } }]);
        });
    });

    describe("gridline configuration", () => {
        it("should set gridline width to 0 when grid is disabled", () => {
            const result = getCustomizedConfiguration(
                makeCtx({ chartOptions: { ...chartOptions, grid: { enabled: false } } }),
            );
            expect(result.yAxis).toMatchObject([{ gridLineWidth: 0 }]);
        });

        it("should set gridline width on xAxis on 1 for Scatterplot when enabled", () => {
            const customConfig = { grid: { enabled: true }, type: VisualizationTypes.SCATTER };
            const result = getCustomizedConfiguration(
                makeCtx({ chartOptions: { ...chartOptions, ...customConfig } }),
            );
            expect(result.xAxis).toMatchObject([{ gridLineWidth: 1 }]);
        });

        it("should set gridline width on xAxis on 1 for Bubblechart when enabled", () => {
            const customConfig = { grid: { enabled: true }, type: VisualizationTypes.BUBBLE };
            const result = getCustomizedConfiguration(
                makeCtx({ chartOptions: { ...chartOptions, ...customConfig } }),
            );
            expect(result.xAxis).toMatchObject([{ gridLineWidth: 1 }]);
        });

        it("should set gridline width on xAxis on 0 for Scatterplot when disabled", () => {
            const customConfig = { grid: { enabled: false }, type: VisualizationTypes.SCATTER };
            const result = getCustomizedConfiguration(
                makeCtx({ chartOptions: { ...chartOptions, ...customConfig } }),
            );
            expect(result.xAxis).toMatchObject([{ gridLineWidth: 0 }]);
        });

        it("should set gridline width on xAxis on 0 for Bubblechart when disabled", () => {
            const customConfig = { grid: { enabled: false }, type: VisualizationTypes.BUBBLE };
            const result = getCustomizedConfiguration(
                makeCtx({ chartOptions: { ...chartOptions, ...customConfig } }),
            );
            expect(result.xAxis).toMatchObject([{ gridLineWidth: 0 }]);
        });
    });

    describe("labels configuration", () => {
        it("should set two levels labels for multi-level treemap", () => {
            const result = getCustomizedConfiguration(
                makeCtx({
                    chartOptions: {
                        ...chartOptions,
                        type: VisualizationTypes.TREEMAP,
                        stacking: "normal",
                    },
                }),
            );

            const treemapConfig = result.plotOptions!.treemap;
            expect(treemapConfig!.levels!.length).toEqual(2);
        });

        it("should set one level labels for single-level treemap", () => {
            const result = getCustomizedConfiguration(
                makeCtx({
                    chartOptions: {
                        ...chartOptions,
                        type: VisualizationTypes.TREEMAP,
                        stacking: null,
                    },
                }),
            );

            const treemapConfig = result.plotOptions!.treemap;
            expect(treemapConfig!.levels!.length).toEqual(1);
        });

        it("should set global HCH dataLabels config according user config for treemap", () => {
            const result = getCustomizedConfiguration(
                makeCtx({
                    chartOptions: {
                        ...chartOptions,
                        type: VisualizationTypes.TREEMAP,
                        stacking: null,
                    },
                    chartConfig: {
                        dataLabels: {
                            visible: true,
                        },
                    },
                }),
            );

            const treemapConfig = result.plotOptions!.treemap;
            expect(treemapConfig!.dataLabels).toEqual({
                allowOverlap: true,
                enabled: true,
            });
        });

        describe("bubble dataLabels formatter", () => {
            function setMinMax(
                obj: any,
                xAxisMin: number,
                xAxisMax: number,
                yAxisMin: number,
                yAxisMax: number,
            ) {
                _set(obj, "series.xAxis.min", xAxisMin);
                _set(obj, "series.xAxis.max", xAxisMax);
                _set(obj, "series.yAxis.min", yAxisMin);
                _set(obj, "series.yAxis.max", yAxisMax);
            }

            function setPoint(obj: any, x: number, y: number, z: number) {
                _set(obj, "x", x);
                _set(obj, "y", y);
                _set(obj, "point.z", z);
            }

            it("should draw label when bubble is inside chart area", () => {
                const result = getCustomizedConfiguration(
                    makeCtx({
                        chartOptions: {
                            ...chartOptions,
                            type: VisualizationTypes.BUBBLE,
                        },
                        chartConfig: {
                            dataLabels: {
                                visible: true,
                            },
                        },
                    }),
                );

                setMinMax(result, 0, 10, 0, 10);
                setPoint(result, 5, 10, 5);

                const bubbleFormatter = (
                    (result?.plotOptions?.bubble?.dataLabels as PlotBubbleDataLabelsOptions)?.formatter ??
                    (() => {})
                ).bind(result as any);

                expect((bubbleFormatter as any)()).toEqual("5");
            });

            it("should not draw dataLabel when label is outside chart area", () => {
                const result = getCustomizedConfiguration(
                    makeCtx({
                        chartOptions: {
                            ...chartOptions,
                            type: VisualizationTypes.BUBBLE,
                        },
                        chartConfig: {
                            dataLabels: {
                                visible: true,
                            },
                        },
                    }),
                );

                setMinMax(result, 0, 10, 0, 10);
                setPoint(result, 5, 11, 5);

                const bubbleFormatter = (
                    (result?.plotOptions?.bubble?.dataLabels as PlotBubbleDataLabelsOptions)?.formatter ??
                    (() => {})
                ).bind(result as any);

                expect((bubbleFormatter as any)()).toEqual(null);
            });

            it("should show data label when min and max are not defined", () => {
                const result = getCustomizedConfiguration(
                    makeCtx({
                        chartOptions: {
                            ...chartOptions,
                            type: VisualizationTypes.BUBBLE,
                        },
                        chartConfig: {
                            dataLabels: {
                                visible: true,
                            },
                        },
                    }),
                );

                setPoint(result, 5, 11, 5);

                const bubbleFormatter = (
                    (result?.plotOptions?.bubble?.dataLabels as PlotBubbleDataLabelsOptions)?.formatter ??
                    (() => {})
                ).bind(result as any);

                expect((bubbleFormatter as any)()).toEqual("5");
            });
        });
    });

    describe("total labels configuration", () => {
        it.each([
            [
                "bar",
                { visible: true, totalsVisible: false },
                { visible: true, totalsVisible: false },
                true,
                true,
            ],
            [
                "bar",
                { visible: false, totalsVisible: false },
                { visible: false, totalsVisible: false },
                false,
                false,
            ],
            [
                "bar",
                { visible: "auto", totalsVisible: false },
                { visible: "auto", totalsVisible: false },
                false,
                true,
            ],
            [
                "column",
                { visible: true, totalsVisible: true },
                { visible: true, totalsVisible: true },
                true,
                true,
            ],
            [
                "column",
                { visible: false, totalsVisible: "auto" },
                { visible: false, totalsVisible: "auto" },
                false,
                false,
            ],
            [
                "column",
                { visible: "auto", totalsVisible: false },
                { visible: "auto", totalsVisible: false },
                false,
                true,
            ],
            ["bar", { visible: "auto" }, { visible: "auto", totalsVisible: false }, false, true],
            ["bar", { visible: true }, { visible: true, totalsVisible: false }, true, true],
            ["bar", { visible: false }, { visible: false, totalsVisible: false }, false, false],
            ["column", { visible: "auto" }, { visible: "auto", totalsVisible: "auto" }, false, true],
            ["column", { visible: true }, { visible: true, totalsVisible: true }, true, true],
            ["column", { visible: false }, { visible: false, totalsVisible: false }, false, false],
        ] as const)(
            "should return datalabel configuration for %s with DataLabels %s",
            (
                chartType,
                dataLabels: IDataLabelsConfig,
                expectedGdcOption: any,
                allowedOverlap: boolean,
                dataLabelsEnabled: boolean,
            ) => {
                const result = getCustomizedConfiguration(
                    makeCtx({
                        chartOptions: {
                            ...chartOptions,
                            isViewByTwoAttributes: true,
                            type: chartType,
                            stacking: "normal",
                        },
                        chartConfig: { dataLabels },
                    }),
                );

                // @ts-expect-error This is expected as legacy code appends custom properties to Highcharts types. Such properties should ideally moved somewhere else in the future.
                expect(result.plotOptions?.gdcOptions).toEqual({ dataLabels: expectedGdcOption });
                expect(result.plotOptions).toMatchObject({
                    bar: { dataLabels: { allowOverlap: allowedOverlap, enabled: dataLabelsEnabled } },
                });
            },
        );
    });

    describe("tooltip z-index", () => {
        const tooltipChartOptions = {
            ...chartOptions,
            actions: { tooltip: () => "" },
            data: getData([{ y: 1 }]),
        };

        it("should render the tooltip outside of the chart with the default z-index", () => {
            const result = getCustomizedConfiguration(makeCtx({ chartOptions: tooltipChartOptions }));

            expect(result.tooltip).toMatchObject({ outside: true, style: { zIndex: 3005 } });
        });

        it("should use the z-index from the chart config", () => {
            const result = getCustomizedConfiguration(
                makeCtx({ chartOptions: tooltipChartOptions, chartConfig: { tooltip: { zIndex: 6002 } } }),
            );

            expect(result.tooltip).toMatchObject({ outside: true, style: { zIndex: 6002 } });
        });
    });

    describe("tooltip default box", () => {
        it("should leave nothing of the default tooltip box to paint behind the HTML tooltip", () => {
            const result = getCustomizedConfiguration(
                makeCtx({
                    chartOptions: {
                        ...chartOptions,
                        actions: { tooltip: () => "" },
                        data: getData([{ y: 1 }]),
                    },
                }),
            );

            expect(result.tooltip).toMatchObject({
                useHTML: true,
                backgroundColor: "none",
                borderWidth: 0,
                shadow: false,
            });
        });
    });

    describe("tooltip followPointer", () => {
        // convert [bar, column, combo] to [ [bar] , [column] , [combo] ]
        const CHART_TYPES = supportedTooltipFollowPointerChartTypes.map((chartType) => [chartType]);

        it.each(CHART_TYPES)(
            "should follow pointer for %s chart when data max is above axis max",
            (chartType) => {
                const result = getCustomizedConfiguration(
                    makeCtx({
                        chartOptions: {
                            ...chartOptions,
                            actions: { tooltip: () => "" },
                            data: getData([{ y: 100 }, { y: 101 }]),
                            type: chartType,
                            yAxisProps: {
                                max: "50",
                            },
                        },
                    }),
                );

                expect(result.tooltip!.followPointer).toBeTruthy();
            },
        );

        it.each(CHART_TYPES)(
            "should not follow pointer for %s chart when data max is below axis max",
            (chartType) => {
                const result = getCustomizedConfiguration(
                    makeCtx({
                        chartOptions: {
                            ...chartOptions,
                            actions: { tooltip: () => "" },
                            data: getData([{ y: 0 }, { y: 1 }]),
                            type: chartType,
                            yAxisProps: {
                                max: "50",
                            },
                        },
                    }),
                );

                expect(result.tooltip!.followPointer).toBeFalsy();
            },
        );

        it("should follow pointer for pie chart should be false by default", () => {
            const result = getCustomizedConfiguration(
                makeCtx({
                    chartOptions: {
                        ...chartOptions,
                        actions: { tooltip: () => "" },
                        data: getData([{ y: 100 }, { y: 101 }]),
                        type: VisualizationTypes.PIE,
                        yAxisProps: {
                            max: "50",
                        },
                    },
                }),
            );

            expect(result?.tooltip?.followPointer).toBeFalsy();
        });
    });

    describe("tooltip with custom content", () => {
        const followingChartOptions = {
            ...chartOptions,
            actions: { tooltip: () => "" },
            data: getData([{ y: 100 }, { y: 101 }]),
            type: VisualizationTypes.COLUMN,
            yAxisProps: { max: "50" },
        };

        it("should stay open when the pointer moves onto it", () => {
            const result = getCustomizedConfiguration(
                makeCtx({
                    chartOptions: followingChartOptions,
                    chartConfig: {
                        customTooltip: { enabled: true, content: "[Details](https://example.com)" },
                    },
                }),
            );

            expect(result.tooltip).toMatchObject({ stickOnContact: true, followPointer: false });
        });

        it.each([
            ["disabled", { enabled: false, content: "[Details](https://example.com)" }],
            ["empty", { enabled: true, content: "" }],
        ])("should keep the default behavior when the custom tooltip is %s", (_, customTooltip) => {
            const result = getCustomizedConfiguration(
                makeCtx({ chartOptions: followingChartOptions, chartConfig: { customTooltip } }),
            );

            expect(result.tooltip).toMatchObject({ stickOnContact: false, followPointer: true });
        });
    });

    describe("tooltip position", () => {
        it("should be positioned by relative position", () => {
            const highchartContext: any = {
                chart: {
                    plotLeft: 0,
                    plotTop: 0,
                    container: {
                        offsetWidth: 500,
                        offsetHeight: 300,
                        getBoundingClientRect: vi.fn().mockReturnValue({
                            top: 10,
                            left: 20,
                            width: 500,
                            height: 300,
                        }),
                    },
                },
            };
            const mockDataPoint: IPointData = {
                negative: false,
                plotX: 50,
                plotY: 50,
                h: 10,
            };
            // array: [chartType, stacking, labelWidth, labelHeight, point]
            let mockChartParameters: [string, string, number, number, IUnsafeTooltipPositionerPointObject] = [
                "bar",
                false as any,
                10,
                10,
                mockDataPoint as any,
            ];

            // use .apply function here to mock for tooltip callback from highchart
            let relativePosition = getTooltipPositionInChartContainer.apply(
                highchartContext,
                mockChartParameters,
            );
            expect(relativePosition).toEqual({ x: 45, y: 35 });

            let position = getTooltipPositionInViewPort.apply(highchartContext, mockChartParameters);
            // offset: pageOffset + containerPosition - highchart off set
            // bar
            expect(position).toEqual({
                x: 0,
                y: 27,
            });

            // line
            mockChartParameters = ["line", false as any, 10, 10, mockDataPoint as any];
            relativePosition = getTooltipPositionInChartContainer.apply(
                highchartContext,
                mockChartParameters,
            );
            expect(relativePosition).toEqual({ x: 45, y: 26 });
            position = getTooltipPositionInViewPort.apply(highchartContext, mockChartParameters);
            expect(position).toEqual({
                x: 0,
                y: 10,
            });
        });

        it("should limit top position of tooltip to keep tooltip in viewport", () => {
            const highchartContext: any = {
                chart: {
                    plotLeft: 0,
                    plotTop: 0,
                    container: {
                        offsetWidth: 500,
                        offsetHeight: 300,
                        getBoundingClientRect: vi.fn().mockReturnValue({
                            top: 0,
                            left: 0,
                            width: 500,
                            height: 300,
                        }),
                    },
                },
            };
            const mockDataPoint: IPointData = {
                negative: false,
                plotX: 0,
                plotY: 0,
                h: 10,
            };
            // array: [chartType, stacking, labelWidth, labelHeight, point]
            const mockChartParameters: [string, string, number, number, IUnsafeTooltipPositionerPointObject] =
                ["bar", false as any, 100, 100, mockDataPoint as any];

            // use .apply function here to mock for tooltip callback from highchart
            const position = getTooltipPositionInViewPort.apply(highchartContext, mockChartParameters);

            expect(position).toMatchObject({
                y: TOOLTIP_VIEWPORT_MARGIN_TOP - TOOLTIP_PADDING,
            });
        });

        it("keeps the tooltip's size and its distance from the point on screen when a transform scales the chart", () => {
            const clientWidth = vi
                .spyOn(document.documentElement, "clientWidth", "get")
                .mockReturnValue(1920);
            onTestFinished(() => clientWidth.mockRestore());
            const chartAt = (scale: number) =>
                ({
                    chart: {
                        plotLeft: 0,
                        plotTop: 0,
                        plotWidth: 400,
                        container: {
                            offsetWidth: 500,
                            offsetHeight: 300,
                            getBoundingClientRect: () => new DOMRect(20, 100, 500 * scale, 300 * scale),
                        },
                    },
                }) as unknown as Highcharts.Tooltip;
            const point = {
                negative: false,
                plotX: 200,
                plotY: 50,
                h: 10,
            } as IUnsafeTooltipPositionerPointObject;

            const unscaled = getTooltipPositionInViewPort.call(chartAt(1), "line", undefined, 60, 10, point);
            const scaled = getTooltipPositionInViewPort.call(chartAt(0.5), "line", undefined, 60, 10, point);

            // The point is drawn 50 px down unscaled and 25 px down scaled; the tooltip ends the same
            // 24 px (its own offset of 14 and its height of 10) above it either way. Across, the point
            // is drawn at 100 px and the 60 px wide tooltip is centred on it.
            expect(unscaled.y).toBe(50 - 24 - 16);
            expect(scaled.y).toBe(25 - 24 - 16);
            expect(scaled.x).toBe(70);
        });
    });

    describe("tooltip width", () => {
        interface ITooltipPoint {
            color: string;
            series: { chart: { spacingBox: { width: number; height: number }; container: HTMLElement } };
        }
        type FormatTooltip = (this: ITooltipPoint) => string | false | null;

        function viewportOfWidth(width: number) {
            const clientWidth = vi
                .spyOn(document.documentElement, "clientWidth", "get")
                .mockReturnValue(width);
            onTestFinished(() => clientWidth.mockRestore());
        }

        function chartContainer(layoutWidth: number, drawnWidth: number) {
            const container = document.createElement("div");
            Object.defineProperties(container, {
                offsetWidth: { value: layoutWidth },
                offsetHeight: { value: 300 },
            });
            vi.spyOn(container, "getBoundingClientRect").mockReturnValue(
                new DOMRect(0, 0, drawnWidth, (300 * drawnWidth) / layoutWidth),
            );
            return container;
        }

        function formatTooltipOn(chartWidth: number, container: HTMLElement) {
            const tooltip = vi.fn<ITooltipFactory>(() => "Revenue");
            const result = getCustomizedConfiguration(
                makeCtx({
                    chartOptions: { ...chartOptions, actions: { tooltip }, data: getData([{ y: 1 }]) },
                }),
            );
            // Highcharts calls the formatter with the hovered point as this; the fixture has the parts it reads.
            const format = result.tooltip?.formatter as unknown as FormatTooltip;
            const html = format.call({
                color: "#14b2e2",
                series: { chart: { spacingBox: { width: chartWidth, height: 280 }, container } },
            });
            return { html, contentWidth: tooltip.mock.calls[0]?.[1] };
        }

        it("fills the drawn width of a scaled chart on a narrow viewport", () => {
            viewportOfWidth(400);

            const { html, contentWidth } = formatTooltipOn(960, chartContainer(1000, 250));

            expect(contentWidth).toBe(240);
            expect(html).toContain("width: 240px;");
            expect(html).toContain("max-width: 240px;");
        });

        it("caps the tooltip at the drawn width of a scaled chart", () => {
            viewportOfWidth(1920);

            const { html, contentWidth } = formatTooltipOn(560, chartContainer(800, 400));

            expect(contentWidth).toBe(280);
            expect(html).toContain("max-width: 280px;");
        });

        it("sizes the tooltip by the chart's width when the chart is not scaled", () => {
            viewportOfWidth(1920);

            const { contentWidth: wide } = formatTooltipOn(560, chartContainer(600, 600));
            const { contentWidth: narrow } = formatTooltipOn(240, chartContainer(260, 260));

            expect(wide).toBe(320);
            expect(narrow).toBe(240);
        });
    });

    describe("format data labels", () => {
        const getDataLabelPoint = (opposite = false, axisNumber = 1) => ({
            y: 1000,
            percentage: 55.55,
            series: {
                chart: {
                    yAxis: new Array(axisNumber).fill({}),
                },
                yAxis: {
                    opposite,
                },
            },
            point: {
                format: "#,##0.00",
            },
        });

        it("should return number for not supported chart", () => {
            const newChartOptions = { type: VisualizationTypes.LINE, yAxes: [{ label: "" }] };
            const configuration = getCustomizedConfiguration(makeCtx({ chartOptions: newChartOptions }));
            const formatter: any =
                (configuration?.plotOptions?.bar?.dataLabels as PlotBarDataLabelsOptions)?.formatter ??
                (() => {});
            const dataLabelPoint = getDataLabelPoint();
            const dataLabel = formatter.call(dataLabelPoint);
            expect(dataLabel).toBe("1,000.00");
        });

        it.each([
            ["single axis chart without 'Stack to 100%'", 1],
            ["dual axis chart without 'Stack to 100%'", 2],
        ])("should return number for %s", (_description: string, axisNumber: number) => {
            const chartOptions = { type: VisualizationTypes.COLUMN, yAxes: new Array(axisNumber).fill({}) };
            const configuration = getCustomizedConfiguration(makeCtx({ chartOptions }));
            const formatter: any =
                (configuration?.plotOptions?.bar?.dataLabels as PlotBarDataLabelsOptions)?.formatter ??
                (() => {});
            const dataLabelPoint = getDataLabelPoint(false, axisNumber);
            const dataLabel = formatter.call(dataLabelPoint);
            expect(dataLabel).toBe("1,000.00");
        });

        it.each([
            ["percentage for left single axis chart with 'Stack to 100%'", false, 1, "55.55%"],
            ["percentage for right single axis chart with 'Stack to 100%'", true, 1, "55.55%"],
            ["percentage for primary axis for dual chart with 'Stack to 100%'", false, 2, "55.55%"],
            ["number for secondary axis for dual chart with 'Stack to 100%'", true, 2, "1,000.00"],
        ])(
            "should return %s",
            (_description: string, opposite: boolean, axisNumber: number, expectation: string) => {
                const chartOptions = {
                    type: VisualizationTypes.COLUMN,
                    yAxes: new Array(axisNumber).fill({}),
                };
                const config = { stackMeasuresToPercent: true };
                const configuration = getCustomizedConfiguration(
                    makeCtx({ chartOptions, chartConfig: config }),
                );
                const formatter: any =
                    (configuration?.plotOptions?.bar?.dataLabels as PlotBarDataLabelsOptions)?.formatter ??
                    (() => {});
                const dataLabelPoint = getDataLabelPoint(opposite, axisNumber);
                const dataLabel = formatter.call(dataLabelPoint);
                expect(dataLabel).toBe(expectation);
            },
        );

        describe("mekko (variwide) data labels", () => {
            const getVariwideFormatter = (chartOptions: any) => {
                const configuration = getCustomizedConfiguration(
                    makeCtx({
                        chartOptions,
                        chartConfig: {
                            stackMeasuresToPercent: true,
                        },
                    }),
                );
                return (
                    ((configuration?.plotOptions as any)?.variwide?.dataLabels?.formatter as any) ??
                    (() => {})
                );
            };

            it("should format labels to percentage with 'Stack to 100%'", () => {
                const formatter = getVariwideFormatter({
                    type: VisualizationTypes.MEKKO,
                    yAxes: [{}],
                });
                expect(formatter.call(getDataLabelPoint())).toBe("55.55%");
            });

            it("should keep absolute labels when 'Stack to 100%' is blocked by negative values", () => {
                const formatter = getVariwideFormatter({
                    type: VisualizationTypes.MEKKO,
                    yAxes: [{}],
                    stackToPercentBlockedByNegativeValues: true,
                });
                expect(formatter.call(getDataLabelPoint())).toBe("1,000.00");
            });
        });

        describe("percentage data label formatter", () => {
            it("should return null with empty configuration", () => {
                const result = percentageDataLabelFormatter.call({});
                expect(result).toBeNull();
            });

            it("should return default data labels format with undefined percentage", () => {
                const getDataLabelPoint = {
                    y: 1000,
                    series: {
                        chart: {
                            yAxis: [{}],
                        },
                        yAxis: {
                            opposite: true,
                        },
                    },
                    point: {
                        format: "#,##0.00",
                    },
                };
                const result = percentageDataLabelFormatter.call(getDataLabelPoint);
                expect(result).toEqual("1,000.00");
            });

            it("should format data labels to percentage for single axis chart implicitly", () => {
                const dataLabel = {
                    percentage: 55.55,
                };
                const result = percentageDataLabelFormatter.call(dataLabel);
                expect(result).toBe("55.55%");
            });

            it.each([
                ["left", false],
                ["right", true],
            ])(
                "should format data labels to percentage for %s single axis chart",
                (_: string, opposite: boolean) => {
                    const dataLabel = {
                        percentage: 55.55,
                        series: {
                            chart: {
                                yAxis: [{}],
                            },
                            yAxis: {
                                opposite,
                            },
                        },
                    };
                    const result = percentageDataLabelFormatter.call(dataLabel);
                    expect(result).toBe("55.55%");
                },
            );

            it.each([
                ["", "primary", false, "55.55%"],
                [" not", "secondary", true, "123"],
            ])(
                "should %s format data labels to percentage for dual axis chart on %s axis",
                (_negation: string, _axis: string, opposite: boolean, expected: string) => {
                    const dataLabel = {
                        percentage: 55.55,
                        y: 123,
                        series: {
                            chart: {
                                yAxis: [{}, {}],
                            },
                            yAxis: {
                                opposite,
                            },
                        },
                    };
                    const result = percentageDataLabelFormatter.call(dataLabel);
                    expect(result).toBe(expected);
                },
            );

            const testNumber = 25.012345678;
            const roundingNumber = 25.654321;
            it.each([
                ["with 0 decimals", testNumber, "#,##0%", "25%"],
                ["with 0 decimals but rounded up", roundingNumber, "#,##0%", "26%"],
                ["with given decimals", testNumber, "#,##0.000%", "25.012%"],
                ["with given decimals", testNumber, "#,##0.0000%", "25.0123%"],
                [
                    "with given decimals even though there is a white space",
                    testNumber,
                    "#,##0.0000% ",
                    "25.0123%",
                ],
                [
                    "with default decimals since last character is not '%'",
                    testNumber,
                    "#,##0.0000%_",
                    "25.01%",
                ],
                [
                    "with default decimals since the format does not contain '%'",
                    testNumber,
                    "#,##0.0000",
                    "25.01%",
                ],
            ])(
                "should format data labels to percentage %s",
                (_state: string, input: number, format: string, expected: string) => {
                    const chartConfig = { separators: { decimal: ".", thousand: "," } };
                    const dataLabel = {
                        percentage: input,
                        stackMeasuresToPercent: true,
                        series: {
                            data: [{ format }],
                        },
                    };
                    const result = percentageDataLabelFormatter.call(dataLabel, chartConfig);
                    expect(result).toBe(expected);
                },
            );
        });
    });

    describe("get X axis with drill config", () => {
        const chartTypes = supportedStackingAttributesChartTypes.map((chartType) => [chartType]);

        it.each(chartTypes)('should set "drillConfig" to xAxis to %s chart', (chartType) => {
            const drillConfig = makeDrillConfig({ onDrill: () => false });
            const result = getCustomizedConfiguration(
                makeCtx({
                    chartOptions: { type: chartType, data: { series: [] } },
                    drillConfig,
                }),
            );

            expect(result.xAxis).toMatchObject([{ drillConfig }]);
        });

        it('should not set "drillConfig" to unsupported chart type', () => {
            const result = getCustomizedConfiguration(
                makeCtx({
                    chartOptions: { type: VisualizationTypes.LINE },
                    drillConfig: makeDrillConfig({ onDrill: () => false }),
                }),
            );

            assertArray(result.xAxis);
            // @ts-expect-error This is expected as legacy code appends custom properties to Highcharts types. Such properties should ideally moved somewhere else in the future.
            expect(result.xAxis[0].drillConfig).toBeFalsy();
        });
    });

    describe("get target cursor for bullet chart", () => {
        const chartOptionsWithDrillableTarget: IChartOptions = {
            type: "bullet",
            data: {
                series: [
                    {
                        data: [],
                        isDrillable: false,
                    },
                    {
                        data: [],
                        isDrillable: true,
                    },
                    {
                        type: "bullet",
                        data: [],
                        isDrillable: true,
                    },
                ],
            },
        };
        const chartOptionsWithNonDrillableTarget: IChartOptions = {
            type: "bullet",
            data: {
                series: [
                    {
                        data: [],
                        isDrillable: false,
                    },
                    {
                        data: [],
                        isDrillable: true,
                    },
                    {
                        type: "bullet",
                        data: [],
                        isDrillable: false,
                    },
                ],
            },
        };

        it("should set the target cursor to pointer if the target is drillable", () => {
            const result = getCustomizedConfiguration(
                makeCtx({ chartOptions: chartOptionsWithDrillableTarget }),
            );
            expect(result.plotOptions!.bullet!.cursor).toBe("pointer");
        });

        it("should not set the target cursor to pointer if the target is not drillable", () => {
            const result = getCustomizedConfiguration(
                makeCtx({ chartOptions: chartOptionsWithNonDrillableTarget }),
            );
            expect(result.plotOptions!.bullet).toBe(undefined);
        });
    });
});

describe("charts without a category axis", () => {
    // sankey and dependency wheel chart options carry a placeholder [[""]] in data.categories;
    // it must not reach xAxis.categories, otherwise the 'grouped-categories' plugin builds a
    // category whose name is an object and the chart fails to render
    it.each([[VisualizationTypes.SANKEY], [VisualizationTypes.DEPENDENCY_WHEEL]])(
        "should not set x axis categories for %s",
        (type) => {
            const result = getCustomizedConfiguration(
                makeCtx({
                    chartOptions: {
                        type,
                        data: {
                            series: [{ data: [{ name: "node", y: 1 }] }],
                            categories: [[""]],
                        },
                    },
                }),
            );

            assertArray(result.xAxis);
            expect(result.xAxis[0]?.categories).toBeUndefined();
        },
    );
});

describe("escapeCategories", () => {
    it("should escape string categories", () => {
        const categories = escapeCategories(["cat1", "<cat2/>", "<cat3></cat3>"]);
        expect(categories).toEqual(["cat1", "&lt;cat2/&gt;", "&lt;cat3&gt;&lt;/cat3&gt;"]);
    });

    it("should escape object categories", () => {
        const categories = escapeCategories([
            {
                name: "Status",
                categories: ["cat1", "<cat2/>", "<cat3></cat3>"],
            },
            {
                name: "<span>Sales</span>",
                categories: ["<div>sale1</div>", "<sale2/>", "<sale3></sale3>"],
            },
        ]);
        expect(categories).toEqual([
            {
                name: "Status",
                categories: ["cat1", "&lt;cat2/&gt;", "&lt;cat3&gt;&lt;/cat3&gt;"],
            },
            {
                name: "&lt;span&gt;Sales&lt;/span&gt;",
                categories: ["&lt;div&gt;sale1&lt;/div&gt;", "&lt;sale2/&gt;", "&lt;sale3&gt;&lt;/sale3&gt;"],
            },
        ]);
    });

    it("should escape per-axis categories", () => {
        const categories = escapeCategories([
            ["cat1", "<cat2/>"],
            ["<div>2023</div>", "2024"],
        ]);
        expect(categories).toEqual([
            ["cat1", "&lt;cat2/&gt;"],
            ["&lt;div&gt;2023&lt;/div&gt;", "2024"],
        ]);
    });
});

describe("getFormatterProperty", () => {
    const chartOptions = {};
    const axisPropsKey = "yAxisProps";
    const chartConfig = {};

    it("should return percentage formatter", () => {
        const formatter = getFormatterProperty(chartOptions, axisPropsKey, chartConfig, "%").formatter as any;
        const result = formatter.call({ value: 0.33 });
        expect(result).toEqual("33%");
    });

    it("should return custom formatter", () => {
        const formatter = getFormatterProperty(
            { [axisPropsKey]: { format: "inherit" } },
            axisPropsKey,
            chartConfig,
            "#.##X",
        ).formatter as any;
        const result = formatter.call({ value: 33.3333 });
        expect(result).toEqual("33.33X");
    });

    it("should return custom formatter returning 0 when value is 0", () => {
        const formatter = getFormatterProperty(
            { [axisPropsKey]: { format: "inherit" } },
            axisPropsKey,
            chartConfig,
            "#.##X",
        ).formatter as any;
        const result = formatter.call({ value: 0 });
        expect(result).toEqual("0");
    });

    it("should return no formatter", () => {
        const formatterProperty = getFormatterProperty(chartOptions, axisPropsKey, chartConfig, "#.##");
        expect(formatterProperty.formatter).toEqual(undefined);
    });
});

describe("highlighting configuration", () => {
    it("should return load event", () => {
        const result = getChartHighlightingConfiguration(makeConfiguratorCtx({ chartOptions }));

        expect(result.chart!.events).toEqual({ load: expect.any(Function) });
    });

    it.each([["pie"], ["donut"]] as const)("should not return load event", (type) => {
        const result = getChartHighlightingConfiguration(
            makeConfiguratorCtx({ chartOptions: { ...chartOptions, type } }),
        );

        expect(result.chart!.events).toEqual({});
    });
});

describe("pie chart label placement modes", () => {
    // Even-sized slices → smallest is 25% → auto resolves to inside
    const evenPieOptions: IChartOptions = {
        ...chartOptions,
        type: VisualizationTypes.PIE,
        data: getData([{ y: 25 }, { y: 25 }, { y: 25 }, { y: 25 }]),
    };
    // A tiny slice (2%) → auto resolves to outside for the whole chart
    const withTinySlicePieOptions: IChartOptions = {
        ...chartOptions,
        type: VisualizationTypes.PIE,
        data: getData([{ y: 49 }, { y: 49 }, { y: 2 }]),
    };

    const getPieDataLabels = (
        options: IChartOptions,
        config: IChartConfig,
    ): Highcharts.SeriesPieDataLabelsOptionsObject[] =>
        getCustomizedConfiguration(
            makeCtx({
                chartOptions: options,
                chartConfig: {
                    enableDonutDataLabels: true,
                    ...config,
                },
            }),
        ).plotOptions?.pie?.dataLabels as Highcharts.SeriesPieDataLabelsOptionsObject[];

    it("falls back to legacy plain-object config when enableDonutDataLabels flag is off", () => {
        const result = getCustomizedConfiguration(
            makeCtx({
                chartOptions: evenPieOptions,
                chartConfig: {
                    dataLabels: { visible: true },
                },
            }),
        );
        const pieDataLabels = result.plotOptions?.pie?.dataLabels;
        expect(Array.isArray(pieDataLabels)).toBe(false);
        expect(pieDataLabels).toEqual(expect.objectContaining({ verticalAlign: "middle" }));
    });

    it("auto position with all slices > 5%: resolves to inside placement", () => {
        const pieDataLabels = getPieDataLabels(evenPieOptions, {
            dataLabels: { visible: true, position: "auto" },
        });
        expect(pieDataLabels).toEqual([expect.objectContaining({ verticalAlign: "middle" })]);
    });

    it("auto position with a slice at or below 5%: resolves to outside placement (distance 30)", () => {
        const pieDataLabels = getPieDataLabels(withTinySlicePieOptions, {
            dataLabels: { visible: true, position: "auto" },
        });
        expect(pieDataLabels).toEqual([expect.objectContaining({ distance: 30 })]);
    });

    it("explicit inside position: single-element array with verticalAlign 'middle'", () => {
        const pieDataLabels = getPieDataLabels(withTinySlicePieOptions, {
            dataLabels: { visible: true, position: "inside" },
        });
        expect(pieDataLabels).toEqual([expect.objectContaining({ verticalAlign: "middle" })]);
    });

    it("explicit outside position: single-element array at distance 30", () => {
        const pieDataLabels = getPieDataLabels(evenPieOptions, {
            dataLabels: { visible: true, position: "outside" },
        });
        expect(pieDataLabels).toEqual([expect.objectContaining({ distance: 30 })]);
    });

    // backplate must compose with either placement — a bug we could introduce is overriding
    // backplate styling with getBlackLabelStyle in the outside branch of getPieLabelDataLabelsConfig.
    it.each(["inside" as const, "outside" as const])(
        "backplate style with %s position preserves backplate backgroundColor",
        (position) => {
            const auto = getPieDataLabels(evenPieOptions, {
                dataLabels: { visible: true, style: "auto", position },
            });
            const backplate = getPieDataLabels(evenPieOptions, {
                dataLabels: { visible: true, style: "backplate", position },
            });
            expect(auto[0].backgroundColor).toBeUndefined();
            expect(backplate[0].backgroundColor).toBeDefined();
        },
    );

    // Guards the export border regression: Highcharts' default `textOutline: "1px contrast"` would
    // reintroduce a white outline around white pie labels once we hand a fresh array to series.update.
    it.each(["inside" as const, "outside" as const])(
        "bakes textOutline 'none' into %s label config",
        (position) => {
            const pieDataLabels = getPieDataLabels(evenPieOptions, {
                dataLabels: { visible: true, position },
            });
            expect(pieDataLabels[0].style?.textOutline).toBe("none");
        },
    );
});
