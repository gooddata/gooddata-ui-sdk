// (C) 2026 GoodData Corporation

// @vitest-environment happy-dom

import { afterEach, describe, expect, it, vi } from "vitest";

import {
    DASHBOARD_STATE,
    type IDashboardSource,
    findDashboardSource,
    notifyDashboardSourceChanged,
    registerDashboardSource,
    subscribeDashboardSources,
    unregisterDashboardSource,
} from "./dashboardSources.js";

function createSource(id: string): IDashboardSource {
    const element = document.createElement("div") as unknown as IDashboardSource;
    element.id = id;
    element[DASHBOARD_STATE] = () => undefined;
    return element;
}

describe("dashboard sources", () => {
    const registered: IDashboardSource[] = [];
    const register = (source: IDashboardSource) => {
        registered.push(source);
        registerDashboardSource(source);
        return source;
    };

    afterEach(() => {
        registered.splice(0).forEach(unregisterDashboardSource);
    });

    it("finds a registered source by its id", () => {
        const source = register(createSource("sales"));
        register(createSource("fraud"));

        expect(findDashboardSource("sales")).toBe(source);
        expect(findDashboardSource("missing")).toBeUndefined();
    });

    it("follows the current id of a source", () => {
        const source = register(createSource("sales"));
        source.id = "fraud";

        expect(findDashboardSource("sales")).toBeUndefined();
        expect(findDashboardSource("fraud")).toBe(source);
    });

    it("does not find an unregistered source", () => {
        const source = register(createSource("sales"));
        unregisterDashboardSource(source);

        expect(findDashboardSource("sales")).toBeUndefined();
    });

    it("prefers the most recently registered of the sources with the same id", () => {
        const older = register(createSource("sales"));
        const newer = register(createSource("sales"));
        expect(findDashboardSource("sales")).toBe(newer);

        register(older);
        expect(findDashboardSource("sales")).toBe(older);

        unregisterDashboardSource(older);
        expect(findDashboardSource("sales")).toBe(newer);
    });

    it("notifies listeners about registration, unregistration and reported changes", () => {
        const listener = vi.fn();
        const unsubscribe = subscribeDashboardSources(listener);

        const source = register(createSource("sales"));
        expect(listener).toHaveBeenCalledTimes(1);

        notifyDashboardSourceChanged();
        expect(listener).toHaveBeenCalledTimes(2);

        unregisterDashboardSource(source);
        expect(listener).toHaveBeenCalledTimes(3);

        unregisterDashboardSource(source);
        expect(listener).toHaveBeenCalledTimes(3);

        unsubscribe();
        notifyDashboardSourceChanged();
        expect(listener).toHaveBeenCalledTimes(3);
    });
});
