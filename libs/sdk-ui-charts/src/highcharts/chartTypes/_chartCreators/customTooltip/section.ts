// (C) 2026 GoodData Corporation

/**
 * Assembles the custom-tooltip section / separator HTML for a hovered Highcharts
 * point: external values from the secondary-execution lookup, the chart's own
 * per-point metric values, and the hovered point's drill intersection. A
 * reference absent from all three renders as unretrievable. Lives in the
 * customTooltip module rather than the general chart-config file.
 */

import { type ITooltipLocalizedStrings, composeCustomTooltipSectionHtml } from "@gooddata/sdk-ui-vis-commons";

import { type IChartConfig } from "../../../../interfaces/chartConfig.js";
import { type ICustomTooltipRuntime, type IUnsafeHighchartsTooltipPoint } from "../../../typings/unsafe.js";

import { resolveReferencesFromPoint } from "./referenceResolver.js";
import { buildPointKey } from "./tooltipLookup.js";

/**
 * Returns the custom tooltip content, or undefined when the custom tooltip is disabled.
 *
 * @internal
 */
export function getCustomTooltipContent(chartConfig?: IChartConfig): string | undefined {
    const customTooltip = chartConfig?.customTooltip;
    return customTooltip?.enabled ? customTooltip.content : undefined;
}

/**
 * @internal
 */
export function getCustomTooltipSection(
    point: IUnsafeHighchartsTooltipPoint,
    localizedStrings: ITooltipLocalizedStrings,
    chartConfig?: IChartConfig,
    customTooltipRuntime?: ICustomTooltipRuntime,
): string {
    const content = getCustomTooltipContent(chartConfig);
    if (!content) {
        return "";
    }

    const intersection = point.drillIntersection ?? [];
    const pointKey = buildPointKey(intersection);

    const externalValues = customTooltipRuntime?.tooltipLookup?.get(pointKey) ?? {};
    const chartValues = customTooltipRuntime?.chartLookup?.get(pointKey) ?? {};
    const pointLocal = resolveReferencesFromPoint(
        point,
        chartConfig?.separators,
        customTooltipRuntime?.identifierMapping,
    );

    // Precedence: hovered point > chart-wide lookup > external. The chart-wide
    // lookup fills refs the hovered point lacks — siblings and null cells (F1-2510).
    return composeCustomTooltipSectionHtml(
        content,
        { ...chartValues, ...pointLocal },
        externalValues,
        localizedStrings,
    );
}

/**
 * @internal
 */
export function getCustomTooltipSeparator(chartConfig?: IChartConfig): string {
    if (!getCustomTooltipContent(chartConfig) || chartConfig?.customTooltip?.placement === "replace") {
        return "";
    }

    return `<div class="gd-viz-tooltip-custom-separator"></div>`;
}
