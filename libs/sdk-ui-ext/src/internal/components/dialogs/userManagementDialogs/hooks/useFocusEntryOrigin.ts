// (C) 2026 GoodData Corporation

import { type FocusEvent, useCallback, useEffect, useMemo, useRef } from "react";

import { isElementFocusable } from "@gooddata/sdk-ui-kit";

/**
 * Remembers the element that had focus right before focus first entered a container,
 * and returns focus to it when the calling component unmounts.
 *
 * Focus is returned only when an origin is known and focus was lost to the page body,
 * so a dialog opened while nothing had focus leaves focus where it is.
 *
 * @internal
 */
export function useFocusEntryOrigin(): {
    onFocus: (event: FocusEvent<HTMLElement>) => void;
    getOrigin: () => HTMLElement | null;
} {
    const originRef = useRef<HTMLElement | null>(null);
    // Fallback for focus that enters without a relatedTarget: the element active at first render.
    const initialRef = useRef<HTMLElement | null>(
        document.activeElement instanceof HTMLElement && document.activeElement !== document.body
            ? document.activeElement
            : null,
    );

    const onFocus = useCallback((event: FocusEvent<HTMLElement>) => {
        if (originRef.current) {
            return;
        }
        const from = event.relatedTarget;
        if (from instanceof HTMLElement && !event.currentTarget.contains(from)) {
            originRef.current = from;
        }
    }, []);

    const getOrigin = useCallback(
        () =>
            [originRef.current, initialRef.current].find(
                (element): element is HTMLElement => isElementFocusable(element) === true,
            ) ?? null,
        [],
    );

    useEffect(
        () => () => {
            const origin = getOrigin();
            if (!origin) {
                return;
            }
            // Wait for React to finish removing the dialog, then restore focus only if it was lost.
            queueMicrotask(() => {
                if (!document.activeElement || document.activeElement === document.body) {
                    origin.focus();
                }
            });
        },
        [getOrigin],
    );

    return useMemo(() => ({ onFocus, getOrigin }), [onFocus, getOrigin]);
}
