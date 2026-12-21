// (C) 2025-2026 GoodData Corporation

import { type Ref, useCallback, useContext, useId, useMemo } from "react";

import { IntlContext } from "react-intl";

import { type ObjRef } from "@gooddata/sdk-model";
import { IntlWrapper } from "@gooddata/sdk-ui";

import { UiSearchResultsAnnouncement } from "../../UiSearchResultsAnnouncement/UiSearchResultsAnnouncement.js";
import { b } from "../asyncTableBem.js";
import { type IUiAsyncTableProps } from "../types.js";
import { useAsyncTableSearch } from "../useAsyncTableSearch.js";

import { CHECKBOX_COLUMN_WIDTH, ROW_HEIGHT_LARGE, ROW_HEIGHT_NORMAL, SCROLLBAR_WIDTH } from "./constants.js";
import { UiAsyncTableBody } from "./UiAsyncTableBody.js";
import { UiAsyncTableEmptyState } from "./UiAsyncTableEmptyState.js";
import { UiAsyncTableHeader } from "./UiAsyncTableHeader.js";
import { UiAsyncTableRow } from "./UiAsyncTableRow.js";
import { UiAsyncTableToolbar } from "./UiAsyncTableToolbar.js";
import { getColumnWidth, getItemKey } from "./utils.js";

function AsyncTableCore<T extends { id: string } | { ref: ObjRef }>(props: IUiAsyncTableProps<T>) {
    const {
        tableId,
        width,
        itemHeight,
        isLargeRow,
        renderHeader,
        renderItem,
        renderEmptyState,
        shouldLoadNextPage,
        handleItemClick,
    } = useAsyncTable<T>(props);

    const {
        filters,
        bulkActions,
        selectedItemIds,
        totalItemsCount,
        items,
        isLoading,
        hasNextPage,
        maxHeight = 400,
        skeletonItemsCount = 0,
        columns,
        scrollToIndex,
        variant = "regular",
        isMobileView,
        isFiltersTooLarge,
        loadNextPage,
        setSelectedItemIds,
        onSearch,
        searchPlaceholder,
        renderToolbarCustomElement,
        accessibilityConfig,
        allowSearch,
        hideHeader,
        isFilteredOrSearched,
    } = props;
    const { searchValue, setSearchValue } = useAsyncTableSearch(onSearch);

    return (
        <div className={b()} style={{ width }}>
            {onSearch !== undefined || isFilteredOrSearched !== undefined ? (
                <UiSearchResultsAnnouncement
                    totalResults={
                        !isLoading && (searchValue || isFilteredOrSearched)
                            ? (totalItemsCount ?? items.length)
                            : undefined
                    }
                />
            ) : null}
            <UiAsyncTableToolbar<T>
                allowSearch={allowSearch}
                filters={filters}
                isFiltersTooLarge={isFiltersTooLarge}
                bulkActions={bulkActions}
                selectedItemIds={selectedItemIds}
                setSelectedItemIds={setSelectedItemIds ?? (() => {})}
                totalItemsCount={totalItemsCount ?? 0}
                items={items}
                variant={variant}
                isMobileView={isMobileView}
                width={width}
                onSearch={onSearch}
                searchPlaceholder={searchPlaceholder}
                renderToolbarCustomElement={renderToolbarCustomElement}
                accessibilityConfig={accessibilityConfig}
                searchValue={searchValue}
                setSearchValue={setSearchValue}
            />

            <UiAsyncTableBody
                tableId={tableId}
                hasDefaultRows={!props.renderItem}
                gridAriaLabel={accessibilityConfig?.gridAriaLabel}
                hasRowOpenHint={!accessibilityConfig?.hideRowOpenHint}
                totalItemsCount={totalItemsCount}
                header={hideHeader ? null : renderHeader()}
                isHeaderNavigable={
                    !hideHeader && !props.renderHeader && (columns.length > 0 || !!bulkActions)
                }
                items={items}
                maxHeight={maxHeight}
                itemHeight={itemHeight}
                skeletonItemsCount={skeletonItemsCount}
                hasNextPage={hasNextPage}
                isLoading={isLoading}
                focusItemId={props.focusItemId}
                onItemClick={props.onItemClick ? handleItemClick : undefined}
                loadNextPage={loadNextPage}
                columns={columns}
                bulkActions={bulkActions}
                scrollToIndex={scrollToIndex}
                shouldLoadNextPage={shouldLoadNextPage}
                getItemTooltip={props.getItemTooltip}
                renderItem={renderItem}
                isLargeRow={isLargeRow}
            />

            {items.length === 0 && !isLoading && renderEmptyState()}
        </div>
    );
}

