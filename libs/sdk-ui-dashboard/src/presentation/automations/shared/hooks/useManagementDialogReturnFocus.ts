// (C) 2026 GoodData Corporation

import { type RefObject, useCallback, useMemo, useRef, useState } from "react";

import { useId } from "@gooddata/sdk-ui-kit";

// The table grid keeps its active row and cell while the list does not reload.
// When the list reloads, the grid starts again from its first row.
const LIST_GRID_SELECTOR = "[role='grid']";
const LIST_ROW_SELECTOR = "[role='row'][data-item-id]";

export function useManagementDialogReturnFocus(isChildDialogOpen: boolean) {
    const listContainerRef = useRef<HTMLDivElement>(null);
    const createButtonId = useId();
    const [opener, setOpener] = useState<"create" | "edit" | undefined>(undefined);

    const rememberCreateOpener = useCallback(() => setOpener("create"), []);
    const rememberEditOpener = useCallback(() => setOpener("edit"), []);

    // Resolve the target only when the dialog moves focus, because the list can change meanwhile.
    // An empty grid is not a usable target, so use the create button instead.
    const editReturnFocus = useMemo(
        (): RefObject<HTMLElement | null> => ({
            get current() {
                const grid = listContainerRef.current?.querySelector<HTMLElement>(LIST_GRID_SELECTOR);
                if (grid?.querySelector(LIST_ROW_SELECTOR)) {
                    return grid;
                }
                return document.getElementById(createButtonId);
            },
        }),
        [createButtonId],
    );

    let initialFocus: RefObject<HTMLElement | null> | string | undefined;
    if (!isChildDialogOpen && opener === "create") {
        initialFocus = createButtonId;
    } else if (!isChildDialogOpen && opener === "edit") {
        initialFocus = editReturnFocus;
    }

    return { listContainerRef, createButtonId, rememberCreateOpener, rememberEditOpener, initialFocus };
}
