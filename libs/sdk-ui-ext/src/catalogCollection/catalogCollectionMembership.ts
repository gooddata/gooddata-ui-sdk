// (C) 2026 GoodData Corporation

import {
    type CatalogCollectionNode,
    type CatalogCollectionObjectType,
    type ICatalogCollectionRoot,
    type IdentifierRef,
    type ObjRef,
    isCatalogCollectionFolder,
    isIdentifierRef,
    serializeObjRef,
} from "@gooddata/sdk-model";

/**
 * Creates a function that tells if the collection shows the object with the given ref.
 *
 * @internal
 */
export function createCatalogCollectionMembership(
    root: ICatalogCollectionRoot,
    types: CatalogCollectionObjectType[],
): (ref: ObjRef) => boolean {
    const placedKeys = new Set<string>();
    addPlacedKeys(root.items, placedKeys);
    return (ref) =>
        isCollectionObjectRef(ref, types) && (root.catchAll || placedKeys.has(serializeObjRef(ref)));
}

/**
 * Type guard for an identifier ref of one of the given types.
 *
 * @internal
 */
export function isCollectionObjectRef(
    ref: ObjRef,
    types: CatalogCollectionObjectType[],
): ref is Required<IdentifierRef> {
    return isIdentifierRef(ref) && types.some((type) => type === ref.type);
}

function addPlacedKeys(nodes: CatalogCollectionNode[], placedKeys: Set<string>): void {
    for (const node of nodes) {
        if (isCatalogCollectionFolder(node)) {
            addPlacedKeys(node.items, placedKeys);
            continue;
        }
        placedKeys.add(serializeObjRef(node.ref));
    }
}
