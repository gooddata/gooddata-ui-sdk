// (C) 2026 GoodData Corporation

import { type IChartConfig } from "../../../../interfaces/chartConfig.js";
import { type DrilldownEventObject } from "../../../lib/index.js";
import { isGroupHighchartsDrillEvent } from "../isGroupHighchartsDrillEvent.js";

import { type IChartTooltip, isTooltipShown } from "./chartTooltip.js";
import { getCustomTooltipContent } from "./section.js";

export interface ITouchDrillChart {
    container?: HTMLElement;
    hoverPoint?: unknown;
    tooltip?: IChartTooltip;
}

interface ITouchDrillEvent {
    target?: ITouchDrillChart;
    point?: unknown;
    points?: DrilldownEventObject["points"];
    originalEvent?: unknown;
}

interface ITapState {
    pointerType?: string;
    pointWithTooltipBeforeTap?: unknown;
}

const tapStates = new WeakMap<ITouchDrillChart, ITapState>();

function getPointWithTooltip(chart: ITouchDrillChart) {
    return isTooltipShown(chart.tooltip) ? chart.hoverPoint : undefined;
}

export function setupCustomTooltipTouchDrill(
    chart: ITouchDrillChart,
    chartConfig: IChartConfig | undefined,
): void {
    const container = chart.container;
    if (!container || !getCustomTooltipContent(chartConfig)) {
        return;
    }

    const state: ITapState = {};
    tapStates.set(chart, state);
    // runs before Highcharts shows the tooltip of the tapped point
    container.addEventListener(
        "pointerdown",
        (event) => {
            state.pointerType = event.pointerType;
            state.pointWithTooltipBeforeTap = getPointWithTooltip(chart);
        },
        { capture: true },
    );
}

/**
 * A tap on a drillable point shows its custom tooltip first, so touch and stylus users can read it and
 * use its links. A tap on the point while its tooltip is shown drills.
 */
export function shouldShowTooltipBeforeDrill(event: ITouchDrillEvent): boolean {
    const chart = event.target;
    if (!chart) {
        return false;
    }
    const state = tapStates.get(chart);
    return (
        (state?.pointerType === "touch" || state?.pointerType === "pen") &&
        // keyboard drills come with a plain object instead of the browser event
        event.originalEvent instanceof Event &&
        !isGroupHighchartsDrillEvent(event) &&
        event.point !== undefined &&
        event.point !== state.pointWithTooltipBeforeTap &&
        event.point === getPointWithTooltip(chart)
    );
}
