// (C) 2026 GoodData Corporation

// @vitest-environment node

import { describe, expect, it } from "vitest";

import { getColorPalette } from "../../layers/pushpin/coloring/palette.js";
import type { IAreaGeoData } from "../../types/geoData/area.js";
import type { ILegendColorCategoryItem, ILegendColorScaleItem } from "../../types/legend/model.js";

import { computeAreaLegend } from "./computeAreaLegend.js";
import { FALLBACK_LEGEND_COLOR } from "./legendUtils.js";

const geoData: IAreaGeoData = {
    area: { name: "State", index: 0, data: ["CA", "TX"], uris: ["a", "b"] },
    color: { name: "Total Customers", index: 0, data: [1, 100], format: "#,##0" },
};

const scaleOf = (section: ReturnType<typeof computeAreaLegend>) => {
    const g = section?.groups.find((x) => x.kind === "colorScale");
    return g?.kind === "colorScale" ? (g.items[0] as ILegendColorScaleItem) : undefined;
};

describe("computeAreaLegend colour scale (ATEAM-310)", () => {
    it("shows the max colour as the map draws it: #456200 at 70% over land rgb(233,237,241)", () => {
        const section = computeAreaLegend({
            layerId: "l",
            layerName: "n",
            geoData,
            legendItems: [],
            availableLegends: { hasColorLegend: true, hasCategoryLegend: false, hasSizeLegend: false },
            colorScaleBaseColor: "#456200",
        });

        expect(scaleOf(section)?.maxColor).toBe("rgb(118,140,72)");
    });

    const base = {
        layerId: "l",
        layerName: "n",
        geoData,
        legendItems: [],
        availableLegends: { hasColorLegend: true, hasCategoryLegend: false, hasSizeLegend: false },
        colorScaleBaseColor: "#456200",
    };

    it("shows the min colour blended at 0.7 over land", () => {
        const min = scaleOf(computeAreaLegend(base))?.minColor;
        const [lr, lg, lb] = (getColorPalette("rgb(69,98,0)")[0].match(/\d+/g) ?? []).map(Number);
        const blend = (c: number, land: number) => Math.round(0.7 * c + 0.3 * land);
        expect(min).toBe(`rgb(${blend(lr, 233)},${blend(lg, 237)},${blend(lb, 241)})`);
    });

    it("shows the solid max colour when fillOpacity is 1", () => {
        expect(scaleOf(computeAreaLegend({ ...base, fillOpacity: 1 }))?.maxColor).toBe("rgb(69,98,0)");
    });

    it("blends segment swatches", () => {
        const section = computeAreaLegend({
            ...base,
            geoData: { ...geoData, segment: { name: "S", index: 1, data: ["A"], uris: ["u"] } },
            availableLegends: { hasColorLegend: false, hasCategoryLegend: true, hasSizeLegend: false },
            legendItems: [{ type: "segment", name: "A", uri: "u", color: "rgb(69,98,0)", isVisible: true }],
        } as never);
        const group = section?.groups[0];
        expect(group?.kind === "color" && (group.items[0] as ILegendColorCategoryItem).color).toBe(
            "rgb(118,140,72)",
        );
    });

    it("blends the attribute-only swatch and keeps unknown colours", () => {
        const only = { area: geoData.area } as never;
        const swatch = (c?: string) => {
            const g = computeAreaLegend({
                ...base,
                geoData: only,
                availableLegends: { hasColorLegend: false, hasCategoryLegend: false, hasSizeLegend: false },
                colorScaleBaseColor: c,
            })?.groups[0];
            return g?.kind === "color" && (g.items[0] as ILegendColorCategoryItem).color;
        };
        expect(swatch("#456200")).toBe("rgb(118,140,72)");
        expect(swatch(undefined)).toBe(FALLBACK_LEGEND_COLOR);
        expect(swatch("var(--gd-x)")).toBe("var(--gd-x)");
    });
});
