// (C) 2026 GoodData Corporation

// @vitest-environment node

import { describe, expect, it } from "vitest";

import { dummyBackend } from "@gooddata/sdk-backend-mockingbird";
import {
    type IDateRangeParameterMetadataObject,
    type IDateRangeParameterPeriod,
    type WeekStart,
    idRef,
    newAbsoluteDateFilter,
    newParameterizedDateFilter,
} from "@gooddata/sdk-model";

import { resolveFilterValues } from "./filterValuesResolver.js";
import {
    executionDay,
    toPeriodDaysFilter,
    toPeriodRangeFilter,
    withOpenEndAt,
} from "./periodFilterValues.js";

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

describe("executionDay", () => {
    const lastHalfHourOfMayInUtc = new Date("2026-05-31T23:30:00Z");

    it.each([
        ["2026-05-31T23:30:00Z", "2026-05-31"],
        ["2026-06-01T01:30:00+02:00", "2026-06-01"],
        ["2026-05-31T19:30:00.123-04:00", "2026-05-31"],
    ])("is the date written in the execution timestamp %s, whatever the time zone", (timestamp, day) => {
        expect(executionDay(timestamp, "Asia/Tokyo", lastHalfHourOfMayInUtc)).toBe(day);
    });

    it.each([
        ["UTC", "2026-05-31"],
        ["Europe/Prague", "2026-06-01"],
        ["America/Los_Angeles", "2026-05-31"],
    ])("is today in %s without an execution timestamp", (timezone, day) => {
        expect(executionDay(undefined, timezone, lastHalfHourOfMayInUtc)).toBe(day);
    });

    it("is not known for an execution timestamp that does not start with a valid date", () => {
        expect(executionDay("not a time", "UTC", lastHalfHourOfMayInUtc)).toBeUndefined();
    });

    it("is not known in a time zone the browser does not know", () => {
        expect(executionDay(undefined, "Not/AZone", lastHalfHourOfMayInUtc)).toBeUndefined();
    });
});

describe("withOpenEndAt", () => {
    // Sunday, in the ISO-8601 week 2026-19
    const day = "2026-05-10";
    const sinceMarch = loadedPeriod({ granularity: "GDC.time.month", from: "2026-03" });

    it.each<[string, IDateRangeParameterPeriod, WeekStart, { from: string; to: string }]>([
        [
            "days",
            { granularity: "GDC.time.date", from: "2026-05-01" },
            "Sunday",
            { from: "2026-05-01", to: "2026-05-10" },
        ],
        [
            "weeks starting on Monday",
            { granularity: "GDC.time.week", from: "2026-18" },
            "Monday",
            { from: "2026-04-27", to: "2026-05-10" },
        ],
        [
            "weeks starting on Sunday",
            { granularity: "GDC.time.week", from: "2026-18" },
            "Sunday",
            { from: "2026-04-26", to: "2026-05-16" },
        ],
        [
            "months",
            { granularity: "GDC.time.month", from: "2026-03" },
            "Sunday",
            { from: "2026-03-01", to: "2026-05-31" },
        ],
        [
            "quarters",
            { granularity: "GDC.time.quarter", from: "2025-3" },
            "Sunday",
            { from: "2025-07-01", to: "2026-06-30" },
        ],
        [
            "years starting with the execution day",
            { granularity: "GDC.time.year", from: "2026" },
            "Sunday",
            { from: "2026-01-01", to: "2026-12-31" },
        ],
    ])("ends a period of %s with the one of the execution day", (_desc, value, weekStart, days) => {
        expect(
            toPeriodDaysFilter(period, [withOpenEndAt(loadedPeriod(value), weekStart, day)], weekStart),
        ).toEqual({
            absoluteDateFilter: { dataSet, ...days, localIdentifier: "closedFilter" },
        });
    });

    it.each<[WeekStart, string]>([
        ["Monday", "2026-53"],
        ["Sunday", "2027-01"],
    ])("counts weeks starting on %s across the end of the year by their ISO-8601 year", (weekStart, week) => {
        const sinceWeek50 = loadedPeriod({ granularity: "GDC.time.week", from: "2026-50" });

        // Sunday, the last day of the ISO-8601 week 2026-53
        expect(withOpenEndAt(sinceWeek50, weekStart, "2027-01-03").definition.defaultValue.to).toBe(week);
    });

    it.each<[string, IDateRangeParameterPeriod]>([
        ["has an end", { granularity: "GDC.time.month", from: "2026-03", to: "2026-04" }],
        ["has no start", { granularity: "GDC.time.month", to: "2026-04" }],
        ["has neither a start nor an end", { granularity: "GDC.time.month" }],
        ["starts after the execution day", { granularity: "GDC.time.quarter", from: "2026-3" }],
        ["is shorter than a day", { granularity: "GDC.time.hour", from: "2026-05-10 09" }],
        ["has a start that is not a period", { granularity: "GDC.time.week", from: "2026-54" }],
    ])("keeps a period that %s", (_desc, value) => {
        const loaded = loadedPeriod(value);

        expect(withOpenEndAt(loaded, "Sunday", day)).toBe(loaded);
    });

    it("keeps a period when the execution day is not known", () => {
        expect(withOpenEndAt(sinceMarch, "Sunday", undefined)).toBe(sinceMarch);
    });
});
