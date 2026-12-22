// (C) 2026 GoodData Corporation

import { useCallback, useEffect, useRef, useState } from "react";

import { useAutoupdateRef } from "@gooddata/sdk-ui";

import { type GranteeAvatarKind } from "../UiGranteeAvatar/UiGranteeAvatar.js";

import { type IUiGranteeAsyncOption, type UiGranteeAsyncPageLoader } from "./types.js";

/**
 * Loaded state of one tab (users or groups) for the current search.
 */
export interface IGranteeTab {
    status: "idle" | "loading" | "ready" | "error";
    /** Options of all loaded pages, in backend order, hidden ones included. */
    options: IUiGranteeAsyncOption[];
    hasNextPage: boolean;
    nextPage: number;
}

type Tabs = Record<GranteeAvatarKind, IGranteeTab>;

const IDLE: IGranteeTab = { status: "idle", options: [], hasNextPage: false, nextPage: 0 };
const FRESH: Tabs = { user: IDLE, group: IDLE };

/**
 * Pages of users and groups for the grantee picker popover. While `enabled`, each search
 * loads the first page of the active kind only; the other kind loads when its tab becomes
 * active. Further pages load only on request. A new search starts over, and the pages that
 * an older search still loads are dropped.
 */
export function useGranteePages(
    loadPage: UiGranteeAsyncPageLoader,
    search: string,
    enabled: boolean,
    activeKind: GranteeAvatarKind,
): {
    tabs: Tabs;
    loadNextPage: (kind: GranteeAvatarKind) => void;
} {
    const [tabs, setTabs] = useState<Tabs>(FRESH);
    const loadPageRef = useAutoupdateRef(loadPage);
    // The request each kind waits for. A response whose token is no longer here is stale.
    // The virtual list asks for the next page on every scroll event until `isLoading`
    // reaches it, so this guard must not wait for a re-render.
    const inFlight = useRef<Partial<Record<GranteeAvatarKind, object>>>({});

    const request = useCallback(
        (kind: GranteeAvatarKind, page: number) => {
            const token = {};
            inFlight.current[kind] = token;
            const settle = (update: (tab: IGranteeTab) => IGranteeTab) => {
                if (inFlight.current[kind] === token) {
                    inFlight.current[kind] = undefined;
                    setTabs((prev) => ({ ...prev, [kind]: update(prev[kind]) }));
                }
            };
            setTabs((prev) => ({ ...prev, [kind]: { ...prev[kind], status: "loading" } }));
            loadPageRef.current(kind, search, page).then(
                (result) =>
                    settle((tab) => ({
                        status: "ready",
                        options: [...(page === 0 ? [] : tab.options), ...result.options],
                        hasNextPage: result.hasNextPage,
                        nextPage: page + 1,
                    })),
                () => settle((tab) => ({ ...tab, status: "error", hasNextPage: false })),
            );
        },
        [loadPageRef, search],
    );

    // A new search: start over and drop what is still loading.
    useEffect(() => {
        inFlight.current = {};
        setTabs(FRESH);
    }, [search]);

    useEffect(() => {
        if (enabled) {
            const retry = (tab: IGranteeTab) => (tab.status === "error" ? IDLE : tab);
            setTabs((prev) => ({ user: retry(prev.user), group: retry(prev.group) }));
        }
    }, [enabled]);

    // The first page of a tab loads when the tab is shown.
    useEffect(() => {
        if (enabled && tabs[activeKind].status === "idle") {
            request(activeKind, 0);
        }
    }, [enabled, activeKind, tabs, request]);

    const loadNextPage = useCallback(
        (kind: GranteeAvatarKind) => {
            if (inFlight.current[kind] || !tabs[kind].hasNextPage) {
                return;
            }
            request(kind, tabs[kind].nextPage);
        },
        [tabs, request],
    );

    return { tabs, loadNextPage };
}
