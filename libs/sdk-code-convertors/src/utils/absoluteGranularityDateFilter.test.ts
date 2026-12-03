// (C) 2026 GoodData Corporation

import { describe, expect, it } from "vitest";

import { readAbsoluteGranularityDateFilter } from "./absoluteGranularityDateFilter.js";

describe("readAbsoluteGranularityDateFilter", () => {
    it("reads a week literal and leaves a relative offset alone", () => {
        expect(
            readAbsoluteGranularityDateFilter({ granularity: "WEEK", from: "2026-05", to: "2026-08" }),
        ).toEqual({ granularity: "GDC.time.week", from: "2026-05", to: "2026-08" });
        expect(readAbsoluteGranularityDateFilter({ granularity: "WEEK", from: -1, to: 0 })).toBeUndefined();
    });

    it("reads an open range", () => {
        expect(readAbsoluteGranularityDateFilter({ granularity: "QUARTER", to: "2026-1" })).toEqual({
            granularity: "GDC.time.quarter",
            to: "2026-1",
        });
    });

    it("rejects a day or datetime range with one bound", () => {
        expect(() =>
            readAbsoluteGranularityDateFilter({ granularity: "HOUR", from: "2026-01-01 08:00" }),
        ).toThrow(/"to"/);
        expect(() => readAbsoluteGranularityDateFilter({ to: "2026-01-31" })).toThrow(/"from"/);
        expect(
            readAbsoluteGranularityDateFilter({
                granularity: "HOUR",
                from: "2026-01-01 08:00",
                to: "2026-01-01 18:00",
            }),
        ).toBeUndefined();
    });

    it("leaves a full date range to the absolute date filter", () => {
        expect(
            readAbsoluteGranularityDateFilter(
                { granularity: "WEEK", from: "2026-01-05", to: "2026-01-11" },
                undefined,
                { fullDates: "absolute" },
            ),
        ).toBeUndefined();
    });

    it("rejects a full date, a week the year does not have, and a reversed range", () => {
        expect(() =>
            readAbsoluteGranularityDateFilter({ granularity: "MONTH", from: "2026-01-01", to: "2026-03-31" }),
        ).toThrow(/full date/);
        expect(() =>
            readAbsoluteGranularityDateFilter({ granularity: "WEEK", from: "2025-53", to: "2025-53" }),
        ).toThrow(/2025-53/);
        expect(() =>
            readAbsoluteGranularityDateFilter({ granularity: "YEAR", from: "2026", to: "2024" }),
        ).toThrow(/after/);
    });

    it("rejects an unquoted year and a granularity the period filter does not have", () => {
        expect(() =>
            readAbsoluteGranularityDateFilter({ granularity: "YEAR", from: 2024, to: 2026 }),
        ).toThrow('2024 is not a valid YEAR period literal (a quoted year such as "2024"). in: from');
        expect(() =>
            readAbsoluteGranularityDateFilter({
                granularity: "WEEK_US",
                from: "2026-01-05",
                to: "2026-01-11",
            }),
        ).toThrow(/WEEK_US/);
    });
});
