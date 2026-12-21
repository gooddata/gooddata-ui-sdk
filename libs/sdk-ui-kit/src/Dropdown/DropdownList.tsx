// (C) 2007-2026 GoodData Corporation

import {
    type ComponentType,
    Fragment,
    type KeyboardEvent,
    type ReactElement,
    type ReactNode,
    useCallback,
    useEffect,
    useRef,
    useState,
} from "react";

import cx from "classnames";
import { useIntl } from "react-intl";

import { makeKeyboardNavigation } from "../@ui/@utils/keyboardNavigation.js";
import { SELECT_ITEM_ACTION } from "../@ui/hooks/useListWithActionsKeyboardNavigation.js";
import { ScopedIdStore, useScopedIdStoreValue } from "../@ui/hooks/useScopedId.js";
import {
    type IUiPagedVirtualListImperativeHandle,
    type IUiPagedVirtualListSkeletonItemProps,
    UiPagedVirtualList,
} from "../@ui/UiPagedVirtualList/UiPagedVirtualList.js";
import {
    DETAILED_ANNOUNCEMENT_THRESHOLD,
    UiSearchResultsAnnouncement,
} from "../@ui/UiSearchResultsAnnouncement/UiSearchResultsAnnouncement.js";
import { AutoSize } from "../AutoSize/AutoSize.js";
import { Input } from "../Form/Input.js";
import { LoadingMask } from "../LoadingMask/LoadingMask.js";
import { NoData } from "../NoData/NoData.js";
import { type ITab } from "../Tabs/Tabs.js";
import { type IAccessibilityConfigBase } from "../typings/accessibility.js";
import { isTypingKey } from "../utils/events.js";
import { useIdPrefixed } from "../utils/useId.js";

import { DropdownTabs } from "./DropdownTabs.js";

/**
 * @internal
 */
export interface IDropdownListNoDataRenderProps {
    hasNoMatchingData: boolean;
}

/**
 * @internal
 */
export interface IRenderDropdownListItemProps<T> {
    rowIndex: number;
    item: T;
    width: number;
    height: number;
    isFirst: boolean;
    isLast: boolean;
    focused?: boolean;
    isSelected?: boolean;
    /**
     * Id of the item when the list wrapper has the `menu` role.
     * Put it on the `menuitem` element. The wrapper refers to it in `aria-activedescendant`.
     */
    id?: string;
    /**
     * Makes the item active when the list wrapper has the `menu` role.
     * Call it on mouse move, so that Enter and Space act on the item under the pointer.
     * Do not call it on mouse enter: a scroll under a still pointer fires mouse enter.
     */
    activate?: () => void;
    /**
     * Position of the item in the menu, for `aria-posinset` on the `menuitem` element.
     */
    ariaPosInSet?: number;
    /**
     * Size of the menu, for `aria-setsize` on the `menuitem` element. It is -1 when more items can load.
     */
    ariaSetSize?: number;
}

/**
 * @internal
 */
export interface IDropdownListProps<T> {
    id?: string;
    items?: T[];
    itemHeight?: number;
    itemsCount?: number;

    title?: string;
    className?: string;
    tabsClassName?: string;

    height?: number;
    width?: number;
    maxHeight?: number;
    containerPadding?: number;
    listPadding?: number;

    onKeyDownSelect?: (item: T) => void;
    onKeyDownConfirm?: (item: T) => void;

    isLoading?: boolean;

    showSearch?: boolean;
    disableAutofocus?: boolean;
    searchFieldSize?: "small" | "normal";
    searchPlaceholder?: string;
    searchString?: string;
    searchLabel?: string;
    /**
     * When false, the search field stays a plain text field and the listbox keeps its own keyboard
     * navigation and its place in the Tab order. Defaults to true.
     */
    isSearchCombobox?: boolean;
    /**
     * Marks the listbox as `aria-multiselectable`.
     */
    isMultiSelectable?: boolean;
    onSearch?: (searchString: string) => void;

    showTabs?: boolean;
    tabs?: ITab[];
    selectedTabId?: string;
    onTabSelect?: (tab: ITab) => void;

    mobileItemHeight?: number;
    isMobile?: boolean;

