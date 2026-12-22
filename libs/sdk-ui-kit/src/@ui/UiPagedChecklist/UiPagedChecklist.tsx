// (C) 2026 GoodData Corporation

import { type Ref, useCallback, useImperativeHandle, useRef } from "react";

import { forwardRefWithGenerics } from "@gooddata/sdk-ui";

import { type IconType } from "../@types/icon.js";
import { bem } from "../@utils/bem.js";
import { UiButton } from "../UiButton/UiButton.js";
import { UiButtonSegmentedControl } from "../UiButtonSegmentedControl/UiButtonSegmentedControl.js";
import { UiCheckbox } from "../UiCheckbox/UiCheckbox.js";
import {
    type IUiPagedVirtualListImperativeHandle,
    type IUiPagedVirtualListSkeletonItemProps,
    UiPagedVirtualList,
} from "../UiPagedVirtualList/UiPagedVirtualList.js";
import { UiSkeleton } from "../UiSkeleton/UiSkeleton.js";

const { b, e } = bem("gd-ui-kit-paged-checklist");

const ITEM_HEIGHT = 33;
// Skeleton rows while the first page of a tab loads; roughly fills the list.
const INITIAL_SKELETON_COUNT = 6;
const DEFAULT_NEXT_PAGE_COUNT = 3;

/**
 * Skeleton rows: a batch before the first page, none once paging is done, and otherwise the
 * expected rows of the next page, at least one. The virtual list asks for the next page only
 * when its last rendered row comes into view, so a page whose items were all hidden would
 * stop the paging without that one row.
 */
export function getUiPagedChecklistSkeletonCount(
    fetchedCount: number,
    isLoading: boolean,
    hasNextPage: boolean,
    nextPageCount: number,
): number {
    if (fetchedCount === 0) {
        return isLoading ? INITIAL_SKELETON_COUNT : 0;
    }
    return hasNextPage ? Math.max(1, nextPageCount) : 0;
}

/**
 * A segment button of {@link UiPagedChecklist}.
 *
 * @internal
 */
export interface IUiPagedChecklistTab<TTabId extends string = string> {
    id: TTabId;
    /** Label of the segment button, and the accessible name of its list. */
    label: string;
    icon: IconType;
    dataId?: string;
    dataTestId?: string;
}

/**
 * The paged list of the active tab of {@link UiPagedChecklist}.
 *
 * @internal
 */
export interface IUiPagedChecklistList<T> {
    /** Items to show, in order. Leave out the hidden ones. */
    items: T[];
    /** Items loaded so far, hidden ones included. Tells "no match" from "all hidden". */
    fetchedCount: number;
    /** True while a page loads. */
    isLoading: boolean;
    isError?: boolean;
    hasNextPage: boolean;
    loadNextPage: () => void;
    /** Skeleton rows shown at the end of the list while a next page exists. Defaults to 3. */
    nextPageCount?: number;
    /** Shown when nothing matches. */
    noMatchMessage: string;
    /** Shown when everything that matches is hidden. */
    allHiddenMessage: string;
    getItemLabel: (item: T) => string;
    /** Secondary text shown after the label, such as an email. */
    getItemDescription?: (item: T) => string | undefined;
    isItemChecked: (item: T) => boolean;
    onItemToggle: (item: T) => void;
}

/**
 * A button of the {@link UiPagedChecklist} footer.
 *
 * @internal
 */
export interface IUiPagedChecklistButton {
    label: string;
    onClick: () => void;
    dataId?: string;
    dataTestId?: string;
}

/**
 * @internal
 */
export interface IUiPagedChecklistProps<T, TTabId extends string = string> {
    tabs: ReadonlyArray<IUiPagedChecklistTab<TTabId>>;
    activeTabId: TTabId;
    onTabChange: (tabId: TTabId) => void;
    /** The list of the active tab. */
    list: IUiPagedChecklistList<T>;
    /** Maximum height of the list. The list is shorter when it holds fewer rows. */
    listMaxHeight: number;
    stateHeight?: number;
    /** Shown when the first page of the active tab fails to load. */
    errorMessage?: string;
    /** Also called on Escape in the list. */
    cancelButton: IUiPagedChecklistButton;
    /** Disabled while nothing is checked. */
    addButton: IUiPagedChecklistButton;
    isAddDisabled: boolean;
}

/**
 * Moves focus into a {@link UiPagedChecklist}, for example from a search field outside it.
 *
 * @internal
 */
export interface IUiPagedChecklistHandle {
    /** Moves focus to the list. Does nothing while the list shows a loading or empty state. */
    focusList: () => void;
    /** Moves focus to the first segment button. */
    focusFirstControl: () => void;
}

function SkeletonItem({ itemHeight }: IUiPagedVirtualListSkeletonItemProps) {
    return <UiSkeleton itemPadding={10} itemHeight={Math.round(itemHeight * 0.6)} />;
}

