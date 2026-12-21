// (C) 2026 GoodData Corporation

import Highcharts from "highcharts/esm/highcharts.js";
import { type IntlShape } from "react-intl";

import { type IChartOptions, type UnsafeInternals } from "../../typings/unsafe.js";
import { isSankeyOrDependencyWheel } from "../_util/common.js";

type IChartItem = UnsafeInternals;

const KEYS = new Set(["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp", "Home", "End"]);
const keyHandlers = new WeakMap<HTMLElement, (event: KeyboardEvent) => void>();
const destroyRegistered = new WeakSet<HTMLElement>();

function getOrderedItems(chart: UnsafeInternals): IChartItem[] {
    const items: IChartItem[] = [];
    for (const series of chart.series ?? []) {
        for (const node of (series.nodeColumns ?? []).flat()) {
            for (const item of [node, ...(node.linksFrom ?? [])]) {
                if (item?.graphic?.element) {
                    items.push(item);
                }
            }
        }
    }
    return items;
}

/**
 * Makes Sankey and dependency wheel nodes reachable and announced by screen readers.
 *
 * Highcharts only describes and navigates links (series points). This adds, for every node, `tabindex`,
 * `role="img"` and an `aria-label` made of the node name and its incoming and/or outgoing total.
 * Drillable links keep the `role="button"` that `processDrillablePointAccessibility` gives them.
 *
 * Keyboard order (ArrowRight / ArrowDown go forward, ArrowLeft / ArrowUp go back, both wrap around;
 * Home and End jump to the first and last item):
 * - Sankey: nodes column by column, top to bottom within a column;
 * - dependency wheel: nodes around the wheel, in series order;
 * - each node is followed by its outgoing links, in link order.
 * When the chart is entered with the keyboard, Highcharts focuses the first link; from there this order applies.
 */
export function processSankeyAccessibility(
    chart: UnsafeInternals,
    chartOptions: IChartOptions | undefined,
    intl: IntlShape | undefined,
): void {
    const container = chart.container as HTMLElement | undefined;
    if (
        !isSankeyOrDependencyWheel(chartOptions?.type) ||
        chart.options?.accessibility?.enabled === false ||
        !container
    ) {
        return;
    }

    const items = getOrderedItems(chart);
    const describe = chartOptions?.actions?.pointDescription;
    for (const item of items) {
        if (!item.isNode) {
            continue;
        }
        const element: Element = item.graphic.element;
        element.setAttribute("tabindex", "-1");
        if (!item.drilldown) {
            element.setAttribute("role", "img");
        }
        if (describe) {
            element.setAttribute("aria-label", describe(item, intl));
        }
        if (!chart.styledMode) {
            (element as SVGElement).style.outline = "none";
        }
    }

    const previous = keyHandlers.get(container);
    if (previous) {
        container.removeEventListener("keydown", previous as EventListener, true);
        keyHandlers.delete(container);
    }
    if (!destroyRegistered.has(container)) {
        destroyRegistered.add(container);
        (Highcharts as any).addEvent(chart, "destroy", () => {
            const current = keyHandlers.get(container);
            if (current) {
                container.removeEventListener("keydown", current as EventListener, true);
                keyHandlers.delete(container);
            }
        });
    }

    const handler = (event: KeyboardEvent): void => {
        if (event.defaultPrevented || !KEYS.has(event.key)) {
            return;
        }
        const root = container.getRootNode() as Document | ShadowRoot;
        const active = root.activeElement ?? document.activeElement;
        const index = items.findIndex((item) => item.graphic.element === active);
        if (index < 0) {
            return;
        }
        let next: number;
        switch (event.key) {
            case "Home":
                next = 0;
                break;
            case "End":
                next = items.length - 1;
                break;
            case "ArrowRight":
            case "ArrowDown":
                next = (index + 1) % items.length;
                break;
            default:
                next = (index - 1 + items.length) % items.length;
        }
        event.stopImmediatePropagation();
        event.preventDefault();
        items[next].highlight();
    };
    keyHandlers.set(container, handler);
    container.addEventListener("keydown", handler, true);
}
