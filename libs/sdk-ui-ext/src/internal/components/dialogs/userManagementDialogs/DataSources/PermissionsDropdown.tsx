// (C) 2023-2026 GoodData Corporation

import { type KeyboardEvent, useCallback, useRef, useState } from "react";

import cx from "classnames";
import { useIntl } from "react-intl";

import { useIdPrefixed, withBubble } from "@gooddata/sdk-ui-kit";
import { simplifyText } from "@gooddata/util";

import { type TrackEventCallback, useTelemetry } from "../TelemetryContext.js";
import {
    type DataSourcePermission,
    type DataSourcePermissionSubject,
    type IDataSourcePermissionsItem,
    type IGrantedDataSource,
} from "../types.js";

import { dataSourcePermissionMessages } from "./locales.js";
import { PermissionsDropdownList } from "./PermissionsDropdownList.js";

const items: IDataSourcePermissionsItem[] = [
    {
        id: "MANAGE",
        enabled: true,
    },
    {
        id: "USE",
        enabled: true,
    },
];

interface IGranularPermissionsDropdownProps {
    dataSource: IGrantedDataSource;
    subjectType: DataSourcePermissionSubject;
    isDropdownDisabled?: boolean;
    isDropdownOpen: boolean;
    toggleDropdown: () => void;
    onChange?: (dataSource: IGrantedDataSource) => void;
    onDelete?: (dataSource: IGrantedDataSource) => void;
    className: string;
}

const trackPermissionChange = (
    trackEvent: TrackEventCallback,
    subjectType: DataSourcePermissionSubject,
    permission: DataSourcePermission,
) => {
    switch (permission) {
        case "USE":
            trackEvent(
                subjectType === "user"
                    ? "user-data-source-permission-changed-to-use"
                    : "group-data-source-permission-changed-to-use",
            );
            break;
        case "MANAGE":
            trackEvent(
                subjectType === "user"
                    ? "user-data-source-permission-changed-to-manage"
                    : "group-data-source-permission-changed-to-manage",
            );
            break;
    }
};

function Dropdown({
    dataSource,
    subjectType,
    isDropdownDisabled,
    isDropdownOpen,
    toggleDropdown,
    onChange,
    onDelete,
    className,
}: IGranularPermissionsDropdownProps) {
    const intl = useIntl();
    const [selectedPermission, setSelectedPermission] = useState<DataSourcePermission>(dataSource.permission);
    const trackEvent = useTelemetry();
    const buttonRef = useRef<HTMLButtonElement>(null);
    const menuId = useIdPrefixed("data-source-permissions");

    const handleOnSelect = (permission: DataSourcePermission) => {
        onChange?.({ ...dataSource, permission });
        trackPermissionChange(trackEvent, subjectType, permission);
        setSelectedPermission(permission);
    };

    const handleOnDelete = () => {
        onDelete?.(dataSource);
    };

    // A Space press can pick a menu item. Its keyup then lands on this button, because the pick moves
    // focus here. Firefox then clicks the button and opens the menu again. Only a Space press that
    // starts on the button may click it.
    const isSpacePressedOnButton = useRef(false);
    const handleKeyDown = (event: KeyboardEvent) => {
        if (event.key === " ") {
            isSpacePressedOnButton.current = true;
        }
    };
    const handleKeyUp = (event: KeyboardEvent) => {
        if (event.key !== " ") {
            return;
        }
        if (!isSpacePressedOnButton.current) {
            event.preventDefault();
        }
        isSpacePressedOnButton.current = false;
    };

    const handleClick = useCallback(() => {
        if (!isDropdownDisabled) {
            toggleDropdown();
        }
    }, [isDropdownDisabled, toggleDropdown]);

    const buttonValue = intl.formatMessage(dataSourcePermissionMessages[selectedPermission]);
    const buttonLabel = intl.formatMessage(dataSourcePermissionMessages.buttonAriaLabel, {
        dataSource: dataSource.title,
        permission: buttonValue,
    });

    return (
        <div className={className}>
            <button
                ref={buttonRef}
                type="button"
                className={cx(
                    "s-user-management-permission-button",
                    "gd-granular-permission-button",
                    "gd-user-management-permission-button",
                    "dropdown-button",
                    `gd-granular-permission-button-${simplifyText(dataSource.id)}`,
                    {
                        "is-active": isDropdownOpen,
                        "gd-icon-navigateup": !isDropdownDisabled && isDropdownOpen,
                        "gd-icon-navigatedown": !isDropdownDisabled && !isDropdownOpen,
                        disabled: isDropdownDisabled,
                        "gd-icon-right": !isDropdownDisabled,
                    },
                )}
                onClick={handleClick}
                onKeyDown={handleKeyDown}
                onKeyUp={handleKeyUp}
                onBlur={() => {
                    isSpacePressedOnButton.current = false;
                }}
                aria-label={buttonLabel}
                aria-haspopup="menu"
                aria-expanded={isDropdownOpen}
                aria-controls={isDropdownOpen ? menuId : undefined}
                aria-disabled={isDropdownDisabled || undefined}
            >
                <div className="s-user-management-button-title gd-granular-permission-button-title">
                    {buttonValue}
                </div>
            </button>
            <PermissionsDropdownList
                selectedPermission={selectedPermission}
                items={items}
                subjectType={subjectType}
                onSelect={handleOnSelect}
                onDelete={handleOnDelete}
                toggleDropdown={toggleDropdown}
                buttonRef={buttonRef}
                menuId={menuId}
                menuAriaLabel={buttonLabel}
                isShowDropdown={isDropdownOpen}
                alignTo={`.gd-granular-permission-button-${simplifyText(dataSource.id)}`}
            />
        </div>
    );
}

export const PermissionsDropdown = withBubble(Dropdown);
