// (C) 2026 GoodData Corporation

import {
    type CatalogCollectionNode,
    type ICatalogCollectionObject,
    type ICatalogCollectionRoot,
    type ObjRef,
    isCatalogCollectionFolder,
    serializeObjRef,
} from "@gooddata/sdk-model";

/**
 * Object of a catalog collection tree, with its loaded item.
 *
 * @internal
 */
export interface ICatalogCollectionPlacedObject<TItem> extends ICatalogCollectionObject {
    item: TItem;
}

/**
 * Puts the loaded items into the folders of the collection, in server order.
 *
 * @internal
 */
export function buildCatalogCollectionTree<TItem extends { ref: ObjRef }>(
    root: ICatalogCollectionRoot,
    items: ReadonlyArray<TItem>,
): CatalogCollectionNode<ICatalogCollectionPlacedObject<TItem>>[] {
    const itemsByKey = new Map<string, TItem>();
    for (const item of items) {
        itemsByKey.set(serializeObjRef(item.ref), item);
    }

    return buildNodes(root.items, itemsByKey);
}

function buildNodes<TItem>(
    nodes: CatalogCollectionNode[],
    itemsByKey: Map<string, TItem>,
): CatalogCollectionNode<ICatalogCollectionPlacedObject<TItem>>[] {
    const result: CatalogCollectionNode<ICatalogCollectionPlacedObject<TItem>>[] = [];
    for (const node of nodes) {
        if (isCatalogCollectionFolder(node)) {
            const items = buildNodes(node.items, itemsByKey);
            if (items.length > 0) {
                result.push({ ref: node.ref, title: node.title, items });
            }
            continue;
        }
        const item = itemsByKey.get(serializeObjRef(node.ref));
        if (item !== undefined) {
            result.push({ ref: node.ref, item });
        }
    }
    return result;
}
