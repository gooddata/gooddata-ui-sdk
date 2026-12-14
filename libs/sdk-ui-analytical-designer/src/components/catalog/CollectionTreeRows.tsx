// (C) 2026 GoodData Corporation

import { type ReactNode } from "react";

import { type CatalogCollectionNode, isCatalogCollectionFolder, serializeObjRef } from "@gooddata/sdk-model";
import { type ICatalogCollectionPlacedObject } from "@gooddata/sdk-ui-ext";

import { type IOrganizedCatalogItem } from "../../typings/catalog.js";

import { CatalogGroup } from "./CatalogGroup.js";
import { type ICatalogListRow } from "./CatalogList.js";
import { CatalogListItemContainer } from "./item/CatalogListItemContainer.js";

const TREE_LEVEL_INDENT = 16;

type CollectionTreeNode = CatalogCollectionNode<ICatalogCollectionPlacedObject<IOrganizedCatalogItem>>;

export function createCollectionTreeRows(tree: CollectionTreeNode[]): ICatalogListRow[] {
    const rows: ICatalogListRow[] = [];
    appendNodeRows(rows, tree, 0, "");
    return rows;
}

function appendNodeRows(
    rows: ICatalogListRow[],
    nodes: CollectionTreeNode[],
    depth: number,
    parentKey: string,
) {
    for (const node of nodes) {
        if (isCatalogCollectionFolder(node)) {
            const key = serializeObjRef(node.ref);
            rows.push({
                key,
                element: (
                    <CollectionTreeRow depth={depth}>
                        <CatalogGroup
                            name={node.title}
                            id={key}
                            isExpanded
                            isLoading={false}
                            onClick={ignoreFolderClick}
                        />
                    </CollectionTreeRow>
                ),
            });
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

interface ICollectionTreeRowProps {
    depth: number;
    children: ReactNode;
}

function CollectionTreeRow({ depth, children }: ICollectionTreeRowProps) {
    return <div style={{ paddingLeft: depth * TREE_LEVEL_INDENT }}>{children}</div>;
}

function ignoreFolderClick() {}
