// (C) 2026 GoodData Corporation

import { simplifyText } from "@gooddata/util";

import { type IOrganizedCatalogGroup, type IOrganizedCatalogItem } from "../../typings/catalog.js";

import { CatalogGroup } from "./CatalogGroup.js";
import { type ICatalogListRow } from "./CatalogList.js";
import { CatalogListItemContainer } from "./item/CatalogListItemContainer.js";

interface ICatalogGroupRowsInput {
    itemGroups: ReadonlyArray<IOrganizedCatalogGroup>;
    allItems: ReadonlyArray<IOrganizedCatalogItem>;
    isLoadingItems: boolean;
    onGroupClick: (groupId: string) => void;
}

export function createCatalogGroupRows({
    itemGroups,
    allItems,
    isLoadingItems,
    onGroupClick,
}: ICatalogGroupRowsInput): ICatalogListRow[] {
    const list: ICatalogListRow[] = [];

    for (const itemGroup of itemGroups) {
        list.push({
            key: itemGroup.id,
            element: <CatalogGroup {...itemGroup} onClick={onGroupClick} isLoading={isLoadingItems} />,
        });
        if (itemGroup.isExpanded) {
            for (const item of itemGroup.items) {
                list.push({
                    key: `${itemGroup.id}_${item.identifier}`,
                    element: (
                        <CatalogListItemContainer
                            item={item}
                            className={`s-catalog-${simplifyText(itemGroup.id)}-group-item`}
                        />
                    ),
                });
            }
        }
    }

    const showSeparator = allItems.length > 0 && itemGroups.length > 0;
    if (showSeparator) {
        list.push({ key: "catalog_separator", element: <CatalogSeparator /> });
    }

    for (const item of allItems) {
        list.push({
            key: item.identifier,
            element: <CatalogListItemContainer item={item} className="s-catalog-flat-item" />,
        });
    }

    return list;
}

function CatalogSeparator() {
    return (
        <div className="adi-catalog-separator">
            <hr />
        </div>
    );
}
