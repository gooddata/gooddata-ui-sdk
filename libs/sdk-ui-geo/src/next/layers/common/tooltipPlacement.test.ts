// (C) 2026 GoodData Corporation

import { describe, expect, it, onTestFinished, vi } from "vitest";

import { type IMapFacade, type IPopupFacade } from "./mapFacade.js";
import { presentTooltip } from "./tooltipPlacement.js";

const MAP = { width: 500, height: 300 };

function mapDrawnAt(scale: number, point: { x: number; y: number }): IMapFacade {
    const canvas = document.createElement("canvas");
    Object.defineProperties(canvas, {
        clientWidth: { value: MAP.width },
        clientHeight: { value: MAP.height },
        offsetWidth: { value: MAP.width },
        offsetHeight: { value: MAP.height },
    });
    vi.spyOn(canvas, "getBoundingClientRect").mockReturnValue(
        new DOMRect(0, 0, MAP.width * scale, MAP.height * scale),
    );
    return { getCanvas: () => canvas, project: () => point } as unknown as IMapFacade;
}

function popupStub() {
    const element = document.createElement("div");
    element.innerHTML =
        '<div class="maplibregl-popup-tip"></div><div class="maplibregl-popup-content"><div class="gd-viz-tooltip-content"></div></div>';
    document.body.append(element);
    onTestFinished(() => element.remove());
    const calls: Record<string, unknown> = {};
    const popup: IPopupFacade = {
        setLngLat: () => popup,
        setHTML: () => popup,
        setMaxWidth: (maxWidth) => {
            calls["maxWidth"] = maxWidth;
            return popup;
        },
        setOffset: (offset) => {
            calls["offset"] = offset;
            return popup;
        },
        setAnchor: (anchor) => {
            calls["anchor"] = anchor;
            return popup;
        },
        addTo: () => popup,
        remove: vi.fn(),
        isOpen: () => true,
        getElement: () => element,
    };
    const zoomOf = (selector: string) => element.querySelector<HTMLElement>(selector)?.style.zoom;
    return {
        popup,
        calls,
        zoom: () => [zoomOf(".maplibregl-popup-content"), zoomOf(".maplibregl-popup-tip")],
        maxHeight: () =>
            element
                .querySelector<HTMLElement>(".gd-viz-tooltip-content")
                ?.style.getPropertyValue("--gd-viz-tooltip-max-height"),
    };
}

describe("presentTooltip", () => {
    it("places the tooltip in the map's pixels on a map drawn at its own size", () => {
        const tooltip = popupStub();

        presentTooltip(tooltip.popup, mapDrawnAt(1, { x: 250, y: 200 }), [0, 0], "", 200);

        expect(tooltip.calls).toEqual({ anchor: "bottom", offset: 10, maxWidth: "200px" });
        expect(tooltip.zoom()).toEqual(["", ""]);
        expect(tooltip.maxHeight()).toBe("176px");
    });

    it("keeps the tooltip at screen size on a map a transform scales", () => {
        const tooltip = popupStub();

        presentTooltip(tooltip.popup, mapDrawnAt(0.5, { x: 250, y: 280 }), [0, 0], "", 200);

        // The map lays the popup out in its own pixels, twice the screen's; the content is zoomed back.
        expect(tooltip.calls).toEqual({ anchor: "bottom", offset: 20, maxWidth: "400px" });
        expect(tooltip.zoom()).toEqual(["2", "2"]);
        // 140 px of the map's drawn height above the point, less the 24 px edge margin.
        expect(tooltip.maxHeight()).toBe("116px");
    });

    it("anchors to the near edge when the screen-size tooltip would not fit centred on the drawn map", () => {
        const unscaled = popupStub();
        const scaled = popupStub();

        presentTooltip(unscaled.popup, mapDrawnAt(1, { x: 150, y: 200 }), [0, 0], "", 200);
        presentTooltip(scaled.popup, mapDrawnAt(0.5, { x: 150, y: 200 }), [0, 0], "", 200);

        expect(unscaled.calls["anchor"]).toBe("bottom");
        expect(scaled.calls["anchor"]).toBe("bottom-left");
    });

    it("clears the zoom of a reused tooltip once its map is drawn at its own size again", () => {
        const tooltip = popupStub();
        presentTooltip(tooltip.popup, mapDrawnAt(0.5, { x: 250, y: 200 }), [0, 0], "", 200);

        presentTooltip(tooltip.popup, mapDrawnAt(1, { x: 250, y: 200 }), [0, 0], "", 200);

        expect(tooltip.zoom()).toEqual(["", ""]);
    });
});
