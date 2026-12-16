// (C) 2026 GoodData Corporation

import { type RefObject, useLayoutEffect, useRef } from "react";

import { flushSync } from "react-dom";

const SHOWN_RATIO = 0.05;

/**
 * Hides the toolbar items (filters and the rest) that the collapsed dashboard filter bar clips, so that
 * neither the keyboard nor assistive technology reaches what the user cannot see.
 */
export function useHideClippedFilters({
    clipBox,
    toolbar,
    isExpanded,
    getLastShownFilter,
    focusFilter,
    expand,
}: {
    clipBox: RefObject<Element | null>;
    toolbar: RefObject<Element | null>;
    isExpanded: boolean;
    getLastShownFilter: () => HTMLElement | undefined;
    focusFilter: (filter: HTMLElement) => void;
    expand: () => void;
}) {
    const clipBoxWidth = useRef<number | undefined>(undefined);
    const isClipBoxResizing = useRef(false);

    // The filter that lost the focus by getting hidden. Forgotten as soon as the user moves the focus.
    const refocusedFrom = useRef<HTMLElement | null>(null);

    function focusLastShownFilter(from: HTMLElement) {
        const lastShownFilter = getLastShownFilter();
        if (lastShownFilter) {
            focusFilter(lastShownFilter);
        }
        // Both after our own refocus, so the next time the focus leaves, the user moved it.
        refocusedFrom.current = from;
        document.addEventListener(
            "focusout",
            () => {
                refocusedFrom.current = null;
            },
            { once: true },
        );
    }

    // No dependencies: the items come and go with the renders of the caller.
    useLayoutEffect(() => {
        const toolbarItems = Array.from(toolbar.current?.children ?? []).filter(isHtmlElement);
        if (isExpanded) {
            toolbarItems.forEach((item) => setHidden(item, false));
            return undefined;
        }

        const observer = new IntersectionObserver(
            (entries) => {
                /**
                 * Read before hiding, which takes the focus away. A filter with an open dropdown counts as
                 * focused as well: the dropdown closes as its filter gets hidden (for example on resize)
                 * and cannot hand the focus back.
                 */
                const focused =
                    toolbar.current?.querySelector<HTMLElement>('[aria-expanded="true"]') ??
                    document.activeElement;
                entries.forEach(({ target, intersectionRatio }) => {
                    if (isHtmlElement(target)) {
                        setHidden(target, intersectionRatio < SHOWN_RATIO);
                    }
                });

                const from = refocusedFrom.current;
                const isFocusedHidden =
                    focused instanceof HTMLElement &&
                    toolbarItems.some((item) => item.inert && item.contains(focused));
                const isRefocusedFromVisible = from?.closest("[inert]") === null;

                if (isFocusedHidden) {
                    focusLastShownFilter(from ?? focused);
                } else if (from && isRefocusedFromVisible) {
                    from.focus();
                    refocusedFrom.current = null;
                } else if (from && !getLastShownFilter()?.contains(focused)) {
                    // Still hidden, but another filter got shown after the one that holds the focus.
                    focusLastShownFilter(from);
                }
            },
            { root: clipBox.current, threshold: SHOWN_RATIO },
        );
        toolbarItems.forEach((item) => observer.observe(item));

        /**
         * A filter can grow while its dropdown is open, for example as the user types its value.
         * The filter can then wrap to a clipped row, which would close the dropdown and lose the input.
         * The bar expands instead. A resize of the bar does not expand it: the dropdown closes then.
         */
        const resizeObserver = new ResizeObserver((entries) => {
            const clip = clipBox.current;
            if (!clip) {
                return;
            }
            const width = clip.clientWidth;
            if (entries.some(({ target }) => target === clip) && clipBoxWidth.current !== width) {
                const isFirstMeasure = clipBoxWidth.current === undefined;
                clipBoxWidth.current = width;
                if (!isFirstMeasure) {
                    isClipBoxResizing.current = true;
                    // The dropdown closes in this frame, after the resize observers.
                    requestAnimationFrame(() => {
                        isClipBoxResizing.current = false;
                    });
                }
            }
            if (isClipBoxResizing.current) {
                return;
            }
            const opened = toolbar.current?.querySelector('[aria-expanded="true"]');
            const openedItem = opened ? toolbarItems.find((item) => item.contains(opened)) : undefined;
            if (openedItem && isClipped(openedItem, clip)) {
                // Synchronously, so that the filter is never painted clipped.
                flushSync(expand);
                openedItem.scrollIntoView({ block: "nearest" });
            }
        });
        if (clipBox.current) {
            resizeObserver.observe(clipBox.current);
        }
        toolbarItems.forEach((item) => resizeObserver.observe(item));

        return () => {
            observer.disconnect();
            resizeObserver.disconnect();
        };
    });
}

function isClipped(item: Element, clip: Element): boolean {
    const itemRect = item.getBoundingClientRect();
    const clipRect = clip.getBoundingClientRect();
    const shownHeight = Math.min(itemRect.bottom, clipRect.bottom) - Math.max(itemRect.top, clipRect.top);
    return shownHeight < itemRect.height * SHOWN_RATIO;
}

function isHtmlElement(element: Element): element is HTMLElement {
    return element instanceof HTMLElement;
}

function setHidden(item: HTMLElement, hidden: boolean) {
    // Changed directly on the DOM because React 18 does not allow setting `inert` on a component.
    item.inert = hidden;
    /**
     * `inert` elements are seen in role queries in Playwright older than 1.65, even though they
     * shouldn't be (https://github.com/microsoft/playwright/issues/36938). So also set `aria-hidden`
     * here, which hides them from the role queries as well. This can be removed if Playwright is upgraded.
     */
    if (hidden) {
        item.setAttribute("aria-hidden", "true");
    } else {
        item.removeAttribute("aria-hidden");
    }
}
