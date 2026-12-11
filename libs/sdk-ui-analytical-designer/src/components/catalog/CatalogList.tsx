// (C) 2019-2026 GoodData Corporation

import { type ReactNode, memo, useCallback, useMemo } from "react";

import { type IntlShape, useIntl } from "react-intl";
import { AutoSizer, CellMeasurer, CellMeasurerCache, List, type ListRowProps } from "react-virtualized";

import { simplifyText } from "@gooddata/util";

import { DATE_DATASET_ATTRIBUTE } from "../../models/date_item.js";
import { type IOrganizedCatalogItem } from "../../typings/catalog.js";

import { EmptyCatalogWarning } from "./blocks/EmptyCatalogWarning.js";
import { EmptySearchResult } from "./blocks/EmptySearchResult.js";
import { Spinner } from "./blocks/Spinner.js";
import { CatalogSuggestions } from "./CatalogSuggestion.js";
import { CatalogListItemContainer } from "./item/CatalogListItemContainer.js";

const CATALOG_ITEM_ADDITIONAL_PADDING = 10;
const DEFAULT_CATALOG_ITEM_ROW_HEIGHT = 24;

export interface ICatalogListProps {
    showDateItem: boolean;
    bodyRows: ReadonlyArray<ICatalogListRow>;
    isLoading: boolean;
    relatedItems: ReadonlyArray<IOrganizedCatalogItem>;
    isRelatedLoading: boolean;
    searchQuery: string;
    isWorkspaceEmpty: boolean;
    hiddenItemsCount: number;
    selectedTabNames: string;
    canManageProject: boolean;
}

export interface ICatalogListRow {
    key: string;
    element: ReactNode;
}

export const CatalogList = memo(function CatalogList(props: ICatalogListProps) {
    const {
        showDateItem,
        bodyRows,
        isLoading,
        isRelatedLoading,
        relatedItems,
        searchQuery,
        isWorkspaceEmpty,
        hiddenItemsCount,
        selectedTabNames,
        canManageProject,
    } = props;

    const { list, cache } = useVirtualizedCatalogList(props);

    const noLocalItemsFound = !showDateItem && bodyRows.length === 0;
    const noItemsFound = noLocalItemsFound && !isRelatedLoading && relatedItems.length === 0;
    const isSearch = searchQuery && searchQuery.length !== 0;

    const getRowHeight = useCallback(
        (info: { index: number }) => {
            return (
                cache.rowHeight(info) ||
                (info.index === 0
                    ? DEFAULT_CATALOG_ITEM_ROW_HEIGHT + CATALOG_ITEM_ADDITIONAL_PADDING
                    : DEFAULT_CATALOG_ITEM_ROW_HEIGHT)
            );
        },
        [cache],
    );

    return (
        <div className="adi-catalog-list">
            {isLoading ? (
                <div className="adi-catalog-loading-group">
                    <Spinner />
                </div>
            ) : null}
            {!isLoading && noLocalItemsFound ? (
                isSearch ? (
                    <EmptySearchResult searchPhrase={searchQuery} />
                ) : (
                    <EmptyCatalogWarning
                        selectedTabNames={selectedTabNames}
                        isWorkspaceEmpty={isWorkspaceEmpty}
                        hiddenItemsCount={hiddenItemsCount}
                        canManageProject={canManageProject}
                    />
                )
            ) : null}
            {!isLoading && !noItemsFound && (
                <AutoSizer>
                    {({ width, height }) => (
                        <List
                            height={height}
                            width={width}
                            rowCount={list.length}
                            rowRenderer={rowRenderer(list, cache)}
                            deferredMeasurementCache={cache}
                            rowHeight={getRowHeight}
                            style={{ paddingBottom: "29px" }}
                        />
                    )}
                </AutoSizer>
            )}
        </div>
    );
});

export function useVirtualizedCatalogList({
    showDateItem,
    bodyRows,
    isRelatedLoading,
    relatedItems,
}: Pick<ICatalogListProps, "showDateItem" | "bodyRows" | "isRelatedLoading" | "relatedItems">) {
    const intl = useIntl();

    return useMemo(() => {
        const list: ICatalogListRow[] = [];

        if (showDateItem) {
            list.push({
                key: "date_item",
                element: <CatalogListItemContainer item={createDateItem(intl)} />,
            });
        }

        for (const row of bodyRows) {
            list.push(row);
        }

        if (isRelatedLoading || relatedItems.length > 0) {
            const suggestionsId = "suggestions";

            list.push({
                key: suggestionsId,
                element: (
                    <CatalogSuggestions
                        name={intl.formatMessage({
                            id: "catalog.group_title.suggestion",
                        })}
                        isLoading={isRelatedLoading}
                    />
                ),
            });
            if (!isRelatedLoading && relatedItems.length > 0) {
                for (const item of relatedItems) {
                    list.push({
                        key: `${suggestionsId}_${item.identifier}`,
                        element: (
                            <CatalogListItemContainer
                                item={item}
                                className={`s-catalog-${simplifyText(suggestionsId)}-group-item`}
                            />
                        ),
                    });
                }
            }
        }

        const cache = new CellMeasurerCache({
            fixedWidth: true,
            defaultHeight: DEFAULT_CATALOG_ITEM_ROW_HEIGHT,
            keyMapper: (rowIndex) => list[rowIndex].key,
        });

        return { list, cache };
    }, [showDateItem, bodyRows, intl, isRelatedLoading, relatedItems]);
}

export function rowRenderer(list: ICatalogListRow[], cache: CellMeasurerCache) {
    function RowRendererComponent({ index, style, parent }: ListRowProps) {
        const { element, key } = list[index];

        const additionalPadding = {
            paddingTop: index === 0 ? CATALOG_ITEM_ADDITIONAL_PADDING : 0,
            paddingBottom: index === list.length - 1 ? CATALOG_ITEM_ADDITIONAL_PADDING : 0,
        };

        return (
            <CellMeasurer
                key={`${key + "_" + index}`}
                cache={cache}
                parent={parent}
                columnIndex={0}
                rowIndex={index}
            >
                <div style={{ ...style, ...additionalPadding }}>{element}</div>
            </CellMeasurer>
        );
    }

    return RowRendererComponent;
}

export function createDateItem(intl: IntlShape): IOrganizedCatalogItem {
    return {
        type: "date",
        title: intl.formatMessage({
            id: "date",
        }),
        ref: {
            identifier: DATE_DATASET_ATTRIBUTE,
        },
        identifier: DATE_DATASET_ATTRIBUTE,
        uri: DATE_DATASET_ATTRIBUTE,
        summary: intl.formatMessage({
            id: "dashboard.catalog_item.common_date_description.workspace",
        }),
        available: true,
    };
}
