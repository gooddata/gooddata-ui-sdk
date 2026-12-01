// (C) 2026 GoodData Corporation

import { renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { IAutomationMetadataObject } from "@gooddata/sdk-model";

import { useAutomationManagementEditRouting } from "./useAutomationManagementEditRouting.js";

const fixtures = vi.hoisted(() => ({
    navigate: vi.fn(),
    isEmbedded: true,
}));

vi.mock("@gooddata/sdk-ui", async (importOriginal) => ({
    ...(await importOriginal<typeof import("@gooddata/sdk-ui")>()),
    navigate: fixtures.navigate,
    useWorkspaceStrict: () => "ws",
}));

vi.mock("../../../../model/react/DashboardStoreProvider.js", () => ({
    useDashboardSelector: vi.fn((selector: (state: unknown) => unknown) => selector({})),
}));

vi.mock("../../../../model/store/meta/metaSelectors.js", () => ({
    selectDashboardId: () => "current-dashboard",
}));

vi.mock("../../../../model/store/config/configSelectors.js", () => ({
    selectIsEmbedded: () => fixtures.isEmbedded,
    selectExternalRecipient: () => undefined,
}));

const otherDashboardAutomation = {
    id: "se-1",
    dashboard: { id: "other-dashboard" },
} as IAutomationMetadataObject;

describe("useAutomationManagementEditRouting", () => {
    beforeEach(() => {
        fixtures.navigate.mockClear();
        fixtures.isEmbedded = true;
    });

    afterEach(() => {
        window.location.hash = "";
    });

    it("keeps the embed params of the current route when editing an automation of another dashboard", () => {
        window.location.hash = "#/dashboard/current-dashboard?hideControl=[topBar]&showNavigation=false";
        const onLocalEdit = vi.fn();
        const { result } = renderHook(() => useAutomationManagementEditRouting(onLocalEdit));

        result.current(otherDashboardAutomation);

        expect(onLocalEdit).not.toHaveBeenCalled();
        expect(fixtures.navigate).toHaveBeenCalledTimes(1);
        const url: string = fixtures.navigate.mock.calls[0][0];
        const [path, query] = url.split("?");
        const params = new URLSearchParams(query);
        expect(path).toBe("/embedded/workspace/ws/dashboards/#/dashboard/other-dashboard");
        expect(params.get("automationId")).toBe("se-1");
        expect(params.get("openAutomationOnLoad")).toBe("true");
        expect(params.get("hideControl")).toBe("[topBar]");
        expect(params.get("showNavigation")).toBe("false");
    });

    it("adds no embed params when the dashboard is not embedded", () => {
        fixtures.isEmbedded = false;
        window.location.hash = "#/dashboard/current-dashboard?hideControl=[topBar]";
        const { result } = renderHook(() => useAutomationManagementEditRouting(vi.fn()));

        result.current(otherDashboardAutomation);

        const url: string = fixtures.navigate.mock.calls[0][0];
        expect(new URLSearchParams(url.split("?")[1]).get("hideControl")).toBeNull();
    });

    it("drops route params that are not embed params", () => {
        window.location.hash =
            "#/dashboard/current-dashboard?hideControl=[topBar]&aiBuilder=true&conversationId=c1&automationId=old&openAutomationOnLoad=false&widgetId=w1&foo=bar";
        const { result } = renderHook(() => useAutomationManagementEditRouting(vi.fn()));

        result.current(otherDashboardAutomation);

        const url: string = fixtures.navigate.mock.calls[0][0];
        const params = new URLSearchParams(url.split("?")[1]);
        expect(params.get("hideControl")).toBe("[topBar]");
        expect(params.get("aiBuilder")).toBeNull();
        expect(params.get("conversationId")).toBeNull();
        expect(params.get("widgetId")).toBeNull();
        expect(params.get("foo")).toBeNull();
        expect(params.getAll("automationId")).toEqual(["se-1"]);
        expect(params.getAll("openAutomationOnLoad")).toEqual(["true"]);
    });

    it("keeps the original casing and encoding of the embed params", () => {
        window.location.hash = "#/dashboard/current-dashboard?HIDECONTROL=%5BtopBar%5D";
        const { result } = renderHook(() => useAutomationManagementEditRouting(vi.fn()));

        result.current(otherDashboardAutomation);

        const url: string = fixtures.navigate.mock.calls[0][0];
        expect(url).toContain("&HIDECONTROL=%5BtopBar%5D");
    });

    it("leaves the url unchanged when the current route has no query", () => {
        window.location.hash = "";
        const { result } = renderHook(() => useAutomationManagementEditRouting(vi.fn()));

        result.current(otherDashboardAutomation);

        expect(fixtures.navigate).toHaveBeenCalledWith(
            "/embedded/workspace/ws/dashboards/#/dashboard/other-dashboard?automationId=se-1&openAutomationOnLoad=true",
        );
    });
});
