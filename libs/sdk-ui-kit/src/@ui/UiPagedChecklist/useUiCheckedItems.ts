// (C) 2026 GoodData Corporation

import { useCallback, useState } from "react";

/**
 * Items checked in a {@link UiPagedChecklist} but not yet added. Keyed by id and holding the
 * item, so a check survives a tab switch, a new search, or its row scrolling out of the
 * virtual list.
 *
 * @internal
 */
export function useUiCheckedItems<T extends { id: string }>(): {
    checked: ReadonlyMap<string, T>;
    toggle: (item: T) => void;
    clear: () => void;
} {
    const [checked, setChecked] = useState<ReadonlyMap<string, T>>(new Map());

    const toggle = useCallback((item: T) => {
        setChecked((prev) => {
            const next = new Map(prev);
            if (next.has(item.id)) {
                next.delete(item.id);
            } else {
                next.set(item.id, item);
            }
            return next;
        });
    }, []);

    const clear = useCallback(() => setChecked(new Map()), []);

    return { checked, toggle, clear };
}
