// (C) 2026 GoodData Corporation

import { useMemo } from "react";

import { useIntl } from "react-intl";
import { useSelector } from "react-redux";

import {
    type CatalogItem,
    type ICatalogCollectionRoot,
    catalogItemMetadataObject,
} from "@gooddata/sdk-model";
import { buildCatalogCollectionTree, createCatalogCollectionMembership } from "@gooddata/sdk-ui-ext";

import { getAvailableItems, getHLLFilteredCatalogItems } from "../../store/catalog/catalog_selector.js";

import { CatalogList } from "./CatalogList.js";
import { CatalogVisual } from "./CatalogVisual.js";
import { createCollectionTreeRows } from "./CollectionTreeRows.js";
import { useCatalogSearch, useCatalogSearchResults } from "./hooks/CatalogSearchHook.js";

interface ICollectionCatalogProps {
    collection: ICatalogCollectionRoot;
}

export function CollectionCatalog({ collection }: ICollectionCatalogProps) {
    const availableItems = useSelector(getAvailableItems);
    const catalogItems = useSelector(getHLLFilteredCatalogItems);
    const isCollectionItem = useMemo(() => createCollectionItemPredicate(collection), [collection]);
    const collectionAvailableItems = useMemo(
        () => availableItems.filter(isCollectionItem),
        [availableItems, isCollectionItem],
    );
    const collectionCatalogItems = useMemo(
        () => catalogItems.filter(isCollectionItem),
        [catalogItems, isCollectionItem],
    );
    const catalogSearch = useCatalogSearch(collectionAvailableItems, collectionCatalogItems);
    const { visibleItems, visualProps, listProps } = useCatalogSearchResults(catalogSearch);
    const intl = useIntl();

    const bodyRows = useMemo(
        () =>
            createCollectionTreeRows(
                buildCatalogCollectionTree(collection, visibleItems),
                intl.formatMessage({ id: "catalog.group_title.ungrouped" }),
            ),
        [collection, visibleItems, intl],
    );
    const isLoading = catalogSearch.isLoadingGroups || catalogSearch.isLoadingItems;

    return (
        <CatalogVisual {...visualProps}>
            <CatalogList {...listProps} bodyRows={bodyRows} isLoading={isLoading} />
        </CatalogVisual>
    );
}

function createCollectionItemPredicate(collection: ICatalogCollectionRoot) {
    const isCollectionMember = createCatalogCollectionMembership(collection);
    return (item: CatalogItem) => isCollectionMember(catalogItemMetadataObject(item).ref);
}
