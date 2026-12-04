// (C) 2026 GoodData Corporation

import { type CatalogViewObjectType, type ICatalogViewResolution } from "@gooddata/sdk-model";

/**
 * Service that resolves catalog views for the current user.
 *
 * @alpha
 */
export interface IWorkspaceCatalogViewsService {
    /**
     * Resolves the catalog view that is active for the current user and the views the user can switch to.
     *
     * @param types - object types that the surface lists; the tree contains only objects of these types
     * @param options - `surface` is the key of the surface that asks; the surface picks its key, and
     *  the active view can be different for each key
     */
    resolveView(
        types: CatalogViewObjectType[],
        options?: { surface?: string },
    ): Promise<ICatalogViewResolution>;
}
