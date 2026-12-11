// (C) 2019-2026 GoodData Corporation

import { type ReactNode, useCallback, useState } from "react";

import classNames from "classnames";
import { useIntl } from "react-intl";

import { type ISearchState } from "@gooddata/sdk-ui-semantic-search";

import { AvailableItemsStatusPure as AvailableItemsStatus } from "./blocks/AvailableItemsStatus.js";
import { CatalogFilterTabIcons } from "./blocks/CatalogFilterTabIcons.js";
import { CatalogSearch } from "./blocks/CatalogSearch.js";
import { RefreshButton } from "./blocks/RefreshButton.js";
import { UpdatedItemsCount } from "./blocks/UpdatedItemsCount.js";
import { useScrollableArea } from "./hooks/ScrollableAreaHook.js";
import { type ICatalogFilter } from "./model/catalogFilter.js";

export interface ICatalogVisualStateProps {
    searchState: ISearchState;
    tabs: ReadonlyArray<ICatalogFilter>;
    hiddenItemsCount: number;
    updatedItemsCount: number;
    tabSelectionStates: ReadonlyArray<boolean>;
    selectedTabNames: string;
    isEnhancedInsightPickerEnabled: boolean;
    children: ReactNode;
}
export interface ICatalogVisualDispatchProps {
    onSearchQueryChange: (query: string) => void;
    onTabChanged: (tabIndex: number, group?: string) => void;
    requestCatalogRefresh: () => void;
}

export type ICatalogVisualProps = ICatalogVisualStateProps & ICatalogVisualDispatchProps;

export function CatalogVisual({
    searchState,
    onSearchQueryChange,
    tabs,
    onTabChanged,
    hiddenItemsCount,
    requestCatalogRefresh,
    updatedItemsCount,
    tabSelectionStates,
    selectedTabNames,
    isEnhancedInsightPickerEnabled,
    children,
}: ICatalogVisualProps) {
    const intl = useIntl();

    const { onScroll, scrollableRef } = useScrollableArea();
    const [isMouseOver, setMouseOver] = useState(false);

    const onListMouseEnter = useCallback(() => setMouseOver(true), []);
    const onListMouseLeave = useCallback(() => setMouseOver(false), []);
    const onRefreshButtonClick = useCallback(() => {
        setMouseOver(false);
        requestCatalogRefresh();
    }, [requestCatalogRefresh]);

    const isSearchSettled = searchState.state === "completed" || searchState.state === "idle";

    const catalogClassNames = classNames(
        "adi-catalog adi-organized-catalog s-catalogue s-organized-catalog",
        {
            // Indicates the debounced search has settled and results are rendered
            // mainly used for e2e tests
            "s-catalog-search-settled": isSearchSettled,
            "enhanced-insight-picker": isEnhancedInsightPickerEnabled,
        },
    );
    return (
        <div className={catalogClassNames}>
            <CatalogSearch
                placeholder={intl.formatMessage({
                    id: "search_data",
                })}
                value={searchState.query}
                onChange={onSearchQueryChange}
            />

            {tabs.length > 1 && (
                <>
                    <CatalogFilterTabIcons
                        availableTabs={tabs}
                        activeTabs={tabSelectionStates}
                        onSelect={onTabChanged}
                    />

                    <div className="adi-catalog-tab-icons-separator">
                        <hr />
                    </div>
                </>
            )}

            <div
                key={selectedTabNames}
                className="adi-catalog-items s-catalog-items"
                onScroll={onScroll}
                ref={scrollableRef}
                onMouseEnter={onListMouseEnter}
                onMouseLeave={onListMouseLeave}
            >
                {children}
                <UpdatedItemsCount count={updatedItemsCount} />
                <RefreshButton isVisible={isMouseOver} onClick={onRefreshButtonClick} />
            </div>

            <AvailableItemsStatus hiddenItemsCount={hiddenItemsCount} />
        </div>
    );
}
