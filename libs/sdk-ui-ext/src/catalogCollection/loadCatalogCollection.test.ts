// (C) 2026 GoodData Corporation

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { dummyBackendEmptyData } from "@gooddata/sdk-backend-mockingbird";
import { type IAnalyticalBackend } from "@gooddata/sdk-backend-spi";
import { type ICatalogCollectionResolution, type ISettings, idRef } from "@gooddata/sdk-model";

import { loadCatalogCollection } from "./loadCatalogCollection.js";

const resolution: ICatalogCollectionResolution = {
    activeCollection: { ref: idRef("root", "catalogCollection"), title: "Root", catchAll: false, items: [] },
    availableCollections: [{ ref: idRef("root", "catalogCollection"), title: "Root" }],
};

const flagOn: ISettings = { enableCatalogCollections: true };

function getBackend(resolveCollection: () => Promise<ICatalogCollectionResolution>): IAnalyticalBackend {
    const baseBackend = dummyBackendEmptyData();
    return {
        ...baseBackend,
        workspace: (workspace: string) => ({
            ...baseBackend.workspace(workspace),
            catalogCollections: () => ({ resolveCollection }),
        }),
    };
}

function load(backend: IAnalyticalBackend, settings: ISettings) {
    return loadCatalogCollection({
        backend,
        workspace: "workspace",
        surface: "adContextPanel",
        types: ["attribute", "fact"],
        settings,
    });
}

describe("loadCatalogCollection", () => {
    beforeEach(() => {
        vi.spyOn(console, "warn").mockImplementation(() => {});
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    it("should pass the resolution through", async () => {
        const resolveCollection = vi.fn(() => Promise.resolve(resolution));

        const result = await load(getBackend(resolveCollection), flagOn);

        expect(result).toBe(resolution);
        expect(resolveCollection).toHaveBeenCalledWith(["attribute", "fact"], { surface: "adContextPanel" });
    });

    it.each<[string, ISettings]>([
        ["off", { enableCatalogCollections: false }],
        ["missing", {}],
    ])("should not call the backend and resolve null when the flag is %s", async (_, settings) => {
        const resolveCollection = vi.fn(() => Promise.resolve(resolution));

        const result = await load(getBackend(resolveCollection), settings);

        expect(result).toBeNull();
        expect(resolveCollection).not.toHaveBeenCalled();
    });

    it("should resolve null when the backend rejects", async () => {
        const result = await load(
            getBackend(() => Promise.reject(new Error("fail"))),
            flagOn,
        );

        expect(result).toBeNull();
    });

    it("should resolve null when the backend throws", async () => {
        const result = await load(
            getBackend(() => {
                throw new Error("fail");
            }),
            flagOn,
        );

        expect(result).toBeNull();
    });
});
