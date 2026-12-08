// (C) 2007-2026 GoodData Corporation

// @vitest-environment node

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { type IColorPaletteItem } from "@gooddata/sdk-model";
import { DefaultColorPalette } from "@gooddata/sdk-ui";
import { getRgbString } from "@gooddata/sdk-ui-vis-commons";

import { getWhiteLabelStyle } from "../../constants/label.js";

import { extendDataLabelColors, isLightNotContrastEnough } from "./dataLabelsColors.js";

describe("dataLabelsColors", () => {
    describe("isLightNotContrastEnough", () => {
        it("should return false for black", () => {
            expect(isLightNotContrastEnough("rgb(0, 0, 0)")).toBeFalsy();
        });

        it("should return true for white", () => {
            expect(isLightNotContrastEnough("rgb(255, 255, 255)")).toBeTruthy();
        });

        it("should fullfill UX requirement for default color palette", () => {
            const result: boolean[] = DefaultColorPalette.map((defaultColorPaletteItem: IColorPaletteItem) =>
                getRgbString(defaultColorPaletteItem),
            ).map((defaultColor: string) => isLightNotContrastEnough(defaultColor));

            // first 17 colors should return false -> have white label
            const expectedValues = new Array(20).fill(false);
            // last 3 colors should return true -> have black label
            expectedValues[17] = true;
            expectedValues[18] = true;
            expectedValues[19] = true;
            expect(result).toEqual(expectedValues);
        });
    });

    describe("column data labels color", () => {
        const COLOR_DELAY_MS = 500;
        const shapeArgs = { x: 10, y: 100, width: 20, height: 150 };

        function createPoint(negative: boolean, labelY: number) {
            const classes = new Set<string>();
            const textStyle: { fill?: string } = {};
            const point: any = {
                negative,
                shapeArgs,
                graphic: {},
                dataLabel: {
                    x: 10,
                    y: labelY,
                    width: 20,
                    height: 15,
                    parentGroup: { translateX: 0, translateY: 0 },
                    element: {
                        classList: {
                            add: (c: string) => classes.add(c),
                            remove: (c: string) => classes.delete(c),
                        },
                        childNodes: [{ style: textStyle }],
                    },
                },
            };
            return { point, isContrast: () => classes.has("gd-contrast-label"), textStyle };
        }

        function colorLabels(point: any, userPlotOptions: object = {}, axes: object[] = []) {
            const chart: any = {
                options: { chart: { type: "column" }, plotOptions: {} },
                userOptions: { plotOptions: userPlotOptions },
                axes,
            };
            const series = { visible: true, chart, group: { translateX: 0, translateY: 0 }, points: [point] };
            point.series = series;
            chart.series = [series];
            const Highcharts: any = { Chart: { prototype: { callbacks: [] } }, addEvent: vi.fn() };
            extendDataLabelColors(Highcharts, null);
            Highcharts.Chart.prototype.callbacks[0](chart);
            vi.advanceTimersByTime(COLOR_DELAY_MS);
        }

        beforeEach(() => {
            vi.useFakeTimers();
        });

        afterEach(() => {
            vi.useRealTimers();
        });

        it("should use light style for a negative label pushed onto the bar (overlaps the bar)", () => {
            // bar spans y 100-250, label 230-245 lies on the bar
            const { point, isContrast, textStyle } = createPoint(true, 230);
            colorLabels(point);
            expect(isContrast()).toBe(false);
            expect(textStyle.fill).toBe(getWhiteLabelStyle(null).color);
        });

        it("should keep dark style for a negative label fully below the bar", () => {
            const { point, isContrast } = createPoint(true, 255);
            colorLabels(point);
            expect(isContrast()).toBe(true);
        });

        it("should keep dark style for a positive label above the bar", () => {
            const { point, isContrast } = createPoint(false, 80);
            colorLabels(point);
            expect(isContrast()).toBe(true);
        });

        it("should use light style for a positive label inside a stacked bar", () => {
            const { point, isContrast } = createPoint(false, 120);
            colorLabels(point, { series: { stacking: "normal" } }, [
                { stacking: { stacks: { column: {} } } },
            ]);
            expect(isContrast()).toBe(false);
        });

        it("should use light style for a negative label inside a stacked bar", () => {
            const { point, isContrast } = createPoint(true, 120);
            colorLabels(point, { series: { stacking: "normal" } }, [
                { stacking: { stacks: { column: {} } } },
            ]);
            expect(isContrast()).toBe(false);
        });
    });
});
