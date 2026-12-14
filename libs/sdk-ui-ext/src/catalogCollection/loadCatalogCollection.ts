// (C) 2026 GoodData Corporation

import { type IAnalyticalBackend } from "@gooddata/sdk-backend-spi";
import {
    type CatalogCollectionObjectType,
    type ICatalogCollectionResolution,
    type ISettings,
} from "@gooddata/sdk-model";

/**
 * Options of {@link loadCatalogCollection}.
 *
 * @internal
 */
export interface ILoadCatalogCollectionOptions {
    backend: IAnalyticalBackend;
    workspace: string;
    surface: string;
    types: CatalogCollectionObjectType[];
    settings: ISettings;
}

/**
 * Loads the catalog collection for a surface, or null when the surface must show its objects without collections.
 *
 * @internal
 */
export async function loadCatalogCollection({
    backend,
    workspace,
    surface,
    types,
    settings,
}: ILoadCatalogCollectionOptions): Promise<ICatalogCollectionResolution | null> {
    if (!settings.enableCatalogCollections) {
        return null;
    }
    try {
        return await backend.workspace(workspace).catalogCollections().resolveCollection(types, { surface });
    } catch (error) {
        console.warn("Failed to load the catalog collection.", error);
        return null;
    }
}
