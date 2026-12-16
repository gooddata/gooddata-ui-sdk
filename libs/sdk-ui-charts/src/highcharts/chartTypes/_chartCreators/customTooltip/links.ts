// (C) 2026 GoodData Corporation

import { type IChartConfig } from "../../../../interfaces/chartConfig.js";

import { type IChartTooltip, isTooltipShown } from "./chartTooltip.js";
import { getCustomTooltipContent } from "./section.js";

interface ILinksPoint {
    graphic?: { element?: Element };
    highlight?: () => void;
}

export interface ILinksChart {
    container?: HTMLElement;
    highlightedPoint?: ILinksPoint;
    tooltip?: IChartTooltip & { hideTimer?: number; hide: () => void };
    accessibility?: { keyboardNavigation?: { move: (direction: number) => boolean } };
}

function getTooltipLinks(chart: ILinksChart) {
    const tooltipContainer = chart.tooltip?.container;
    if (!tooltipContainer || !isTooltipShown(chart.tooltip)) {
        return [];
    }
    return Array.from(tooltipContainer.querySelectorAll("a[href]")).filter(
        (link) => link instanceof HTMLElement,
    );
}

/**
 * Makes the links in the custom tooltip usable.
 *
 * Keyboard: Tab moves from the focused point to the first link. Escape, and Shift+Tab on the first
 * link, return focus to the point. Tab on the last link leaves the chart as Tab on the point would.
 *
 * Pointer and touch: Highcharts can hide the tooltip when a press is released outside the chart, which
 * the tooltip is, before the click on a link lands. Presses that start in the tooltip are kept from
 * Highcharts. A hide that Highcharts scheduled while the pointer was on its way to the tooltip is
 * cancelled once the pointer gets onto it, and scheduled again when the pointer leaves the tooltip for
 * outside the chart, unless one of its links has focus.
 */
export function setupCustomTooltipLinks(chart: ILinksChart, chartConfig: IChartConfig | undefined): void {
    const container = chart.container;
    if (!container || !getCustomTooltipContent(chartConfig)) {
        return;
    }

    let linkedPoint: ILinksPoint | undefined;
    let isPressInTooltip = false;
    const tooltipContainers = new WeakSet<HTMLElement>();

    const returnToPoint = (point: ILinksPoint) => {
        linkedPoint = undefined;
        point.highlight?.();
    };

    const onTooltipKeydown = (event: KeyboardEvent) => {
        const point = linkedPoint;
        const links = getTooltipLinks(chart);
        const index = links.findIndex((link) => link === event.target);
        if (!point || index === -1) {
            return;
        }

        if (event.key === "Escape") {
            // the event goes on to Highcharts, which hides the tooltip
            returnToPoint(point);
        } else if (event.key === "Tab" && event.shiftKey && index === 0) {
            event.preventDefault();
            returnToPoint(point);
        } else if (event.key === "Tab" && !event.shiftKey && index === links.length - 1) {
            linkedPoint = undefined;
            // as Tab on the point: Highcharts moves focus to its next keyboard module, or to its exit
            // anchor, from which the default action tabs on
            if (chart.accessibility?.keyboardNavigation?.move(1)) {
                event.preventDefault();
            }
        }
    };

    const onTooltipPressEnd = (event: Event) => {
        if (isPressInTooltip) {
            event.stopPropagation();
        }
    };

    // the tooltip container is created when the tooltip first shows, and the pointer leaves
    // the chart before it gets onto the tooltip
    const bindTooltipContainer = () => {
        const tooltipContainer = chart.tooltip?.container;
        if (!tooltipContainer || tooltipContainers.has(tooltipContainer)) {
            return;
        }
        tooltipContainers.add(tooltipContainer);
        tooltipContainer.addEventListener("keydown", onTooltipKeydown);
        // Highcharts cancels it only when the pointer enters its tracker shape, which the HTML content covers
        tooltipContainer.addEventListener("mouseenter", () => clearTimeout(chart.tooltip?.hideTimer));
        // Highcharts stops following the pointer when it leaves the chart, so nothing else would hide the tooltip
        tooltipContainer.addEventListener("mouseleave", (event) => {
            const pointerTarget = event.relatedTarget;
            const isBackInChart = pointerTarget instanceof Node && container.contains(pointerTarget);
            if (!isBackInChart && !tooltipContainer.contains(document.activeElement)) {
                chart.tooltip?.hide();
            }
        });
        tooltipContainer.addEventListener("pointerdown", () => {
            isPressInTooltip = true;
        });
        tooltipContainer.addEventListener("mouseup", onTooltipPressEnd);
        tooltipContainer.addEventListener("touchend", onTooltipPressEnd);
    };

    container.addEventListener("pointerout", bindTooltipContainer);
    // a drag started in the chart still ends in Highcharts when it is released over the tooltip
    container.addEventListener("pointerdown", () => {
        isPressInTooltip = false;
    });

    container.addEventListener(
        "keydown",
        (event) => {
            if (event.key !== "Tab" || event.shiftKey || event.altKey || event.ctrlKey || event.metaKey) {
                return;
            }
            const point = chart.highlightedPoint;
            const [firstLink] = getTooltipLinks(chart);
            if (!point || event.target !== point.graphic?.element || !firstLink) {
                return;
            }

            // keeps Highcharts from moving focus out of the chart and hiding the tooltip
            event.preventDefault();
            event.stopPropagation();

            bindTooltipContainer();
            linkedPoint = point;
            // a hide Highcharts scheduled when the pointer left the chart would close the tooltip under the link
            clearTimeout(chart.tooltip?.hideTimer);
            firstLink.focus();
        },
        { capture: true },
    );
}
