// (C) 2026 GoodData Corporation

import { type IntlShape } from "react-intl";

import { type IChartConfig } from "../../../../interfaces/chartConfig.js";
import { type ICustomTooltipRuntime } from "../../../typings/unsafe.js";

import { type IDescribedChart, setupCustomTooltipDescription } from "./description.js";
import { type ILinksChart, setupCustomTooltipLinks } from "./links.js";
import { type ITouchDrillChart, setupCustomTooltipTouchDrill } from "./touchDrill.js";

/**
 * Makes the custom tooltip available to screen reader, keyboard and touch users.
 */
export function setupCustomTooltipAccessibility(
    chart: IDescribedChart & ILinksChart & ITouchDrillChart,
    chartConfig: IChartConfig | undefined,
    customTooltipRuntime: ICustomTooltipRuntime | undefined,
    intl: IntlShape | undefined,
): void {
    setupCustomTooltipDescription(chart, chartConfig, customTooltipRuntime, intl);
    setupCustomTooltipLinks(chart, chartConfig);
    setupCustomTooltipTouchDrill(chart, chartConfig);
}
