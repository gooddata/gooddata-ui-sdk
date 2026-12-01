// (C) 2026 GoodData Corporation

// @vitest-environment node

import { describe, expect, it } from "vitest";

import { idRef, newDashboardParameterizedDateFilter } from "@gooddata/sdk-model";

import { toUpsertDateFilterPayload } from "./tabSyncRules.js";

describe("toUpsertDateFilterPayload", () => {
    const parameter = idRef("fiscal_year", "parameter");

    it("writes the period of the common date filter", () => {
        const period = newDashboardParameterizedDateFilter(parameter, { localIdentifier: "common" });

        expect(toUpsertDateFilterPayload(period)).toEqual({
            type: "parameterized",
            parameter,
            localIdentifier: "common",
        });
    });

    it("writes the period of a date dataset with its empty values handling", () => {
        const dataSet = idRef("closed", "dataSet");
        const period = newDashboardParameterizedDateFilter(parameter, {
            dataSet,
            emptyValueHandling: "include",
        });

        expect(toUpsertDateFilterPayload(period)).toEqual({
            type: "parameterized",
            parameter,
            dataSet,
            emptyValueHandling: "include",
        });
    });
});
