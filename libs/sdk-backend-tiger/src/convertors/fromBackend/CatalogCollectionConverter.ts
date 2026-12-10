// (C) 2026 GoodData Corporation

import {
    type ActiveCatalogCollection,
    type AvailableCatalogCollection,
    type CatalogCollectionFolderNode,
    type CatalogCollectionObjectNodeTypeEnum,
    type CatalogCollectionResolution,
    type CatalogCollectionNode as TigerCatalogCollectionNode,
} from "@gooddata/api-client-tiger";
import { tigerIdTypeToObjectType } from "@gooddata/sdk-code-convertors";
import {
    type CatalogCollectionNode,
    type CatalogCollectionObjectType,
    type ICatalogCollectionFolder,
    type ICatalogCollectionOption,
    type ICatalogCollectionResolution,
    type ICatalogCollectionRoot,
    idRef,
} from "@gooddata/sdk-model";

const catalogCollectionObjectTypes = {
    attribute: tigerIdTypeToObjectType.attribute,
    computedAttribute: tigerIdTypeToObjectType.computedAttribute,
    fact: tigerIdTypeToObjectType.fact,
    metric: tigerIdTypeToObjectType.metric,
    analyticalDashboard: tigerIdTypeToObjectType.analyticalDashboard,
} satisfies Record<CatalogCollectionObjectNodeTypeEnum, CatalogCollectionObjectType>;

export function convertCatalogCollectionResolution(
    resolution: CatalogCollectionResolution,
): ICatalogCollectionResolution {
    const { activeCollection, availableCollections } = resolution;
    return {
        ...(activeCollection ? { activeCollection: convertRoot(activeCollection) } : {}),
        availableCollections: availableCollections.map(convertOption),
    };
}

function convertRoot(collection: ActiveCatalogCollection): ICatalogCollectionRoot {
    return { ...convertFolder(collection), catchAll: collection.catchAll };
}

function convertFolder(
    folder: ActiveCatalogCollection | CatalogCollectionFolderNode,
): ICatalogCollectionFolder {
    return {
        ref: idRef(folder.id, "catalogCollection"),
        title: folder.title,
        items: convertNodes(folder.items),
    };
}

function convertNodes(items: TigerCatalogCollectionNode[]): CatalogCollectionNode[] {
    const nodes: CatalogCollectionNode[] = [];
    for (const item of items) {
        if (item.type === "catalogCollection") {
            nodes.push(convertFolder(item));
        } else if (isCatalogCollectionObjectNodeType(item.type)) {
            nodes.push({ ref: { identifier: item.id, type: catalogCollectionObjectTypes[item.type] } });
        }
    }
    return nodes;
}

// Drop the nodes of types that resolve does not support, so that a newer server does not break this client.
function isCatalogCollectionObjectNodeType(type: string): type is CatalogCollectionObjectNodeTypeEnum {
    return Object.hasOwn(catalogCollectionObjectTypes, type);
}

function convertOption(collection: AvailableCatalogCollection): ICatalogCollectionOption {
    return { ref: idRef(collection.id, "catalogCollection"), title: collection.title };
}
