// (C) 2026 GoodData Corporation

import { describe, expect, it } from "vitest";

import { type ICatalogCollectionResolution, idRef } from "@gooddata/sdk-model";

import { combinedRootReducer } from "../../reducers/combined_root_reducer.js";
import { getInitializedState } from "../../tests/state.test.helpers.js";

import { setCatalogCollectionResolution } from "./catalog_collection_actions.js";
import { getActiveCatalogCollection } from "./catalog_collection_selectors.js";

const resolution: ICatalogCollectionResolution = {
    activeCollection: { ref: idRef("sales"), title: "Sales", items: [], catchAll: false },
    availableCollections: [{ ref: idRef("sales"), title: "Sales" }],
};

describe("catalogCollection store", () => {
    it("returns the active collection of the stored resolution", () => {
        const state = combinedRootReducer(getInitializedState(), setCatalogCollectionResolution(resolution));

        expect(getActiveCatalogCollection(state)).toBe(resolution.activeCollection);
    });

    it("replaces the resolution with null", () => {
        const loaded = combinedRootReducer(getInitializedState(), setCatalogCollectionResolution(resolution));

        const state = combinedRootReducer(loaded, setCatalogCollectionResolution(null));

        expect(getActiveCatalogCollection(state)).toBeUndefined();
    });
});
