// (C) 2026 GoodData Corporation

import { describe, expect, it, onTestFinished } from "vitest";

import {
    buildKeySegment,
    buildTooltipLocalizedStrings,
    composeCustomTooltipSectionHtml,
    joinKeySegments,
} from "@gooddata/sdk-ui-vis-commons";

import { type IChartConfig } from "../../../../interfaces/chartConfig.js";
import { type ICustomTooltipRuntime } from "../../../typings/unsafe.js";

import { getCustomTooltipSectionText, setupCustomTooltipDescription } from "./description.js";

const SVG_NS = "http://www.w3.org/2000/svg";

function sectionText(markdown: string) {
    return getCustomTooltipSectionText(
        composeCustomTooltipSectionHtml(markdown, {}, {}, buildTooltipLocalizedStrings()),
    );
}

function createConfig(content: string, enabled = true): IChartConfig {
    return { type: "bar", customTooltip: { enabled, content, placement: "above" } };
}

function attributeIntersection(name: string, uri: string) {
    return {
        header: {
            attributeHeader: {
                identifier: "customer",
                localIdentifier: "customer",
                formOf: { identifier: "customer" },
            },
            attributeHeaderItem: { name, uri },
        },
    };
}

function createChart(pointCount: number, accessibilityEnabled = true, tooltipEnabled = true) {
    const container = document.createElement("div");
    container.id = "chart";
    document.body.appendChild(container);
    onTestFinished(() => container.remove());

    const points = Array.from({ length: pointCount }, (_, index) => {
        const element = document.createElementNS(SVG_NS, "rect");
        container.appendChild(element);
        return {
            y: index,
            drillIntersection: [attributeIntersection(`Customer ${index}`, `/customer/${index}`)],
            graphic: { element },
        };
    });
    return {
        chart: {
            container,
            options: {
                accessibility: { enabled: accessibilityEnabled },
                tooltip: { enabled: tooltipEnabled },
            },
            series: [{ points }],
        },
        elements: points.map((point) => point.graphic.element),
    };
}

function focus(element: Element) {
    element.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
}

function getDescription(element: Element) {
    const id = element.getAttribute("aria-describedby");
    return id === null ? null : document.getElementById(id)?.textContent;
}

describe("getCustomTooltipSectionText", () => {
    it("reads paragraphs, list items and headings as sentences", () => {
        const markdown =
            "## Customer\n**Spend:** $1.3 M\n\n- Tier: Gold\n- Region: EMEA\n---\n[Details](https://example.com)";

        expect(sectionText(markdown)).toBe("Customer. Spend: $1.3 M. Tier: Gold. Region: EMEA. Details.");
    });

    it("reads ordered list items as sentences", () => {
        expect(sectionText("1. Created\n2. Shipped")).toBe("Created. Shipped.");
    });

    it("keeps the punctuation the author ended a block with", () => {
        expect(sectionText("Is it on track?\nTotals:\n- Done!")).toBe("Is it on track? Totals: Done!");
    });

    it("reads images as their alternative text and skips images without one", () => {
        const markdown =
            "Logo ![Acme logo](https://example.com/logo.png)\n![](https://example.com/spacer.png)";

        expect(sectionText(markdown)).toBe("Logo Acme logo.");
    });

    it("keeps the text around an image apart", () => {
        expect(sectionText("10![](https://example.com/image.png)20")).toBe("10 20.");
        expect(sectionText("Sales![up](https://example.com/up.png)50%")).toBe("Sales up 50%.");
    });

    it("decodes HTML entities", () => {
        expect(sectionText("R&D <EMEA>")).toBe("R&D <EMEA>.");
    });

    it("returns an empty text for an empty section", () => {
        expect(getCustomTooltipSectionText("")).toBe("");
    });
});

describe("setupCustomTooltipDescription", () => {
    it("describes the focused point by the custom tooltip text", () => {
        const { chart, elements } = createChart(2);

        setupCustomTooltipDescription(chart, createConfig("**Tier:** Gold\n- EMEA"), undefined, undefined);
        focus(elements[0]);

        expect(getDescription(elements[0])).toBe("Tier: Gold. EMEA.");
        expect(elements[1]).not.toHaveAttribute("aria-describedby");
    });

    it("moves the description to the next focused point", () => {
        const { chart, elements } = createChart(2);

        setupCustomTooltipDescription(chart, createConfig("Tier: Gold"), undefined, undefined);
        focus(elements[0]);
        focus(elements[1]);

        expect(elements[0]).not.toHaveAttribute("aria-describedby");
        expect(getDescription(elements[1])).toBe("Tier: Gold.");
    });

    it("removes the description when focus moves to an element that is not a point", () => {
        const { chart, elements } = createChart(1);
        const stackLabel = document.createElementNS(SVG_NS, "g");
        chart.container.appendChild(stackLabel);

        setupCustomTooltipDescription(chart, createConfig("Tier: Gold"), undefined, undefined);
        focus(elements[0]);
        focus(stackLabel);

        expect(elements[0]).not.toHaveAttribute("aria-describedby");
        expect(stackLabel).not.toHaveAttribute("aria-describedby");
    });

    it("resolves the referenced values when the point gets focus", () => {
        const { chart, elements } = createChart(1);
        const runtime: ICustomTooltipRuntime = {};

        setupCustomTooltipDescription(chart, createConfig("Returns: {metric/returns}"), runtime, undefined);
        focus(elements[0]);
        expect(getDescription(elements[0])).toBe("Returns: (Data could not be retrieved).");

        const pointKey = joinKeySegments([buildKeySegment("customer", "/customer/0")]);
        runtime.tooltipLookup = new Map([[pointKey, { "metric/returns": { kind: "value", text: "56" } }]]);
        focus(elements[0]);
        expect(getDescription(elements[0])).toBe("Returns: 56.");
    });

    it.each([
        ["the custom tooltip is disabled", createConfig("Tier: Gold", false), true, true],
        ["the custom tooltip has no content", createConfig(""), true, true],
        ["the chart accessibility is disabled", createConfig("Tier: Gold"), false, true],
        ["the chart tooltips are disabled", createConfig("Tier: Gold"), true, false],
    ])("does not describe the point when %s", (_, config, accessibilityEnabled, tooltipEnabled) => {
        const { chart, elements } = createChart(1, accessibilityEnabled, tooltipEnabled);

        setupCustomTooltipDescription(chart, config, undefined, undefined);
        focus(elements[0]);

        expect(elements[0]).not.toHaveAttribute("aria-describedby");
    });
});
