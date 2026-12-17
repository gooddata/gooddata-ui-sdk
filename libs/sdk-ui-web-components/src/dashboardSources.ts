// (C) 2026 GoodData Corporation

import type { DashboardState } from "@gooddata/sdk-ui-dashboard";

/**
 * Key of the method through which a dashboard element hands its latest state to other elements of this bundle.
 */
export const DASHBOARD_STATE = Symbol("dashboardState");

/**
 * A connected element that renders a dashboard and can serve as `dashboard-source` of an AI element.
 */
export interface IDashboardSource extends HTMLElement {
    /**
     * State of the dashboard the element currently runs, `undefined` while there is none.
     */
    [DASHBOARD_STATE](): DashboardState | undefined;
}

// In the order of connection
const sources: IDashboardSource[] = [];
const listeners = new Set<() => void>();

function removeSource(source: IDashboardSource): boolean {
    const index = sources.indexOf(source);
    if (index === -1) {
        return false;
    }
    sources.splice(index, 1);
    return true;
}

export function registerDashboardSource(source: IDashboardSource) {
    removeSource(source);
    sources.push(source);
    notifyDashboardSourceChanged();
}

export function unregisterDashboardSource(source: IDashboardSource) {
    if (removeSource(source)) {
        notifyDashboardSourceChanged();
    }
}

/**
 * To be called whenever a source's state, or the set of sources, changes.
 */
export function notifyDashboardSourceChanged() {
    // Snapshot: a listener may subscribe or unsubscribe while being notified.
    for (const listener of Array.from(listeners)) {
        listener();
    }
}

export function subscribeDashboardSources(listener: () => void): () => void {
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
}

/**
 * Finds the registered source with the given DOM `id`. Of several, the most recently connected one wins,
 * so that a new element can take over from the one it replaces while both are in the document.
 */
export function findDashboardSource(id: string): IDashboardSource | undefined {
    for (let index = sources.length - 1; index >= 0; index -= 1) {
        if (sources[index].id === id) {
            return sources[index];
        }
    }
    return undefined;
}
