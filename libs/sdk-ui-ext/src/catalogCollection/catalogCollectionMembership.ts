// (C) 2026 GoodData Corporation

import {
    type CatalogCollectionNode,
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
export function createCatalogCollectionMembership(root: ICatalogCollectionRoot): (ref: ObjRef) => boolean {
    const placedKeys = new Set<string>();
    addPlacedKeys(root.items, placedKeys);
    return (ref) => isTypedIdentifierRef(ref) && (root.catchAll || placedKeys.has(serializeObjRef(ref)));
}

/**
 * Type guard for an identifier ref that has a type.
 *
 * @internal
 */
export function isTypedIdentifierRef(ref: ObjRef): ref is Required<IdentifierRef> {
    return isIdentifierRef(ref) && ref.type !== undefined;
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
