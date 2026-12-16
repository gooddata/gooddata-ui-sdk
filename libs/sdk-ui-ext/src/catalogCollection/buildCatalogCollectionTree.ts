// (C) 2026 GoodData Corporation

import {
    type CatalogCollectionNode,
    type CatalogCollectionObjectType,
    type ICatalogCollectionObject,
    type ICatalogCollectionRoot,
    type IdentifierRef,
    type ObjRef,
    isCatalogCollectionFolder,
    serializeObjRef,
} from "@gooddata/sdk-model";

import { isCollectionObjectRef } from "./catalogCollectionMembership.js";

/**
 * Object of a catalog collection tree, with its loaded item.
 *
 * @internal
 */
export interface ICatalogCollectionPlacedObject<TItem> extends ICatalogCollectionObject {
    kind: "item";
    key: string;
    item: TItem;
}

/**
 * Folder of a catalog collection tree, with the loaded items.
 *
 * @internal
 */
export interface ICatalogCollectionTreeFolder<TItem> {
    kind: "folder";
    key: string;
    ref: IdentifierRef;
    title: string;
    items: CatalogCollectionTreeNode<TItem>[];
}

/**
 * Last node of a catalog collection tree, with the loaded items that are in no folder.
 *
 * @internal
 */
export interface ICatalogCollectionTreeCatchAll<TItem> {
    kind: "catchAll";
    key: string;
    items: CatalogCollectionTreeNode<TItem>[];
}

/**
 * Node of a catalog collection tree, with the loaded items.
 *
 * @internal
 */
export type CatalogCollectionTreeNode<TItem> =
    | ICatalogCollectionTreeFolder<TItem>
    | ICatalogCollectionPlacedObject<TItem>
    | ICatalogCollectionTreeCatchAll<TItem>;

interface ICollectionObjectWithItem<TItem> extends ICatalogCollectionObject {
    item: TItem;
}

const CATCH_ALL_KEY = "catalogCollectionCatchAll";

/**
 * Puts the loaded items into the folders of the collection, in server order, and the items that are in no folder
 * into a catch-all node, in the order of the loaded items. Does not sort: pass the items in the order in which the
 * surface lists them. Only items of the given types go into the tree.
 *
 * @internal
 */
export function buildCatalogCollectionTree<TItem extends { ref: ObjRef }>(
    root: ICatalogCollectionRoot,
    items: readonly TItem[],
    types: CatalogCollectionObjectType[],
): CatalogCollectionTreeNode<TItem>[] {
    const objectsByKey = new Map<string, ICollectionObjectWithItem<TItem>>();
    for (const item of items) {
        if (isCollectionObjectRef(item.ref, types)) {
            objectsByKey.set(serializeObjRef(item.ref), { ref: item.ref, item });
        }
    }

    const joinedKeys = new Set<string>();
    const nodes = buildNodes(root.items, "", objectsByKey, joinedKeys);
    if (!root.catchAll) {
        return nodes;
    }
    if (root.items.length === 0) {
        return buildUnjoinedObjects("", objectsByKey, joinedKeys);
    }
    const catchAllItems = buildUnjoinedObjects(CATCH_ALL_KEY, objectsByKey, joinedKeys);
    if (catchAllItems.length > 0) {
        nodes.push({ kind: "catchAll", key: CATCH_ALL_KEY, items: catchAllItems });
    }
    return nodes;
}

function buildNodes<TItem>(
    nodes: CatalogCollectionNode[],
    parentKey: string,
    objectsByKey: ReadonlyMap<string, ICollectionObjectWithItem<TItem>>,
    joinedKeys: Set<string>,
): CatalogCollectionTreeNode<TItem>[] {
    const result: CatalogCollectionTreeNode<TItem>[] = [];
    for (const node of nodes) {
        const refKey = serializeObjRef(node.ref);
        if (isCatalogCollectionFolder(node)) {
            const items = buildNodes(node.items, refKey, objectsByKey, joinedKeys);
            if (items.length > 0) {
                result.push({ kind: "folder", key: refKey, ref: node.ref, title: node.title, items });
            }
            continue;
        }
        const object = objectsByKey.get(refKey);
        if (object !== undefined) {
            joinedKeys.add(refKey);
            result.push(createPlacedObject(parentKey, node.ref, object.item));
        }
    }
    return result;
}

function buildUnjoinedObjects<TItem>(
    parentKey: string,
    objectsByKey: ReadonlyMap<string, ICollectionObjectWithItem<TItem>>,
    joinedKeys: ReadonlySet<string>,
): ICatalogCollectionPlacedObject<TItem>[] {
    const result: ICatalogCollectionPlacedObject<TItem>[] = [];
    for (const [refKey, object] of objectsByKey) {
        if (!joinedKeys.has(refKey)) {
            result.push(createPlacedObject(parentKey, object.ref, object.item));
        }
    }
    return result;
}

function createPlacedObject<TItem>(
    parentKey: string,
    ref: ICatalogCollectionObject["ref"],
    item: TItem,
): ICatalogCollectionPlacedObject<TItem> {
    return { kind: "item", key: `${parentKey}_${serializeObjRef(ref)}`, ref, item };
}
