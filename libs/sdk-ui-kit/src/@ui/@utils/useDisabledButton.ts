// (C) 2026 GoodData Corporation

import { type KeyboardEvent, type MouseEvent, useCallback } from "react";

import { isActionKey } from "../../utils/events.js";

/**
 * Keys a disabled button keeps from its ancestors: "activation" for Enter and Space, "popup" for those
 * plus the vertical arrows that open and close a wrapping dropdown.
 */
export type DisabledButtonContainedKeys = "activation" | "popup";

export interface IUseDisabledButtonOptions<T extends HTMLElement> {
    isDisabled: boolean;
    onClick?: (event: MouseEvent<T>) => void;
    onKeyDown?: (event: KeyboardEvent<T>) => void;
    containedKeys?: DisabledButtonContainedKeys;
    /** Renders aria-disabled="false" while enabled, which some consumers' selectors expect. */
    isEnabledExplicitly?: boolean;
    /**
     * Leaves a disabled click uncancelled so it reaches ancestors, e.g. an open overlay that closes on an
     * outside click. Only for elements that are not native buttons.
     */
    propagatesDisabledClick?: boolean;
}

export interface IDisabledButtonProps<T extends HTMLElement> {
    "aria-disabled"?: boolean;
    onClick?: (event: MouseEvent<T>) => void;
    onKeyDown?: (event: KeyboardEvent<T>) => void;
}

export function isPopupKey(event: KeyboardEvent<HTMLElement>): boolean {
    return isActionKey(event) || event.code === "ArrowDown" || event.code === "ArrowUp";
}

/** Only a disabled element inside the handling element counts; a disabled container around it does not. */
export function isKeyFromDisabledElement(event: KeyboardEvent<HTMLElement>): boolean {
    const disabledElement =
        event.target instanceof Element ? event.target.closest('[aria-disabled="true"]') : null;
    return disabledElement !== null && event.currentTarget.contains(disabledElement);
}

/** The caller's onKeyDown does not run while disabled. */
export function useDisabledButton<T extends HTMLElement = HTMLButtonElement>({
    isDisabled,
    onClick,
    onKeyDown,
    containedKeys,
    isEnabledExplicitly,
    propagatesDisabledClick,
}: IUseDisabledButtonOptions<T>): IDisabledButtonProps<T> {
    // A native disabled button never dispatches a click, so ancestors never saw one; this one does.
    const handleDisabledClick = useCallback((event: MouseEvent<T>) => {
        event.preventDefault();
        event.stopPropagation();
    }, []);

    const handleDisabledKeyDown = useCallback(
        (event: KeyboardEvent<T>) => {
            const isContained =
                containedKeys === "popup"
                    ? isPopupKey(event)
                    : containedKeys === "activation" && isActionKey(event);
            if (isContained) {
                event.stopPropagation();
            }
            if (isContained || isActionKey(event)) {
                event.preventDefault();
            }
        },
        [containedKeys],
    );

    if (!isDisabled) {
        return {
            ...(isEnabledExplicitly && { "aria-disabled": false }),
            ...(onClick && { onClick }),
            ...(onKeyDown && { onKeyDown }),
        };
    }
    return {
        "aria-disabled": true,
        ...(!propagatesDisabledClick && { onClick: handleDisabledClick }),
        onKeyDown: handleDisabledKeyDown,
    };
}