function UiPagedChecklistNotWrapped<T extends { id: string }, TTabId extends string = string>(
    {
        tabs,
        activeTabId,
        onTabChange,
        list,
        listMaxHeight,
        stateHeight,
        errorMessage,
        cancelButton,
        addButton,
        isAddDisabled,
    }: IUiPagedChecklistProps<T, TTabId>,
    ref: Ref<IUiPagedChecklistHandle>,
) {
    const { onItemToggle } = list;
    const listRef = useRef<IUiPagedVirtualListImperativeHandle<T>>(null);
    const firstTabRef = useRef<HTMLButtonElement>(null);

    useImperativeHandle(ref, () => ({
        focusList: () => listRef.current?.focus(),
        focusFirstControl: () => firstTabRef.current?.focus(),
    }));
    const listLabel = tabs.find((t) => t.id === activeTabId)?.label;

    // The list reports the active item on Space and Enter; it is undefined when none is active.
    const toggleActive = useCallback(
        (item: T | undefined) => {
            if (item) {
                onItemToggle(item);
            }
        },
        [onItemToggle],
    );

    const stateClassName = e("state", { fixedHeight: stateHeight !== undefined });

    const renderList = () => {
        if (list.isError && list.items.length === 0 && errorMessage) {
            return (
                <div className={stateClassName} style={{ height: stateHeight }} role="alert">
                    {errorMessage}
                </div>
            );
        }
        // Empty states only once paging is done: a page whose items are all hidden must keep
        // the list mounted, so its last skeleton row can load the next page.
        if (!list.isLoading && !list.hasNextPage && list.items.length === 0) {
            return (
                <div className={stateClassName} style={{ height: stateHeight }} role="status">
                    {list.fetchedCount === 0 ? list.noMatchMessage : list.allHiddenMessage}
                </div>
            );
        }
        return (
            <UiPagedVirtualList<T>
                ref={listRef}
                key={activeTabId}
                maxHeight={listMaxHeight}
                items={list.items}
                itemHeight={ITEM_HEIGHT}
                itemsGap={0}
                itemPadding={0}
                isLoading={list.isLoading}
                hasNextPage={list.hasNextPage}
                loadNextPage={list.loadNextPage}
                skeletonItemsCount={getUiPagedChecklistSkeletonCount(
                    list.fetchedCount,
                    list.isLoading,
                    list.hasNextPage,
                    list.nextPageCount ?? DEFAULT_NEXT_PAGE_COUNT,
                )}
                SkeletonItem={SkeletonItem}
                // The list is one tab stop (listbox): arrows move the active option and
                // Space or Enter toggles it. Rows are not tab stops of their own, because
                // virtualized rows unmount on scroll and would drop focus.
                representAs="listbox"
                getIsItemSelected={list.isItemChecked}
                onKeyDownSelect={toggleActive}
                closeDropdown={cancelButton.onClick}
                listboxProps={{ "aria-label": listLabel, "aria-multiselectable": true }}
            >
                {(item) => {
                    const label = list.getItemLabel(item);
                    const description = list.getItemDescription?.(item);
                    return (
                        <div className={e("item")} onClick={() => onItemToggle(item)}>
                            {/* aria-selected on the option announces the state; the checkbox
                                only shows it and is not a tab stop. */}
                            <UiCheckbox checked={list.isItemChecked(item)} tabIndex={-1} />
                            <span className={e("item-text")}>
                                <span className={e("item-label")} title={label}>
                                    {label}
                                </span>
                                {description ? (
                                    <span className={e("item-description")} title={description}>
                                        {description}
                                    </span>
                                ) : null}
                            </span>
                        </div>
                    );
                }}
            </UiPagedVirtualList>
        );
    };

    return (
        <div className={b()}>
            <div className={e("tabs")}>
                <UiButtonSegmentedControl layout="fill">
                    {tabs.map((tab, index) => (
                        <UiButton
                            ref={index === 0 ? firstTabRef : undefined}
                            key={tab.id}
                            label={tab.label}
                            iconBefore={tab.icon}
                            size="small"
                            variant="secondary"
                            isSelected={tab.id === activeTabId}
                            onClick={() => onTabChange(tab.id)}
                            accessibilityConfig={{ ariaPressed: tab.id === activeTabId }}
                            dataId={tab.dataId}
                            dataTestId={tab.dataTestId}
                        />
                    ))}
                </UiButtonSegmentedControl>
            </div>
            <div className={e("list")}>{renderList()}</div>
            <div className={e("footer")}>
                <UiButton
                    label={cancelButton.label}
                    variant="secondary"
                    size="small"
                    onClick={cancelButton.onClick}
                    dataId={cancelButton.dataId}
                    dataTestId={cancelButton.dataTestId}
                />
                <UiButton
                    label={addButton.label}
                    variant="primary"
                    size="small"
                    isDisabled={isAddDisabled}
                    onClick={addButton.onClick}
                    dataId={addButton.dataId}
                    dataTestId={addButton.dataTestId}
                />
            </div>
        </div>
    );
}

/**
 * Body of a picker that pages several kinds of items: segment buttons, one paged list with
 * checkboxes per segment, and Cancel and Add. The consumer owns the pages, the search, and
 * what is checked.
 *
 * @internal
 */
export const UiPagedChecklist = forwardRefWithGenerics(UiPagedChecklistNotWrapped);
