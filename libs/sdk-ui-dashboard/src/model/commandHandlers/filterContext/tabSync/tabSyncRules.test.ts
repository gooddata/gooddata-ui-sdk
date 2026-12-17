// (C) 2026 GoodData Corporation

// @vitest-environment node

import { describe, expect, it } from "vitest";

import { type IDashboardDateFilter, idRef, newDashboardParameterizedDateFilter } from "@gooddata/sdk-model";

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

    it("writes the old absolute filter as days whatever granularity it has", () => {
        const dataSet = idRef("closed", "dataSet");
        const filter: IDashboardDateFilter = {
            dateFilter: {
                type: "absolute",
                granularity: "GDC.time.month",
                from: "2011-05-15",
                to: "2011-10-10",
                dataSet,
                localIdentifier: "common",
            },
        };

        expect(toUpsertDateFilterPayload(filter)).toEqual({
            type: "absolute",
            granularity: "GDC.time.date",
            from: "2011-05-15",
            to: "2011-10-10",
            dataSet,
            localIdentifier: "common",
        });
    });
});
