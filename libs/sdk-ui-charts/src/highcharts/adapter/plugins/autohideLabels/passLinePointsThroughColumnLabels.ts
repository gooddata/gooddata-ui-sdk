// (C) 2026 GoodData Corporation

import { type IRectBySize, isIntersecting } from "../../../chartTypes/_chartCreators/helpers.js";

import { type IComboLabel, getLabelBox, isLineOrAreaSeries } from "./separateComboLabels.js";

// Highcharts defaults, used when the chart options do not say otherwise
const DEFAULT_MARKER_RADIUS = 4;
const DEFAULT_TOOLTIP_SNAP = 10;

export interface ILinePoint {
    plotX?: number;
    plotY?: number;
    isNull?: boolean;
    dataLabel?: IComboLabel;
}

export interface ILineSeries {
    type?: string;
    visible?: boolean;
    points?: ILinePoint[];
    options?: { lineWidth?: number; marker?: { radius?: number } };
}

export interface ILineChart {
    series?: ILineSeries[];
    plotLeft: number;
    plotTop: number;
    options?: { tooltip?: { snap?: number } };
}

const passedLabels = new WeakSet<IComboLabel>();

// the area around a line point where the line series takes the hover (its tracker)
function getPointHitBoxes(chart: ILineChart, series: ILineSeries): IRectBySize[] {
    const snap = chart.options?.tooltip?.snap ?? DEFAULT_TOOLTIP_SNAP;
    const markerRadius = series.options?.marker?.radius ?? DEFAULT_MARKER_RADIUS;
    const radius = snap + Math.max(markerRadius, (series.options?.lineWidth ?? 0) / 2);

    return (series.points ?? []).flatMap((point) => {
        if (point.isNull || point.plotX === undefined || point.plotY === undefined) {
            return [];
        }
        return [
            {
                x: chart.plotLeft + point.plotX - radius,
                y: chart.plotTop + point.plotY - radius,
                width: 2 * radius,
                height: 2 * radius,
            },
        ];
    });
}

/**
 * Column data labels are drawn above all series and take the hover and the click of their column.
 * A column label over a line or area point would take that point's hover and click (and its drill).
 * Such labels stay visible but let the pointer through, so the line point gets it.
 * Other column labels keep taking the pointer.
 */
export function passLinePointsThroughColumnLabels(chart: ILineChart): void {
    const visibleSeries = (chart.series ?? []).filter((series) => series.visible);
    const lineSeries = visibleSeries.filter(isLineOrAreaSeries);
    const columnLabels = visibleSeries
        .filter((series) => !isLineOrAreaSeries(series))
        .flatMap((series) => series.points ?? [])
        .flatMap((point) => (point.dataLabel ? [point.dataLabel] : []));
    if (!columnLabels.length) {
        return;
    }

    const pointBoxes = lineSeries.flatMap((series) => getPointHitBoxes(chart, series));

    columnLabels.forEach((label) => {
        const box = getLabelBox(label);
        const overlapsPoint = !!box && pointBoxes.some((pointBox) => isIntersecting(box, pointBox));

        if (overlapsPoint && !passedLabels.has(label)) {
            passedLabels.add(label);
            label.css({ pointerEvents: "none" });
        } else if (!overlapsPoint && passedLabels.delete(label)) {
            label.css({ pointerEvents: "auto" });
        }
    });
}
