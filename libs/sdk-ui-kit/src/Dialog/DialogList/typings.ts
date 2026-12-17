// (C) 2022-2026 GoodData Corporation

import { type FunctionComponent, type ReactElement } from "react";

/**
 * @internal
 */
export interface IDialogListItemBase {
    id: string;
    title: string;
}

/**
 * @internal
 */
export interface IDialogListItem extends IDialogListItemBase {
    subtitle?: string;
    icon?: ReactElement;
    isDisabled?: boolean;
    isClickable?: boolean;
    isDeletable?: boolean;
    deleteTooltipText?: string;
    action?: ReactElement;
    badgeAfter?: ReactElement;
}

/**
 * Makes the rows of a {@link DialogList} usable from the keyboard.
 *
 * @internal
 */
export interface IDialogListKeyboardNavigation<T extends IDialogListItem = IDialogListItem> {
    /**
     * Returns the DOM id of the row's button, so that the caller can return the focus to the row.
     */
    getItemElementId: (item: T) => string;
    /**
     * Returns the accessible name of the row's delete button, such as "Delete Finance exports".
     */
    getDeleteButtonLabel: (item: T) => string;
}

/**
 * @internal
 */
export interface IDialogListItemComponentProps<T extends IDialogListItem = IDialogListItem> {
    item: T;
    className?: string;
    onClick?: (item: T) => void;
    onDelete?: (item: T) => void;
    /**
     * See {@link IDialogListProps.keyboardNavigation}.
     */
    keyboardNavigation?: IDialogListKeyboardNavigation<T>;
}

/**
 * @internal
 */
export type DialogListItemComponent<T extends IDialogListItem = IDialogListItem> = FunctionComponent<
    IDialogListItemComponentProps<T>
>;

/**
 * @internal
 */
export interface IDialogListProps<T extends IDialogListItem = IDialogListItem> {
    items: Array<T>;
    isLoading?: boolean;
    className?: string;
    emptyMessageElement?: ReactElement;
    itemComponent?: DialogListItemComponent<T>;
    itemClassName?: string;
    onItemClick?: (item: T) => void;
    onItemDelete?: (item: T) => void;
    /**
     * When set, Tab reaches each row and then its delete icon, and Enter or Space opens or deletes.
     * The list always has the list role with the default item component. With a custom
     * `itemComponent`, the list role is set only when this is set, and the item component then
     * gives its root the listitem role. Without it, the rows work with the mouse only.
     */
    keyboardNavigation?: IDialogListKeyboardNavigation<T>;
}
