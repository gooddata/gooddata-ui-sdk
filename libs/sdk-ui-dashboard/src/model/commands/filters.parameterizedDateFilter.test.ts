// (C) 2026 GoodData Corporation

// @vitest-environment node

import { describe, expect, it } from "vitest";

import { idRef, newDashboardParameterizedDateFilter, newParameterizedDateFilter } from "@gooddata/sdk-model";

import { applyDateFilter } from "./filters.js";

describe("applyDateFilter with a parameterized date filter", () => {
    it("creates the command of any type with the period of the date dataset", () => {
        const dataSet = idRef("closed", "dataSet");
        const filter = newParameterizedDateFilter(dataSet, "period", {
            localIdentifier: "closed_date",
            emptyValueHandling: "include",
        });

        expect(applyDateFilter(filter, "correlation")).toEqual({
            type: "GDC.DASH/CMD.FILTER_CONTEXT.DATE_FILTER_OF_ANY_TYPE.CHANGE_SELECTION",
            correlationId: "correlation",
            payload: {
                filter: newDashboardParameterizedDateFilter(idRef("period", "parameter"), {
                    dataSet,
                    localIdentifier: "closed_date",
                    emptyValueHandling: "include",
                }),
                dateFilterOptionLocalId: undefined,
                isWorkingSelectionChange: undefined,
            },
        });
    });
});
