// (C) 2019-2026 GoodData Corporation

import { useMemo } from "react";

import { useIntl } from "react-intl";
import { useSelector } from "react-redux";

import { getCatalogGroupsExpanded } from "../../selectors/feature_flag_selector.js";
import {
    getAvailableItems,
    getHLLFilteredCatalogItems,
    getSortedCatalogGroups,
} from "../../store/catalog/catalog_selector.js";

import { createCatalogGroupRows } from "./CatalogGroupRows.js";
import { CatalogList } from "./CatalogList.js";
import { CatalogVisual as OrganizedCatalogVisual } from "./CatalogVisual.js";
import { useCatalogSearch, useCatalogSearchResults } from "./hooks/CatalogSearchHook.js";
import { useGroups } from "./hooks/GroupHook.js";

export function Catalog() {
    const groups = useSelector(getSortedCatalogGroups);
    const defaultExpandedState = useSelector(getCatalogGroupsExpanded);
    const availableItems = useSelector(getAvailableItems);
    const catalogItems = useSelector(getHLLFilteredCatalogItems);
    const intl = useIntl();

    const catalogSearch = useCatalogSearch(availableItems, catalogItems);
    const { itemGroups, onGroupClick } = useGroups(
        groups,
        defaultExpandedState,
        catalogSearch.tabAvailableItems,
        catalogSearch.tabAllItems,
        catalogSearch.searchState.debouncedQuery,
        catalogSearch.isLoadingItems,
        catalogSearch.isLocationIconEnabled,
        catalogSearch.geoLabelType,
        intl,
        catalogSearch.shouldUnavailableItemsBeVisible,
    );
    const { searchItemGroups, visibleItems, visualProps, listProps } = useCatalogSearchResults(
        catalogSearch,
        itemGroups,
    );

    const { isLoadingGroups, isLoadingItems } = catalogSearch;
    const bodyRows = useMemo(
        () =>
            createCatalogGroupRows({
                itemGroups: searchItemGroups,
                allItems: visibleItems,
                isLoadingItems,
                onGroupClick,
            }),
        [searchItemGroups, visibleItems, isLoadingItems, onGroupClick],
    );
    const isLoading = isLoadingGroups || (isLoadingItems && searchItemGroups.length === 0);

    return (
        <OrganizedCatalogVisual {...visualProps}>
            <CatalogList {...listProps} bodyRows={bodyRows} isLoading={isLoading} />
        </OrganizedCatalogVisual>
    );
}
