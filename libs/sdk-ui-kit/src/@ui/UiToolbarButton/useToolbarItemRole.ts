// (C) 2026 GoodData Corporation

import { type KeyboardEvent, type MouseEvent, useCallback, useContext } from "react";

import { type IDisabledButtonProps, useDisabledButton } from "../@utils/useDisabledButton.js";
import { UiToolbarSegmentedControlContext } from "../UiToolbarSegmentedControl/context.js";

export interface IToolbarItemRoleInput {
    value?: string;
    isSelected?: boolean;
    isDisabled?: boolean;
    onClick?: (event: MouseEvent<HTMLButtonElement>) => void;
    onKeyDown?: (event: KeyboardEvent<HTMLButtonElement>) => void;
}

export interface IToolbarItemRoleButtonProps extends IDisabledButtonProps<HTMLButtonElement> {
    role?: "radio";
    "aria-checked"?: boolean;
    "aria-pressed"?: boolean;
    "data-value"?: string;
}

export interface IToolbarItemRoleResult {
    isChecked: boolean;
    isDisabled: boolean;
    buttonProps: IToolbarItemRoleButtonProps;
}

/**
 * Button attributes of a toolbar item. Inside a segmented control the item is a radio; elsewhere it
 * is a toggle button when `isSelected` is given.
 *
 * Disabled items use `aria-disabled` instead of `disabled` so they stay reachable with arrow keys.
 * No tabIndex is rendered: a toolbar or a group writes the roving tabindex into the DOM, and an item
 * rendered through a portal keeps the browser default. React only rewrites the attribute when the
 * prop changes, so leaving it out is what keeps the DOM writes in place.
 */
export function useToolbarItemRole({
    value,
    isSelected,
    isDisabled: isDisabledProp,
    onClick,
    onKeyDown,
}: IToolbarItemRoleInput): IToolbarItemRoleResult {
    const group = useContext(UiToolbarSegmentedControlContext);

    const isRadio = group !== null;
    const isChecked = isRadio ? value !== undefined && group.value === value : !!isSelected;
    const isDisabled = !!isDisabledProp || (group?.isDisabled ?? false);

    const handleClick = useCallback(
        (event: MouseEvent<HTMLButtonElement>) => {
            // Both run by design: the group owns selection, the item keeps its own click handler for
            // whatever else the consumer hangs off the same press.
            if (isRadio && value !== undefined) {
                group.onChange(value, event);
            }
            onClick?.(event);
        },
        [group, isRadio, onClick, value],
    );

    // An enclosing dropdown wrapper must not open its popup from a disabled item, while the horizontal
    // arrows still reach the toolbar. A radio keeps the vertical arrows: they navigate its group.
    const disabledButtonProps = useDisabledButton({
        isDisabled,
        onClick: handleClick,
        onKeyDown,
        containedKeys: isRadio ? "activation" : "popup",
    });

    // Only defined keys are returned so a spread never clears attributes set before it.
    const buttonProps: IToolbarItemRoleButtonProps = { ...disabledButtonProps };
    if (isRadio) {
        buttonProps.role = "radio";
        buttonProps["aria-checked"] = isChecked;
    } else if (isSelected !== undefined) {
        buttonProps["aria-pressed"] = isSelected;
    }
    if (value !== undefined) {
        buttonProps["data-value"] = value;
    }

    return { isChecked, isDisabled, buttonProps };
}