    renderNoData?: (props: IDropdownListNoDataRenderProps) => ReactNode;
    /**
     * Text announced to screen readers when the search matches no items.
     * Provide the same text that the rendered "no matching data" state shows.
     * Defaults to a translated "No results match.".
     */
    noMatchingDataText?: string;
    footer?: ReactNode | ((closeDropdown: () => void) => ReactNode);
    closeDropdown?: () => void;

    loadNextPage?: () => void;
    hasNextPage?: boolean;
    skeletonItemsCount?: number;
    shouldLoadNextPage?: (lastItemIndex: number, itemsCount: number, skeletonItemsCount: number) => boolean;
    isNextPageLoading?: boolean;
    SkeletonItem?: ComponentType<IUiPagedVirtualListSkeletonItemProps>;

    renderItem: (props: IRenderDropdownListItemProps<T>) => ReactElement;
    itemHeightGetter?: (index: number) => number;
    itemTitleGetter?: (item: T) => string;
    /**
     * Predicate that returns true for the currently selected item. It drives the options'
     * `aria-selected` and the `isSelected` render prop.
     */
    getIsItemSelected?: (item: T) => boolean;
    /**
     * Returns a key that is unique for each item. When it is provided together with the `listbox` role,
     * the options get unique ids, so that the active option can be exposed by `aria-activedescendant`.
     *
     * @remarks
     * If the search is shown as well, the search input becomes a combobox that drives the listbox:
     * ArrowDown and ArrowUp move the active option and Enter confirms it. Escape clears a typed filter
     * first and closes the dropdown when the filter is empty, as in the other dropdowns.
     * The listbox is then taken out of the Tab order.
     */
    getItemKey?: (item: T) => string;

    accessibilityConfig?: Pick<IAccessibilityConfigBase, "ariaLabel" | "ariaLabelledBy" | "role">;

    body?: ReactNode | ((closeDropdown: () => void) => ReactNode);

    onScroll?: () => void;

    /**
     * An item in the list that should be scrolled into view when the component renders.
     * By default, items are compared by object identity (i.e., ===).
     * To customize how the target item is found (e.g., by ID), provide a `scrollToItemKeyExtractor` as well.
     */
    scrollToItem?: T;
    /**
     * A function that extracts a unique key from each item for comparison with `scrollToItem`.
     * This is useful when the provided `scrollToItem` may not be the same object reference as items in the list.
     * If not provided, object identity (===) is used for comparison.
     */
    scrollToItemKeyExtractor?: (item: T) => string | number;
}

/**
 * @internal
 */
export const LOADING_HEIGHT = 100;

/**
 * @internal
 */
export const DEFAULT_ITEM_HEIGHT = 28;

/**
 * @internal
 */
export const DEFAULT_MOBILE_ITEM_HEIGHT = 40;

type DefaultNoDataProps = (props: { hasNoMatchingData: boolean }) => ReactNode;

function DefaultNoDataComponent({ hasNoMatchingData }: { hasNoMatchingData: boolean }) {
    const intl = useIntl();

    return (
        <NoData
            hasNoMatchingData={hasNoMatchingData}
            notFoundLabel={intl.formatMessage({
                id: "gs.noData.noMatchingData",
            })}
            noDataLabel={intl.formatMessage({
                id: "gs.noData.noDataAvailable",
            })}
        />
    );
}

function getNextActiveIndex(
    activeIndex: number,
    loadedCount: number,
    direction: "next" | "previous",
    hasNextPage: boolean | undefined,
): number {
    if (direction === "previous") {
        return activeIndex <= 0 ? loadedCount - 1 : activeIndex - 1;
    }
    // when more items can be loaded, stay on the last one; showing it loads the next page
    return activeIndex >= loadedCount - 1 ? (hasNextPage ? activeIndex : 0) : activeIndex + 1;
}

interface IWrapperActiveItem {
    index: number;
    key: unknown;
}

const makeMenuListKeyboardNavigation = makeKeyboardNavigation({
    onFocusPrevious: [{ code: "ArrowUp" }],
    onFocusNext: [{ code: "ArrowDown" }],
    onFocusFirst: [{ code: "Home" }],
    onFocusLast: [{ code: "End" }],
    onSelect: [{ code: "Space" }],
    onConfirm: [{ code: "Enter" }],
    onClose: [{ code: "Escape" }],
});

