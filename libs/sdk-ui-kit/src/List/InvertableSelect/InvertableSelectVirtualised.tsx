// (C) 2007-2026 GoodData Corporation

import {
    type FocusEventHandler,
    type KeyboardEvent,
    type ReactElement,
    type RefObject,
    useCallback,
    useEffect,
    useRef,
    useState,
} from "react";

import cx from "classnames";
import { defaultImport } from "default-import";
import { useIntl } from "react-intl";
import DefaultMeasure from "react-measure";

import { ErrorComponent } from "@gooddata/sdk-ui";

import { useFocusWithinContainer } from "../../@ui/hooks/useFocusWithinContainer.js";
import {
    SELECT_ITEM_ACTION,
    useListWithActionsKeyboardNavigation,
} from "../../@ui/hooks/useListWithActionsKeyboardNavigation.js";
import { ScopedIdStore, useScopedIdStoreValue } from "../../@ui/hooks/useScopedId.js";
import {
    type IUiPagedVirtualListImperativeHandle,
    UiPagedVirtualList,
} from "../../@ui/UiPagedVirtualList/UiPagedVirtualList.js";
import {
    DETAILED_ANNOUNCEMENT_THRESHOLD,
    UiSearchResultsAnnouncement,
} from "../../@ui/UiSearchResultsAnnouncement/UiSearchResultsAnnouncement.js";
import { LoadingMask } from "../../LoadingMask/LoadingMask.js";
import { isEnterKey, isEscapeKey, isSpaceKey } from "../../utils/events.js";

import {
    type IInvertableSelectRenderErrorProps,
    type IInvertableSelectRenderLoadingProps,
    type IInvertableSelectRenderNoDataProps,
    type IInvertableSelectRenderSearchBarProps,
    type IInvertableSelectRenderStatusBarProps,
} from "./InvertableSelect.js";
import { InvertableSelectAllCheckbox } from "./InvertableSelectAllCheckbox.js";
import { InvertableSelectItem } from "./InvertableSelectItem.js";
import { InvertableSelectNoResultsMatch } from "./InvertableSelectNoResultsMatch.js";
import { InvertableSelectSearchBar } from "./InvertableSelectSearchBar.js";
import { InvertableSelectStatusBar } from "./InvertableSelectStatusBar.js";
import { useInvertableSelect } from "./useInvertableSelect.js";

// There are known compatibility issues between CommonJS (CJS) and ECMAScript modules (ESM).
// In ESM, default exports of CJS modules are wrapped in default properties instead of being exposed directly.
// https://github.com/microsoft/TypeScript/issues/52086#issuecomment-1385978414
const Measure = defaultImport(DefaultMeasure);

const DEFAULT_VISIBLE_ITEMS_COUNT = 10;

/**
 * Properties of List item component implementation
 *
 * @internal
 */
export interface IInvertableSelectVirtualisedRenderItemProps<T> {
    /**
     * Item of list
     */
    item: T;

    /**
     * Title of the item
     */
    title: string;

    /**
     * Indicate that item is selected
     */
    isSelected: boolean;

    /**
     * Indicate which action of the list is focused.
     */
    focusedAction?: string;

    /**
     * Add item to selection callback
     */
    onSelect: () => void;

    /**
     * Remove item from selection
     */
    onDeselect: () => void;

    /**
     * Select item only
     */
    onSelectOnly: () => void;

    /**
     * The ref for the parent list element. Used for focus management.
     */
    listRef?: RefObject<HTMLElement>;

    /**
     * The index of the item in the list. Used for accessibility purposes.
     */
    index?: number;

    /**
     * The number of items in the list. Used for accessibility purposes.
     */
    itemsCount?: number;
}

/**
 * @internal
 */
export interface IInvertableSelectVirtualisedRenderActionsProps {
    checked: boolean;
    onChange: (value: boolean) => void;
    onToggle: () => void;
    totalItemsCount: number;
    hideTotalItemsCount?: boolean;
    isFiltered: boolean;
    isPartialSelection: boolean;
    isVisible: boolean;
    onApplyButtonClick?: () => void;
}

/**
 * @internal
 */
export interface IInvertableSelectVirtualisedProps<T> {
    className?: string;
    width?: number;
    height?: number;
    adaptiveWidth?: boolean;
    adaptiveHeight?: boolean;
    isSingleSelect?: boolean;

    items: T[];
    totalItemsCount?: number;
    hideTotalItemsCount?: boolean;
    itemHeight?: number;
    getItemTitle: (item: T) => string;
    getItemKey: (item: T) => string;

