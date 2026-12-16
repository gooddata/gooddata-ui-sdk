// (C) 2026 GoodData Corporation

import { type CSSProperties, type ReactNode } from "react";

import { type CatalogCollectionTreeNode } from "@gooddata/sdk-ui-ext";

import { type IOrganizedCatalogItem } from "../../typings/catalog.js";

import { CatalogGroup } from "./CatalogGroup.js";
import { type ICatalogListRow } from "./CatalogList.js";
import { CatalogListItemContainer } from "./item/CatalogListItemContainer.js";

interface ICollectionTreeRowsInput {
    tree: CatalogCollectionTreeNode<IOrganizedCatalogItem>[];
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

    function appendNodeRows(nodes: CatalogCollectionTreeNode<IOrganizedCatalogItem>[], depth: number) {
        for (const node of nodes) {
            if (node.kind === "item") {
                rows.push({
                    key: node.key,
                    element: (
                        <CollectionTreeRow depth={depth}>
                            <CatalogListItemContainer item={node.item} />
                        </CollectionTreeRow>
                    ),
                });
            } else {
                appendFolderRows(
                    node.key,
                    node.kind === "folder" ? node.title : catchAllTitle,
                    node.items,
                    depth,
                );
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
            appendNodeRows(items, depth + 1);
        }
    }

    appendNodeRows(tree, 0);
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
