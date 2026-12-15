// (C) 2026 GoodData Corporation

import { isCatalogCollectionFolder, serializeObjRef } from "@gooddata/sdk-model";

import {
    type CatalogCollectionTreeNode,
    type ICatalogCollectionPlacedObject,
    type ICatalogCollectionTree,
} from "./buildCatalogCollectionTree.js";

/**
 * Catalog collection tree with only the search matches, the keys of the folders to open, and the keys of its items.
 *
 * @internal
 */
export interface ICatalogCollectionTreeSearchResult<TItem> {
    tree: ICatalogCollectionTree<TItem>;
    openFolderKeys: ReadonlySet<string>;
    itemKeys: ReadonlySet<string>;
}

/**
 * Removes from the tree the items and folders that do not match, and keeps all items of a matching folder.
 *
 * @internal
 */
export function searchCatalogCollectionTree<TItem extends { title: string }>(
    tree: ICatalogCollectionTree<TItem>,
    isMatch: (candidate: { title: string }) => boolean,
): ICatalogCollectionTreeSearchResult<TItem> {
    const openFolderKeys = new Set<string>();
    const itemKeys = new Set<string>();

    function searchNodes(
        nodes: CatalogCollectionTreeNode<TItem>[],
        keepAll: boolean,
    ): { nodes: CatalogCollectionTreeNode<TItem>[]; hasMatch: boolean } {
        const result: CatalogCollectionTreeNode<TItem>[] = [];
        let hasMatch = false;
        for (const node of nodes) {
            if (isCatalogCollectionFolder(node)) {
                const isTitleMatch = isMatch(node);
                const children = searchNodes(node.items, keepAll || isTitleMatch);
                if (isTitleMatch || children.hasMatch) {
                    openFolderKeys.add(serializeObjRef(node.ref));
                    hasMatch = true;
                }
                if (children.nodes.length > 0) {
                    result.push({ ...node, items: children.nodes });
                }
                continue;
            }
            const isItemMatch = isMatch(node.item);
            hasMatch ||= isItemMatch;
            if (keepAll || isItemMatch) {
                result.push(node);
                itemKeys.add(serializeObjRef(node.ref));
            }
        }
        return { nodes: result, hasMatch };
    }

    const matchingNodes = searchNodes(tree.nodes, false).nodes;
    const matchingCatchAll: ICatalogCollectionPlacedObject<TItem>[] = [];
    for (const placedObject of tree.catchAll) {
        if (isMatch(placedObject.item)) {
            matchingCatchAll.push(placedObject);
            itemKeys.add(serializeObjRef(placedObject.ref));
        }
    }
    return {
        tree: { nodes: matchingNodes, catchAll: matchingCatchAll },
        openFolderKeys,
        itemKeys,
    };
}
