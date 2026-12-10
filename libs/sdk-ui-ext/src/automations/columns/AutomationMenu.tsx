// (C) 2025-2026 GoodData Corporation

import { useCallback, useMemo, useRef } from "react";

import { useIntl } from "react-intl";

import { type IAutomationMetadataObject } from "@gooddata/sdk-model";
import {
    ItemsWrapper,
    SingleSelectListItem,
    UiFocusManager,
    UiTooltip,
    makeMenuKeyboardNavigation,
    useToastMessage,
} from "@gooddata/sdk-ui-kit";

import { bem } from "../../notificationsPanel/bem.js";
import {
    DELETE_CONFIRM_DIALOG_ID,
    PAUSE_CONFIRM_DIALOG_ID,
    RESUME_CONFIRM_DIALOG_ID,
    UNSUBSCRIBE_CONFIRM_DIALOG_ID,
} from "../constants.js";
import { messages } from "../messages.js";
import {
    type AutomationAction,
    type AutomationsType,
    type IAutomationsPendingAction,
    type IEditAutomation,
} from "../types.js";
import { isAutomationRestricted } from "../utils.js";

const { b } = bem("gd-ui-ext-automation-menu-item");

interface IAutomationMenuItem {
    id: string;
    label: string;
    onClick: () => void;
    withSeparator?: boolean;
    disabled?: boolean;
    tooltip?: string;
    ariaControls?: string;
}

