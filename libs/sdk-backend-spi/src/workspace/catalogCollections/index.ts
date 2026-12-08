// (C) 2026 GoodData Corporation

import { type CatalogCollectionObjectType, type ICatalogCollectionResolution } from "@gooddata/sdk-model";

/**
 * Service that resolves catalog collections for the current user.
 *
 * @alpha
 */
export interface IWorkspaceCatalogCollectionsService {
    /**
     * Resolves the catalog collection that is active for the current user and the collections the user can switch to.
     *
     * @param types - object types that the surface lists; the tree contains only objects of these types
     * @param options - `surface` is the key of the surface that asks; the surface picks its key, and
     *  the active collection can be different for each key
     */
    resolveCollection(
        types: CatalogCollectionObjectType[],
        options?: { surface?: string },
    ): Promise<ICatalogCollectionResolution>;
}
