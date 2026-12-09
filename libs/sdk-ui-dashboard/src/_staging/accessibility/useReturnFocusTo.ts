// (C) 2026 GoodData Corporation

import { type RefObject, useMemo, useState } from "react";

import { DEFAULT_MENU_BUTTON_ID } from "./elementId.js";

/**
 * A dialog is usually opened from a menu item that is gone once the dialog closes.
 * Return the focus to the element that opened the dialog while it is still on the page,
 * otherwise to the dashboard "More actions" menu button, so the focus is never lost.
 *
 * Call it from a component that mounts when the dialog opens.
 *
 * @internal
 */
export function useReturnFocusTo(): RefObject<HTMLElement | null> {
    const [opener] = useState(() =>
        typeof document === "undefined" ? null : (document.activeElement as HTMLElement | null),
    );

    return useMemo(
        () => ({
            get current(): HTMLElement | null {
                if (opener && opener !== document.body && opener.isConnected) {
                    return opener;
                }
                return document.getElementById(DEFAULT_MENU_BUTTON_ID);
            },
        }),
        [opener],
    );
}
