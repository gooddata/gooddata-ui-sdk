// (C) 2026 GoodData Corporation

import { getInitialFocusElement } from "@gooddata/sdk-ui-kit";

/**
 * Moves focus to the first enabled control of the key driver analysis dialog that contains
 * the element with the given id. Focus that is already inside the dialog is kept.
 *
 * @internal
 */
export function focusKdaDialog(titleElementId: string): void {
    const dialog = document.getElementById(titleElementId)?.closest<HTMLElement>('[role="dialog"]');
    if (!dialog || dialog.contains(document.activeElement)) {
        return;
    }
    getInitialFocusElement(dialog)?.focus();
}
