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

import {
    claimFocusTrapEvent,
    getPopoverOwnedEventRoot,
    getPopoverTabOut,
    isModalOwnedEvent,
} from "./modalOwnedEvents.js";
import { type IUiFocusHelperConnectors } from "./types.js";
import { focusAndEnsureReachableElement, getNextFocusableElement } from "./utils.js";

function resolveMoveStart(from: HTMLElement | "activeElement" | "outside"): HTMLElement | undefined {
    if (from === "outside") {
        return undefined;
    }
    return from === "activeElement" ? (document.activeElement as HTMLElement) : from;
}

/**
 * @internal
 */
export const useUiFocusTrapConnectors = <T extends HTMLElement = HTMLElement>(
    focusCheckFn: (element: HTMLElement) => boolean,
): IUiFocusHelperConnectors<T> => {
    const [element, setElement] = useState<null | HTMLElement>(null);

    const handleMoveFocus = useCallback(
        (
            direction: NavigationDirection,
            from: HTMLElement | "activeElement" | "outside" = "activeElement",
            skipped?: HTMLElement,
        ) =>
            () => {
                const { focusableElements: allFocusableElements } = getFocusableElements(element);
                const focusableElements = skipped
                    ? allFocusableElements.filter((focusable) => !skipped.contains(focusable))
                    : allFocusableElements;

                focusAndEnsureReachableElement(
                    getNextFocusableElement(resolveMoveStart(from), focusableElements, direction),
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
            const tabOut = getPopoverTabOut(event.nativeEvent);
            if (tabOut) {
                event.preventDefault();
                event.stopPropagation();
                handleMoveFocus(event.shiftKey ? "backward" : "forward", tabOut.origin, tabOut.popover)();
                return;
            }
            const popoverRoot = getPopoverOwnedEventRoot(event.nativeEvent);
            if (popoverRoot) {
                // The browser moves focus now. Its tab order can differ from the DOM order the popover
                // uses to find its edges (radio groups, positive tabindex), so pull focus back if it
                // lands outside both the popover and the trap.
                const direction = event.shiftKey ? "backward" : "forward";
                const isOutside = (target: Node | null) =>
                    !target || !(popoverRoot.contains(target) || element?.contains(target));
                const onFocusIn = (focusEvent: FocusEvent) => {
                    if (isOutside(focusEvent.target as Node | null)) {
                        handleMoveFocus(direction, "outside")();
                    }
                };
                document.addEventListener("focusin", onFocusIn, { once: true });
                setTimeout(() => {
                    document.removeEventListener("focusin", onFocusIn);
                    // No focusin fires when the browser moves focus to its own UI (address bar),
                    // so check where focus ended up.
                    const active = document.activeElement;
                    if (!active || active === document.body || isOutside(active)) {
                        handleMoveFocus(direction, "outside")();
                    }
                }, 0);
                return;
            }
            handleTab(event);
        };
    }, [handleMoveFocus, element]);

    const handleKeyDownCapture = useCallback(
        (event: KeyboardEvent) => {
            if (event.key === "Tab" && element) {
                claimFocusTrapEvent(event.nativeEvent);
            }
        },
        [element],
    );

    return useMemo(
        () => ({ ref: setElement, onKeyDown: handleKeyDown, onKeyDownCapture: handleKeyDownCapture }),
        [handleKeyDown, handleKeyDownCapture],
    );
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

    const rootProps = rootElement.props as { onKeyDownCapture?: (event: KeyboardEvent) => void };
    const onKeyDownCapture = (event: KeyboardEvent) => {
        rootProps.onKeyDownCapture?.(event);
        connectors.onKeyDownCapture?.(event);
    };

    return cloneElement(rootElement, { ...rootProps, ...connectors, onKeyDownCapture }, children);
}
