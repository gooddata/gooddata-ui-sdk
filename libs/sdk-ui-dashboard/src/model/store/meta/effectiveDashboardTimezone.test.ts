// (C) 2026 GoodData Corporation

// @vitest-environment node

import { produce } from "immer";
import { describe, expect, it } from "vitest";

import { BROWSER_DETECTED, type IDashboard, type IDashboardTimezoneConfig } from "@gooddata/sdk-model";

import { type DashboardState } from "../types.js";
import { uiInitialState } from "../ui/uiState.js";

import { metaReducers } from "./metaReducers.js";
import { selectEffectiveDashboardTimezone, selectExecutionTimezone } from "./metaSelectors.js";
import { type IDashboardMetaState } from "./metaState.js";

const dashboardWith = (timezoneConfig: IDashboardTimezoneConfig | undefined): IDashboard =>
    ({
        type: "IDashboard",
        title: "Dashboard",
        description: "",
        shareStatus: "private",
        ...(timezoneConfig ? { timezoneConfig } : {}),
    }) as IDashboard;

// reducers are applied via immer's produce, mirroring the RTK slice runtime — each application
// yields fresh object references, which the memoized reselect selectors rely on
function loadedState(dashboard: IDashboard): IDashboardMetaState {
    return produce({} as IDashboardMetaState, (draft) =>
        metaReducers.setMeta(draft, { type: "setMeta", payload: { dashboard } }),
    );
}

function stateWith(
    timezoneConfig: IDashboardTimezoneConfig | undefined,
    enableTimezoneChange: boolean,
    timezoneOverride?: string,
    workspaceTimezone?: string,
): DashboardState {
    return {
        meta: loadedState(dashboardWith(timezoneConfig)),
        config: { config: { settings: { enableTimezoneChange, timezone: workspaceTimezone } } },
        ui: { ...uiInitialState, timezoneOverride },
    } as unknown as DashboardState;
}

describe("selectEffectiveDashboardTimezone", () => {
    it("should return undefined when the feature flag is off", () => {
        const state = stateWith({ timezoneId: "Europe/Prague" }, false);

        expect(selectEffectiveDashboardTimezone(state)).toBeUndefined();
    });

    it("should return the configured IANA timezone as-is", () => {
        const state = stateWith({ timezoneId: "Europe/Prague" }, true);

        expect(selectEffectiveDashboardTimezone(state)).toBe("Europe/Prague");
    });

    it("should resolve the browser-detected sentinel to the browser timezone", () => {
        const state = stateWith({ timezoneId: BROWSER_DETECTED }, true);

        expect(selectEffectiveDashboardTimezone(state)).toBe(
            Intl.DateTimeFormat().resolvedOptions().timeZone,
        );
    });

    it("should return undefined when the dashboard has no timezone configured", () => {
        const state = stateWith(undefined, true);

        expect(selectEffectiveDashboardTimezone(state)).toBeUndefined();
    });

    it("should return undefined when the configuration has no timezoneId", () => {
        const state = stateWith({ showTimezoneInfo: true }, true);

        expect(selectEffectiveDashboardTimezone(state)).toBeUndefined();
    });

    it("should give the session override precedence over the configured timezone", () => {
        const state = stateWith({ timezoneId: "Europe/Prague" }, true, "America/New_York");

        expect(selectEffectiveDashboardTimezone(state)).toBe("America/New_York");
    });

    it("should give the session override precedence over the browser-detected sentinel", () => {
        const state = stateWith({ timezoneId: BROWSER_DETECTED }, true, "America/New_York");

        expect(selectEffectiveDashboardTimezone(state)).toBe("America/New_York");
    });

    it("should return the session override even when the dashboard has no timezone configured", () => {
        const state = stateWith(undefined, true, "America/New_York");

        expect(selectEffectiveDashboardTimezone(state)).toBe("America/New_York");
    });

    it("should fall back to the configured timezone when the override is cleared", () => {
        const state = stateWith({ timezoneId: "Europe/Prague" }, true, undefined);

        expect(selectEffectiveDashboardTimezone(state)).toBe("Europe/Prague");
    });

    it("should return undefined when the feature flag is off even with an override set", () => {
        const state = stateWith({ timezoneId: "Europe/Prague" }, false, "America/New_York");

        expect(selectEffectiveDashboardTimezone(state)).toBeUndefined();
    });
});

describe("selectExecutionTimezone", () => {
    it("should return the effective dashboard timezone over the workspace one", () => {
        const state = stateWith({ timezoneId: "Europe/Prague" }, true, undefined, "America/New_York");

        expect(selectExecutionTimezone(state)).toBe("Europe/Prague");
    });

    it("should return the workspace timezone when the dashboard timezone is off", () => {
        const state = stateWith({ timezoneId: "Europe/Prague" }, false, undefined, "America/New_York");

        expect(selectExecutionTimezone(state)).toBe("America/New_York");
    });

    it("should return UTC without a dashboard or workspace timezone", () => {
        const state = stateWith(undefined, true);

        expect(selectExecutionTimezone(state)).toBe("UTC");
    });

    it("should return UTC when the workspace timezone is empty", () => {
        const state = stateWith(undefined, true, undefined, "");

        expect(selectExecutionTimezone(state)).toBe("UTC");
    });
});
