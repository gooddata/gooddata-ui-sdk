// (C) 2025-2026 GoodData Corporation

import {
    type KeyboardEvent,
    type ReactElement,
    type ReactNode,
    cloneElement,
    useCallback,
    useMemo,
    useState,
} from "react";

import { type NavigationDirection } from "../../typings/navigation.js";
import { getFocusableElements } from "../../utils/domUtilities.js";
import { makeKeyboardNavigation } from "../@utils/keyboardNavigation.js";

import { getPopoverOwnedEventRoot, isModalOwnedEvent } from "./modalOwnedEvents.js";
import { type IUiFocusHelperConnectors } from "./types.js";
import { focusAndEnsureReachableElement, getNextFocusableElement } from "./utils.js";

/**
 * @internal
 */
export const useUiFocusTrapConnectors = <T extends HTMLElement = HTMLElement>(
    focusCheckFn: (element: HTMLElement) => boolean,
): IUiFocusHelperConnectors<T> => {
    const [element, setElement] = useState<null | HTMLElement>(null);

    const handleMoveFocus = useCallback(
        (direction: NavigationDirection, fromOutside = false) =>
            () => {
                const { focusableElements } = getFocusableElements(element);

                focusAndEnsureReachableElement(
                    getNextFocusableElement(
                        fromOutside ? undefined : (document.activeElement as HTMLElement),
                        focusableElements,
                        direction,
                    ),
                    focusableElements,
                    direction,
                    focusCheckFn,
                );
            },
        [element, focusCheckFn],
    );

    const handleKeyDown = useMemo(() => {
        const handleTab = makeKeyboardNavigation({
            onFocusNext: [{ code: "Tab", modifiers: ["!Shift"] }],
            onFocusPrevious: [{ code: "Tab", modifiers: ["Shift"] }],
        })(
            {
                onFocusNext: handleMoveFocus("forward"),
                onFocusPrevious: handleMoveFocus("backward"),
            },
            { shouldPreventDefault: true, shouldStopPropagation: true },
        );

        return (event: KeyboardEvent) => {
            if (isModalOwnedEvent(event.nativeEvent)) {
                return;
            }
            const popoverRoot = getPopoverOwnedEventRoot(event.nativeEvent);
            if (popoverRoot && !element?.contains(document.activeElement)) {
                // The browser moves focus now. Its tab order can differ from the DOM order the popover
                // uses to find its edges (radio groups, positive tabindex), so pull focus back if it
                // lands outside both the popover and the trap.
                const direction = event.shiftKey ? "backward" : "forward";
                const isOutside = (target: Node | null) =>
                    !target || !(popoverRoot.contains(target) || element?.contains(target));
                const onFocusIn = (focusEvent: FocusEvent) => {
                    if (isOutside(focusEvent.target as Node | null)) {
                        handleMoveFocus(direction, true)();
                    }
                };
                document.addEventListener("focusin", onFocusIn, { once: true });
                setTimeout(() => {
                    document.removeEventListener("focusin", onFocusIn);
                    // No focusin fires when the browser moves focus to its own UI (address bar),
                    // so check where focus ended up.
                    const active = document.activeElement;
                    if (!active || active === document.body || isOutside(active)) {
                        handleMoveFocus(direction, true)();
                    }
                }, 0);
                return;
            }
            handleTab(event);
        };
    }, [handleMoveFocus, element]);

    return useMemo(() => ({ ref: setElement, onKeyDown: handleKeyDown }), [handleKeyDown]);
};

/**
 * @internal
 */
export function UiFocusTrap({
    root,
    children,
    focusCheckFn,
}: {
    root?: ReactElement;
    children: ReactNode;
    focusCheckFn?: (element: HTMLElement) => boolean;
}) {
    const rootElement = root || <div className="gd-focus-trap" style={{ display: "contents" }} />;
    const connectors = useUiFocusTrapConnectors<HTMLDivElement>(focusCheckFn ?? (() => true));

    return cloneElement(rootElement, { ...rootElement.props, ...connectors }, children);
}
