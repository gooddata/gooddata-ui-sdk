// (C) 2025-2026 GoodData Corporation

import { type ReactNode, type Ref } from "react";

import { type ObjRef, type SortDirection } from "@gooddata/sdk-model";

import { type IAccessibilityConfigBase } from "../../typings/accessibility.js";
import { type IconType } from "../@types/icon.js";
import { type ThemeColor } from "../@types/themeColors.js";
import { type IUiButtonProps } from "../UiButton/UiButton.js";

/**
 * Variant for UiAsyncTable component.
 * - "regular": Standard table size for full pages
 * - "small": Compact table size for embedding in modals/dialogs
 *
 * @internal
 */
export type UiAsyncTableVariant = "regular" | "small";

/**
 * @internal
 */
export interface IUiAsyncTableAccessibilityConfig<T> {
    getCheckboxItemAriaLabel?: (item: T) => string;
    checkboxAllAriaLabel?: string;
    searchAriaLabel?: string;
    gridAriaLabel?: string;
    /**
     * Set when a row click does not open a detail (for example it only selects the row),
     * so rows are not described as "Press Enter to open details".
     */
    hideRowOpenHint?: boolean;
}

/**
 * @internal
 */
export interface IUiAsyncTableColumnAccessibilityConfig {
    ariaLabel?: string;
}

/**
 * @internal
 */
export interface IUiAsyncTableProps<T extends { id: string } | { ref: ObjRef }> {
    items: T[];
    totalItemsCount?: number;
    columns: Array<IUiAsyncTableColumn<T>>;
    onItemClick?: (item: T) => void;
    /**
     * Whether the row reacts to `onItemClick` by mouse or keyboard. Default: every row does.
     * A non-clickable row has no pointer cursor; its menu and checkbox still work.
     */
    isItemClickable?: (item: T) => boolean;
    /**
     * Tooltip shown over the whole row on hover, and while the row is active during keyboard navigation
     * (Escape dismisses it), e.g. to explain why it can't be opened.
     * Default: no tooltip. Not applied to rows drawn by a custom `renderItem`.
     */
    getItemTooltip?: (item: T) => string | undefined;
    scrollToIndex?: number;

    //default: add up all column widths
    width?: number;
    maxHeight?: number;
    // variant
    variant?: UiAsyncTableVariant;
    // mobile design
    isMobileView?: boolean;

    //loading
    skeletonItemsCount?: number;
    isLoading?: boolean;

    //async pagination
    hasNextPage?: boolean;
    loadNextPage?: () => void;

    //filters
    filters?: Array<IUiAsyncTableFilter>;
    isFiltersTooLarge?: boolean;

    //sorting
    sortBy?: keyof T;
    sortDirection?: SortDirection;
    onSort?: (key: keyof T) => void;

    //search
    allowSearch?: boolean;
    searchPlaceholder?: string;
    onSearch?: (search: string) => void;
    /**
     * Whether a search or filter that the table does not own limits the rows, for example a search field in the page header.
     * When set, the table keeps a polite status region mounted and announces the result count or "No results match." after the rows change.
     */
    isFilteredOrSearched?: boolean;

    //toolbar custom element
    renderToolbarCustomElement?: () => ReactNode;

    //bulk actions
    bulkActions?: Array<IUiAsyncTableBulkAction>;
    selectedItemIds?: Array<string>;
    setSelectedItemIds?: (items: Array<string>) => void;

    //headless variant, ignores columns prop
    renderItem?: (item: T) => ReactNode;
    renderHeader?: () => ReactNode;
    renderEmptyState?: () => ReactNode;

    //when true, the column header row is not rendered (e.g. a single-column list styling)
    hideHeader?: boolean;

    //locale
    locale?: string;

    //accessibility
    accessibilityConfig?: IUiAsyncTableAccessibilityConfig<T>;
    /**
     * Id of an item (as its `id`, or its `ref` as a string) whose row becomes active when the grid takes focus,
     * e.g. the item a user returns to. The grid takes focus once per value, after the items load, and only
     * when focus is on no other control. When no item has the id, the grid takes focus with its default row.
     */
    focusItemId?: string;
}

/**
 * @internal
 */
export type UiAsyncTableMenuRenderer<T> = (item: T, closeDropdown: () => void) => ReactNode;

/**
 * @internal
 */
