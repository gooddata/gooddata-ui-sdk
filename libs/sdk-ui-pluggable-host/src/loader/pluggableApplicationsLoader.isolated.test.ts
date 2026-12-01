// (C) 2026 GoodData Corporation

import { afterEach, describe, expect, it, vi } from "vitest";

import { type PluggableApplicationRegistryItem } from "@gooddata/sdk-model";

import { preloadPluggableApplication, shouldSkipPreload } from "./pluggableApplicationsLoader.js";

const { loadLocalMock, preloadRemoteMock } = vi.hoisted(() => ({
    loadLocalMock: vi.fn(),
    preloadRemoteMock: vi.fn(),
}));

vi.mock("./localLoader.js", () => ({
    loadLocalPluggableApplication: loadLocalMock,
}));

vi.mock("./remoteLoader.js", () => ({
    loadRemotePluggableApplication: vi.fn(),
    preloadRemotePluggableApplication: preloadRemoteMock,
}));

const localApp = {
    id: "gdc-dashboards",
    local: { module: "dashboards" },
} as unknown as PluggableApplicationRegistryItem;

function setConnection(connection: unknown): void {
    Object.defineProperty(navigator, "connection", {
        configurable: true,
        value: connection,
    });
}

describe("pluggableApplicationsLoader", () => {
    afterEach(() => {
        Reflect.deleteProperty(navigator, "connection");
        vi.clearAllMocks();
    });

    describe("shouldSkipPreload", () => {
        it("preloads when the browser exposes no connection information", async () => {
            setConnection(undefined);

            expect(shouldSkipPreload()).toBe(false);
        });

        it("preloads on a connection fast enough to spare the bandwidth", async () => {
            setConnection({ effectiveType: "4g", saveData: false });

            expect(shouldSkipPreload()).toBe(false);
        });

        it.each(["2g", "slow-2g"])(
            "skips preloading on %s, where bandwidth is the bottleneck",
            async (effectiveType) => {
                setConnection({ effectiveType });

                expect(shouldSkipPreload()).toBe(true);
            },
        );

        it("skips preloading when the user asked to save data", async () => {
            setConnection({ effectiveType: "4g", saveData: true });

            expect(shouldSkipPreload()).toBe(true);
        });
    });

    describe("preloadPluggableApplication", () => {
        it("does not touch the network when preloading is skipped", async () => {
            setConnection({ saveData: true });

            preloadPluggableApplication(localApp);

            expect(loadLocalMock).not.toHaveBeenCalled();
        });

        it("preloads when the connection allows it", async () => {
            setConnection({ effectiveType: "4g" });
            loadLocalMock.mockResolvedValueOnce({ mount: vi.fn() });

            preloadPluggableApplication(localApp);

            expect(loadLocalMock).toHaveBeenCalledWith("gdc-dashboards");
        });
    });
});
