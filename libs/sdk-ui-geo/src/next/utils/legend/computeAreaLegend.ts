// (C) 2025-2026 GoodData Corporation

import type { IAvailableLegends, IGeoLegendItem } from "../../types/common/legends.js";
import type { IAreaGeoData } from "../../types/geoData/area.js";
import { type ILegendGroup, type ILegendSection } from "../../types/legend/model.js";

import { computeColorScale } from "./computeColorScale.js";
import {
    ATTRIBUTE_ONLY_URI_PREFIX,
    FALLBACK_LEGEND_COLOR,
    SEGMENTED_COLOR_SCALE_MAX_COLOR,
    SEGMENTED_COLOR_SCALE_MIN_COLOR,
    blendOverBasemap,
    convertToColorCategories,
    isAttributeOnlyAreaData,
} from "./legendUtils.js";

/**
 * Input parameters for computing area legend section.
 *
 * @internal
 */
export interface IComputeAreaLegendParams {
    layerId: string;
    layerName: string;
    geoData: IAreaGeoData;
    legendItems: IGeoLegendItem[];
    availableLegends: IAvailableLegends;
    numericSymbols?: string[];
    colorScaleBaseColor?: string;
    /**
     * Area fill opacity of the layer; legend colors are blended at it so they match the map.
     */
    fillOpacity?: number;
}

/**
 * Computes legend section for an area layer.
 *
 * @remarks
 * Creates a legend section with color legend items. Supports both:
 * - Categorical color (segment attribute) - shows color swatches per category
 * - Numeric color scale (measure) - shows min/max gradient scale
 * - Attribute-only fallback (area attribute only) - shows configured color and attribute name
 * Area layers do not have size legends.
 * Returns null when there are no legend groups to display.
 *
 * @param params - Parameters for computation
 * @returns Legend section for the area layer, or null if no legend data
 *
 * @internal
 */
export function computeAreaLegend(params: IComputeAreaLegendParams): ILegendSection | null {
    const {
        layerId,
        layerName,
        geoData,
        legendItems,
        availableLegends,
        numericSymbols,
        colorScaleBaseColor,
        fillOpacity = 0.7,
    } = params;

    const groups: ILegendGroup[] = [];
    const hasCategoryLegend = availableLegends.hasCategoryLegend && legendItems.length > 0;

    // Add categorical color legend group if available (segment attribute)
    if (hasCategoryLegend) {
        const colorCategories = convertToColorCategories(legendItems);
        groups.push({
            kind: "color",
            title: geoData.segment?.name ?? "Color",
            items: colorCategories.map((item) => ({
                ...item,
                color: blendOverBasemap(item.color, fillOpacity),
            })),
        });
    }

    // Add numeric color scale group if available (color measure).
    // When segment categories are present, keep the scale and render it as a neutral grayscale
    // so the legend explains the metric range without duplicating segment colors.
    if (availableLegends.hasColorLegend && geoData.color) {
        const colorScale = computeColorScale(
            geoData.color.data,
            geoData.color.format,
            numericSymbols,
            hasCategoryLegend ? undefined : colorScaleBaseColor,
            { allowFlatScale: true },
        );
        if (colorScale) {
            groups.push({
                kind: "colorScale",
                title: geoData.color.name,
                titleMessageId: hasCategoryLegend
                    ? "geochart.legend.colorScale.title.allSegments"
                    : undefined,
                titleMessageValues: hasCategoryLegend ? { metric: geoData.color.name } : undefined,
                items: [
                    {
                        ...colorScale,
                        minColor: hasCategoryLegend
                            ? SEGMENTED_COLOR_SCALE_MIN_COLOR
                            : blendOverBasemap(colorScale.minColor, fillOpacity),
                        maxColor: hasCategoryLegend
                            ? SEGMENTED_COLOR_SCALE_MAX_COLOR
                            : blendOverBasemap(colorScale.maxColor, fillOpacity),
                    },
                ],
            });
        }
    }

    // Attribute-only fallback is mutually exclusive with category/color groups above:
    // isAttributeOnlyAreaData requires !segment && !color, which prevents those branches from running.
    const hasAttributeOnlyLegend = isAttributeOnlyAreaData(geoData);
    if (hasAttributeOnlyLegend) {
        const attributeName = geoData.area?.name ?? "Area";
        groups.push({
            kind: "color",
            title: "",
            items: [
                {
                    type: "colorCategory",
                    label: attributeName,
                    color: colorScaleBaseColor
                        ? blendOverBasemap(colorScaleBaseColor, fillOpacity)
                        : FALLBACK_LEGEND_COLOR,
                    uri: `${ATTRIBUTE_ONLY_URI_PREFIX}:${layerId}`,
                    isVisible: true,
                },
            ],
            isInteractive: false,
        });
    }

    // Return null when there are no legend groups
    if (groups.length === 0) {
        return null;
    }

    return {
        layerId,
        layerTitle: layerName,
        layerKind: "area",
        groups,
        isAttributeOnlySection: hasAttributeOnlyLegend,
    };
}