export interface IUiAsyncTableColumn<T> {
    key?: keyof T;
    label?: string;
    width?: number;
    //if renderMenu is provided, but returns falsy value, the menu will be disabled
    renderMenu?: UiAsyncTableMenuRenderer<T>;
    renderButton?: (item: T) => ReactNode;
    renderRoleIcon?: (item: T) => ReactNode;
    renderPrefixIcon?: (item: T) => ReactNode;
    renderSuffixIcon?: (item: T) => ReactNode;
    renderBadge?: (item: T) => ReactNode;
    getMultiLineTextContent?: (item: T) => Array<string>;
    getTextContent?: (item: T) => string | ReactNode;
    getTextTitle?: (item: T) => string;
    getTextHref?: (item: T) => string | undefined;
    /**
     * Target of the link from `getTextHref`. Return `_blank` for a link that leaves the application,
     * which then also gets `rel="noopener noreferrer"`. Without it the link opens in the current tab.
     */
    getTextHrefTarget?: (item: T) => "_blank" | undefined;
    //only affects getTextContent
    textColor?: ThemeColor;
    bold?: boolean;
    /**
     * Whether the item is shown locked, with a lock icon before its text; for multi-line content, before its first line.
     */
    isLocked?: (item: T) => boolean;
    sortable?: boolean;
    /**
     * Text of a tooltip on the column header. It opens on hover and when keyboard navigation reaches the header.
     */
    headerTooltip?: string;
    align?: "left" | "center" | "right";
    getAccessibilityConfig?: (item: T) => IUiAsyncTableColumnAccessibilityConfig;
}

/**
 * @internal
 */
export interface IUiAsyncTableColumnDefinitionResponsive<T> extends IUiAsyncTableColumn<T> {
    minWidth?: number;
}

/**
 * @internal
 */
export interface IUiAsyncTableFilter {
    label: string;
    options: Array<IUiAsyncTableFilterOption>;
    onItemsSelect: (options: Array<IUiAsyncTableFilterOption>) => void;
    selected?: Array<IUiAsyncTableFilterOption>;
    isMultiSelect?: boolean;
    /**
     * Adds an "All" option on top of a single-select filter. Picking it selects nothing, and the filter then
     * reads "All". A multi-select filter always has its own "All" option.
     */
    hasAllOption?: boolean;
    /**
     * Shows the filter as a button with these props instead of a chip. The button is small and secondary,
     * with an arrow after its label, unless the props say otherwise.
     */
    buttonProps?: UiAsyncTableFilterButtonProps;
}

/**
 * Props of the button that shows a filter. The filter sets the button's label, click and open state itself,
 * and the parts of its accessibility config that describe the list it opens.
 *
 * @internal
 */
export type UiAsyncTableFilterButtonProps = Pick<
    IUiButtonProps,
    | "id"
    | "size"
    | "variant"
    | "iconBefore"
    | "iconBeforeSize"
    | "iconAfter"
    | "iconAfterSize"
    | "disableIconAnimation"
    | "badgeAfter"
    | "isDisabled"
    | "isPending"
    | "tooltip"
    | "maxWidth"
    | "dataId"
    | "dataTestId"
    | "tabIndex"
    | "autoFocus"
    | "accessibilityConfig"
>;

/**
 * @internal
 */
export interface IUiAsyncTableFilterOption {
    value: string;
    label?: string;
    secondaryLabel?: string;
}

/**
 * @internal
 */
export interface IUiAsyncTableBulkAction {
    label: string;
    onClick: () => void;
    accessibilityConfig?: IAccessibilityConfigBase;
}

/**
 * @internal
 */
export interface IUiAsyncTableTitleProps {
    title: string;
    renderIcon?: () => ReactNode;
    onSearch?: (search: string) => void;
    actions: Array<IUiAsyncTableTitleAction>;
    scrollToStart: () => void;
    /**
     * Moves the search and the actions onto further rows when the title's row is too narrow for them.
     */
    isWrapping?: boolean;
}

/**
 * @internal
 */
export interface IUiAsyncTableTitleAction {
    renderAction: () => ReactNode;
}

//subcomponent props

export interface IUiAsyncTableHeaderProps<T> {
    columns: Array<IUiAsyncTableColumn<T>>;
    handleColumnClick: (key?: keyof T) => void;
    sortBy?: keyof T;
    sortDirection?: SortDirection;
    hasCheckbox?: boolean;
    width?: number;
    small?: boolean;
    largeRow?: boolean;
}

