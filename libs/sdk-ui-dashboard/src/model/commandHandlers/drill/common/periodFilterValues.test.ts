// (C) 2026 GoodData Corporation

// @vitest-environment node

import { describe, expect, it } from "vitest";

import { dummyBackend } from "@gooddata/sdk-backend-mockingbird";
import {
    type IDateRangeParameterMetadataObject,
    type IDateRangeParameterPeriod,
    idRef,
    newAbsoluteDateFilter,
    newParameterizedDateFilter,
} from "@gooddata/sdk-model";

import { resolveFilterValues } from "./filterValuesResolver.js";
import { toPeriodDaysFilter, toPeriodRangeFilter } from "./periodFilterValues.js";

const dataSet = idRef("closed", "dataSet");
const parameter = idRef("fiscalYear", "parameter");
const period = newParameterizedDateFilter(dataSet, parameter, { localIdentifier: "closedFilter" });

function loadedPeriod(defaultValue: IDateRangeParameterPeriod): IDateRangeParameterMetadataObject {
    return {
        type: "parameter",
        id: "fiscalYear",
        uri: "/parameters/fiscalYear",
        ref: parameter,
        title: "Fiscal year",
        description: "",
        production: true,
        deprecated: false,
        unlisted: false,
        definition: { type: "DATE_RANGE", defaultValue },
    };
}

describe("toPeriodRangeFilter", () => {
    it.each([
        ["months", { granularity: "GDC.time.month", from: "2025-08", to: "2026-07" }],
        ["weeks", { granularity: "GDC.time.week", from: "2026-01", to: "2026-05" }],
        ["years open at the start", { granularity: "GDC.time.year", to: "2026" }],
        ["quarters open at the end", { granularity: "GDC.time.quarter", from: "2025-3" }],
    ] as const)("stands for a period of %s by its range of whole periods", (_desc, value) => {
        expect(toPeriodRangeFilter(period, [loadedPeriod(value)])).toEqual({
            absoluteGranularityDateFilter: { dataSet, ...value },
        });
    });

    it("stands for a period of days by its days", () => {
        expect(
            toPeriodRangeFilter(period, [
                loadedPeriod({ granularity: "GDC.time.date", from: "2026-01-05", to: "2026-01-11" }),
            ]),
        ).toEqual({ absoluteDateFilter: { dataSet, from: "2026-01-05", to: "2026-01-11" } });
    });

    it.each<[string, IDateRangeParameterPeriod]>([
        ["has no range", { granularity: "GDC.time.month" }],
        [
            "has a value that is not a period",
            { granularity: "GDC.time.week", from: "2026-54", to: "2026-54" },
        ],
        ["ends before it starts", { granularity: "GDC.time.month", from: "2026-07", to: "2025-08" }],
        [
            "is shorter than a day",
            { granularity: "GDC.time.hour", from: "2026-01-05 09", to: "2026-01-05 17" },
        ],
    ])("keeps a period that %s", (_desc, value) => {
        expect(toPeriodRangeFilter(period, [loadedPeriod(value)])).toBe(period);
    });

    it("keeps a period that is not loaded", () => {
        expect(toPeriodRangeFilter(period, [])).toBe(period);
    });

    it("stands for a range of days open on one side by its known day and an empty one", () => {
        expect(
            toPeriodRangeFilter(period, [loadedPeriod({ granularity: "GDC.time.date", from: "2026-01-05" })]),
        ).toEqual({ absoluteDateFilter: { dataSet, from: "2026-01-05", to: "" } });
    });

    it.each<[string, IDateRangeParameterPeriod, "Sunday" | "Monday", { from: string; to: string }]>([
        [
            "months",
            { granularity: "GDC.time.month", from: "2025-08", to: "2026-07" },
            "Sunday",
            { from: "2025-08-01", to: "2026-07-31" },
        ],
        [
            "weeks starting on Monday",
            { granularity: "GDC.time.week", from: "2026-02", to: "2026-02" },
            "Monday",
            { from: "2026-01-05", to: "2026-01-11" },
        ],
        [
            "years open at the start",
            { granularity: "GDC.time.year", to: "2026" },
            "Sunday",
            { from: "", to: "2026-12-31" },
        ],
        [
            "days",
            { granularity: "GDC.time.date", from: "2026-01-05", to: "2026-01-11" },
            "Sunday",
            { from: "2026-01-05", to: "2026-01-11" },
        ],
        [
            "days open at the end",
            { granularity: "GDC.time.date", from: "2026-01-05" },
            "Sunday",
            { from: "2026-01-05", to: "" },
        ],
    ])("lets the days of a period of %s be resolved", async (_desc, value, weekStart, days) => {
        const resolved = await resolveFilterValues(
            [toPeriodRangeFilter(period, [loadedPeriod(value)])],
            undefined,
            undefined,
            {
                weekStart,
            },
        );

        expect(resolved.dateFilters).toEqual([days]);
    });

    it("lets the resolution skip a period it keeps", async () => {
        const resolved = await resolveFilterValues(
            [toPeriodRangeFilter(period, []), newAbsoluteDateFilter(dataSet, "2026-01-05", "2026-01-11")],
            dummyBackend(),
            "workspace",
            { weekStart: "Sunday" },
        );

        expect(resolved.dateFilters).toEqual([{ from: "2026-01-05", to: "2026-01-11" }]);
    });
});

