// (C) 2023-2026 GoodData Corporation

import { type KeyboardEvent, type RefObject, useCallback, useEffect, useMemo, useRef } from "react";

import { defineMessages, useIntl } from "react-intl";

import {
    DefaultUiMenuInteractiveItem,
    type IAlignPoint,
    type IUiMenuInteractiveItem,
    type IUiMenuInteractiveItemProps,
    type IUiMenuItem,
    IconQuestionMark,
    Overlay,
    UiAutofocus,
    UiMenu,
} from "@gooddata/sdk-ui-kit";
import { useTheme } from "@gooddata/sdk-ui-theme-provider";

import { useCloseOnEscape } from "../hooks/useCloseOnEscape.js";
import {
    type DataSourcePermission,
    type DataSourcePermissionSubject,
    type IDataSourcePermissionsItem,
} from "../types.js";

import { dataSourcePermissionMessages } from "./locales.js";

const userGroupTooltipMessages = defineMessages({
    USE: { id: "userManagement.dataSources.permissionGroup.use.tooltip" },
    MANAGE: { id: "userManagement.dataSources.permissionGroup.manage.tooltip" },
});

const userTooltipMessages = defineMessages({
    USE: { id: "userManagement.dataSources.permissionUser.use.tooltip" },
    MANAGE: { id: "userManagement.dataSources.permissionUser.manage.tooltip" },
});

interface IGranularPermissionsDropdownBodyProps {
    alignTo: string;
    subjectType: DataSourcePermissionSubject;
    selectedPermission: DataSourcePermission;
    items: IDataSourcePermissionsItem[];
    isShowDropdown: boolean;
    toggleDropdown: () => void;
    buttonRef: RefObject<HTMLButtonElement | null>;
    menuId: string;
    menuAriaLabel: string;
    onSelect: (permission: DataSourcePermission) => void;
    onDelete: () => void;
}

type PermissionMenuItemData = { interactive: DataSourcePermission | "REMOVE" };

const REMOVE_ITEM_ID = "REMOVE";

const overlayAlignPoints: IAlignPoint[] = [{ align: "br tr" }];

const OVERLAY_CLASS_NAME = "s-user-management-permissions-overlay";

const INTERACTIVE_ELEMENT_SELECTOR = "button, a, input, select, textarea, [role='button'], [tabindex]";

function PermissionMenuItem(props: IUiMenuInteractiveItemProps<PermissionMenuItemData>) {
    const className =
        props.item.data === REMOVE_ITEM_ID
            ? "s-user-management-permission-remove"
            : "s-user-management-permission-item";
    return (
        <div className={className}>
            <DefaultUiMenuInteractiveItem<PermissionMenuItemData> {...props} />
        </div>
    );
}

export function PermissionsDropdownList({
    items,
    subjectType,
    alignTo,
    isShowDropdown,
    selectedPermission,
    toggleDropdown,
    buttonRef,
    menuId,
    menuAriaLabel,
    onSelect,
    onDelete,
}: IGranularPermissionsDropdownBodyProps) {
    const intl = useIntl();
    const theme = useTheme();
    const tooltipSource = subjectType === "user" ? userTooltipMessages : userGroupTooltipMessages;

    const menuItems = useMemo((): IUiMenuItem<PermissionMenuItemData>[] => {
        const helpIcon = <IconQuestionMark color={theme?.palette?.complementary?.c7 ?? "#B0BECA"} />;
        return [
            ...items.map((item): IUiMenuInteractiveItem<PermissionMenuItemData> => ({
                type: "interactive",
                id: item.id,
                stringTitle: intl.formatMessage(dataSourcePermissionMessages[item.id]),
                isDisabled: !item.enabled,
                isSelected: item.id === selectedPermission,
                selectionRole: "radio",
                tooltip: intl.formatMessage(tooltipSource[item.id]),
                iconRight: helpIcon,
                data: item.id,
            })),
            { type: "separator" },
            {
                type: "interactive",
                id: REMOVE_ITEM_ID,
                stringTitle: intl.formatMessage(dataSourcePermissionMessages.remove),
                isDestructive: true,
                data: REMOVE_ITEM_ID,
            },
        ];
    }, [intl, items, selectedPermission, theme, tooltipSource]);

    const closeAndFocusButton = useCallback(() => {
        toggleDropdown();
        buttonRef.current?.focus();
    }, [toggleDropdown, buttonRef]);

    const outsidePressTarget = useRef<Element | null>(null);
    useEffect(() => {
        if (!isShowDropdown) {
            return undefined;
        }
        const recordPressTarget = (event: MouseEvent) => {
            const target = event.target instanceof Element ? event.target : null;
            outsidePressTarget.current = target?.closest(`.${OVERLAY_CLASS_NAME}`) ? null : target;
        };
        document.addEventListener("mousedown", recordPressTarget, true);
        return () => document.removeEventListener("mousedown", recordPressTarget, true);
    }, [isShowDropdown]);

    // The overlay closes on an outside click, a mouse drag or a scroll of an ancestor of the button.
    // The focused menu goes away with it. Move focus back to the button only when the user did not
    // press or focus another control. Safari does not focus a button on a click.
    const closeFromOverlay = useCallback(() => {
        const isControlPressed = !!outsidePressTarget.current?.closest(INTERACTIVE_ELEMENT_SELECTOR);
        outsidePressTarget.current = null;
        toggleDropdown();
        if (isControlPressed) {
            return;
        }
        window.setTimeout(() => {
            const focused = document.activeElement;
            if (!focused || focused === document.body) {
                buttonRef.current?.focus();
            }
        }, 0);
    }, [toggleDropdown, buttonRef]);

    const handleSelect = useCallback(
        (item: IUiMenuInteractiveItem<PermissionMenuItemData>) => {
            if (item.data === REMOVE_ITEM_ID) {
                closeAndFocusButton();
                onDelete();
                return;
            }
            onSelect(item.data);
            closeAndFocusButton();
        },
        [onDelete, onSelect, closeAndFocusButton],
    );

    const handleUnhandledKeyDown = useCallback(
        (event: KeyboardEvent) => {
            if (event.key === "Tab") {
                closeAndFocusButton();
            }
        },
        [closeAndFocusButton],
    );

    useCloseOnEscape(isShowDropdown, closeAndFocusButton);

    if (!isShowDropdown) {
        return null;
    }

    return (
        <Overlay
            key="GranularPermissionsSelect"
            alignTo={alignTo}
            alignPoints={overlayAlignPoints}
            className={OVERLAY_CLASS_NAME}
            closeOnMouseDrag
            closeOnOutsideClick
            closeOnParentScroll
            onClose={closeFromOverlay}
        >
            <div className="overlay">
                <UiAutofocus>
                    <UiMenu<PermissionMenuItemData>
                        items={menuItems}
                        size="small"
                        containerTopPadding="small"
                        containerBottomPadding="small"
                        InteractiveItem={PermissionMenuItem}
                        shouldCloseOnSelect={false}
                        onSelect={handleSelect}
                        onClose={closeAndFocusButton}
                        onUnhandledKeyDown={handleUnhandledKeyDown}
                        ariaAttributes={{ id: menuId, "aria-label": menuAriaLabel }}
                    />
                </UiAutofocus>
            </div>
        </Overlay>
    );
}
