// (C) 2021-2026 GoodData Corporation

import { type KeyboardEvent, type MouseEvent, type ReactNode } from "react";

import { type HelpMenuDropdownAlignPoints } from "../typings/positioning.js";

/**
 * @internal
 */
export interface IHeaderMenuItem {
    key: string; // used both as React key as well as localization message ID
    label?: string; // pre-translated display text; when present, takes precedence over key-based intl lookup
    value?: string; // shown next to the label, e.g. the current setting
    href?: string;
    isActive?: boolean;
    className?: string;
    target?: string;
    iconName?: string;
    icon?: ReactNode;
    onClick?: (obj: any) => void;
    isActiveByStartWith?: boolean; // if true, item is active when pathname starts with href
}

/**
 * @internal
 */
export interface IAppHeaderProps {
    className?: string;

    onLogoClick?: (e: MouseEvent<HTMLAnchorElement>) => void;
    onMenuItemClick?: (menuItem: IHeaderMenuItem, e?: MouseEvent) => void;

    menuItemsGroups?: IHeaderMenuItem[][];
    accountMenuItems?: IHeaderMenuItem[];
    helpMenuItems?: IHeaderMenuItem[];

    badges?: ReactNode;

    logoUrl?: string;
    logoHref?: string;
    logoTitle?: string;

    organizationName?: string;

    isAccessibilityCompliant?: boolean;

    documentationUrl?: string;

    workspacePicker: ReactNode;

    headerColor?: string;
    headerTextColor?: string;
    activeColor?: string;

    userName: string;

    expiredDate?: string;
    disableHelpDropdown?: boolean;
    onHelpClick?: (isOpen: boolean) => void;
    helpMenuDropdownAlignPoints?: HelpMenuDropdownAlignPoints;
    showStaticHelpMenu?: boolean;

    helpRedirectUrl?: string;

    showUpsellButton?: boolean;
    onUpsellButtonClick?: (e: MouseEvent) => void;

    search?: ReactNode;
    notificationsPanel?: (props: { isMobile: boolean; closeNotificationsOverlay: () => void }) => ReactNode;
    showChatItem?: boolean;
    /**
     * Whether the assistant panel opened by the chat button is currently open. Keeps the button's
     * aria-expanded and aria-controls in sync with the panel.
     */
    isChatOpen?: boolean;
    /**
     * How the assistant opens: as a modal dialog (default) or as a side panel. Decides whether the chat
     * button announces a dialog (aria-haspopup) or acts as a plain disclosure button.
     */
    chatOpensAs?: "dialog" | "panel";
    onChatItemClick?: (e: MouseEvent) => void;
}

/**
 * @internal
 */
export interface IAppHeaderState {
    childrenWidth: number;
    guid: string;
    isOverlayMenuOpen: boolean;
    responsiveMode: boolean;
    isHelpMenuOpen: boolean;
    isSearchMenuOpen: boolean;
    isNotificationsMenuOpen: boolean;
}

/**
 * @internal
 */
export interface IHeaderAccountProps {
    className?: string;
    items?: IHeaderMenuItem[];
    onMenuItemClick: (menuItem: IHeaderMenuItem, e?: MouseEvent | KeyboardEvent) => void;
    userName?: string;
}

/**
 * @internal
 */
export interface IHeaderAccountState {
    isOpen: boolean;
}

/**
 * @internal
 */
export interface IHeaderMenuProps {
    className?: string;
    onMenuItemClick?: (menuItem: IHeaderMenuItem, e?: MouseEvent) => void;
    sections?: IHeaderMenuItem[][];
}

/**
 * @internal
 */
export interface IHeaderUpsellButtonProps {
    onUpsellButtonClick?: (e: MouseEvent) => void;
}

/**
 * @internal
 */
export type TUTMContent =
    | "main_menu_help_documentation"
    | "main_menu_help_university"
    | "main_menu_help_community"
    | "main_menu_help_support"
    | "main_menu_help_ticket"
    | "main_menu_help_slack";
