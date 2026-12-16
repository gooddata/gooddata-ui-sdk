// (C) 2026 GoodData Corporation

import { type CSSProperties, type ReactNode } from "react";

import { isCatalogCollectionFolder, serializeObjRef } from "@gooddata/sdk-model";
import { type CatalogCollectionTreeNode, type ICatalogCollectionTree } from "@gooddata/sdk-ui-ext";

import { type IOrganizedCatalogItem } from "../../typings/catalog.js";

import { CatalogGroup } from "./CatalogGroup.js";
import { type ICatalogListRow } from "./CatalogList.js";
import { CatalogListItemContainer } from "./item/CatalogListItemContainer.js";

export const CATCH_ALL_KEY = "catalogCollectionCatchAll";

interface ICollectionTreeRowsInput {
    tree: ICatalogCollectionTree<IOrganizedCatalogItem>;
    catchAllTitle: string;
    isFolderExpanded: (folderKey: string) => boolean;
    onFolderExpandChange: (folderKey: string, isExpanded: boolean) => void;
}

export function createCollectionTreeRows({
    tree,
    catchAllTitle,
    isFolderExpanded,
    onFolderExpandChange,
}: ICollectionTreeRowsInput): ICatalogListRow[] {
    const rows: ICatalogListRow[] = [];

    function appendNodeRows(
        nodes: CatalogCollectionTreeNode<IOrganizedCatalogItem>[],
        depth: number,
        parentKey: string,
    ) {
        for (const node of nodes) {
            if (isCatalogCollectionFolder(node)) {
                appendFolderRows(serializeObjRef(node.ref), node.title, node.items, depth);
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

    function appendFolderRows(
        key: string,
        title: string,
        items: CatalogCollectionTreeNode<IOrganizedCatalogItem>[],
        depth: number,
    ) {
        const isExpanded = isFolderExpanded(key);
        rows.push({
            key,
            element: (
                <CollectionTreeRow depth={depth}>
                    <CatalogGroup
                        name={title}
                        id={key}
                        isExpanded={isExpanded}
                        isLoading={false}
                        onClick={() => onFolderExpandChange(key, !isExpanded)}
                    />
                </CollectionTreeRow>
            ),
        });
        if (isExpanded) {
            appendNodeRows(items, depth + 1, key);
        }
    }

    appendNodeRows(tree.nodes, 0, "");
    if (tree.catchAll.length > 0) {
        appendFolderRows(CATCH_ALL_KEY, catchAllTitle, tree.catchAll, 0);
    }
    return rows;
}

interface ICollectionTreeRowProps {
    depth: number;
    children: ReactNode;
}

function CollectionTreeRow({ depth, children }: ICollectionTreeRowProps) {
    return (
        <div className="adi-catalog-tree-row" style={{ "--adi-catalog-tree-depth": depth } as CSSProperties}>
            {children}
        </div>
    );
}
