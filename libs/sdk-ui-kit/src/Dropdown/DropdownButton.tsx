// (C) 2007-2026 GoodData Corporation

import { type AriaAttributes, type MouseEvent, type ReactNode, type Ref } from "react";

import cx from "classnames";

import { Button } from "../Button/Button.js";
import { type IButtonAccessibilityConfig } from "../Button/typings.js";
import { type IAccessibilityConfigBase } from "../typings/accessibility.js";

/**
 * @internal
 */
export interface IDropdownButtonProps {
    id?: string;
    className?: string;
    accessibilityConfig?: IAccessibilityConfigBase & {
        popupType?: AriaAttributes["aria-haspopup"];
        /**
         * Marks the selected value as invalid, for example while the field shows a validation error.
         * When it is not set, the button renders no aria-invalid attribute.
         */
        ariaInvalid?: AriaAttributes["aria-invalid"];
    };

    value?: ReactNode;
    title?: string | ReactNode;
    disabled?: boolean;

    isOpen?: boolean;
    isSmall?: boolean;
    iconLeft?: string;
    isFullWidth?: boolean;

    onClick?: (e: MouseEvent) => void;

    children?: ReactNode;
    dropdownId?: string;
    buttonRef?: Ref<HTMLElement>;
}

/**
 * @internal
 */
export function DropdownButton({
    id,
    className,
    accessibilityConfig,

    value,
    title = value,
    disabled,

    isOpen,
    isSmall = true,
    iconLeft,
    isFullWidth = false,
    onClick,
    children,
    dropdownId,
    buttonRef,
}: IDropdownButtonProps) {
    const {
        ariaLabel,
        ariaLabelledBy,
        ariaDescribedBy,
        popupType,
        ariaHaspopup,
        role,
        ariaExpanded,
        ariaControls,
        ariaInvalid,
    } = accessibilityConfig ?? {};
    const effectiveAriaExpanded = ariaExpanded ?? isOpen ?? false;
    const effectiveAriaHaspopup = ariaHaspopup ?? popupType;

    const buttonClasses = cx(
        "gd-button-primary",
        "button-dropdown",
        "dropdown-button",
        {
            "gd-button-small": isSmall,
            "is-dropdown-open": isOpen,
            "is-active": isOpen,
            "is-full-width": isFullWidth,
        },
        className,
    );

    const buttonAccessibilityConfig = (
        dropdownId
            ? {
                  isExpanded: isOpen,
                  popupId: dropdownId,
                  ariaLabel,
                  ariaLabelledBy,
                  ariaExpanded: effectiveAriaExpanded,
                  ariaDescribedBy,
                  ariaControls: ariaControls ?? (isOpen ? dropdownId : undefined),
                  role: role ?? "combobox",
                  popupType: effectiveAriaHaspopup,
                  ariaHaspopup: effectiveAriaHaspopup,
                  ariaInvalid,
              }
            : {
                  ariaLabel,
                  ariaLabelledBy,
                  ariaDescribedBy,
                  // Without a dropdownId the popup id is unknown, but the trigger is still a combobox,
                  // so it has to expose its expanded state - callers commonly pass only isOpen - along
                  // with any explicitly controlled id.
                  ariaExpanded: effectiveAriaExpanded,
                  ariaControls,
                  role: role ?? "combobox",
                  ariaHaspopup: effectiveAriaHaspopup,
                  ariaInvalid,
              }
    ) satisfies IButtonAccessibilityConfig;

    return (
        <Button
            id={id}
            accessibilityConfig={buttonAccessibilityConfig}
            title={title && typeof title === "string" ? title : undefined}
            className={buttonClasses}
            value={value}
            iconLeft={iconLeft}
            iconRight={isOpen ? "gd-icon-navigateup" : "gd-icon-navigatedown"}
            disabled={disabled}
            onClick={onClick}
            ref={buttonRef}
        >
            {children}
        </Button>
    );
}
