// (C) 2026 GoodData Corporation

import { type ObjRef, serializeObjRef } from "@gooddata/sdk-model";

import { type CatalogCollectionTreeNode } from "./buildCatalogCollectionTree.js";

/**
 * Catalog collection tree with only the search matches, the keys of the folders to open, and the matching objects.
 *
 * @internal
 */
export interface ICatalogCollectionTreeSearchResult<TItem> {
    tree: CatalogCollectionTreeNode<TItem>[];
    openFolderKeys: ReadonlySet<string>;
    itemCount: number;
    hasItem: (ref: ObjRef) => boolean;
}

/**
 * Removes from the tree the items and folders that do not match, and keeps all items of a matching folder.
 *
 * @internal
 */
export function searchCatalogCollectionTree<TItem extends { title: string }>(
    tree: CatalogCollectionTreeNode<TItem>[],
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
            if (node.kind !== "item") {
                const isTitleMatch = node.kind === "folder" && isMatch(node);
                const children = searchNodes(node.items, keepAll || isTitleMatch);
                if (isTitleMatch || children.hasMatch) {
                    openFolderKeys.add(node.key);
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

    return {
        tree: searchNodes(tree, false).nodes,
        openFolderKeys,
        itemCount: itemKeys.size,
        hasItem: (ref) => itemKeys.has(serializeObjRef(ref)),
    };
}
