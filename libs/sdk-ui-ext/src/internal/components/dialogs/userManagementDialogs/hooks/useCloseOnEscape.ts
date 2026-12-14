// (C) 2026 GoodData Corporation

import { useEffect } from "react";

import { useAutoupdateRef } from "@gooddata/sdk-ui";

/**
 * While open, closes a popup on Escape and keeps that key from reaching the dialog around it.
 *
 * The listener is in the capture phase on the document, so it runs before the dialog's own
 * Escape handler, which React attaches to the root container.
 *
 * @internal
 */
export function useCloseOnEscape(isOpen: boolean, close: () => void): void {
    const closeRef = useAutoupdateRef(close);

    useEffect(() => {
        if (!isOpen) {
            return undefined;
        }
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key !== "Escape" || event.isComposing || event.keyCode === 229) {
                return;
            }
            event.preventDefault();
            event.stopPropagation();
            closeRef.current();
        };
        document.addEventListener("keydown", onKeyDown, true);
        return () => document.removeEventListener("keydown", onKeyDown, true);
    }, [isOpen, closeRef]);
}
