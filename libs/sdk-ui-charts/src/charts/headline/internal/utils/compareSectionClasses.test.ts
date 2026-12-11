// (C) 2026 GoodData Corporation

import { describe, expect, it, onTestFinished } from "vitest";

import { getCompareSectionClasses } from "./HeadlineDataItemUtils.js";

function secondaryTitle(heights: { layout: number; drawn: number }): HTMLDivElement {
    const title = document.createElement("div");
    title.style.lineHeight = "20px";
    Object.defineProperty(title, "offsetHeight", { value: heights.layout });
    title.getBoundingClientRect = () => new DOMRect(0, 0, 100, heights.drawn);
    document.body.append(title);
    onTestFinished(() => title.remove());
    return title;
}

describe("getCompareSectionClasses", () => {
    it.each([
        ["a title of three lines", { layout: 60, drawn: 60 }, "gd-medium"],
        ["a title of one line", { layout: 20, drawn: 20 }, "gd-large"],
        ["a title of three lines drawn at half size", { layout: 60, drawn: 30 }, "gd-medium"],
        ["a title of one line drawn at two and a half times its size", { layout: 20, drawn: 50 }, "gd-large"],
    ])("counts the lines of %s in layout pixels", (_, heights, responsiveClassName) => {
        const classes = getCompareSectionClasses(1000, { current: secondaryTitle(heights) });

        expect(classes.split(" ")).toContain(responsiveClassName);
    });
});
