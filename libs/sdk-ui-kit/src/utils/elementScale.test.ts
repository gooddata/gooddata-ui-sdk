// (C) 2026 GoodData Corporation

import { describe, expect, it, onTestFinished, vi } from "vitest";

import { elementScale } from "./elementScale.js";

function elementOf(layout: { width: number; height: number }, drawn: { width: number; height: number }) {
    const element = document.createElement("div");
    Object.defineProperties(element, {
        offsetWidth: { value: layout.width },
        offsetHeight: { value: layout.height },
    });
    vi.spyOn(element, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, drawn.width, drawn.height));
    return element;
}

function svgPathDrawnAt(drawn: DOMRect): HTMLElement {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    svg.append(path);
    vi.spyOn(path, "getBoundingClientRect").mockReturnValue(drawn);
    document.body.append(svg);
    onTestFinished(() => svg.remove());
    const found = document.querySelector<HTMLElement>("svg path");
    if (!found) {
        throw new Error("The SVG path is not in the document.");
    }
    return found;
}

describe("elementScale", () => {
    it("is 1 for an element drawn at its layout size", () => {
        expect(elementScale(elementOf({ width: 200, height: 100 }, { width: 200, height: 100 }))).toEqual({
            x: 1,
            y: 1,
        });
    });

    it("is 1 for an element whose drawn size differs only by the rounding of its layout size", () => {
        expect(elementScale(elementOf({ width: 200, height: 100 }, { width: 200.6, height: 99.5 }))).toEqual({
            x: 1,
            y: 1,
        });
    });

    it("is the drawn size over the layout size, per axis, for a scaled element", () => {
        expect(elementScale(elementOf({ width: 200, height: 100 }, { width: 100, height: 125 }))).toEqual({
            x: 0.5,
            y: 1.25,
        });
    });

    it("is 1 for an element with no layout size", () => {
        expect(elementScale(elementOf({ width: 0, height: 0 }, { width: 50, height: 20 }))).toEqual({
            x: 1,
            y: 1,
        });
    });

    it("is 1 for an element drawn at zero size", () => {
        expect(elementScale(elementOf({ width: 200, height: 100 }, { width: 0, height: 0 }))).toEqual({
            x: 1,
            y: 1,
        });
    });

    it("is 1 on an axis drawn at zero size, whatever the other axis", () => {
        expect(elementScale(elementOf({ width: 200, height: 100 }, { width: 0, height: 50 }))).toEqual({
            x: 1,
            y: 0.5,
        });
    });

    it("is 1 for an SVG element, which has no layout size", () => {
        expect(elementScale(svgPathDrawnAt(new DOMRect(10, 20, 30, 40)))).toEqual({ x: 1, y: 1 });
    });

    it("measures the rectangle it is given rather than the element", () => {
        const element = elementOf({ width: 200, height: 100 }, { width: 200, height: 100 });

        expect(elementScale(element, { width: 300, height: 150 })).toEqual({ x: 1.5, y: 1.5 });
        expect(element.getBoundingClientRect).not.toHaveBeenCalled();
    });
});