describe("toPeriodDaysFilter", () => {
    it.each<[string, IDateRangeParameterPeriod, "Sunday" | "Monday", { from: string; to: string }]>([
        [
            "days",
            { granularity: "GDC.time.date", from: "2026-01-05", to: "2026-01-11" },
            "Sunday",
            { from: "2026-01-05", to: "2026-01-11" },
        ],
        [
            "months",
            { granularity: "GDC.time.month", from: "2025-08", to: "2026-07" },
            "Sunday",
            { from: "2025-08-01", to: "2026-07-31" },
        ],
        [
            "weeks starting on Monday",
            { granularity: "GDC.time.week", from: "2026-02", to: "2026-02" },
            "Monday",
            { from: "2026-01-05", to: "2026-01-11" },
        ],
        [
            "weeks starting on Sunday",
            { granularity: "GDC.time.week", from: "2026-02", to: "2026-02" },
            "Sunday",
            { from: "2026-01-04", to: "2026-01-10" },
        ],
    ])("passes a period of %s as its days", (_desc, value, weekStart, days) => {
        expect(toPeriodDaysFilter(period, [loadedPeriod(value)], weekStart)).toEqual({
            absoluteDateFilter: { dataSet, ...days, localIdentifier: "closedFilter" },
        });
    });

    it("keeps how the period treats empty date values", () => {
        const withEmptyValues = newParameterizedDateFilter(dataSet, parameter, {
            emptyValueHandling: "include",
        });

        expect(
            toPeriodDaysFilter(
                withEmptyValues,
                [loadedPeriod({ granularity: "GDC.time.month", from: "2026-01", to: "2026-01" })],
                "Sunday",
            ),
        ).toEqual({
            absoluteDateFilter: {
                dataSet,
                from: "2026-01-01",
                to: "2026-01-31",
                emptyValueHandling: "include",
            },
        });
    });

    it.each<[string, IDateRangeParameterPeriod]>([
        ["is open at the start", { granularity: "GDC.time.year", to: "2026" }],
        ["is open at the end", { granularity: "GDC.time.quarter", from: "2025-3" }],
        ["is a range of days open on one side", { granularity: "GDC.time.date", from: "2026-01-05" }],
        [
            "has a value that is not a period",
            { granularity: "GDC.time.week", from: "2026-54", to: "2026-54" },
        ],
        [
            "is shorter than a day",
            { granularity: "GDC.time.hour", from: "2026-01-05 09", to: "2026-01-05 17" },
        ],
    ])("keeps a period that %s", (_desc, value) => {
        expect(toPeriodDaysFilter(period, [loadedPeriod(value)], "Sunday")).toBe(period);
    });

    it("keeps a period that is not loaded", () => {
        expect(toPeriodDaysFilter(period, [], "Sunday")).toBe(period);
    });
});
