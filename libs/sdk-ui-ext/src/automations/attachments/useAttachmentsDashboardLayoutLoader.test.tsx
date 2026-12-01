// (C) 2026 GoodData Corporation

import { type PropsWithChildren } from "react";

import { renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { type IAnalyticalBackend } from "@gooddata/sdk-backend-spi";
import { type IDashboard, type ObjRef, objRefToString } from "@gooddata/sdk-model";
import { BackendProvider } from "@gooddata/sdk-ui";

import { useAttachmentsDashboardLayoutLoader } from "./useAttachmentsDashboardLayoutLoader.js";

const DASHBOARD: Pick<IDashboard, "tabs"> = {
    tabs: [{ localIdentifier: "tab", title: "Overview", layout: { type: "IDashboardLayout", sections: [] } }],
};

const renderLoader = () => {
    const getDashboardWithReferences = vi.fn<(dashboard: ObjRef) => Promise<object>>(() =>
        Promise.resolve({ dashboard: DASHBOARD, references: { insights: [] } }),
    );
    const workspace = vi.fn<(workspaceId: string) => object>(() => ({
        dashboards: () => ({ getDashboardWithReferences }),
    }));
    const backend = { workspace } as unknown as IAnalyticalBackend;

    const { result, rerender } = renderHook(() => useAttachmentsDashboardLayoutLoader(), {
        wrapper: ({ children }: PropsWithChildren) => (
            <BackendProvider backend={backend}>{children}</BackendProvider>
        ),
    });

    return {
        load: (workspaceId: string, dashboardId: string) => result.current(workspaceId, dashboardId),
        rerender,
        workspace,
        getDashboardWithReferences,
    };
};

describe("useAttachmentsDashboardLayoutLoader", () => {
    it("asks the backend once for a dashboard, however often it is loaded", async () => {
        const { load, rerender, getDashboardWithReferences } = renderLoader();

        const [first, second] = await Promise.all([
            load("workspace", "dashboard"),
            load("workspace", "dashboard"),
        ]);
        rerender();
        const third = await load("workspace", "dashboard");

        expect(first.tabs.map((tab) => tab.title)).toEqual(["Overview"]);
        expect(second).toBe(first);
        expect(third).toBe(first);
        expect(getDashboardWithReferences).toHaveBeenCalledTimes(1);
    });

    it("asks the backend for each dashboard of each workspace", async () => {
        const { load, workspace, getDashboardWithReferences } = renderLoader();

        await load("workspace", "dashboard");
        await load("workspace", "other-dashboard");
        await load("other-workspace", "dashboard");

        expect(workspace.mock.calls).toEqual([["workspace"], ["workspace"], ["other-workspace"]]);
        expect(getDashboardWithReferences.mock.calls.map(([dashboard]) => objRefToString(dashboard))).toEqual(
            ["dashboard", "other-dashboard", "dashboard"],
        );
    });

    it("asks again after a failed request", async () => {
        const { load, getDashboardWithReferences } = renderLoader();
        getDashboardWithReferences.mockRejectedValueOnce(new Error("failed"));

        await expect(load("workspace", "dashboard")).rejects.toThrow("failed");
        const layout = await load("workspace", "dashboard");

        expect(layout.tabs).toHaveLength(1);
        expect(getDashboardWithReferences).toHaveBeenCalledTimes(2);
    });
});
