// (C) 2026 GoodData Corporation

import { useMemo } from "react";

import { useIntl } from "react-intl";
import { useSelector } from "react-redux";

import { type ICatalogCollectionRoot } from "@gooddata/sdk-model";
import { buildCatalogCollectionTree, searchCatalogCollectionTree } from "@gooddata/sdk-ui-ext";

import { getCatalogCollectionTypes } from "../../store/catalog_collection/catalog_collection_selectors.js";
import { type IOrganizedCatalogItem } from "../../typings/catalog.js";

import { CatalogList } from "./CatalogList.js";
import { CatalogVisual } from "./CatalogVisual.js";
import { createCollectionTreeRows } from "./CollectionTreeRows.js";
import {
    createCatalogSearchPredicate,
    useCatalogSearch,
    useCatalogSearchResults,
} from "./hooks/CatalogSearchHook.js";
import { useCollectionExpand } from "./hooks/CollectionExpandHook.js";

interface ICollectionCatalogProps {
    collection: ICatalogCollectionRoot;
}

export function CollectionCatalog({ collection }: ICollectionCatalogProps) {
    const catalogSearch = useCatalogSearch();
    const { tree, openFolderKeys, visualProps, listProps } = useCollectionSearchResults(
        collection,
        catalogSearch,
    );
    const { isFolderExpanded, onFolderExpandChange } = useCollectionExpand(
        catalogSearch.searchState.query,
        openFolderKeys,
    );
    const intl = useIntl();

    const bodyRows = useMemo(
        () =>
            createCollectionTreeRows({
                tree,
                catchAllTitle: intl.formatMessage({ id: "catalog.group_title.ungrouped" }),
                isFolderExpanded,
                onFolderExpandChange,
            }),
        [tree, intl, isFolderExpanded, onFolderExpandChange],
    );
    const isLoading = catalogSearch.isLoadingGroups || catalogSearch.isLoadingItems;

    return (
        <CatalogVisual {...visualProps}>
            <CatalogList {...listProps} bodyRows={bodyRows} isLoading={isLoading} />
        </CatalogVisual>
    );
}

function useCollectionSearchResults(
    collection: ICatalogCollectionRoot,
    catalogSearch: ReturnType<typeof useCatalogSearch>,
) {
    const { visualProps, listProps } = useCatalogSearchResults(catalogSearch);
    const query = catalogSearch.searchState.query;
    const availableSearch = useCollectionTreeSearch(collection, catalogSearch.flatItems, query);
    const allSearch = useCollectionTreeSearch(collection, catalogSearch.allFlatItems, query);
    const { tree, openFolderKeys } = catalogSearch.shouldUnavailableItemsBeVisible
        ? allSearch
        : availableSearch;
    const hiddenItemsCount = allSearch.itemCount - availableSearch.itemCount;
    const relatedItems = useMemo(
        () => listProps.relatedItems.filter((item) => !allSearch.hasItem(item.ref)),
        [listProps.relatedItems, allSearch],
    );

    return {
        tree,
        openFolderKeys,
        visualProps: { ...visualProps, hiddenItemsCount },
        listProps: { ...listProps, hiddenItemsCount, relatedItems },
    };
}

function useCollectionTreeSearch(
    collection: ICatalogCollectionRoot,
    items: ReadonlyArray<IOrganizedCatalogItem>,
    query: string,
) {
    const types = useSelector(getCatalogCollectionTypes);
    const tree = useMemo(
        () => buildCatalogCollectionTree(collection, items, types),
        [collection, items, types],
    );
    return useMemo(
        () => searchCatalogCollectionTree(tree, createCatalogSearchPredicate(query)),
        [tree, query],
    );
}