    isItemQuestionMarkEnabled?: (item: T) => boolean;

    isInverted: boolean;
    selectedItems: T[];
    selectedItemsLimit?: number;
    onSelect?: (items: T[], isInverted: boolean) => void;
    numberOfHiddenSelectedItems?: number;

    searchString?: string;
    searchPlaceholder?: string;
    onSearch?: (search: string) => void;

    error?: any;

    canSubmitOnKeyDown?: boolean;
    isLoading?: boolean;
    nextPageItemPlaceholdersCount?: number;
    isLoadingNextPage?: boolean;
    representAs?: "grid" | "listbox";
    onLoadNextPage?: () => void;

    onApplyButtonClick?: () => void;

    renderError?: (props: IInvertableSelectRenderErrorProps) => ReactElement;
    renderLoading?: (props: IInvertableSelectRenderLoadingProps) => ReactElement;
    renderSearchBar?: (props: IInvertableSelectRenderSearchBarProps) => ReactElement;
    renderNoData?: (props: IInvertableSelectRenderNoDataProps) => ReactElement;
    renderItem?: (props: IInvertableSelectVirtualisedRenderItemProps<T>) => ReactElement;
    renderStatusBar?: (props: IInvertableSelectRenderStatusBarProps<T>) => ReactElement;
    renderActions?: (props: IInvertableSelectVirtualisedRenderActionsProps) => ReactElement;
}

/**
 * @internal
 */