export function AutomationMenu({
    item,
    workspace,
    canManage,
    canUnsubscribe,
    automationsType,
    canPause,
    canResume,
    canTrigger,
    editAutomation,
    deleteAutomation,
    unsubscribeFromAutomation,
    pauseAutomation,
    resumeAutomation,
    triggerAutomation,
    closeDropdown,
    setPendingAction,
}: {
    item: IAutomationMetadataObject;
    workspace: string;
    canManage: boolean;
    canUnsubscribe: boolean;
    automationsType: AutomationsType;
    canPause: boolean;
    canResume: boolean;
    canTrigger: boolean;
    editAutomation: IEditAutomation;
    deleteAutomation: AutomationAction;
    unsubscribeFromAutomation: AutomationAction;
    pauseAutomation: AutomationAction;
    resumeAutomation: AutomationAction;
    triggerAutomation: AutomationAction;
    closeDropdown: () => void;
    setPendingAction: (pendingAction: IAutomationsPendingAction | undefined) => void;
}) {
    const intl = useIntl();
    const { addSuccess } = useToastMessage();
    const menuWrapperRef = useRef<HTMLDivElement>(null);
    const menuItemRefs = useRef<Map<string, HTMLElement>>(new Map());
    const editActionRestricted = isAutomationRestricted(item);
    const editActionUnavailable = useMemo(() => {
        return !item.dashboard?.id || editActionRestricted;
    }, [item.dashboard?.id, editActionRestricted]);
    let editActionTooltip: string | undefined;
    if (editActionRestricted) {
        editActionTooltip = intl.formatMessage(messages.menuEditRestricted);
    } else if (editActionUnavailable) {
        editActionTooltip = intl.formatMessage(messages.menuEditUnavailable);
    }

    const setMenuItemRef = useCallback(
        (itemId: string) => (element: HTMLDivElement | HTMLButtonElement | null) => {
            if (element) {
                menuItemRefs.current.set(itemId, element);
            } else {
                menuItemRefs.current.delete(itemId);
            }
        },
        [],
    );

    const onEdit = useCallback(() => {
        if (editActionUnavailable) {
            return;
        }
        closeDropdown();
        editAutomation(item, workspace, item.dashboard?.id);
    }, [editAutomation, workspace, item, closeDropdown, editActionUnavailable]);

    const onDelete = useCallback(() => {
        closeDropdown();
        setPendingAction({
            type: "delete",
            automationsType,
            automationTitle: item.title,
            onConfirm: () => deleteAutomation(item),
        });
    }, [deleteAutomation, closeDropdown, setPendingAction, automationsType, item]);

    const onUnsubscribe = useCallback(() => {
        closeDropdown();
        setPendingAction({
            type: "unsubscribe",
            automationsType,
            automationTitle: item.title,
            onConfirm: () => unsubscribeFromAutomation(item),
        });
    }, [unsubscribeFromAutomation, closeDropdown, setPendingAction, automationsType, item]);

    const onPause = useCallback(() => {
        closeDropdown();
        setPendingAction({
            type: "pause",
            automationsType,
            automationTitle: item.title,
            onConfirm: () => pauseAutomation(item),
        });
    }, [pauseAutomation, closeDropdown, setPendingAction, automationsType, item]);

    const onResume = useCallback(() => {
        closeDropdown();
        setPendingAction({
            type: "resume",
            automationsType,
            automationTitle: item.title,
            onConfirm: () => resumeAutomation(item),
        });
    }, [resumeAutomation, closeDropdown, setPendingAction, automationsType, item]);

    const onTrigger = useCallback(() => {
        closeDropdown();
        triggerAutomation(item);
    }, [triggerAutomation, closeDropdown, item]);

    const onCopyId = useCallback(() => {
        closeDropdown();
        void navigator.clipboard.writeText(item.id);
        addSuccess(messages.messageCopyIdSuccess);
    }, [item.id, addSuccess, closeDropdown]);

    // Build menu items array
    const menuItems = useMemo<IAutomationMenuItem[]>(() => {
        const items: IAutomationMenuItem[] = [];

        if (canManage) {
            items.push({
                id: "edit",
                label: intl.formatMessage(messages.menuEdit),
                onClick: onEdit,
                disabled: editActionUnavailable,
                tooltip: editActionTooltip,
            });
        }

        if (canUnsubscribe) {
            items.push({
                id: "unsubscribe",
                label: intl.formatMessage(messages.menuUnsubscribe),
                onClick: onUnsubscribe,
                ariaControls: UNSUBSCRIBE_CONFIRM_DIALOG_ID,
            });
        }

        if (canResume) {
            items.push({
                id: "resume",
                label: intl.formatMessage(messages.menuResume),
                onClick: onResume,
                ariaControls: RESUME_CONFIRM_DIALOG_ID,
            });
        }

        if (canPause) {
            items.push({
                id: "pause",
                label: intl.formatMessage(messages.menuPause),
                onClick: onPause,
                ariaControls: PAUSE_CONFIRM_DIALOG_ID,
            });
        }

        if (canTrigger && automationsType === "schedule") {
            items.push({
                id: "trigger",
                label: intl.formatMessage(messages.menuTrigger),
                onClick: onTrigger,
            });
        }

        items.push({
            id: "copyId",
            label: intl.formatMessage(messages.menuCopyId),
            onClick: onCopyId,
        });

        if (canManage) {
            items.push({
                id: "delete",
                label: intl.formatMessage(messages.menuDelete),
                onClick: onDelete,
                withSeparator: true,
                ariaControls: DELETE_CONFIRM_DIALOG_ID,
            });
        }

        return items;
    }, [
        canManage,
        canUnsubscribe,
        canResume,
        canPause,
        canTrigger,
        automationsType,
        editActionUnavailable,
        editActionTooltip,
        intl,
        onEdit,
        onUnsubscribe,
        onResume,
        onPause,
        onTrigger,
        onCopyId,
        onDelete,
    ]);

    // Keyboard navigation handler
    const menuKeyboardNavigationHandler = useMemo(
        () =>
            makeMenuKeyboardNavigation({
                onFocusFirst: () => {
                    const elements = Array.from(menuItemRefs.current.values());
                    if (elements.length > 0) {
                        elements[0]?.focus();
                    }
                },
                onFocusNext: () => {
                    const elements = Array.from(menuItemRefs.current.values());
                    const currentIndex = elements.indexOf(document.activeElement as HTMLElement);
                    const nextElement =
                        currentIndex === elements.length - 1 ? elements[0] : elements[currentIndex + 1];
                    nextElement?.focus();
                },
                onFocusPrevious: () => {
                    const elements = Array.from(menuItemRefs.current.values());
                    const currentIndex = elements.indexOf(document.activeElement as HTMLElement);
                    const previousElement =
                        currentIndex <= 0 ? elements[elements.length - 1] : elements[currentIndex - 1];
                    previousElement?.focus();
                },
                onClose: closeDropdown,
                onSelect: () => {
                    // Trigger click on the currently focused element
                    const focusedElement = document.activeElement as HTMLElement;
                    focusedElement?.click();
                },
            }),
        [closeDropdown],
    );

    return (
        <UiFocusManager enableAutofocus enableFocusTrap enableReturnFocusOnUnmount>
            <div onKeyDown={menuKeyboardNavigationHandler}>
                <ItemsWrapper smallItemsSpacing wrapperRef={menuWrapperRef}>
                    <div role="menu">
                        {menuItems.map((menuItem) => (
                            <AutomationMenuItem
                                key={menuItem.id}
                                menuItem={menuItem}
                                setMenuItemRef={setMenuItemRef}
                            />
                        ))}
                    </div>
                </ItemsWrapper>
            </div>
        </UiFocusManager>
    );
}

interface IAutomationMenuItemProps {
    menuItem: IAutomationMenuItem;
    setMenuItemRef: (itemId: string) => (element: HTMLDivElement | HTMLButtonElement | null) => void;
}

function AutomationMenuItem({ menuItem, setMenuItemRef }: IAutomationMenuItemProps) {
    return (
        <>
            {menuItem.withSeparator ? (
                <SingleSelectListItem
                    type="separator"
                    accessibilityConfig={{
                        role: "separator",
                    }}
                />
            ) : null}
            <UiTooltip
                content={menuItem.tooltip}
                triggerBy={["hover", "focus"]}
                arrowPlacement="right"
                disabled={!menuItem.tooltip}
                anchor={
                    <SingleSelectListItem
                        ref={setMenuItemRef(menuItem.id)}
                        className={b({
                            disabled: !!menuItem.disabled,
                        })}
                        title={menuItem.label}
                        onClick={menuItem.onClick}
                        elementType="button"
                        accessibilityConfig={{
                            role: "menuitem",
                            ariaDisabled: menuItem.disabled,
                            ariaHasPopup: menuItem.ariaControls ? "dialog" : undefined,
                            ariaControls: menuItem.ariaControls,
                        }}
                    />
                }
            />
        </>
    );
}
