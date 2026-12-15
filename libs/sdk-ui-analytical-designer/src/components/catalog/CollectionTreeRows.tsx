// (C) 2026 GoodData Corporation

import { type ReactNode } from "react";

import { isCatalogCollectionFolder, serializeObjRef } from "@gooddata/sdk-model";
import { type CatalogCollectionTreeNode, type ICatalogCollectionTree } from "@gooddata/sdk-ui-ext";

import { type IOrganizedCatalogItem } from "../../typings/catalog.js";

import { CatalogGroup } from "./CatalogGroup.js";
import { type ICatalogListRow } from "./CatalogList.js";
import { CatalogListItemContainer } from "./item/CatalogListItemContainer.js";

const TREE_LEVEL_INDENT = 16;
const CATCH_ALL_KEY = "catalogCollectionCatchAll";

export function createCollectionTreeRows(
    tree: ICatalogCollectionTree<IOrganizedCatalogItem>,
    catchAllTitle: string,
): ICatalogListRow[] {
    const rows: ICatalogListRow[] = [];
    appendNodeRows(rows, tree.nodes, 0, "");
    if (tree.catchAll.length > 0) {
        rows.push(createHeaderRow(CATCH_ALL_KEY, catchAllTitle, 0));
        appendNodeRows(rows, tree.catchAll, 1, CATCH_ALL_KEY);
    }
    return rows;
}

function appendNodeRows(
    rows: ICatalogListRow[],
    nodes: CatalogCollectionTreeNode<IOrganizedCatalogItem>[],
    depth: number,
    parentKey: string,
) {
    for (const node of nodes) {
        if (isCatalogCollectionFolder(node)) {
            const key = serializeObjRef(node.ref);
            rows.push(createHeaderRow(key, node.title, depth));
            appendNodeRows(rows, node.items, depth + 1, key);
        } else {
            rows.push({
                key: `${parentKey}_${serializeObjRef(node.ref)}`,
                element: (
                    <CollectionTreeRow depth={depth}>
                        <CatalogListItemContainer item={node.item} />
                    </CollectionTreeRow>
                ),
            });
        }
    }
}

function createHeaderRow(key: string, title: string, depth: number): ICatalogListRow {
    return {
        key,
        element: (
            <CollectionTreeRow depth={depth}>
                <CatalogGroup
                    name={title}
                    id={key}
                    isExpanded
                    isLoading={false}
                    onClick={ignoreFolderClick}
                />
            </CollectionTreeRow>
        ),
    };
}

interface ICollectionTreeRowProps {
    depth: number;
    children: ReactNode;
}

function CollectionTreeRow({ depth, children }: ICollectionTreeRowProps) {
    return <div style={{ paddingLeft: depth * TREE_LEVEL_INDENT }}>{children}</div>;
}

function ignoreFolderClick() {}
