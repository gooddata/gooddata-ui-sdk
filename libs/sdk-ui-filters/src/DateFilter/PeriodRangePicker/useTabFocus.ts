// (C) 2026 GoodData Corporation

import { type RefObject, useCallback, useEffect, useRef } from "react";

/**
 * Tells whether the focus that just reached an element inside the wrapper was moved there by Tab or Shift+Tab.
 */
export function useTabFocus(wrapperRef: RefObject<HTMLElement | null>): () => boolean {
    const isTabRef = useRef(false);

    useEffect(() => {
        const doc = wrapperRef.current?.ownerDocument ?? document;
        let timeout: ReturnType<typeof setTimeout> | undefined;
        const clear = () => {
            isTabRef.current = false;
            clearTimeout(timeout);
        };
        // The browser moves focus by Tab in the task of the key press, so the flag must not outlive it.
        const handleKeyDown = (event: KeyboardEvent) => {
            clear();
            if (event.key === "Tab" && !event.altKey && !event.ctrlKey && !event.metaKey) {
                isTabRef.current = true;
                timeout = setTimeout(clear, 0);
            }
        };
        const handleFocusIn = (event: FocusEvent) => {
            if (!wrapperRef.current?.contains(event.target as Node | null)) {
                clear();
            }
        };
        doc.addEventListener("keydown", handleKeyDown, true);
        doc.addEventListener("keyup", clear, true);
        doc.addEventListener("pointerdown", clear, true);
        doc.addEventListener("focusin", handleFocusIn, true);
        return () => {
            clear();
            doc.removeEventListener("keydown", handleKeyDown, true);
            doc.removeEventListener("keyup", clear, true);
            doc.removeEventListener("pointerdown", clear, true);
            doc.removeEventListener("focusin", handleFocusIn, true);
        };
    }, [wrapperRef]);

    return useCallback(() => {
        const isTab = isTabRef.current;
        isTabRef.current = false;
        return isTab;
    }, []);
}
