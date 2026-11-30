// (C) 2026 GoodData Corporation

// @vitest-environment node

import { describe, expect, it, vi } from "vitest";

import { autohideLabels } from "./autohideLabels.js";
import { type IComboLabel, type IComboPoint, type IComboSeries } from "./separateComboLabels.js";

interface ITestLabel extends IComboLabel {
    show: () => void;
    hide: () => void;
}

interface ITestPoint extends IComboPoint {
    y: number;
    visible: boolean;
    shapeArgs?: { x: number; y: number; width: number; height: number };
}

interface ITestSeries extends IComboSeries {
    points: ITestPoint[];
}

type Proceed = (labels: ITestLabel[]) => void;
type HideOverlappingLabels = (this: unknown, proceed: Proceed, labels: ITestLabel[]) => void;

function getHideOverlappingLabels(): HideOverlappingLabels {
    let wrapper: HideOverlappingLabels | undefined;
    autohideLabels({
        Chart: { prototype: {} },
        wrap: (_prototype: object, _method: string, callback: HideOverlappingLabels) => {
            wrapper = callback;
        },
    });
    if (!wrapper) {
        throw new Error("hideOverlappingLabels was not wrapped");
    }
    return wrapper;
}

function createLabel(y: number): ITestLabel {
    return {
        alignAttr: { x: 100, y },
        width: 40,
        height: 15,
        parentGroup: { translateX: 0, translateY: 0 },
        attr: vi.fn(),
        css: vi.fn(),
        show: vi.fn(),
        hide: vi.fn(),
    };
}

function createColumnSeries(labelPosition: number = 80): ITestSeries {
    const shapeArgs = { x: 90, y: 95, width: 60, height: 200 };
    return {
        type: "column",
        visible: true,
        points: [{ y: 50, visible: true, shapeArgs, dataLabel: createLabel(labelPosition) }],
    };
}

function createLineSeries(dataLabel: ITestLabel, plotY: number = 105): ITestSeries {
    return { type: "line", visible: true, points: [{ y: 50, plotY, visible: true, dataLabel }] };
}

function createChart(visible: boolean | "auto", series: ITestSeries[], plotHeight: number = 300) {
    return {
        options: {
            chart: { type: "column" },
            plotOptions: { gdcOptions: { dataLabels: { visible, totalsVisible: false } } },
        },
        axes: [],
        xAxis: [],
        yAxis: [{ min: 0, max: 100 }],
        series,
        plotTop: 20,
        plotHeight,
    };
}

describe("autohideLabels", () => {
    const hideOverlappingLabels = getHideOverlappingLabels();

    it("should move an overlapping line label of a combo chart with automatic labels", () => {
        const lineLabel = createLabel(85);
        const chart = createChart("auto", [createColumnSeries(), createLineSeries(lineLabel)]);
        const proceed = vi.fn<Proceed>();

        hideOverlappingLabels.call(chart, proceed, [lineLabel]);

        expect(lineLabel.alignAttr?.y).toBe(65);
        expect(proceed).not.toHaveBeenCalled();
    });

    it("should hide a line label with no free position when labels are automatic", () => {
        const lineLabel = createLabel(8);
        const chart = createChart("auto", [createColumnSeries(5), createLineSeries(lineLabel, 28)], 20);

        hideOverlappingLabels.call(chart, vi.fn<Proceed>(), [lineLabel]);

        expect(lineLabel.attr).toHaveBeenCalledWith({ opacity: 0 });
    });

    it("should move an overlapping line label of a combo chart with all labels visible", () => {
        const lineLabel = createLabel(85);
        const chart = createChart(true, [createColumnSeries(), createLineSeries(lineLabel)]);
        const proceed = vi.fn<Proceed>();

        hideOverlappingLabels.call(chart, proceed, []);

        expect(lineLabel.alignAttr?.y).toBe(65);
        expect(proceed).not.toHaveBeenCalled();
    });

    it("should keep a line label with no free position when all labels are visible", () => {
        const lineLabel = createLabel(8);
        const chart = createChart(true, [createColumnSeries(5), createLineSeries(lineLabel, 28)], 20);

        hideOverlappingLabels.call(chart, vi.fn<Proceed>(), []);

        expect(lineLabel.attr).not.toHaveBeenCalled();
    });
});
