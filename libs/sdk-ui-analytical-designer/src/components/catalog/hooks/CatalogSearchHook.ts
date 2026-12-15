// (C) 2026 GoodData Corporation

import { useCallback, useMemo } from "react";

import { useIntl } from "react-intl";
import { useDispatch, useSelector } from "react-redux";

import {
    type HybridSearchItemBuilder,
    customMatcher,
    useHybridSearch,
} from "@gooddata/sdk-ui-semantic-search";

import { CatalogUiActions } from "../../../sagas/catalog/catalog_ui_actions.js";
import {
    enableCatalogSmartSearchResults as enableCatalogSmartSearchResultsSelector,
    enableEnhancedInsightPicker,
} from "../../../selectors/feature_flag_selector.js";
import { canManageProject as canManageProjectSelector } from "../../../selectors/permissions_selector.js";
import {
    getActiveGeoLabelType,
    isLocationIconEnabled as isLocationIconEnabledSelector,
} from "../../../services/reference_point_service.js";
import {
    getCatalogPanelAvailableItems,
    getCatalogPanelItems,
    getUpdatedItemsCount,
    isDateItemAvailable,
    isLoadingGroups as isLoadingGroupsSelector,
    isLoadingItems as isLoadingItemsSelector,
    isWorkspaceEmpty as isWorkspaceEmptySelector,
    shouldUnavailableItemsBeVisible as shouldUnavailableItemsBeVisibleSelector,
} from "../../../store/catalog/catalog_selector.js";
import { type AppDispatch } from "../../../store/types.js";
import { type IOrganizedCatalogGroup, type IOrganizedCatalogItem } from "../../../typings/catalog.js";
import { OrganizedCatalogUtils } from "../../../utils/organized_catalog.js";
import { type ICatalogListProps } from "../CatalogList.js";
import { type ICatalogVisualProps } from "../CatalogVisual.js";
import { isCatalogItemRef } from "../utils/equals.js";

import { createOrganizedCatalogItem, useFlatItems } from "./GroupHook.js";
import { useTabs } from "./TabsHook.js";

const matcher = customMatcher(["name", "title"]);

export function useCatalogSearch() {
    const showDateItem = useSelector(isDateItemAvailable);
    const isLoadingGroups = useSelector(isLoadingGroupsSelector);
    const isLoadingItems = useSelector(isLoadingItemsSelector);
    const items = useSelector(getCatalogPanelAvailableItems);
    const allItems = useSelector(getCatalogPanelItems);
    const isLocationIconEnabled = useSelector(isLocationIconEnabledSelector);
    const geoLabelType = useSelector(getActiveGeoLabelType);
    const updatedItemsCount = useSelector(getUpdatedItemsCount);
    const isWorkspaceEmpty = useSelector(isWorkspaceEmptySelector);
    const canManageProject = useSelector(canManageProjectSelector);
    const shouldUnavailableItemsBeVisible = useSelector(shouldUnavailableItemsBeVisibleSelector);
    const enableCatalogSmartSearchResults = useSelector(enableCatalogSmartSearchResultsSelector);
    const isEnhancedInsightPickerEnabled = useSelector(enableEnhancedInsightPicker);

    const dispatch = useDispatch<AppDispatch>();
    function requestCatalogRefresh() {
        dispatch(CatalogUiActions.requestCatalogRefresh());
    }

    const {
        tabAvailableItems,
        tabAllItems,
        onTabChanged,
        tabs,
        tabShowDateItem,
        tabSelectionStates,
        selectedTabNames,
        objectTypes,
    } = useTabs(items, allItems, true, isLocationIconEnabled, geoLabelType);
    const flatItems = useFlatItems(tabAvailableItems, isLocationIconEnabled, geoLabelType);
    const allFlatItems = useFlatItems(tabAllItems, isLocationIconEnabled, geoLabelType, tabAvailableItems);

    const itemBuilder = useCallback<HybridSearchItemBuilder<IOrganizedCatalogItem>>(
        (_, { ref }) => {
            const item = allItems.find((item) => isCatalogItemRef(item, ref));
            if (item) {
                return createOrganizedCatalogItem(isLocationIconEnabled, geoLabelType, allItems)(item);
            }
            return null;
        },
        [allItems, geoLabelType, isLocationIconEnabled],
    );

    const { searchState, onSearchQueryChange, search } = useHybridSearch<
        IOrganizedCatalogItem,
        IOrganizedCatalogGroup
    >({
        allowSematicSearch: enableCatalogSmartSearchResults,
        deepSearch: false,
        objectTypes,
        itemBuilder,
        matcher,
    });

    return {
        showDateItem,
        isLoadingGroups,
        isLoadingItems,
        isLocationIconEnabled,
        geoLabelType,
        updatedItemsCount,
        isWorkspaceEmpty,
        canManageProject,
        shouldUnavailableItemsBeVisible,
        isEnhancedInsightPickerEnabled,
        requestCatalogRefresh,
        tabAvailableItems,
        tabAllItems,
        flatItems,
        allFlatItems,
        onTabChanged,
        tabs,
        tabShowDateItem,
        tabSelectionStates,
        selectedTabNames,
        searchState,
        onSearchQueryChange,
        search,
    };
}