export function InvertableSelectVirtualised<T>(props: IInvertableSelectVirtualisedProps<T>) {
    const {
        className,
        height,
        adaptiveHeight,
        isSingleSelect = false,

        items,
        totalItemsCount,
        hideTotalItemsCount = false,
        itemHeight,

        getItemTitle,
        getItemKey,

        isItemQuestionMarkEnabled = () => true,

        isInverted = true,
        selectedItems,
        selectedItemsLimit = Infinity,

        onSearch,
        searchString,
        searchPlaceholder,

        error,
        isLoading,
        nextPageItemPlaceholdersCount,
        isLoadingNextPage,
        canSubmitOnKeyDown,
        onLoadNextPage,

        onApplyButtonClick,

        renderError = defaultError,
        renderLoading = defaultLoading,
        renderSearchBar = defaultSearchBar,
        renderNoData = defaultNoData,
        renderItem = defaultItem,
        renderStatusBar = defaultStatusBar,
        renderActions = defaultActions,
    } = props;

    const representAs = (props.representAs ?? isSingleSelect) ? "listbox" : "grid";

    const { formatMessage } = useIntl();

    const {
        onSelectAllCheckboxChange,
        onSelectAllCheckboxToggle,
        selectOnly,
        selectItems,
        deselectItems,
        selectionState,
        getIsItemSelected,
    } = useInvertableSelect(props);

    const [focusedIndex, setFocusedIndex] = useState<number>(0);
    const [hasInitializedFocus, setHasInitializedFocus] = useState<boolean>(false);
    // Whether the keyboard focus currently lives inside the list. While it does, the grid
    // container must not be a tab stop itself, otherwise Shift+Tab from an item would land on the
    // container (its ancestor tab stop) and get trapped there instead of leaving the list.
    const [isFocusWithin, setIsFocusWithin] = useState<boolean>(false);

    const firstSelectedItem = items.find((item) => getIsItemSelected(item));

    useEffect(() => {
        if (items.length === 0) {
            setFocusedIndex(-1);
            setHasInitializedFocus(false);
        } else if (!hasInitializedFocus) {
            setHasInitializedFocus(true);
            setFocusedIndex(firstSelectedItem ? items.indexOf(firstSelectedItem) : 0);
        }
    }, [items, hasInitializedFocus, getIsItemSelected, setFocusedIndex, firstSelectedItem]);

    // onBlur is unreliable when the focused row unmounts (the list empties, or switches to a
    // loading/error state), so isFocusWithin could stay true and leave the grid container stuck at
    // tabIndex={-1}, blocking keyboard re-entry. Reset it whenever the list of values is not rendered.
    const isListRendered = !isLoading && !error && items.length > 0;
    useEffect(() => {
        if (!isListRendered) {
            setIsFocusWithin(false);
        }
    }, [isListRendered]);

    const handleSelectItemKeyboard = useCallback(
        (item: T, e?: KeyboardEvent) => () => {
            setFocusedIndex(items.indexOf(item));
            if (isSingleSelect) {
                selectOnly(item);
            } else {
                const isSelected = getIsItemSelected(item);

                if (e && isSpaceKey(e)) {
                    if (isSelected) {
                        deselectItems([item]);
                    } else {
                        selectItems([item]);
                    }
                }

                if (e && isEnterKey(e) && canSubmitOnKeyDown) {
                    onApplyButtonClick?.();
                }
            }
        },
        [
            items,
            isSingleSelect,
            selectOnly,
            getIsItemSelected,
            canSubmitOnKeyDown,
            deselectItems,
            selectItems,
            onApplyButtonClick,
        ],
    );

    const handleSelectOnly = useCallback(
        (item: T) => () => {
            if (isSingleSelect) {
                return undefined;
            }
            selectOnly(item);
        },
        [isSingleSelect, selectOnly],
    );

    const getItemAdditionalActions = useCallback(
        (item: T) => {
            const questionMark = isItemQuestionMarkEnabled(item) ? ["questionMark"] : [];

            if (isSingleSelect) {
                return [...questionMark];
            }

            return ["only", ...questionMark];
        },
        [isItemQuestionMarkEnabled, isSingleSelect],
    );

    const { onKeyboardNavigation, focusedItem, focusedAction, setFocusedAction } =
        useListWithActionsKeyboardNavigation({
            items,
            getItemAdditionalActions,
            actionHandlers: {
                selectItem: handleSelectItemKeyboard,
                only: handleSelectOnly,
                questionMark: () => () => {},
            },
            focusedIndex,
            isSimple: true,
            isWrapping: false,
            pageSize: DEFAULT_VISIBLE_ITEMS_COUNT,
        });

    // Space on a focused native checkbox is left to the browser: it toggles the checkbox as a user
    // action and the resulting click reaches the item's click handler, which changes the selection.
    // Toggling it from here instead (preventing the default and setting `checked` programmatically)
    // changes the state silently for screen readers.
    const handleListKeyDown = useCallback(
        (e: KeyboardEvent) => {
            if (!isSingleSelect && isSpaceKey(e) && isNativeCheckbox(e.target)) {
                return;
            }

            onKeyboardNavigation(e);
        },
        [isSingleSelect, onKeyboardNavigation],
    );

    const scopedIdStoreValue = useScopedIdStoreValue(getItemKey);

    const focusedElementId =
        focusedItem && focusedAction
            ? scopedIdStoreValue.makeId({ item: focusedItem, specifier: focusedAction })
            : "";

    // Jumping far through the virtualized rows (Home, End, PageUp, PageDown) unmounts the row that
    // held the focus, and the browser drops the focus to the document body. React ignores the blur of
    // the removed element, so isFocusWithin is still true and lets the hook move the focus back
    // to the target row (or the grid, which redirects it to the active row).
    const { containerRef } = useFocusWithinContainer(focusedElementId, { isFocusWithin });

    const itemRenderer = useCallback(
        (item: T): ReactElement => {
            return renderItem({
                onSelect: () => {
                    selectItems([item]);
                    setFocusedIndex(items.indexOf(item));
                },
                onDeselect: () => {
                    deselectItems([item]);
                    setFocusedIndex(items.indexOf(item));
                },
                onSelectOnly: () => {
                    selectOnly(item);
                    setFocusedIndex(items.indexOf(item));
                },
                item,
                title: getItemTitle(item),
                isSelected: getIsItemSelected(item),
                // `focusedAction` persists across blur (so Tab-back-in resumes sensibly), so gate
                // it on `isFocusWithin` here to avoid reporting a stale focus to consumers.
                focusedAction: isFocusWithin && item === focusedItem ? focusedAction : undefined,
                listRef: containerRef as any,
                index: items.indexOf(item) + 1,
                itemsCount: items.length,
            });
        },
        [
            renderItem,
            getItemTitle,
            getIsItemSelected,
            focusedItem,
            focusedAction,
            isFocusWithin,
            containerRef,
            items,
            selectItems,
            deselectItems,
            selectOnly,
        ],
    );

    const handleSearchBarKeyDown = useCallback(
        (e: KeyboardEvent) => {
            if (isEscapeKey(e) && (searchString?.length ?? 0) > 0) {
                e.stopPropagation();
            }
        },
        [searchString],
    );

    const shouldLoadNextPage = useCallback((lastItemIndex: number, itemsCount: number) => {
        return lastItemIndex >= itemsCount - 1;
    }, []);

    // The focused item can be undefined; the list then finds nothing to scroll to.
    const listRef = useRef<IUiPagedVirtualListImperativeHandle<T | undefined>>(null);

    const handleFocus = useCallback<FocusEventHandler>(
        (e) => {
            const isNavigatingByKeyboard = document.querySelector(":focus-visible") !== null;

            // Focus is now inside the list (this handler fires for descendants too, as focus
            // bubbles). Drop the container out of the tab order so Shift+Tab can leave the list.
            setIsFocusWithin(true);

            if (e.target.id !== scopedIdStoreValue.containerId) {
                return;
            }

            const elementToFocus = document.getElementById(
                scopedIdStoreValue.makeId({ item: focusedItem as T, specifier: SELECT_ITEM_ACTION }),
            );

            if (isNavigatingByKeyboard) {
                listRef.current?.scrollToItem(focusedItem);
            }

            if (!elementToFocus) {
                return;
            }

            setFocusedAction(SELECT_ITEM_ACTION);
            elementToFocus.focus();
        },
        [scopedIdStoreValue, focusedItem, setFocusedAction],
    );
    const handleBlur = useCallback<FocusEventHandler>(
        // Select the default action when the focus leaves the list
        (e) => {
            if (containerRef.current?.contains(e.relatedTarget)) {
                return;
            }

            setIsFocusWithin(false);
            setFocusedAction(SELECT_ITEM_ACTION);
        },
        [containerRef, setFocusedAction],
    );

    const selectProps =
        representAs === "grid"
            ? {
                  role: "grid",
                  // Only a tab stop when focus is outside the list, so it can catch Tab and
                  // redirect to the active row (needed when that row is virtualized out of view).
                  // While focus is within, it steps aside so Tab/Shift+Tab can leave the list.
                  tabIndex: isFocusWithin ? -1 : 0,
                  "aria-rowcount": items.length,
                  "aria-multiselectable": !isSingleSelect,
                  "aria-label": formatMessage({ id: "attributesDropdown.filterValues" }),
              }
            : {};

    const listProps =
        representAs === "listbox"
            ? {
                  role: "listbox",
                  tabIndex: -1,
                  "aria-activedescendant":
                      focusedItem && focusedAction
                          ? scopedIdStoreValue.makeId({
                                item: focusedItem,
                                specifier: focusedAction,
                            })
                          : undefined,
                  "aria-multiselectable": !isSingleSelect,
                  "aria-label": formatMessage({ id: "attributesDropdown.filterValues" }),
              }
            : {};

    return (
        <ScopedIdStore value={scopedIdStoreValue}>
            <div className="gd-invertable-select">
                <div className="gd-invertable-select-search-bar" onKeyDown={handleSearchBarKeyDown}>
                    {renderSearchBar({ onSearch: onSearch ?? (() => {}), searchPlaceholder, searchString })}
                </div>
                {isLoading ? (
                    <div className="gd-invertable-select-loading">{renderLoading({ height })}</div>
                ) : error ? (
                    <div className="gd-invertable-select-error">{renderError({ height, error })}</div>
                ) : (
                    <>
                        {renderActions({
                            isVisible: items.length > 0,
                            checked: selectionState !== "none",
                            onToggle: onSelectAllCheckboxToggle,
                            onChange: onSelectAllCheckboxChange,
                            isFiltered: (searchString?.length ?? 0) > 0,
                            totalItemsCount: totalItemsCount ?? 0,
                            hideTotalItemsCount,
                            isPartialSelection: selectionState === "partial",
                        })}
                        {items.length > 0 && (
                            <Measure client>
                                {({ measureRef, contentRect }) => {
                                    const maxHeight = adaptiveHeight
                                        ? (contentRect?.client?.height ?? 0)
                                        : Math.min(items.length, DEFAULT_VISIBLE_ITEMS_COUNT) *
                                          (itemHeight ?? 0);

                                    return isLoading ? (
                                        <LoadingMask height={height} />
                                    ) : (
                                        <div className="gd-invertable-select-list" ref={measureRef}>
                                            <div
                                                onKeyDown={handleListKeyDown}
                                                onFocus={handleFocus}
                                                onBlur={handleBlur}
                                                className={cx("gd-async-list", className || "")}
                                                ref={containerRef as RefObject<HTMLDivElement>}
                                                id={scopedIdStoreValue.containerId}
                                                {...selectProps}
                                            >
                                                <UiPagedVirtualList<T>
                                                    items={items}
                                                    itemHeight={itemHeight ?? 0}
                                                    itemsGap={0}
                                                    itemPadding={0}
                                                    skeletonItemsCount={nextPageItemPlaceholdersCount ?? 0}
                                                    hasNextPage={(nextPageItemPlaceholdersCount ?? 0) > 0}
                                                    loadNextPage={onLoadNextPage}
                                                    isLoading={isLoadingNextPage}
                                                    maxHeight={maxHeight}
                                                    scrollToItem={firstSelectedItem}
                                                    scrollToItemKeyExtractor={getItemKey}
                                                    tabIndex={-1}
                                                    focusedItem={focusedItem}
                                                    focusedAction={focusedAction}
                                                    shouldLoadNextPage={shouldLoadNextPage}
                                                    ref={listRef}
                                                    representAs={representAs}
                                                    listboxProps={listProps}
                                                    getIsItemSelected={getIsItemSelected}
                                                >
                                                    {itemRenderer}
                                                </UiPagedVirtualList>
                                            </div>
                                        </div>
                                    );
                                }}
                            </Measure>
                        )}
                        {items.length === 0 && (
                            <div className="gd-invertable-select-no-data">{renderNoData?.({ height })}</div>
                        )}
                    </>
                )}
                {isSingleSelect ? null : (
                    <div
                        role="group"
                        className="gd-invertable-select-status-bar"
                        aria-label={formatMessage({ id: "attributesDropdown.selectedValues" })}
                    >
                        {renderStatusBar({
                            getItemTitle,
                            isInverted,
                            selectedItems,
                            selectedItemsLimit: selectedItemsLimit ?? 0,
                        })}
                    </div>
                )}
                <UiSearchResultsAnnouncement
                    totalResults={searchString && !isLoading ? (totalItemsCount ?? 0) : undefined}
                    resultValues={
                        (totalItemsCount ?? 0) <= DETAILED_ANNOUNCEMENT_THRESHOLD
                            ? items.map(getItemTitle)
                            : undefined
                    }
                />
            </div>
        </ScopedIdStore>
    );
}

