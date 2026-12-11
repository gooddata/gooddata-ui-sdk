// (C) 2026 GoodData Corporation

import type Highcharts from "highcharts/esm/highcharts.js";

import { elementScale } from "@gooddata/sdk-ui-kit";

/**
 * Places an outside tooltip, which is drawn at screen size, where Highcharts places it for a chart
 * that a CSS transform scales.
 */
export function positionScreenSizeTooltip(
    this: Highcharts.Tooltip,
    labelWidth: number,
    labelHeight: number,
    point: Highcharts.TooltipPositionerPointObject,
): Highcharts.PositionObject {
    const scale = elementScale(this.chart.container);
    if (scale.x === 1 && scale.y === 1) {
        return this.getPosition(labelWidth, labelHeight, point);
    }
    const width = labelWidth / scale.x;
    const height = labelHeight / scale.y;
    const position = this.getPosition(width, height, point);
    // Highcharts expects a box of this size, scaled around its centre to the label's size.
    return { x: position.x + (width - labelWidth) / 2, y: position.y + (height - labelHeight) / 2 };
}
