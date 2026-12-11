// (C) 2025-2026 GoodData Corporation

import type { FilterSpecification, MapOptions, PopupOptions } from "../../layers/common/mapFacade.js";
import { type IGeoLngLat } from "../../types/common/coordinates.js";
import type { IGeoChartViewportArea } from "../../types/config/viewport.js";

/**
 * Viewport preset keys (everything except the special "auto" and "custom" values).
 *
 * @internal
 */
type ViewportPresetKey = Exclude<IGeoChartViewportArea, "auto" | "custom">;

/**
 * Bounds format used by our preset table.
 *
 * MapLibre accepts `{ lng, lat }` objects as `LngLatLike`, so this is still compatible with
 * `LngLatBoundsLike` where needed.
 *
 * @internal
 */
export type ViewportPresetBounds = readonly [IGeoLngLat, IGeoLngLat];

/**
 * Default world bounds for the map viewport
 *
 * @internal
 */
export const DEFAULT_WORLD_BOUNDS = { northEast: { lat: 84, lng: 180 }, southWest: { lat: -84, lng: -180 } };

/**
 * Predefined viewport areas for different continents and world view
 *
 * @internal
 */
export const PRESET_VIEWPORT_BOUNDS = {
    continent_af: [
        { lat: -36, lng: -20 },
        { lat: 38, lng: 54 },
    ], // Africa
    continent_as: [
        { lat: -8, lng: 26 },
        { lat: 64, lng: 146 },
    ], // Asia
    continent_au: [
        { lat: -50, lng: 107 },
        { lat: 0, lng: 180 },
    ], // Australia + NZ
    continent_eu: [
        { lat: 36, lng: -24 },
        { lat: 72, lng: 43 },
    ], // Europe
    continent_na: [
        { lat: 11, lng: -170 },
        { lat: 72, lng: -52 },
    ], // North America
    continent_sa: [
        { lat: -56, lng: -90 },
        { lat: 14, lng: -31 },
    ], // South America
    world: [DEFAULT_WORLD_BOUNDS.southWest, DEFAULT_WORLD_BOUNDS.northEast], // World
} as const satisfies Record<ViewportPresetKey, ViewportPresetBounds>;

/**
 * Filter for identifying clustered points
 *
 * @internal
 */
export const DEFAULT_CLUSTER_FILTER: FilterSpecification = ["has", "point_count"];

/**
 * Configuration for cluster labels layer
 *
 * @internal
 */
export const DEFAULT_CLUSTER_LABELS_CONFIG = {
    id: "gdcClusterLabels",
    type: "symbol" as const,
    layout: {
        "text-allow-overlap": true,
        "text-field": "{point_count_abbreviated}",
        // Commented out to let MapLibre use its style-spec default (["Open Sans Regular", "Arial Unicode MS Regular"]).
        // Offline visual tests serve glyphs under that default fontstack name — see offlineMapStyle.ts.
        // "text-font": ["Open Sans Regular"],
        "text-size": 14,
    },
    paint: {
        "text-color": "#fff",
    },
};

const DEFAULT_LATITUDE: number = 34;
const DEFAULT_LONGITUDE: number = 5;
export const DEFAULT_ZOOM: number = 2;
export const DEFAULT_BOUNDS_PADDING: number = 30;
export const DEFAULT_CENTER: IGeoLngLat = {
    lat: DEFAULT_LATITUDE,
    lng: DEFAULT_LONGITUDE,
};

/**
 * Default MapLibre map options
 *
 * @internal
 */
export const DEFAULT_MAPLIBRE_OPTIONS: Partial<MapOptions> = {
    // If false, the "drag to rotate" interaction is disabled
    dragRotate: false,
    // set maxDuration: 1 will remove the animation when viewport is changed
    fitBoundsOptions: { padding: DEFAULT_BOUNDS_PADDING, maxDuration: 1 },
    // Disable infinite geochart scrolling
    // maxBounds: PRESET_VIEWPORT_BOUNDS["world"] as LngLatBoundsLike,
    // The maximum zoom level of the map (0-24).
    maxZoom: 8,
    // If false, the map's pitch (tilt) control with "drag to rotate" interaction will be disabled.
    pitchWithRotate: false,
    // Disable duplicate world copies in the new geo runtime.
    renderWorldCopies: false,
    // If false, the "pinch to rotate and zoom" interaction is disabled
    touchZoomRotate: false,
};

/**
 * Interaction-related subset of MapLibre options used by accessibility/runtime capability logic.
 *
 * @internal
 */
export interface IMapInteractionOptions {
    interactive: boolean;
    dragRotate: boolean;
    pitchWithRotate: boolean;
    touchZoomRotate: boolean;
}

/**
 * Resolve effective interaction options from defaults and optional runtime overrides.
 *
 * @internal
 */
export function resolveMapInteractionOptions(
    overrides?: Partial<IMapInteractionOptions>,
): IMapInteractionOptions {
    return {
        interactive: overrides?.interactive ?? true,
        dragRotate: overrides?.dragRotate ?? DEFAULT_MAPLIBRE_OPTIONS.dragRotate !== false,
        pitchWithRotate: overrides?.pitchWithRotate ?? DEFAULT_MAPLIBRE_OPTIONS.pitchWithRotate !== false,
        touchZoomRotate: overrides?.touchZoomRotate ?? DEFAULT_MAPLIBRE_OPTIONS.touchZoomRotate !== false,
    };
}

/**
 * Whether rotation/pitch interaction is effectively enabled for the map.
 *
 * @internal
 */
export function isMapRotationInteractionEnabled(options: IMapInteractionOptions): boolean {
    if (options.interactive === false) {
        return false;
    }

    return (
        options.dragRotate !== false || options.pitchWithRotate !== false || options.touchZoomRotate !== false
    );
}

/**
 * Distance of the tooltip popup from its point, in screen pixels
 *
 * @internal
 */
export const TOOLTIP_OFFSET = 10;

/**
 * Default tooltip popup options
 *
 * @internal
 */
export const DEFAULT_TOOLTIP_OPTIONS: PopupOptions = {
    closeButton: false,
    closeOnClick: false,
    offset: TOOLTIP_OFFSET,
};
