// (C) 2026 GoodData Corporation

import { describe, expect, it, onTestFinished } from "vitest";

import { type Map, createMapFacade, createPopupFacade } from "./mapFacade.js";
import { presentTooltip } from "./tooltipPlacement.js";

const { Point, Popup } = await import("maplibre-gl");

const MAP = { width: 500, height: 300 };

function mapDrawnAt(scale: number) {
    const container = document.createElement("div");
    const canvas = document.createElement("canvas");
    container.append(canvas);
    document.body.append(container);
    onTestFinished(() => container.remove());
    Object.defineProperties(canvas, {
        clientWidth: { value: MAP.width },
        clientHeight: { value: MAP.height },
        offsetWidth: { value: MAP.width },
        offsetHeight: { value: MAP.height },
    });
    canvas.getBoundingClientRect = () => new DOMRect(0, 0, MAP.width * scale, MAP.height * scale);
    // The members MapLibre's Popup reads from its map, so a real popup can be placed without WebGL.
    const map = {
        on: () => map,
        off: () => map,
        getContainer: () => container,
        _canvasContainer: container,
        getCanvas: () => canvas,
        project: () => new Point(250, 250),
        _camera: {
            transform: { getCoveringTilesDetailsProvider: () => ({ allowWorldCopies: () => false }) },
        },
    };
    return { container, map: createMapFacade(map as unknown as Map) };
}

function showTooltip(scale: number) {
    const { container, map } = mapDrawnAt(scale);
    const popup = createPopupFacade(new Popup({ closeButton: false }));
    onTestFinished(() => popup.remove());

    presentTooltip(popup, map, [0, 0], '<div class="gd-viz-tooltip-content">Prague</div>', 200);

    const element = popup.getElement();
    return { container, element };
}

function zoomOf(popup: HTMLElement | undefined, selector: string): string | undefined {
    return popup?.querySelector<HTMLElement>(selector)?.style.zoom;
}

describe("presentTooltip with a MapLibre popup", () => {
    it("lays the popup out inside the map, in the map's pixels", () => {
        const { container, element } = showTooltip(1);

        expect(element?.parentElement).toBe(container);
        expect(element?.style.maxWidth).toBe("200px");
        expect(element?.style.transform).toBe("translate(-50%,-100%) translate(250px,240px)");
        expect(zoomOf(element, ".maplibregl-popup-content")).toBe("");
    });

    it("converts the popup's width and offset to the pixels of a map a transform scales", () => {
        const { element } = showTooltip(0.5);

        expect(element?.style.maxWidth).toBe("400px");
        expect(element?.style.transform).toBe("translate(-50%,-100%) translate(250px,230px)");
        expect(zoomOf(element, ".maplibregl-popup-content")).toBe("2");
        expect(zoomOf(element, ".maplibregl-popup-tip")).toBe("2");
    });
});
