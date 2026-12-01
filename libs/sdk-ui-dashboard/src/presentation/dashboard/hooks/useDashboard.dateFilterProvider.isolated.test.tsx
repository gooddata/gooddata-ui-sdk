// (C) 2026 GoodData Corporation

import { renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import {
    type IDashboardAbsoluteGranularityDateFilter,
    newAbsoluteDashboardDateFilter,
    newRelativeDashboardDateFilter,
} from "@gooddata/sdk-model";

import { DefaultDashboardDateFilter } from "../../filterBar/dateFilter/DefaultDashboardDateFilter.js";
import { type IDashboardProps } from "../types.js";

import { useDashboard } from "./useDashboard.js";

vi.mock("@gooddata/sdk-ui", async (importOriginal) => ({
    ...(await importOriginal<object>()),
    useBackendStrict: (backend: unknown) => backend ?? {},
    useWorkspaceStrict: (workspace: unknown) => workspace ?? "workspace",
}));

const OldCustom = () => null;
const PluginCustom = () => null;

const granularity = {
    dashboardAbsoluteGranularityDateFilter: {
        granularity: "GDC.time.quarter",
        from: "2026-01-01",
        to: "2026-03-31",
    },
} as IDashboardAbsoluteGranularityDateFilter;
const relative = newRelativeDashboardDateFilter("GDC.time.year", -1, 0);
const absolute = newAbsoluteDashboardDateFilter("2026-01-01", "2026-01-31");

function resolve(props: Partial<IDashboardProps>, filter: unknown) {
    const { result } = renderHook(() => useDashboard(props as IDashboardProps));
    return result.current.dateFilterProvider(filter as never);
}

describe("useDashboard date filter provider", () => {
    it("uses the old provider when no plugin customized the date filter", () => {
        // the provider of the plugin customizer provides nothing for a filter that no plugin customized
        const props = {
            DashboardDateFilterComponentProvider: () => OldCustom,
            DashboardDateFilterOfAnyTypeComponentProvider: () => undefined,
        };

        expect(resolve(props, relative)?.displayName).toContain("OldCustom");
        expect(resolve(props, absolute)?.displayName).toContain("OldCustom");
        // the common date filter set to All time has no filter
        expect(resolve(props, undefined)?.displayName).toContain("OldCustom");
    });

    it("lets a plugin customization win over the old provider, as plugin props do for other props", () => {
        const props = {
            DashboardDateFilterComponentProvider: () => OldCustom,
            DashboardDateFilterOfAnyTypeComponentProvider: () => PluginCustom,
        };

        expect(resolve(props, relative)).toBe(PluginCustom);
    });

    it("uses the new provider for the types the old provider cannot render", () => {
        const props = {
            DashboardDateFilterComponentProvider: () => OldCustom,
            DashboardDateFilterOfAnyTypeComponentProvider: () => undefined,
        };

        expect(resolve(props, granularity)).toBe(DefaultDashboardDateFilter);
    });

    it("keeps working with the old provider alone", () => {
        expect(
            resolve({ DashboardDateFilterComponentProvider: () => OldCustom }, relative)?.displayName,
        ).toContain("OldCustom");
    });

    it("falls back to the default date filter when no provider provides a component", () => {
        expect(resolve({}, relative)).toBe(DefaultDashboardDateFilter);
    });
});
