// (C) 2026 GoodData Corporation

import { createIntl } from "react-intl";
import { describe, expect, it, onTestFinished, vi } from "vitest";

import { DEFAULT_LANGUAGE, DEFAULT_MESSAGES } from "@gooddata/sdk-ui";

import { type IMapFacade, type IPopupFacade } from "../../common/mapFacade.js";

import { createPushpinTooltipConfig } from "./tooltipManagement.js";

const MAP = { width: 400, height: 300 };
const DESKTOP_PAGE_WIDTH = 1280;
const NARROW_PAGE_WIDTH = 400;
const INTL = createIntl({ locale: DEFAULT_LANGUAGE, messages: DEFAULT_MESSAGES[DEFAULT_LANGUAGE] });

const FEATURE: GeoJSON.Feature = {
    type: "Feature",
    geometry: { type: "Point", coordinates: [14.42, 50.09] },
    properties: { locationName: JSON.stringify({ title: "City", value: "Prague" }) },
};

function mapDrawnAt(scale: number): IMapFacade {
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
    return {
        getCanvas: () => canvas,
        project: () => ({ x: MAP.width / 2, y: MAP.height / 2 }),
    } as unknown as IMapFacade;
}

function popupStub() {
    const shown = { html: "", maxWidth: "" };
    const popup: IPopupFacade = {
        setLngLat: () => popup,
        setHTML: (html) => {
            shown.html = html;
            return popup;
        },
        setMaxWidth: (maxWidth) => {
            shown.maxWidth = maxWidth;
            return popup;
        },
        setOffset: () => popup,
        setAnchor: () => popup,
        addTo: () => popup,
        remove: vi.fn(),
        isOpen: () => true,
        getElement: () => undefined,
    };
    return { popup, shown };
}

function showTooltipOn(map: IMapFacade, pageWidth: number = DESKTOP_PAGE_WIDTH) {
    const pageWidthSpy = vi.spyOn(document.documentElement, "clientWidth", "get").mockReturnValue(pageWidth);
    onTestFinished(() => pageWidthSpy.mockRestore());
    const { popup, shown } = popupStub();
    const config = createPushpinTooltipConfig(popup, {}, undefined, INTL, ["pushpin"]);
    config.showTooltip(map, FEATURE, { lng: 14.42, lat: 50.09 });
    return shown;
}

describe("createPushpinTooltipConfig", () => {
    it("caps the tooltip width at its maximum on a map drawn at its own size", () => {
        const shown = showTooltipOn(mapDrawnAt(1));

        expect(shown.html).toContain('style="max-width:320px"');
        expect(shown.maxWidth).toBe("320px");
    });

    it("caps the tooltip width at the drawn width of a map scaled below it", () => {
        const shown = showTooltipOn(mapDrawnAt(0.625));

        expect(shown.html).toContain('style="max-width:250px"');
        // 250 screen px is the map's full 400 px width in its own pixels.
        expect(shown.maxWidth).toBe("400px");
    });

    it("fills the drawn width of a scaled map on a narrow viewport", () => {
        const shown = showTooltipOn(mapDrawnAt(0.625), NARROW_PAGE_WIDTH);

        expect(shown.html).toContain('style="max-width:250px"');
        expect(shown.maxWidth).toBe("400px");
    });
});
