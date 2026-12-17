// (C) 2026 GoodData Corporation

// @vitest-environment node

import { describe, expect, it, vi } from "vitest";

import {
    type ILineChart,
    type ILinePoint,
    type ILineSeries,
    passLinePointsThroughColumnLabels,
} from "./passLinePointsThroughColumnLabels.js";
import { type IComboLabel } from "./separateComboLabels.js";

// a 40x15 label whose box starts at (x, y) in chart coordinates
function createLabel(x: number, y: number, overrides: Partial<IComboLabel> = {}): IComboLabel {
    return {
        alignAttr: { x, y },
        width: 40,
        height: 15,
        padding: 0,
        parentGroup: { translateX: 0, translateY: 0 },
        attr: vi.fn(),
        css: vi.fn(),
        ...overrides,
    };
}

function createColumnSeries(labels: IComboLabel[], visible: boolean = true): ILineSeries {
    return { type: "column", visible, points: labels.map((dataLabel) => ({ dataLabel })) };
}

function createLineSeries(points: ILinePoint[], type: string = "line"): ILineSeries {
    return { type, visible: true, points, options: { lineWidth: 2, marker: { radius: 4 } } };
}

function createChart(series: ILineSeries[]): ILineChart {
    return { series, plotLeft: 0, plotTop: 0, options: { tooltip: { snap: 10 } } };
}

describe("passLinePointsThroughColumnLabels", () => {
    it("should let the pointer through a column label that covers a line point", () => {
        const label = createLabel(100, 100);
        const chart = createChart([
            createColumnSeries([label]),
            createLineSeries([{ plotX: 120, plotY: 107 }]),
        ]);

        passLinePointsThroughColumnLabels(chart);

        expect(label.css).toHaveBeenCalledWith({ pointerEvents: "none" });
    });

    it("should let the pointer through a column label near a line point, within the tooltip snap", () => {
        const label = createLabel(100, 100);
        // 12 px below the label: within the 10 px snap plus the 4 px marker radius
        const chart = createChart([
            createColumnSeries([label]),
            createLineSeries([{ plotX: 120, plotY: 127 }]),
        ]);

        passLinePointsThroughColumnLabels(chart);

        expect(label.css).toHaveBeenCalledWith({ pointerEvents: "none" });
    });

    it("should let the pointer through a column label that covers an area point", () => {
        const label = createLabel(100, 100);
        const chart = createChart([
            createColumnSeries([label]),
            createLineSeries([{ plotX: 120, plotY: 107 }], "area"),
        ]);

        passLinePointsThroughColumnLabels(chart);

        expect(label.css).toHaveBeenCalledWith({ pointerEvents: "none" });
    });

    it("should keep a column label far from line points taking the pointer", () => {
        const label = createLabel(100, 100);
        const chart = createChart([
            createColumnSeries([label]),
            createLineSeries([{ plotX: 120, plotY: 200 }]),
        ]);

        passLinePointsThroughColumnLabels(chart);

        expect(label.css).not.toHaveBeenCalled();
    });

    it("should count the plot offset of the line points", () => {
        const label = createLabel(150, 150);
        const chart = {
            ...createChart([createColumnSeries([label]), createLineSeries([{ plotX: 70, plotY: 57 }])]),
            plotLeft: 100,
            plotTop: 100,
        };

        passLinePointsThroughColumnLabels(chart);

        expect(label.css).toHaveBeenCalledWith({ pointerEvents: "none" });
    });

    it("should ignore null points and hidden line series", () => {
        const label = createLabel(100, 100);
        const hiddenLine = { ...createLineSeries([{ plotX: 120, plotY: 107 }]), visible: false };
        const chart = createChart([
            createColumnSeries([label]),
            createLineSeries([{ plotX: 120, plotY: 107, isNull: true }]),
            hiddenLine,
        ]);

        passLinePointsThroughColumnLabels(chart);

        expect(label.css).not.toHaveBeenCalled();
    });

    it("should restore the pointer when the line point no longer covers the label", () => {
        const label = createLabel(100, 100);
        const point: ILinePoint = { plotX: 120, plotY: 107 };
        const chart = createChart([createColumnSeries([label]), createLineSeries([point])]);

        passLinePointsThroughColumnLabels(chart);
        point.plotY = 200;
        passLinePointsThroughColumnLabels(chart);

        expect(label.css).toHaveBeenNthCalledWith(1, { pointerEvents: "none" });
        expect(label.css).toHaveBeenNthCalledWith(2, { pointerEvents: "auto" });
    });

    it("should not change line labels", () => {
        const lineLabel = createLabel(100, 100);
        const chart = createChart([
            createColumnSeries([createLabel(300, 300)]),
            createLineSeries([{ plotX: 120, plotY: 107, dataLabel: lineLabel }]),
        ]);

        passLinePointsThroughColumnLabels(chart);

        expect(lineLabel.css).not.toHaveBeenCalled();
    });
});
