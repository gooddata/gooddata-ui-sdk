// (C) 2026 GoodData Corporation

import {
    type DashboardSelectorEvaluator,
    type DashboardState,
    selectDashboardLoading,
} from "@gooddata/sdk-ui-dashboard";

import { DASHBOARD_STATE, findDashboardSource, subscribeDashboardSources } from "../../dashboardSources.js";

/**
 * `undefined` without a source id, `null` while the source has no loaded dashboard.
 */
export type DashboardLinkSnapshot = DashboardSelectorEvaluator | null | undefined;

/**
 * External store (in the `useSyncExternalStore` sense) with the `dashboardSelector` for an AI element.
 */
export interface IDashboardLink {
    subscribe: (listener: () => void) => () => void;
    getSnapshot: () => DashboardLinkSnapshot;
}

const NO_LINK: IDashboardLink = {
    subscribe: () => () => undefined,
    getSnapshot: () => undefined,
};

function isLoaded(state: DashboardState): boolean {
    try {
        const { loading, result } = selectDashboardLoading(state);
        return !loading && result === true;
    } catch {
        return false;
    }
}

/**
 * Links an AI element to the dashboard element with the given DOM id.
 *
 * @remarks
 * The dashboard store notifies on every action. The link looks at the dashboard at most once per microtask
 * and gives a new evaluator only when the state object has changed.
 */
export function createDashboardLink(sourceId: string | undefined): IDashboardLink {
    if (sourceId === undefined) {
        return NO_LINK;
    }

    const listeners = new Set<() => void>();
    let snapshot: DashboardSelectorEvaluator | null = null;
    let lastState: DashboardState | undefined;
    let unsubscribeSources: (() => void) | undefined;
    let refreshScheduled = false;

    const refresh = (): boolean => {
        const state = findDashboardSource(sourceId)?.[DASHBOARD_STATE]();
        if (state === lastState) {
            return false;
        }
        lastState = state;

        if (!state || !isLoaded(state)) {
            const changed = snapshot !== null;
            snapshot = null;
            return changed;
        }
        snapshot = (select) => select(state);
        return true;
    };

    const scheduleRefresh = () => {
        if (refreshScheduled) {
            return;
        }
        refreshScheduled = true;
        queueMicrotask(() => {
            refreshScheduled = false;
            if (unsubscribeSources && refresh()) {
                // Snapshot: a listener may subscribe or unsubscribe while being notified.
                for (const listener of Array.from(listeners)) {
                    listener();
                }
            }
        });
    };

    return {
        subscribe: (listener) => {
            listeners.add(listener);
            if (!unsubscribeSources) {
                unsubscribeSources = subscribeDashboardSources(scheduleRefresh);
                // The subscriber reads the snapshot again right after subscribing
                refresh();
            }

            return () => {
                listeners.delete(listener);
                if (listeners.size === 0) {
                    unsubscribeSources?.();
                    unsubscribeSources = undefined;
                }
            };
        },
        getSnapshot: () => {
            // Nothing keeps the snapshot current until the first listener subscribes
            if (!unsubscribeSources) {
                refresh();
            }
            return snapshot;
        },
    };
}
