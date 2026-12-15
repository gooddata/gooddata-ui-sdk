// (C) 2026 GoodData Corporation

import { type RefObject, useCallback, useLayoutEffect, useMemo, useRef, useState } from "react";

import type { IUiComboboxOption, IUiComboboxState } from "./types.js";

type IUseComboboxChromeReturn = Pick<
    IUiComboboxState,
    "isOpen" | "setIsOpen" | "activeIndex" | "setActiveIndex" | "anchorRef" | "registerItemRef"
> & {
    /** The currently highlighted option, or undefined. */
    activeOption: IUiComboboxOption | undefined;
    /** Open the popup if needed and move the highlight by `delta`, wrapping around. */
    focusByDelta: (delta: 1 | -1) => void;
    /** Open the popup if needed and highlight the option at `index`. */
    focusIndex: (index: number) => void;
};

/**
 * Owns popup open/close, highlight, and scroll. The highlight is tracked by
 * option **id**, not index: when the option list changes (async results arrive,
 * a row is filtered out) a highlighted row that's gone simply resolves to no
 * index, so the highlight can never point at a different row than the user
 * navigated to. Callers pass the current `options` so the id ⇄ index mapping
 * and `focusByDelta` wrapping stay in sync with what's rendered.
 *
 * `autoActiveId` names the option highlighted while the popup is open and the
 * user has not moved the highlight. A highlight the user set wins while its row
 * is listed. Without it, nothing is highlighted until the user moves the highlight.
 *
 * @internal
 */
export function useComboboxChrome(
    options: IUiComboboxOption[],
    autoActiveId?: string,
): IUseComboboxChromeReturn {
    const [isOpen, setIsOpenState] = useState(false);
    const [activeId, setActiveId] = useState<string | null>(null);

    const anchorRef = useRef<HTMLElement | null>(null) as RefObject<HTMLElement | null>;
    const itemRefs = useRef<Array<HTMLElement | null>>([]);
    // A request to scroll the highlighted option into view, made by opening and by the arrow keys.
    // The render that applies the change resolves it to the option's index, so a list that changed
    // in between can't scroll to whatever row sits at an old index. An item that mounts later
    // takes the scroll when it registers.
    const scrollRequestRef = useRef<{ index: number | null } | null>(null);

    const autoIndex = indexOfOption(options, autoActiveId);

    // A highlight only has meaning while the popup is open, so closing always
    // drops it — reopening then starts fresh. This is the single point that
    // keeps a stale highlight from surviving Escape / blur / reset and being
    // Enter-selected on the next open.
    const setIsOpen = useCallback((open: boolean) => {
        setIsOpenState(open);
        if (open) {
            scrollRequestRef.current = { index: null };
        } else {
            setActiveId(null);
            scrollRequestRef.current = null;
        }
    }, []);

    const userIndex = indexOfOption(options, activeId);
    const safeActiveIndex = userIndex ?? (isOpen ? autoIndex : null);
    const activeOption = safeActiveIndex == null ? undefined : options[safeActiveIndex];

    // The automatic highlight also moves when the parent changes the selected option or the options
    // while the popup is open. That move scrolls too. A highlight the user set by hover does not.
    const shownAutoIndex = isOpen && userIndex == null ? autoIndex : null;
    const shownAutoIndexRef = useRef(shownAutoIndex);

    useLayoutEffect(() => {
        if (shownAutoIndex !== shownAutoIndexRef.current) {
            shownAutoIndexRef.current = shownAutoIndex;
            if (shownAutoIndex != null) {
                scrollRequestRef.current = { index: null };
            }
        }
        if (!scrollRequestRef.current) {
            return;
        }
        if (safeActiveIndex == null) {
            scrollRequestRef.current = null;
            return;
        }
        const node = itemRefs.current[safeActiveIndex];
        if (node) {
            scrollRequestRef.current = null;
            node.scrollIntoView({ block: "nearest" });
        } else {
            scrollRequestRef.current = { index: safeActiveIndex };
        }
    });

    const registerItemRef = useCallback((node: HTMLElement | null, index: number) => {
        itemRefs.current[index] = node;
        if (node != null && scrollRequestRef.current?.index === index) {
            scrollRequestRef.current = null;
            node.scrollIntoView({ block: "nearest" });
        }
    }, []);

    const setActiveIndex = useCallback(
        (index: number | null) => setActiveId(index == null ? null : (options[index]?.id ?? null)),
        [options],
    );

    const focusIndex = useCallback(
        (index: number) => {
            setIsOpen(true);
            setActiveId(options[index]?.id ?? null);
        },
        [options, setIsOpen],
    );

    const focusByDelta = useCallback(
        (delta: 1 | -1) => {
            const total = options.length;
            if (total === 0) {
                setIsOpen(true);
                return;
            }
            // Resolve against the current list so a stale/removed highlight still
            // produces a sensible next target. Opening lands on the automatic
            // highlight when there is one, as opening by click does.
            const current = safeActiveIndex;
            const next =
                isOpen && current != null
                    ? (current + delta + total) % total
                    : (autoIndex ?? (delta === 1 ? 0 : total - 1));
            focusIndex(next);
        },
        [isOpen, options, safeActiveIndex, autoIndex, setIsOpen, focusIndex],
    );

    return useMemo(
        () => ({
            isOpen,
            setIsOpen,
            activeIndex: safeActiveIndex,
            activeOption,
            setActiveIndex,
            anchorRef,
            registerItemRef,
            focusByDelta,
            focusIndex,
        }),
        [
            isOpen,
            setIsOpen,
            safeActiveIndex,
            activeOption,
            setActiveIndex,
            anchorRef,
            registerItemRef,
            focusByDelta,
            focusIndex,
        ],
    );
}

// A row that is gone (or no id) resolves to no index, never to another row.
function indexOfOption(options: IUiComboboxOption[], id: string | null | undefined): number | null {
    const index = id == null ? -1 : options.findIndex((option) => option.id === id);
    return index >= 0 ? index : null;
}
