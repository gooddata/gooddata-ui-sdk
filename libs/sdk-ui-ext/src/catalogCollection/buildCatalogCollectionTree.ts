// (C) 2026 GoodData Corporation

import {
    type CatalogCollectionNode,
    type ICatalogCollectionObject,
    type ICatalogCollectionRoot,
    type IdentifierRef,
    type ObjRef,
    isCatalogCollectionFolder,
    serializeObjRef,
} from "@gooddata/sdk-model";
import { _sortBy } from "@gooddata/util";

import { isTypedIdentifierRef } from "./catalogCollectionMembership.js";

/**
 * Object of a catalog collection tree, with its loaded item.
 *
 * @internal
 */
export interface ICatalogCollectionPlacedObject<TItem> extends ICatalogCollectionObject {
    item: TItem;
}

/**
 * Folder of a catalog collection tree, with the loaded items.
 *
 * @internal
 */
export interface ICatalogCollectionTreeFolder<TItem> {
    ref: IdentifierRef;
    title: string;
    items: CatalogCollectionTreeNode<TItem>[];
}

/**
 * Node of a catalog collection tree, with the loaded items.
 *
 * @internal
 */
export type CatalogCollectionTreeNode<TItem> =
    | ICatalogCollectionTreeFolder<TItem>
    | ICatalogCollectionPlacedObject<TItem>;

/**
 * Loaded items in the folders of a catalog collection, and the items that are in no folder.
 *
 * @internal
 */
export interface ICatalogCollectionTree<TItem> {
    nodes: CatalogCollectionTreeNode<TItem>[];
    catchAll: ICatalogCollectionPlacedObject<TItem>[];
}

/**
 * Puts the loaded items into the folders of the collection, in server order.
 * The caller must give only items of the types that it sent to resolveCollection.
 *
 * @internal
 */
export function buildCatalogCollectionTree<TItem extends { ref: ObjRef; title: string }>(
    root: ICatalogCollectionRoot,
    items: readonly TItem[],
): ICatalogCollectionTree<TItem> {
    const itemsByKey = new Map<string, TItem>();
    for (const item of items) {
        if (isTypedIdentifierRef(item.ref)) {
            itemsByKey.set(serializeObjRef(item.ref), item);
        }
    }

    const joinedKeys = new Set<string>();
    const nodes = buildNodes(root.items, itemsByKey, joinedKeys);
    if (!root.catchAll) {
        return { nodes, catchAll: [] };
    }

    const unjoined = buildUnjoinedObjects(items, joinedKeys);
    return root.items.length === 0 ? { nodes: unjoined, catchAll: [] } : { nodes, catchAll: unjoined };
}

function buildNodes<TItem>(
    nodes: CatalogCollectionNode[],
    itemsByKey: ReadonlyMap<string, TItem>,
    joinedKeys: Set<string>,
): CatalogCollectionTreeNode<TItem>[] {
    const result: CatalogCollectionTreeNode<TItem>[] = [];
    for (const node of nodes) {
        if (isCatalogCollectionFolder(node)) {
            const items = buildNodes(node.items, itemsByKey, joinedKeys);
            if (items.length > 0) {
                result.push({ ref: node.ref, title: node.title, items });
            }
            continue;
        }
        const key = serializeObjRef(node.ref);
        const item = itemsByKey.get(key);
        if (item !== undefined) {
            joinedKeys.add(key);
            result.push({ ref: node.ref, item });
        }
    }
    return result;
}

function buildUnjoinedObjects<TItem extends { ref: ObjRef; title: string }>(
    items: readonly TItem[],
    joinedKeys: ReadonlySet<string>,
): ICatalogCollectionPlacedObject<TItem>[] {
    const result: ICatalogCollectionPlacedObject<TItem>[] = [];
    for (const item of items) {
        if (isTypedIdentifierRef(item.ref) && !joinedKeys.has(serializeObjRef(item.ref))) {
            result.push({ ref: item.ref, item });
        }
    }
    return _sortBy(result, (placedObject) => placedObject.item.title.toUpperCase());
}
