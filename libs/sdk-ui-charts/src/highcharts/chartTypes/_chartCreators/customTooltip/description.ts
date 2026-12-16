// (C) 2026 GoodData Corporation

import { type IntlShape } from "react-intl";

import { buildTooltipLocalizedStrings } from "@gooddata/sdk-ui-vis-commons";

import { type IChartConfig } from "../../../../interfaces/chartConfig.js";
import { type ICustomTooltipRuntime, type IUnsafeHighchartsTooltipPoint } from "../../../typings/unsafe.js";

import { getCustomTooltipContent, getCustomTooltipSection } from "./section.js";

const GROUPING_TAGS = new Set(["DIV", "UL", "OL"]);
const SENTENCE_END_REGEX = /[.!?:;…]$/;

interface IDescribedPoint extends IUnsafeHighchartsTooltipPoint {
    graphic?: { element?: Element };
}

export interface IDescribedChart {
    container?: HTMLElement;
    options?: { accessibility?: { enabled?: boolean }; tooltip?: { enabled?: boolean } };
    series?: readonly { points?: readonly IDescribedPoint[] }[];
}

function getTextBlocks(node: ParentNode): string[] {
    return Array.from(node.children).flatMap((child) =>
        GROUPING_TAGS.has(child.tagName) ? getTextBlocks(child) : [child.textContent ?? ""],
    );
}

/**
 * Converts the custom tooltip section HTML to plain text: each paragraph, list item and heading becomes
 * a sentence and images are replaced by their alternative text. Screen readers skip parts of a structured
 * description (VoiceOver drops list items), plain text is read whole.
 */
export function getCustomTooltipSectionText(sectionHtml: string): string {
    // template content is inert, images in it are not loaded
    const template = document.createElement("template");
    template.innerHTML = sectionHtml;
    const content = template.content;

    // the tooltip shows images as blocks, so the text around one must not run together
    content
        .querySelectorAll("img")
        .forEach((image) => image.replaceWith(` ${image.getAttribute("alt") ?? ""} `));

    return getTextBlocks(content)
        .map((text) => text.replace(/\s+/g, " ").trim())
        .filter(Boolean)
        .map((text) => (SENTENCE_END_REGEX.test(text) ? text : `${text}.`))
        .join(" ");
}

function findPointByElement(chart: IDescribedChart, element: EventTarget | null) {
    for (const series of chart.series ?? []) {
        const point = series.points?.find((point) => point.graphic?.element === element);
        if (point) {
            return point;
        }
    }
    return undefined;
}

function createDescriptionElement(container: HTMLElement) {
    const element = document.createElement("div");
    element.id = `${container.id}-custom-tooltip-description`;
    element.hidden = true;
    container.appendChild(element);
    return element;
}

/**
 * Describes the focused data point by the custom tooltip text, so screen readers announce it after
 * the point itself. The text is resolved on focus, because the values it references can load after
 * the chart is rendered.
 */
export function setupCustomTooltipDescription(
    chart: IDescribedChart,
    chartConfig: IChartConfig | undefined,
    customTooltipRuntime: ICustomTooltipRuntime | undefined,
    intl: IntlShape | undefined,
): void {
    const container = chart.container;
    if (
        !container ||
        !getCustomTooltipContent(chartConfig) ||
        chart.options?.accessibility?.enabled === false ||
        chart.options?.tooltip?.enabled === false
    ) {
        return;
    }

    let descriptionElement: HTMLElement | undefined;
    let describedElement: Element | undefined;

    container.addEventListener("focusin", (event) => {
        describedElement?.removeAttribute("aria-describedby");
        describedElement = undefined;

        const point = findPointByElement(chart, event.target);
        const pointElement = point?.graphic?.element;
        if (!point || !pointElement) {
            return;
        }

        const text = getCustomTooltipSectionText(
            getCustomTooltipSection(
                point,
                buildTooltipLocalizedStrings(intl),
                chartConfig,
                customTooltipRuntime,
            ),
        );
        if (!text) {
            return;
        }

        descriptionElement ??= createDescriptionElement(container);
        descriptionElement.textContent = text;
        pointElement.setAttribute("aria-describedby", descriptionElement.id);
        describedElement = pointElement;
    });
}
