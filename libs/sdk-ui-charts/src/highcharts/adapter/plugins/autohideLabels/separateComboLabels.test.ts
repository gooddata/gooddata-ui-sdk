// (C) 2026 GoodData Corporation

// @vitest-environment node

import { describe, expect, it, vi } from "vitest";

import {
    type IComboChart,
    type IComboLabel,
    type IComboSeries,
    separateComboLabels,
} from "./separateComboLabels.js";

function createLabel(y: number, overrides: Partial<IComboLabel> = {}): IComboLabel {
    return {
        alignAttr: { x: 100, y },
        width: 40,
        height: 15,
        padding: 0,
        parentGroup: { translateX: 0, translateY: 0 },
        attr: vi.fn(),
        css: vi.fn(),
        ...overrides,
    };
}

function createSeries(type: string, labels: IComboLabel[], plotY: number = 0): IComboSeries {
    return { type, visible: true, points: labels.map((dataLabel) => ({ plotY, dataLabel })) };
}

function createChart(series: IComboSeries[], overrides: Partial<IComboChart> = {}): IComboChart {
    return { series, plotTop: 20, plotHeight: 300, ...overrides };
}

describe("separateComboLabels", () => {
    it("should keep a line label that overlaps no column label", () => {
        const lineLabel = createLabel(100);
        const chart = createChart([
            createSeries("column", [createLabel(200)]),
            createSeries("line", [lineLabel]),
        ]);

        separateComboLabels(chart);

        expect(lineLabel.alignAttr?.y).toBe(100);
        expect(lineLabel.attr).not.toHaveBeenCalled();
    });

    it("should move an overlapping line label above the column label", () => {
        const lineLabel = createLabel(85);
        const chart = createChart([
            createSeries("column", [createLabel(80)]),
            createSeries("line", [lineLabel], 105),
        ]);

        separateComboLabels(chart);

        expect(lineLabel.alignAttr?.y).toBe(65);
        expect(lineLabel.attr).toHaveBeenCalledWith({ y: 65 });
    });

    it("should move the label below its point when there is no room above", () => {
        const lineLabel = createLabel(8);
        const chart = createChart([
            createSeries("column", [createLabel(5)]),
            createSeries("line", [lineLabel], 28),
        ]);

        separateComboLabels(chart);

        expect(lineLabel.alignAttr?.y).toBe(33);
    });

    it("should keep the label in place when no position is free", () => {
        const lineLabel = createLabel(8);
        const chart = createChart([
            createSeries("column", [createLabel(5), createLabel(30)]),
            createSeries("line", [lineLabel], 28),
        ]);

        separateComboLabels(chart);

        expect(lineLabel.alignAttr?.y).toBe(8);
        expect(lineLabel.attr).not.toHaveBeenCalled();
    });

    it("should not move the label below the plot area", () => {
        const lineLabel = createLabel(8);
        const chart = createChart(
            [createSeries("column", [createLabel(5)]), createSeries("line", [lineLabel], 28)],
            { plotTop: 0, plotHeight: 40 },
        );

        separateComboLabels(chart);

        expect(lineLabel.alignAttr?.y).toBe(8);
    });

    it("should not move the label over its own point", () => {
        const lineLabel = createLabel(25);
        const chart = createChart([
            createSeries("column", [createLabel(30)]),
            createSeries("line", [lineLabel], 20),
        ]);

        separateComboLabels(chart);

        expect(lineLabel.alignAttr?.y).toBe(25);
        expect(lineLabel.attr).not.toHaveBeenCalled();
    });

    it("should not move the label onto a label of another line series", () => {
        const lineLabel = createLabel(85);
        const chart = createChart([
            createSeries("column", [createLabel(80)]),
            createSeries("line", [lineLabel], 105),
            createSeries("area", [createLabel(60)], 90),
        ]);

        separateComboLabels(chart);

        expect(lineLabel.alignAttr?.y).toBe(110);
    });

    it("should move a label that overlaps a stack total", () => {
        const lineLabel = createLabel(85);
        const chart = createChart([createSeries("line", [lineLabel], 105)], {
            yAxis: [{ stacking: { stacks: { column: { "0": { label: createLabel(80) } } } } }],
        });

        separateComboLabels(chart);

        expect(lineLabel.alignAttr?.y).toBe(65);
    });

    it("should ignore hidden column labels", () => {
        const lineLabel = createLabel(85);
        const chart = createChart([
            createSeries("column", [createLabel(80, { visibility: "hidden" })]),
            createSeries("line", [lineLabel], 105),
        ]);

        separateComboLabels(chart);

        expect(lineLabel.alignAttr?.y).toBe(85);
    });

    it("should ignore a column label that shares no width with the label", () => {
        const lineLabel = createLabel(85);
        const chart = createChart([
            createSeries("column", [createLabel(80, { alignAttr: { x: 300, y: 80 } })]),
            createSeries("line", [lineLabel], 105),
        ]);

        separateComboLabels(chart);

        expect(lineLabel.alignAttr?.y).toBe(85);
    });

    it("should compare the label texts without their padding", () => {
        const lineLabel = createLabel(90, { height: 25, padding: 5 });
        const chart = createChart([
            createSeries("column", [createLabel(80)]),
            createSeries("line", [lineLabel], 120),
        ]);

        separateComboLabels(chart);

        expect(lineLabel.alignAttr?.y).toBe(90);
    });

    it("should return a moved label when the column label is gone", () => {
        const columnLabel = createLabel(80);
        const lineLabel = createLabel(85);
        const chart = createChart([
            createSeries("column", [columnLabel]),
            createSeries("line", [lineLabel], 105),
        ]);

        separateComboLabels(chart);
        columnLabel.visibility = "hidden";
        separateComboLabels(chart);

        expect(lineLabel.alignAttr?.y).toBe(85);
        expect(lineLabel.attr).toHaveBeenLastCalledWith({ y: 85 });
    });

    it("should keep the position of a label that Highcharts aligned again", () => {
        const columnLabel = createLabel(80);
        const lineLabel = createLabel(85);
        const chart = createChart([
            createSeries("column", [columnLabel]),
            createSeries("line", [lineLabel], 105),
        ]);

        separateComboLabels(chart);
        columnLabel.visibility = "hidden";
        lineLabel.alignAttr = { x: 100, y: 150 };
        separateComboLabels(chart);

        expect(lineLabel.alignAttr?.y).toBe(150);
    });

    it("should hide a label with no free position when asked to", () => {
        const lineLabel = createLabel(8);
        const chart = createChart([
            createSeries("column", [createLabel(5), createLabel(30)]),
            createSeries("line", [lineLabel], 28),
        ]);

        separateComboLabels(chart, true);

        expect(lineLabel.alignAttr?.y).toBe(8);
        expect(lineLabel.attr).toHaveBeenCalledWith({ opacity: 0 });
        expect(lineLabel.css).toHaveBeenCalledWith({ pointerEvents: "none" });
    });

    it("should show a hidden label again when it no longer overlaps", () => {
        const columnLabels = [createLabel(5), createLabel(30)];
        const lineLabel = createLabel(8);
        const chart = createChart([
            createSeries("column", columnLabels),
            createSeries("line", [lineLabel], 28),
        ]);

        separateComboLabels(chart, true);
        columnLabels.forEach((label) => (label.visibility = "hidden"));
        separateComboLabels(chart, true);

        expect(lineLabel.attr).toHaveBeenLastCalledWith({ opacity: 1 });
        expect(lineLabel.css).toHaveBeenLastCalledWith({ pointerEvents: "auto" });
    });

    it("should let a label use the place of a hidden one", () => {
        const hiddenLabel = createLabel(23);
        const lineLabel = createLabel(40);
        const chart = createChart([
            createSeries("column", [createLabel(5), createLabel(20), createLabel(50)]),
            createSeries("line", [hiddenLabel], 43),
            createSeries("area", [lineLabel], 60),
        ]);

        separateComboLabels(chart, true);

        expect(hiddenLabel.attr).toHaveBeenCalledWith({ opacity: 0 });
        expect(lineLabel.alignAttr?.y).toBe(35);
    });

    it("should step up over the labels in its way when no place next to its point is free", () => {
        const lineLabel = createLabel(125);
        const chart = createChart(
            [
                createSeries("column", [createLabel(100), createLabel(120), createLabel(140)]),
                createSeries("line", [lineLabel], 146),
            ],
            { yAxis: [{ stacking: { stacks: { column: { "0": { label: createLabel(80) } } } } }] },
        );

        separateComboLabels(chart, true);

        expect(lineLabel.alignAttr?.y).toBe(65);
        expect(lineLabel.attr).not.toHaveBeenCalledWith({ opacity: 0 });
    });

    it("should stop stepping up when a rounding error keeps the label below in its way", () => {
        const lineLabel = createLabel(100, { height: 18.4 });
        const chart = createChart([
            createSeries("column", [createLabel(93.51), createLabel(130)]),
            createSeries("line", [lineLabel], 124),
        ]);

        separateComboLabels(chart);

        expect(lineLabel.alignAttr?.y).toBe(100);
    });

    it("should take the place below its point before it steps further up", () => {
        const lineLabel = createLabel(85);
        const chart = createChart([
            createSeries("column", [createLabel(60), createLabel(80)]),
            createSeries("line", [lineLabel], 105),
        ]);

        separateComboLabels(chart);

        expect(lineLabel.alignAttr?.y).toBe(110);
    });

    it.each(["spline", "areaspline"])("should move the label of a %s series", (type) => {
        const lineLabel = createLabel(85);
        const chart = createChart([
            createSeries("column", [createLabel(80)]),
            createSeries(type, [lineLabel], 105),
        ]);

        separateComboLabels(chart);

        expect(lineLabel.alignAttr?.y).toBe(65);
    });

    it("should leave the labels of a chart without a line or an area alone", () => {
        const secondLabel = createLabel(85);
        const chart = createChart([
            createSeries("column", [createLabel(80)]),
            createSeries("column", [secondLabel], 105),
        ]);

        separateComboLabels(chart, true);

        expect(secondLabel.attr).not.toHaveBeenCalled();
    });
});
