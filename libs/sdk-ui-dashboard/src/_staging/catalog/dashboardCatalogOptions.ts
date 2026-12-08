// (C) 2021-2026 GoodData Corporation

import { type IWorkspaceCatalogFactoryOptions } from "@gooddata/sdk-backend-spi";
import { type DateAttributeGranularity, idRef } from "@gooddata/sdk-model";

import { type ObjectAvailabilityConfig } from "../../model/types/commonTypes.js";

const SupportedCatalogGranularity: DateAttributeGranularity[] = [
    "GDC.time.day_in_week",
    "GDC.time.day_in_month",
    "GDC.time.day_in_quarter",
    "GDC.time.day_in_year",
    "GDC.time.week_in_quarter",
    "GDC.time.week_in_year",
    "GDC.time.month_in_quarter",
    "GDC.time.month_in_year",
    "GDC.time.quarter_in_year",
];

/**
 * The tag options of every catalog load of the dashboard.
 */
export function dashboardCatalogTagOptions(
    availability: ObjectAvailabilityConfig | undefined,
): Pick<IWorkspaceCatalogFactoryOptions, "excludeTags" | "includeTags"> {
    return {
        excludeTags: (availability?.excludeObjectsWithTags ?? []).map((tag) => idRef(tag)),
        includeTags: (availability?.includeObjectsWithTags ?? []).map((tag) => idRef(tag)),
    };
}

/**
 * The options of the catalog the dashboard loads at initialization.
 *
 * @remarks
 * The caching backend keys a loaded catalog by its options. Code that needs the whole catalog after the
 * initialization must load it with these options: other options miss the cache and load the whole
 * catalog again, page by page.
 */
export function dashboardCatalogOptions(
    availability: ObjectAvailabilityConfig | undefined,
): IWorkspaceCatalogFactoryOptions {
    return {
        ...dashboardCatalogTagOptions(availability),
        types: ["attribute", "measure", "dateDataset", "attributeHierarchy"],
        includeDateGranularities: SupportedCatalogGranularity,
        loadGroups: false,
    };
}