export function useCatalogSearchResults(
    catalogSearch: ReturnType<typeof useCatalogSearch>,
    itemGroups?: ReadonlyArray<IOrganizedCatalogGroup>,
) {
    const { search, searchState, flatItems, allFlatItems } = catalogSearch;
    const intl = useIntl();

    const {
        searchItems,
        searchAllItems,
        searchItemGroups,
        searchKeywords,
        searchRelatedItems,
        semanticSearchState,
    } = useMemo(
        () =>
            search({
                items: flatItems,
                allItems: allFlatItems,
                itemGroups,
                keywords: [intl.formatMessage({ id: "date" })],
            }),
        [allFlatItems, flatItems, intl, itemGroups, search],
    );

    const unavailableItemsCount = OrganizedCatalogUtils.getUnavailableItemsCount(
        searchState.debouncedQuery,
        flatItems,
        allFlatItems,
        searchItems,
        searchAllItems,
    );

    const visualProps: Omit<ICatalogVisualProps, "children"> = {
        searchState,
        tabs: catalogSearch.tabs,
        hiddenItemsCount: unavailableItemsCount,
        onSearchQueryChange: catalogSearch.onSearchQueryChange,
        onTabChanged: catalogSearch.onTabChanged,
        requestCatalogRefresh: catalogSearch.requestCatalogRefresh,
        updatedItemsCount: catalogSearch.updatedItemsCount,
        tabSelectionStates: catalogSearch.tabSelectionStates,
        selectedTabNames: catalogSearch.selectedTabNames,
        isEnhancedInsightPickerEnabled: catalogSearch.isEnhancedInsightPickerEnabled,
    };

    const listProps: Omit<ICatalogListProps, "bodyRows" | "isLoading"> = {
        showDateItem:
            catalogSearch.showDateItem &&
            catalogSearch.tabShowDateItem &&
            searchKeywords.length > 0 &&
            !catalogSearch.isLoadingItems,
        relatedItems: searchRelatedItems,
        isRelatedLoading: semanticSearchState.state === "loading",
        searchQuery: searchState.debouncedQuery,
        isWorkspaceEmpty: catalogSearch.isWorkspaceEmpty,
        hiddenItemsCount: unavailableItemsCount,
        selectedTabNames: catalogSearch.selectedTabNames,
        canManageProject: catalogSearch.canManageProject,
    };

    return {
        searchItemGroups,
        visibleItems: catalogSearch.shouldUnavailableItemsBeVisible ? searchAllItems : searchItems,
        visualProps,
        listProps,
    };
}

export function createCatalogSearchPredicate(query: string) {
    const queryUpper = query.toUpperCase();
    return (candidate: { title: string }) => query === "" || matcher(candidate, queryUpper);
}