/**
 * @internal
 */
export interface IUiAsyncTableFilterProps extends IUiAsyncTableFilter {
    isFiltersTooLarge?: boolean;
    variant?: UiAsyncTableVariant;
    isMobileView?: boolean;
    width?: number;
    /**
     * When provided, the chip shows a delete button. Clicking it calls this callback
     * (typically used to reset the filter to "All" state).
     */
    onChipReset?: () => void;
}

export interface IUiAsyncTableRowProps<T extends { id: string } | { ref: ObjRef }> {
    tableId: string;
    item: T;
    itemIndex: number;
    columns: Array<IUiAsyncTableColumn<T>>;
    onSelect?: (item: T) => void;
    onClick?: (item: T) => void;
    hasCheckbox?: boolean;
    isLarge?: boolean;
    isSelected?: boolean;
    isFocused?: boolean;
    focusedColumnIndex?: number;
    focusedElementRef?: Ref<HTMLElement>;
    accessibilityConfig?: IUiAsyncTableAccessibilityConfig<T>;
    tooltip?: string;
    /** Opens the tooltip for keyboard navigation; hover opens it on its own. */
    isTooltipOpen?: boolean;
}

export type UiAsyncTableCheckboxProps = {
    onChange?: () => void;
    checked?: boolean;
    indeterminate?: boolean;
    disabled?: boolean;
    ariaLabel?: string;
    header?: boolean;
    isCellFocused?: boolean;
    cellRef?: Ref<HTMLElement>;
    cellId?: string;
};

export interface IUiAsyncTableToolbarProps<T extends { id: string } | { ref: ObjRef }> {
    filters?: Array<IUiAsyncTableFilter>;
    allowSearch?: boolean;
    isFiltersTooLarge?: boolean;
    bulkActions?: Array<IUiAsyncTableBulkAction>;
    selectedItemIds?: Array<string>;
    setSelectedItemIds: (items: Array<string>) => void;
    totalItemsCount: number;
    items: Array<T>;
    variant?: UiAsyncTableVariant;
    isMobileView?: boolean;
    width?: number;
    searchValue: string;
    setSearchValue: (value: string) => void;
    searchPlaceholder?: string;
    onSearch?: (search: string) => void;
    renderToolbarCustomElement?: () => ReactNode;
    accessibilityConfig?: IUiAsyncTableAccessibilityConfig<T>;
}

export type UiAsyncTableDropdownItemProps = {
    id?: string;
    label: string;
    secondaryLabel?: string;
    onClick: () => void;
    onMouseMove?: () => void;
    ariaPosInSet?: number;
    ariaSetSize?: number;
    isSelected?: boolean;
    isMultiSelect?: boolean;
    isUnderlined?: boolean;
    /** `none` when the list renders the option role around the item. Defaults to `menuitem`. */
    role?: "menuitem" | "none";
    accessibilityConfig?: IAccessibilityConfigBase;
};

export interface IUiAsyncTableBulkActionsProps {
    bulkActions: Array<IUiAsyncTableBulkAction>;
}

export interface IUiAsyncTableIconRendererProps<T> {
    renderIcon?: (item: T) => ReactNode;
    className: string;
    item: T;
}

export interface IUiAsyncTableBodyProps<T extends { id: string } | { ref: ObjRef }> {
    tableId: string;
    hasDefaultRows: boolean;
    items: T[];
    maxHeight: number;
    itemHeight: number;
    skeletonItemsCount: number;
    hasNextPage?: boolean;
    isLoading?: boolean;
    focusItemId?: string;
    onItemClick?: (item: T) => void;
    loadNextPage?: () => void;
    columns: Array<IUiAsyncTableColumn<T>>;
    bulkActions?: Array<IUiAsyncTableBulkAction>;
    scrollToIndex?: number;
    isLargeRow?: boolean;
    shouldLoadNextPage?: (lastItemIndex: number, itemsCount: number) => boolean;
    getItemTooltip?: (item: T) => string | undefined;
    renderItem: (
        item: T,
        itemIndex: number,
        focusedItemRef: Ref<HTMLElement>,
        isFocused: boolean,
        focusedColumnIndex: number | undefined,
        isTooltipOpen: boolean,
    ) => ReactNode;
}

/**
 * @internal
 */
export interface IUiAsyncTableEmptyStateProps {
    title?: string;
    description?: string;
    icon?: IconType;
}
