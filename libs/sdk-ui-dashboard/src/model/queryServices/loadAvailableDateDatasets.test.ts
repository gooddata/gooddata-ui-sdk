// (C) 2026 GoodData Corporation

// @vitest-environment node

import { runSaga } from "redux-saga";
import { describe, expect, it, vi } from "vitest";

import { type IInsightDefinition } from "@gooddata/sdk-model";

import { loadCatalog } from "../commandHandlers/dashboard/initializeDashboardHandler/loadCatalog.js";
import { initializeDashboard } from "../commands/dashboard.js";
import { type DashboardContext, type ObjectAvailabilityConfig } from "../types/commonTypes.js";

import { loadDateDatasetsForInsight } from "./loadAvailableDateDatasets.js";

function createContext() {
    const catalog = {
        attributes: () => [],
        availableItems: () => ({
            withOptions: () => ({ load: () => Promise.resolve({ availableDateDatasets: () => [] }) }),
        }),
    };
    const withOptions = vi.fn(() => ({ load: () => Promise.resolve(catalog) }));
    const backend = {
        workspace: () => ({ catalog: () => ({ withOptions }) }),
    };

    return { ctx: { workspace: "ws", backend } as unknown as DashboardContext, withOptions };
}

async function dateDatasetsCatalogOptions(availability: ObjectAvailabilityConfig | undefined) {
    const { ctx, withOptions } = createContext();
    await runSaga(
        { getState: () => ({ config: { config: { objectAvailability: availability } } }) },
        loadDateDatasetsForInsight,
        ctx,
        // passed through to the stubbed availability check only
        {} as IInsightDefinition,
    ).toPromise();

    return withOptions.mock.calls[0];
}

async function initializationCatalogOptions(availability: ObjectAvailabilityConfig | undefined) {
    const { ctx, withOptions } = createContext();
    const config = availability ? { objectAvailability: availability } : undefined;
    await loadCatalog(ctx, initializeDashboard(config), false);

    return withOptions.mock.calls[0];
}

describe("loadDateDatasetsForInsight", () => {
    // The caching backend keys a catalog by its options: other options load the whole catalog again.
    // The initialization reads the availability from the command, the query from the resolved config.
    it.each<[string, ObjectAvailabilityConfig | undefined, ObjectAvailabilityConfig]>([
        ["not configured", undefined, {}],
        [
            "configured with tags",
            { excludeObjectsWithTags: ["x"], includeObjectsWithTags: ["y"] },
            { excludeObjectsWithTags: ["x"], includeObjectsWithTags: ["y"] },
        ],
    ])(
        "should load the catalog with the options of the initialization (%s)",
        async (_, commandAvailability, resolvedAvailability) => {
            const initialization = await initializationCatalogOptions(commandAvailability);

            expect(initialization).toBeDefined();
            expect(await dateDatasetsCatalogOptions(resolvedAvailability)).toEqual(initialization);
        },
    );
});