const useAsyncTable = <T extends { id: string } | { ref: ObjRef }>({
    columns,
    renderItem: renderItemProp,
    renderHeader: renderHeaderProp,
    renderEmptyState: renderEmptyStateProp,
    bulkActions,
    onSort,
    width: widthProp,
    sortBy,
    sortDirection,
    selectedItemIds,
    setSelectedItemIds,
    variant,
    onItemClick,
    isItemClickable,
    getItemTooltip,
    accessibilityConfig,
    hideHeader,
}: IUiAsyncTableProps<T>) => {
    const tableId = useId();
    const isSmall = variant === "small";

    const handleItemClick = useCallback(
        (item: T) => {
            if (isItemClickable && !isItemClickable(item)) {
                return;
            }
            onItemClick?.(item);
        },
        [onItemClick, isItemClickable],
    );

    const handleColumnClick = useCallback(
        (key?: keyof T) => {
            if (key !== undefined) {
                onSort?.(key);
            }
        },
        [onSort],
    );

    const onItemSelect = useCallback(
        (item: T) => {
            const key = getItemKey(item);
            const filteredItemIds = selectedItemIds?.filter((id) => id !== key) ?? [];
            setSelectedItemIds?.(
                filteredItemIds.length === selectedItemIds?.length
                    ? [...(selectedItemIds ?? []), key]
                    : filteredItemIds,
            );
        },
        [selectedItemIds, setSelectedItemIds],
    );

    const isItemSelected = useCallback(
        (item: T) => {
            return selectedItemIds?.includes(getItemKey(item));
        },
        [selectedItemIds],
    );

    const isLargeRow = useMemo(() => columns.some((column) => column.getMultiLineTextContent), [columns]);

    const itemHeight = useMemo(() => {
        return isLargeRow ? ROW_HEIGHT_LARGE : ROW_HEIGHT_NORMAL;
    }, [isLargeRow]);

    const width = useMemo(() => {
        return (
            widthProp ??
            columns.reduce(
                (acc, column) => {
                    const columnWidth = getColumnWidth(!!column.renderMenu, isLargeRow, column.width) ?? 0;
                    return acc + columnWidth;
                },
                SCROLLBAR_WIDTH + (bulkActions ? CHECKBOX_COLUMN_WIDTH : 0),
            )
        );
    }, [columns, bulkActions, widthProp, isLargeRow]);

    const renderItem = useCallback(
        (
            item: T,
            itemIndex: number,
            focusedItemRef: Ref<HTMLElement>,
            isFocused: boolean,
            focusedColumnIndex: number | undefined,
            isTooltipOpen: boolean,
        ) => {
            return renderItemProp ? (
                renderItemProp(item)
            ) : (
                <UiAsyncTableRow
                    tableId={tableId}
                    item={item}
                    itemIndex={itemIndex + (hideHeader ? 0 : 1)}
                    columns={columns}
                    onSelect={onItemSelect}
                    isSelected={isItemSelected(item)}
                    hasCheckbox={!!bulkActions}
                    isLarge={isLargeRow}
                    onClick={onItemClick && isItemClickable?.(item) !== false ? onItemClick : undefined}
                    isFocused={isFocused}
                    focusedColumnIndex={focusedColumnIndex}
                    focusedElementRef={focusedItemRef}
                    accessibilityConfig={accessibilityConfig}
                    tooltip={getItemTooltip?.(item)}
                    isTooltipOpen={isTooltipOpen}
                />
            );
        },
        [
            tableId,
            columns,
            renderItemProp,
            onItemSelect,
            isItemSelected,
            onItemClick,
            isItemClickable,
            getItemTooltip,
            bulkActions,
            isLargeRow,
            accessibilityConfig,
            hideHeader,
        ],
    );

    const renderHeader = useCallback(() => {
        return renderHeaderProp ? (
            renderHeaderProp()
        ) : (
            <UiAsyncTableHeader
                columns={columns}
                handleColumnClick={handleColumnClick}
                sortBy={sortBy}
                sortDirection={sortDirection}
                hasCheckbox={!!bulkActions}
                width={width}
                small={isSmall}
                largeRow={isLargeRow}
            />
        );
    }, [
        columns,
        renderHeaderProp,
        handleColumnClick,
        bulkActions,
        width,
        sortBy,
        sortDirection,
        isLargeRow,
        isSmall,
    ]);

    const renderEmptyState = useCallback(() => {
        return renderEmptyStateProp ? renderEmptyStateProp() : <UiAsyncTableEmptyState />;
    }, [renderEmptyStateProp]);

    const shouldLoadNextPage = useCallback((lastItemIndex: number, itemsCount: number) => {
        return lastItemIndex >= itemsCount - 1;
    }, []);

    return {
        tableId,
        width,
        itemHeight,
        isLargeRow,
        renderHeader,
        renderItem,
        renderEmptyState,
        shouldLoadNextPage,
        onItemSelect,
        isItemSelected,
        handleItemClick,
    };
};

/**
 * @internal
 */
export function UiAsyncTable<T extends { id: string } | { ref: ObjRef }>(props: IUiAsyncTableProps<T>) {
    const intlContext = useContext(IntlContext);
    if (!intlContext) {
        return (
            <IntlWrapper locale={props.locale}>
                <AsyncTableCore {...props} />
            </IntlWrapper>
        );
    }
    return <AsyncTableCore {...props} />;
}