function findWrapperItemIndex<T>(
    items: T[],
    active: IWrapperActiveItem,
    getKey: (item: T) => unknown,
): number {
    const isSameItem = (item: T | undefined) =>
        item !== undefined && item !== null && getKey(item) === active.key;
    return isSameItem(items[active.index]) ? active.index : items.findIndex(isSameItem);
}

const defaultNoData: DefaultNoDataProps = (props) => {
    return <DefaultNoDataComponent hasNoMatchingData={props.hasNoMatchingData} />;
};

/**
 * Dropdown list component with paged virtual list implementation
 * @internal
 *
 */
export function DropdownList<T>({
    id,
    title,
    className = "",
    tabsClassName = "",

    width,
    height,
    maxHeight,

    onKeyDownSelect,
    onKeyDownConfirm,

    isMobile,
    isLoading,

    items = [],
    itemsCount = items.length,
    itemHeight = DEFAULT_ITEM_HEIGHT,
    containerPadding = 0,
    listPadding,
    mobileItemHeight = DEFAULT_MOBILE_ITEM_HEIGHT,

    showSearch,
    disableAutofocus,
    searchString,
    searchLabel,
    isSearchCombobox = true,
    isMultiSelectable,
    searchPlaceholder,
    searchFieldSize,
    onSearch,

    showTabs,
    tabs,
    selectedTabId,
    onTabSelect,

    renderNoData = defaultNoData,
    noMatchingDataText,
    footer,
    closeDropdown,
    accessibilityConfig,
    renderItem,
    body,
    itemHeightGetter,
    itemTitleGetter,
    getIsItemSelected,
    getItemKey,
    loadNextPage,
    hasNextPage,
    skeletonItemsCount = 0,
    shouldLoadNextPage,
    isNextPageLoading = false,
    SkeletonItem,
    onScroll,
    scrollToItem,
    scrollToItemKeyExtractor,
}: IDropdownListProps<T>): ReactElement {
    const [currentSearchString, setCurrentSearchString] = useState(searchString);
    const hasNoData = !isLoading && itemsCount === 0;
    const hasNoMatchingData = hasNoData && !!currentSearchString;
    const searchWrapperStyle = isMobile || width === undefined ? { display: "contents" } : { width };

    const listClassNames = cx("gd-infinite-list", className);

    const searchFieldClassNames = cx("gd-list-searchfield", "gd-flex-item");

    const renderFooter = () => {
        if (!footer) {
            return null;
        }

        if (typeof footer === "function") {
            return footer(closeDropdown!);
        }

        return footer;
    };

    const renderBody = () => {
        if (!body) {
            return null;
        }

        if (typeof body === "function") {
            return body(closeDropdown!);
        }

        return body;
    };

    const hasOptionIds = accessibilityConfig?.role === "listbox" && !!getItemKey;
    const isListRole =
        !accessibilityConfig?.role ||
        accessibilityConfig.role === "listbox" ||
        accessibilityConfig.role === "list";
    const isCombobox = !!showSearch && hasOptionIds && isSearchCombobox;
    const isListShown = !isLoading && itemsCount > 0;
    const listboxId = useIdPrefixed("dropdown-listbox");
    const noDataId = useIdPrefixed("dropdown-no-data");
    // the combobox is described by the visible empty state while the search matches nothing
    const isNoMatchingDataDescribed = isCombobox && hasNoMatchingData;
    const scopedIdStoreValue = useScopedIdStoreValue<T>(getItemKey ?? String);

    const [activeItemKey, setActiveItemKey] = useState<string | undefined>(undefined);
    const activeIndex =
        isCombobox && isListShown && activeItemKey !== undefined
            ? items.findIndex(
                  (item) => item !== undefined && item !== null && getItemKey!(item) === activeItemKey,
              )
            : -1;
    // items may be falsy (e.g. 0), so the presence of the active item is checked by its index
    const hasActiveItem = activeIndex >= 0;
    const activeItem = hasActiveItem ? items[activeIndex] : undefined;

    const onChange = useCallback(
        (search: string | number) => {
            onSearch?.(search.toString());
            setCurrentSearchString(search.toString());
            setActiveItemKey(undefined);
        },
        [onSearch],
    );

    const moveActiveItem = (direction: "next" | "previous") => {
        const loadedCount = items.length;
        if (!isListShown || loadedCount === 0) {
            return;
        }

        const nextIndex = getNextActiveIndex(activeIndex, loadedCount, direction, hasNextPage);
        const nextItem = items[nextIndex];
        if (nextItem !== undefined && nextItem !== null) {
            setActiveItemKey(getItemKey!(nextItem));
        }
    };

    const isWrapperNavigation = accessibilityConfig?.role === "menu";
    const wrapperItemIdPrefix = useIdPrefixed("dropdown-item");
    const listRef = useRef<IUiPagedVirtualListImperativeHandle<T>>(null);
    const [wrapperActive, setWrapperActive] = useState<IWrapperActiveItem | undefined>(undefined);
    const getWrapperItemKey = (item: T): unknown => (getItemKey ? getItemKey(item) : item);
    const trackedWrapperIndex =
        isWrapperNavigation && isListShown && wrapperActive
            ? findWrapperItemIndex(items, wrapperActive, getWrapperItemKey)
            : -1;
    // the tracked item is gone (e.g. the items changed), so the first item becomes active
    const wrapperActiveItemIndex = isWrapperNavigation && isListShown ? Math.max(trackedWrapperIndex, 0) : -1;
    const wrapperActiveItem = wrapperActiveItemIndex >= 0 ? items[wrapperActiveItemIndex] : undefined;
    const hasWrapperActiveItem = wrapperActiveItem !== undefined && wrapperActiveItem !== null;
    // the caller's scrollToItem applies until the user moves the active item
    const hasWrapperInteraction = isWrapperNavigation && wrapperActive !== undefined;
    const getWrapperItemId = (rowIndex: number) => `${wrapperItemIdPrefix}-${rowIndex}`;
    const setWrapperActiveIndex = (index: number, isFromKeyboard = true) => {
        const item = items[index];
        if (item === undefined || item === null) {
            return;
        }
        setWrapperActive({ index, key: getWrapperItemKey(item) });
        if (isFromKeyboard) {
            listRef.current?.scrollIndexIntoView?.(index);
        }
    };

    const onWrapperNavigationKeyDown = makeMenuListKeyboardNavigation({
        onFocusNext: () =>
            setWrapperActiveIndex(
                getNextActiveIndex(wrapperActiveItemIndex, items.length, "next", hasNextPage),
            ),
        onFocusPrevious: () =>
            setWrapperActiveIndex(
                getNextActiveIndex(wrapperActiveItemIndex, items.length, "previous", hasNextPage),
            ),
        onFocusFirst: () => setWrapperActiveIndex(0),
        onFocusLast: () => setWrapperActiveIndex(Math.max(items.length - 1, 0)),
        onSelect: () => {
            if (hasWrapperActiveItem) {
                onKeyDownSelect?.(wrapperActiveItem);
            }
        },
        onConfirm: () => {
            if (hasWrapperActiveItem) {
                (onKeyDownConfirm ?? onKeyDownSelect)?.(wrapperActiveItem);
            }
        },
        // without closeDropdown, Escape propagates to the enclosing dropdown
        onClose: closeDropdown ? () => closeDropdown() : undefined,
    });

    const onWrapperKeyDown = (e: KeyboardEvent) => {
        // keys typed in a nested control belong to that control; only Escape closes the whole menu
        if (e.target !== e.currentTarget && e.code !== "Escape") {
            return;
        }
        onWrapperNavigationKeyDown(e);
    };

    const onSearchKeyDown = (e: KeyboardEvent) => {
        if (isCombobox && !e.nativeEvent.isComposing) {
            if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                e.preventDefault();
                e.stopPropagation();
                moveActiveItem(e.key === "ArrowDown" ? "next" : "previous");
                return;
            }

            // only Enter in the input itself; Enter on the clear button must still clear the filter
            if (e.key === "Enter" && hasActiveItem && e.target instanceof HTMLInputElement) {
                e.preventDefault();
                e.stopPropagation();
                (onKeyDownConfirm ?? onKeyDownSelect)?.(activeItem as T);
                return;
            }
        }

        if (isTypingKey(e)) {
            e.stopPropagation();
        }
    };

    const searchFilled = (currentSearchString ?? "").length > 0;
    const onEscKeyPress = useCallback(
        (e: KeyboardEvent) => {
            if (searchFilled) {
                e.stopPropagation();
            } else {
                closeDropdown?.();
            }
        },
        [searchFilled, closeDropdown],
    );

    useEffect(() => {
        // update string if dropdown is not getting unmounted on close to not have previous search on re-open
        setCurrentSearchString(searchString);
    }, [searchString]);

    return (
        <Fragment>
            {title ? <div className="gd-list-title">{title}</div> : null}
            {showSearch ? (
                <>
                    <div style={searchWrapperStyle} onKeyDown={onSearchKeyDown}>
                        <Input
                            className={searchFieldClassNames}
                            value={currentSearchString}
                            onChange={onChange}
                            isSmall={searchFieldSize === "small"}
                            placeholder={searchPlaceholder}
                            clearOnEsc
                            onEscKeyPress={onEscKeyPress}
                            isSearch
                            autofocus={!disableAutofocus}
                            accessibilityConfig={
                                isCombobox
                                    ? {
                                          ariaLabel: searchLabel,
                                          role: "combobox",
                                          ariaExpanded: isListShown,
                                          ariaControls: isListShown ? listboxId : undefined,
                                          ariaAutocomplete: "list",
                                          ariaDescribedBy: isNoMatchingDataDescribed ? noDataId : undefined,
                                          ariaActiveDescendant: hasActiveItem
                                              ? scopedIdStoreValue.makeId({
                                                    item: activeItem as T,
                                                    specifier: SELECT_ITEM_ACTION,
                                                })
                                              : undefined,
                                      }
                                    : {
                                          ariaLabel: searchLabel,
                                      }
                            }
                        />
                    </div>
                    <UiSearchResultsAnnouncement
                        // do not announce the stale count while the filtered items are loading
                        totalResults={currentSearchString && !isLoading ? itemsCount : undefined}
                        noResultsText={noMatchingDataText}
                        resultValues={
                            itemsCount <= DETAILED_ANNOUNCEMENT_THRESHOLD && itemTitleGetter
                                ? items.map(itemTitleGetter)
                                : undefined
                        }
                    />
                </>
            ) : null}
            {showTabs ? (
                <DropdownTabs
                    tabs={tabs}
                    selectedTabId={selectedTabId}
                    onTabSelect={onTabSelect}
                    className={tabsClassName}
                />
            ) : null}
            {renderBody()}
            {hasNoData ? (
                <div
                    id={isNoMatchingDataDescribed ? noDataId : undefined}
                    style={{ width: isMobile ? "auto" : width }}
                >
                    {renderNoData({ hasNoMatchingData })}
                </div>
            ) : null}
            {isLoading ? <LoadingMask width={isMobile ? "100%" : width} height={LOADING_HEIGHT} /> : null}
            {!isLoading && itemsCount > 0 ? (
                <AutoSize>
                    {(autoSize) => {
                        const listWidth = isMobile ? autoSize.width : (width ?? (autoSize.width || 200));
                        const listHeight = isMobile ? autoSize.height : height;
                        const effectiveItemHeight = isMobile
                            ? Math.max(mobileItemHeight, itemHeight)
                            : itemHeight;
                        const effectiveMaxHeight = maxHeight || listHeight || 300;

                        const list = (
                            <UiPagedVirtualList<T>
                                ref={listRef}
                                maxHeight={effectiveMaxHeight}
                                items={items}
                                itemHeight={effectiveItemHeight}
                                itemsGap={0}
                                itemPadding={0}
                                containerPadding={containerPadding}
                                listPadding={listPadding}
                                onKeyDownSelect={onKeyDownSelect}
                                onKeyDownConfirm={onKeyDownConfirm}
                                closeDropdown={closeDropdown}
                                itemHeightGetter={itemHeightGetter}
                                getIsItemSelected={getIsItemSelected}
                                hasNextPage={hasNextPage}
                                loadNextPage={loadNextPage}
                                skeletonItemsCount={skeletonItemsCount}
                                SkeletonItem={SkeletonItem}
                                shouldLoadNextPage={shouldLoadNextPage}
                                isLoading={isNextPageLoading}
                                onScroll={onScroll}
                                scrollToItem={
                                    hasActiveItem
                                        ? activeItem
                                        : hasWrapperInteraction
                                          ? undefined
                                          : scrollToItem
                                }
                                scrollToItemKeyExtractor={
                                    hasActiveItem ? getItemKey : scrollToItemKeyExtractor
                                }
                                // the combobox or the wrapper drives the list, so the list is out of the Tab order
                                tabIndex={isCombobox || isWrapperNavigation ? -1 : undefined}
                                focusedItem={isWrapperNavigation ? undefined : activeItem}
                                focusedIndex={isWrapperNavigation ? wrapperActiveItemIndex : undefined}
                                representAs={
                                    accessibilityConfig?.role === "listbox"
                                        ? "listbox"
                                        : accessibilityConfig?.role === "list"
                                          ? "list"
                                          : undefined
                                }
                                listboxProps={
                                    isListRole
                                        ? {
                                              id: isCombobox ? listboxId : undefined,
                                              "aria-label": accessibilityConfig?.ariaLabel,
                                              "aria-labelledby": accessibilityConfig?.ariaLabelledBy,
                                              "aria-multiselectable":
                                                  accessibilityConfig?.role === "listbox" && isMultiSelectable
                                                      ? true
                                                      : undefined,
                                          }
                                        : // the wrapper owns another role (e.g. menu): keep the list layers presentational
                                          { role: "presentation" }
                                }
                                hasRolelessItems={!isListRole}
                            >
                                {(item, rowIndex = items.indexOf(item)) => {
                                    const rowHeight = itemHeightGetter?.(rowIndex) ?? effectiveItemHeight;
                                    return renderItem({
                                        rowIndex,
                                        item,
                                        width: listWidth,
                                        height: rowHeight,
                                        isFirst: rowIndex === 0,
                                        isLast: rowIndex === itemsCount - 1,
                                        focused: isCombobox
                                            ? rowIndex === activeIndex
                                            : isWrapperNavigation
                                              ? rowIndex === wrapperActiveItemIndex
                                              : undefined,
                                        isSelected: getIsItemSelected?.(item),
                                        id: isWrapperNavigation ? getWrapperItemId(rowIndex) : undefined,
                                        activate: isWrapperNavigation
                                            ? () => setWrapperActiveIndex(rowIndex, false)
                                            : undefined,
                                        ariaPosInSet: isWrapperNavigation ? rowIndex + 1 : undefined,
                                        ariaSetSize: isWrapperNavigation
                                            ? hasNextPage
                                                ? -1
                                                : itemsCount
                                            : undefined,
                                    });
                                }}
                            </UiPagedVirtualList>
                        );

                        return (
                            <div
                                data-testid="gd-dropdown-list"
                                id={id}
                                style={{ width: listWidth }}
                                className={listClassNames}
                                role={isListRole ? undefined : accessibilityConfig?.role}
                                aria-label={isListRole ? undefined : accessibilityConfig?.ariaLabel}
                                aria-labelledby={isListRole ? undefined : accessibilityConfig?.ariaLabelledBy}
                                tabIndex={isWrapperNavigation ? 0 : undefined}
                                onKeyDown={isWrapperNavigation ? onWrapperKeyDown : undefined}
                                aria-activedescendant={
                                    isWrapperNavigation && hasWrapperActiveItem
                                        ? getWrapperItemId(wrapperActiveItemIndex)
                                        : undefined
                                }
                            >
                                {hasOptionIds ? (
                                    <ScopedIdStore value={scopedIdStoreValue}>{list}</ScopedIdStore>
                                ) : (
                                    list
                                )}
                            </div>
                        );
                    }}
                </AutoSize>
            ) : null}
            {renderFooter()}
        </Fragment>
    );
}
