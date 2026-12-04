// (C) 2022-2026 GoodData Corporation

import { useRef, useState } from "react";

import cx from "classnames";
import { useIntl } from "react-intl";

import { type AccessGranularPermission } from "@gooddata/sdk-model";

import { withBubble } from "../../../../Bubble/withBubble.js";
import { Dropdown } from "../../../../Dropdown/Dropdown.js";
import { granularPermissionMessageLabels } from "../../../../locales.js";
import { type IAccessibilityConfigBase } from "../../../../typings/accessibility.js";
import { useIdPrefixed } from "../../../../utils/useId.js";
import {
    type DialogModeType,
    type GranteeItem,
    type IGranteeItemProps,
    type IGranteePermissionsPossibilities,
    type IGranularGrantee,
} from "../types.js";
import { getGranularGranteeClassNameId } from "../utils.js";

import { GranularPermissionsDropdownBody } from "./GranularPermissionsDropdownBody.js";

interface IGranularPermissionsDropdownProps {
    grantee: IGranularGrantee;
    granteePossibilities: IGranteePermissionsPossibilities;
    isDropdownDisabled?: boolean;
    handleToggleDropdown: () => void;
    onChange: (grantee: GranteeItem) => void;
    onDelete: IGranteeItemProps["onDelete"];
    className: string;
    mode: DialogModeType;
    accessibilityConfig?: IAccessibilityConfigBase;
}

export function GranularPermissionsDropdown({
    grantee,
    granteePossibilities,
    isDropdownDisabled,
    handleToggleDropdown,
    onChange,
    onDelete,
    className,
    mode,
    accessibilityConfig,
}: IGranularPermissionsDropdownProps) {
    const intl = useIntl();
    const { ariaDescribedBy } = accessibilityConfig ?? {};
    const disabledReasonElementId = useIdPrefixed("granular-permission-disabled-reason");
    // Read out with the button, the hover bubble says the same.
    const disabledReason = isDropdownDisabled ? granteePossibilities.change.tooltip || undefined : undefined;

    const [selectedPermission, setSelectedPermission] = useState<AccessGranularPermission>(
        granteePossibilities.assign.effective,
    );
    const handleSetSelectedPermission = (permission: AccessGranularPermission) => {
        setSelectedPermission(permission);
    };

    const permissionButtonRef = useRef<HTMLButtonElement | null>(null);

    const granularGranteeClassName = getGranularGranteeClassNameId(grantee);
    const buttonValue = intl.formatMessage(granularPermissionMessageLabels[selectedPermission]);

    return (
        <Dropdown
            className={className}
            renderButton={({ isOpen, toggleDropdown, buttonRef, dropdownId }) => (
                <button
                    className={cx(
                        "s-granular-permission-button",
                        "gd-granular-permission-button",
                        "dropdown-button",
                        granularGranteeClassName,
                        {
                            "is-active": isOpen,
                            "gd-icon-navigateup": !isDropdownDisabled && isOpen,
                            "gd-icon-navigatedown": !isDropdownDisabled && !isOpen,
                            disabled: isDropdownDisabled,
                            "gd-icon-right": !isDropdownDisabled,
                        },
                    )}
                    onClick={() => {
                        if (!isDropdownDisabled) {
                            toggleDropdown();
                            handleToggleDropdown();
                        }
                    }}
                    onBlur={(e) => e.stopPropagation()}
                    aria-label={intl.formatMessage(
                        { id: "shareDialog.share.granular.grantee.permission.ariaLabel" },
                        { permission: buttonValue },
                    )}
                    ref={(element) => {
                        buttonRef.current = element;
                        permissionButtonRef.current = element;
                    }}
                    aria-haspopup
                    aria-expanded={!!isOpen}
                    aria-controls={isOpen ? dropdownId : undefined}
                    aria-describedby={
                        disabledReason
                            ? [ariaDescribedBy, disabledReasonElementId].filter(Boolean).join(" ")
                            : ariaDescribedBy
                    }
                    aria-disabled={isDropdownDisabled || undefined}
                >
                    <div className="s-granular-permission-button-title gd-granular-permission-button-title">
                        {buttonValue}
                    </div>
                    {disabledReason ? (
                        <span id={disabledReasonElementId} className="sr-only">
                            {intl.formatMessage({ id: disabledReason })}
                        </span>
                    ) : null}
                </button>
            )}
            renderBody={({ closeDropdown, ariaAttributes }) => (
                <GranularPermissionsDropdownBody
                    alignTo={granularGranteeClassName}
                    grantee={grantee}
                    granteePossibilities={granteePossibilities}
                    toggleDropdown={closeDropdown}
                    onChange={onChange}
                    onDelete={(changedGrantee) => onDelete(changedGrantee, permissionButtonRef)}
                    selectedPermission={selectedPermission}
                    handleSetSelectedPermission={handleSetSelectedPermission}
                    mode={mode}
                    id={ariaAttributes?.id}
                />
            )}
        />
    );
}

export const GranularPermissionsDropdownWithBubble = withBubble(GranularPermissionsDropdown);
