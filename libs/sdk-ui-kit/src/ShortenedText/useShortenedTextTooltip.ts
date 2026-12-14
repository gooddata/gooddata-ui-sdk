// (C) 2026 GoodData Corporation

import { type RefObject, useCallback, useEffect, useRef, useState } from "react";

import { focusableElementsSelector } from "../utils/domUtilities.js";

const TOOLTIP_HIDE_DELAY = 200;
const compositeRoles = ["tree", "menu", "listbox", "grid", "treegrid", "menubar"];

// pointer-click focus must not pin the tooltip; fall back to "visible" where :focus-visible is unsupported
function isFocusVisible(element: HTMLElement): boolean {
    try {
        return element.matches(":focus-visible");
    } catch {
        return true;
    }
}

/**
 * Visibility of the full-text tooltip of a truncated label.
 *
 * The tooltip opens on hover and on focus of the closest focusable ancestor of the text,
 * stays open while the pointer is over the text or the tooltip, and closes with Escape
 * without the event reaching the parent popup.
 *
 * @internal
 */
export function useShortenedTextTooltip(textRef: RefObject<HTMLElement | null>, enabled: boolean) {
    const [isOpen, setIsOpen] = useState(false);
    const hideTimer = useRef<number | undefined>(undefined);
    const isFocused = useRef(false);
    const isHovered = useRef(false);

    const clearTimer = useCallback(() => {
        window.clearTimeout(hideTimer.current);
        hideTimer.current = undefined;
    }, []);

    const show = useCallback(() => {
        clearTimer();
        setIsOpen(true);
    }, [clearTimer]);

    const hideNow = useCallback(() => {
        clearTimer();
        setIsOpen(false);
    }, [clearTimer]);

    const close = useCallback(() => {
        isHovered.current = false;
        hideNow();
    }, [hideNow]);

    const onHoverStart = useCallback(() => {
        isHovered.current = true;
        show();
    }, [show]);

    const onHoverEnd = useCallback(() => {
        isHovered.current = false;
        clearTimer();
        hideTimer.current = window.setTimeout(() => {
            // the tooltip of a focused parent stays until blur or Escape (WCAG 1.4.13)
            if (!isFocused.current && !isHovered.current) {
                setIsOpen(false);
            }
        }, TOOLTIP_HIDE_DELAY);
    }, [clearTimer]);

    useEffect(() => {
        if (!enabled) {
            isFocused.current = false;
            isHovered.current = false;
            hideNow();
            return;
        }

        const ancestor = textRef.current?.parentElement?.closest<HTMLElement>(focusableElementsSelector);
        if (!ancestor) {
            return;
        }

        // composite widgets (tree, menu, ...) keep focus on the root and mark items with aria-activedescendant,
        // so focus on the root says nothing about one label. Hover still works there.
        if (
            ancestor.hasAttribute("aria-activedescendant") ||
            compositeRoles.includes(ancestor.getAttribute("role") ?? "")
        ) {
            return;
        }

        const onFocusIn = (e: FocusEvent) => {
            if (e.target !== ancestor || !isFocusVisible(ancestor)) {
                return;
            }
            isFocused.current = true;
            show();
        };
        const onFocusOut = (e: FocusEvent) => {
            if (!(e.relatedTarget instanceof Node && ancestor.contains(e.relatedTarget))) {
                isFocused.current = false;
                // the pointer may still be over the text or the tooltip
                if (!isHovered.current) {
                    hideNow();
                }
            }
        };

        ancestor.addEventListener("focusin", onFocusIn);
        ancestor.addEventListener("focusout", onFocusOut);
        if (document.activeElement === ancestor && isFocusVisible(ancestor)) {
            isFocused.current = true;
            show();
        }

        return () => {
            isFocused.current = false;
            ancestor.removeEventListener("focusin", onFocusIn);
            ancestor.removeEventListener("focusout", onFocusOut);
        };
    }, [enabled, textRef, show, hideNow]);

    useEffect(() => {
        if (!isOpen) {
            return;
        }

        const onKeyDown = (e: KeyboardEvent) => {
            if (e.defaultPrevented || e.key !== "Escape") {
                return;
            }
            e.stopPropagation();
            hideNow();
        };

        window.addEventListener("keydown", onKeyDown, true);
        return () => window.removeEventListener("keydown", onKeyDown, true);
    }, [isOpen, hideNow]);

    useEffect(() => clearTimer, [clearTimer]);

    return {
        isOpen,
        close,
        triggerProps: { onMouseEnter: onHoverStart, onMouseLeave: onHoverEnd },
        bubbleProps: { onMouseEnter: onHoverStart, onMouseLeave: onHoverEnd },
    };
}
