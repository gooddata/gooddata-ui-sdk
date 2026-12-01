// (C) 2026 GoodData Corporation

import { type RefObject, useCallback, useRef, useState } from "react";

import { useCombineRefs } from "@gooddata/sdk-ui";
import {
    HEADER_CHAT_BUTTON_ID,
    isElementFocusable,
    resolveRef,
    useUiReturnFocusOnUnmountConnectors,
} from "@gooddata/sdk-ui-kit";

import { isChatWindowCovered } from "../chatOverlayEscapeGuard.js";

export function useInlineChatFocusReturn(returnFocusTo?: RefObject<HTMLElement | null> | string) {
    const panelRef = useRef<HTMLDivElement | null>(null);
    const [opener] = useState(() => {
        const element = document.activeElement as HTMLElement | null;
        // A menu item may disappear on open, so remember its persistent trigger as well.
        const menuLabel = element?.closest('[role="menu"]')?.getAttribute("aria-labelledby");
        const menuTrigger = menuLabel ? document.getElementById(menuLabel) : null;
        return { element, menuTrigger };
    });
    const connectors = useUiReturnFocusOnUnmountConnectors<HTMLDivElement>({
        returnFocusTo: () =>
            [
                opener.element,
                opener.menuTrigger,
                resolveRef(returnFocusTo),
                resolveRef(HEADER_CHAT_BUTTON_ID),
            ].find((element) => element?.isConnected && isElementFocusable(element)) ?? null,
    });
    const returnFocusRef = useCombineRefs(connectors.ref, panelRef);

    const ref = useCallback(
        (element: HTMLDivElement | null) => {
            if (element || panelRef.current?.contains(document.activeElement)) {
                returnFocusRef(element);
            }
            panelRef.current = element;
        },
        [returnFocusRef],
    );

    const shouldCloseOnEscape = useCallback(
        (e: KeyboardEvent, isInline: boolean) =>
            e.key === "Escape" &&
            !e.defaultPrevented &&
            (!isInline || !!panelRef.current?.contains(document.activeElement)) &&
            !isChatWindowCovered(),
        [],
    );

    return { panelRef, ref, shouldCloseOnEscape };
}
