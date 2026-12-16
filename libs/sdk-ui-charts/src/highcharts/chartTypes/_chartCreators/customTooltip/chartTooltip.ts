// (C) 2026 GoodData Corporation

/**
 * The parts of the Highcharts tooltip the custom tooltip relies on. Its typings leave out whether
 * it is hidden.
 */
export interface IChartTooltip {
    isHidden?: boolean;
    container?: HTMLElement;
}

export function isTooltipShown(tooltip: IChartTooltip | undefined): boolean {
    return tooltip?.isHidden === false;
}
