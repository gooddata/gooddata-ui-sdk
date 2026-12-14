// (C) 2026 GoodData Corporation

import { useCallback, useRef } from "react";

import { getFocusableElements, isElementFocusable } from "@gooddata/sdk-ui-kit";

import { HISTORY_BUTTON_ID, REPLY_BOX_ID } from "./constants.js";

/**
 * Chooses where focus goes when the Recent conversations view closes: the reply box after a conversation
 * was selected, the Recent conversations button otherwise. Returns null when neither can take focus,
 * so the drawer falls back to the element that opened it.
 */
export function useConversationsReturnFocus() {
    const selectedRef = useRef(false);

    const markSelected = useCallback(() => {
        selectedRef.current = true;
    }, []);

    const returnFocusTo = useCallback((): HTMLElement | null => {
        const wasSelected = selectedRef.current;
        selectedRef.current = false;

        const history = document.getElementById(HISTORY_BUTTON_ID);
        const reply = getFocusableElements(document.getElementById(REPLY_BOX_ID)).firstElement ?? null;
        const candidates = wasSelected ? [reply, history] : [history, reply];

        return candidates.find((candidate) => !!candidate && isElementFocusable(candidate)) ?? null;
    }, []);

    return { returnFocusTo, markSelected };
}
