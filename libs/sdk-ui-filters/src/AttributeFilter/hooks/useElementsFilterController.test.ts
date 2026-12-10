// (C) 2026 GoodData Corporation

import { describe, expect, it } from "vitest";

import { type IAttributeFilter, idRef, newPositiveAttributeFilter } from "@gooddata/sdk-model";

import { isExternalFilterChange } from "./useElementsFilterController.js";

const primaryLabel = idRef("country.name", "displayForm");
const secondaryLabel = idRef("country.code", "displayForm");

// saved on the secondary label, migrated by the handler to the primary label
const savedFilter = newPositiveAttributeFilter(secondaryLabel, { values: ["DE"] });
const migratedSavedFilter = newPositiveAttributeFilter(primaryLabel, { values: ["Germany"] });
const userFilter = newPositiveAttributeFilter(primaryLabel, { values: ["Germany", "Czechia"] });
const userFilterToDisplay = newPositiveAttributeFilter(secondaryLabel, { values: ["DE", "CZ"] });

function handlerWith(filter: IAttributeFilter, filterToDisplay: IAttributeFilter) {
    return {
        getFilter: () => filter,
        getFilterToDisplay: () => filterToDisplay,
        getOriginalFilter: () => savedFilter,
    };
}

describe("isExternalFilterChange", () => {
    it("ignores the unchanged saved filter while the handler holds a newer selection on the migrated label", () => {
        const handler = handlerWith(userFilter, userFilterToDisplay);

        expect(isExternalFilterChange(savedFilter, savedFilter, handler)).toBe(false);
    });

    it("reports a change back to the saved filter after the prop held another selection", () => {
        const handler = handlerWith(userFilter, userFilterToDisplay);

        expect(isExternalFilterChange(savedFilter, userFilter, handler)).toBe(true);
    });

    it("does not report the saved filter when the handler already shows it", () => {
        const handler = handlerWith(migratedSavedFilter, savedFilter);

        expect(isExternalFilterChange(savedFilter, userFilter, handler)).toBe(false);
    });

    it("reports a different filter on the primary label", () => {
        const handler = handlerWith(migratedSavedFilter, savedFilter);

        expect(isExternalFilterChange(userFilter, savedFilter, handler)).toBe(true);
    });
});
