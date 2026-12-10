// (C) 2026 GoodData Corporation

import { ActionsApi_ResolveCatalogCollection } from "@gooddata/api-client-tiger/endpoints/actions";
import { type IWorkspaceCatalogCollectionsService } from "@gooddata/sdk-backend-spi";
import { objectTypeToTigerIdType } from "@gooddata/sdk-code-convertors";
import { type CatalogCollectionObjectType, type ICatalogCollectionResolution } from "@gooddata/sdk-model";

import { convertCatalogCollectionResolution } from "../../convertors/fromBackend/CatalogCollectionConverter.js";
import { type TigerAuthenticatedCallGuard } from "../../types/index.js";

export class TigerWorkspaceCatalogCollectionsService implements IWorkspaceCatalogCollectionsService {
    constructor(
        private readonly authCall: TigerAuthenticatedCallGuard,
        private readonly workspace: string,
    ) {}

    public resolveCollection = async (
        types: CatalogCollectionObjectType[],
        options?: { surface?: string },
    ): Promise<ICatalogCollectionResolution> => {
        const response = await this.authCall((client) =>
            ActionsApi_ResolveCatalogCollection(client.axios, client.basePath, {
                workspaceId: this.workspace,
                objectTypes: types.map((type) => objectTypeToTigerIdType[type]),
                surface: options?.surface,
            }),
        );
        return convertCatalogCollectionResolution(response.data);
    };
}
