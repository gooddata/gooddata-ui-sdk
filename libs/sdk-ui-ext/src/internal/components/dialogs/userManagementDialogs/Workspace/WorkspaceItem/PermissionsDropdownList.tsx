// (C) 2023-2026 GoodData Corporation

import { useCallback } from "react";

import cx from "classnames";
import { defineMessages, useIntl } from "react-intl";

import { type IAlignPoint, ItemsWrapper, Overlay, Separator } from "@gooddata/sdk-ui-kit";

import { useCloseOnEscape } from "../../hooks/useCloseOnEscape.js";
import {
    type IPermissionsItem,
    type WorkspacePermission,
    type WorkspacePermissionSubject,
} from "../../types.js";

import { workspacePermissionMessages } from "./locales.js";
import { PermissionDropdownItem } from "./PermissionDropdownItem.js";

const userGroupTooltipMessages = defineMessages({
    VIEW: { id: "userManagement.workspace.permissionGroup.view.tooltip" },
    VIEW_AND_SAVE_VIEWS: { id: "userManagement.workspace.permissionGroup.viewSaveViews.tooltip" },
    VIEW_AND_EXPORT: { id: "userManagement.workspace.permissionGroup.viewExport.tooltip" },
    VIEW_AND_EXPORT_AND_SAVE_VIEWS: {
        id: "userManagement.workspace.permissionGroup.viewExportSaveViews.tooltip",
    },
    ANALYZE: { id: "userManagement.workspace.permissionGroup.analyze.tooltip" },
    ANALYZE_AND_EXPORT: { id: "userManagement.workspace.permissionGroup.analyzeExport.tooltip" },
    MANAGE: { id: "userManagement.workspace.permissionGroup.manage.tooltip" },
});

const userTooltipMessages = defineMessages({
    VIEW: { id: "userManagement.workspace.permissionUser.view.tooltip" },
    VIEW_AND_SAVE_VIEWS: { id: "userManagement.workspace.permissionUser.viewSaveViews.tooltip" },
    VIEW_AND_EXPORT: { id: "userManagement.workspace.permissionUser.viewExport.tooltip" },
    VIEW_AND_EXPORT_AND_SAVE_VIEWS: {
        id: "userManagement.workspace.permissionUser.viewExportSaveViews.tooltip",
    },
    ANALYZE: { id: "userManagement.workspace.permissionUser.analyze.tooltip" },
    ANALYZE_AND_EXPORT: { id: "userManagement.workspace.permissionUser.analyzeExport.tooltip" },
    MANAGE: { id: "userManagement.workspace.permissionUser.manage.tooltip" },
});

interface IGranularPermissionsDropdownBodyProps {
    alignTo: string;
    subjectType: WorkspacePermissionSubject;
    selectedPermission: WorkspacePermission;
    items: IPermissionsItem[];
    isShowDropdown: boolean;
    toggleDropdown: () => void;
    onSelect: (permission: WorkspacePermission) => void;
    onDelete: () => void;
}

const overlayAlignPoints: IAlignPoint[] = [{ align: "br tr" }];

function RemoveItem({ disabled, onClick }: { disabled?: boolean; onClick: () => void }) {
    const intl = useIntl();
    const className = cx(
        "gd-list-item gd-menu-item gd-menu-item-remove",
        "s-user-management-permission-remove",
        {
            "is-disabled": disabled,
        },
    );

    return (
        <div className={className} onClick={onClick}>
            {intl.formatMessage(workspacePermissionMessages.remove)}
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
    onSelect,
    onDelete,
}: IGranularPermissionsDropdownBodyProps) {
    const tooltipSource = subjectType === "user" ? userTooltipMessages : userGroupTooltipMessages;

    const handleOnSelect = useCallback(
        (permission: WorkspacePermission) => {
            onSelect(permission);
            toggleDropdown();
        },
        [onSelect, toggleDropdown],
    );

    const handleOnDelete = useCallback(() => {
        onDelete();
        toggleDropdown();
    }, [onDelete, toggleDropdown]);

    useCloseOnEscape(isShowDropdown, toggleDropdown);

    if (!isShowDropdown) {
        return null;
    }

    return (
        <Overlay
            key="GranularPermissionsSelect"
            alignTo={alignTo}
            alignPoints={overlayAlignPoints}
            className="s-user-management-permissions-overlay"
            closeOnMouseDrag
            closeOnOutsideClick
            closeOnParentScroll
            onClose={toggleDropdown}
        >
            <ItemsWrapper smallItemsSpacing>
                {items.map((permissionItem) => {
                    return (
                        <PermissionDropdownItem
                            key={permissionItem.id}
                            permission={permissionItem}
                            selectedPermission={selectedPermission}
                            toggleDropdown={toggleDropdown}
                            onSelect={handleOnSelect}
                            bubbleTextId={
                                permissionItem.id in tooltipSource
                                    ? tooltipSource[permissionItem.id as keyof typeof tooltipSource].id
                                    : undefined
                            }
                        />
                    );
                })}
                <Separator />
                <RemoveItem onClick={handleOnDelete} />
            </ItemsWrapper>
        </Overlay>
    );
}