function isNativeCheckbox(target: EventTarget): boolean {
    return target instanceof HTMLInputElement && target.type === "checkbox";
}

function defaultError({ error }: IInvertableSelectRenderErrorProps): ReactElement {
    return <ErrorComponent message={error?.message} />;
}

function defaultLoading({ height }: IInvertableSelectRenderLoadingProps): ReactElement {
    return <LoadingMask height={height} />;
}

function defaultSearchBar({
    onSearch,
    searchPlaceholder,
    searchString,
}: IInvertableSelectRenderSearchBarProps): ReactElement {
    return (
        <InvertableSelectSearchBar
            searchPlaceholder={searchPlaceholder}
            onSearch={onSearch}
            searchString={searchString}
            isSmall
        />
    );
}

function defaultNoData(): ReactElement {
    return <InvertableSelectNoResultsMatch />;
}

function defaultItem<T>(props: IInvertableSelectVirtualisedRenderItemProps<T>): ReactElement {
    return (
        <InvertableSelectItem
            title={props.title}
            isSelected={props.isSelected}
            onClick={props.isSelected ? props.onDeselect : props.onSelect}
            onOnly={props.onSelectOnly}
            listRef={props.listRef}
        />
    );
}

function defaultStatusBar<T>({
    isInverted,
    selectedItems,
    getItemTitle,
    selectedItemsLimit,
}: IInvertableSelectRenderStatusBarProps<T>): ReactElement {
    return (
        <InvertableSelectStatusBar
            isInverted={isInverted}
            selectedItems={selectedItems}
            getItemTitle={getItemTitle}
            selectedItemsLimit={selectedItemsLimit ?? 0}
        />
    );
}

function defaultActions({
    checked,
    onToggle,
    onChange,
    isFiltered,
    totalItemsCount,
    isPartialSelection,
    isVisible,
    hideTotalItemsCount = false,
}: IInvertableSelectVirtualisedRenderActionsProps): ReactElement {
    return (
        <InvertableSelectAllCheckbox
            isVisible={isVisible}
            checked={checked}
            onChange={onChange}
            onToggle={onToggle}
            isFiltered={isFiltered}
            totalItemsCount={totalItemsCount}
            isPartialSelection={isPartialSelection}
            hideTotalItemsCount={hideTotalItemsCount}
        />
    );
}
