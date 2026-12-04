// (C) 2026 GoodData Corporation

// @vitest-environment node

import { describe, expect, it } from "vitest";

import { getAbsoluteGranularities } from "./absoluteGranularities.js";

describe("getAbsoluteGranularities", () => {
    it("offers nothing without the setting", () => {
        expect(getAbsoluteGranularities(false, ["GDC.time.date", "GDC.time.month"], true)).toEqual([]);
    });

    it("offers the day and the whole periods the date dataset has, the week by its attribute", () => {
        expect(
            getAbsoluteGranularities(
                true,
                [
                    "GDC.time.year",
                    "GDC.time.quarter",
                    "GDC.time.month",
                    "GDC.time.week_us",
                    "GDC.time.date",
                    "GDC.time.hour",
                ],
                true,
            ),
        ).toEqual([
            "GDC.time.date",
            "GDC.time.week_us",
            "GDC.time.month",
            "GDC.time.quarter",
            "GDC.time.year",
        ]);
    });

    it("leaves out a granularity the date dataset does not have", () => {
        expect(
            getAbsoluteGranularities(true, ["GDC.time.quarter", "GDC.time.month", "GDC.time.date"], true),
        ).toEqual(["GDC.time.date", "GDC.time.month", "GDC.time.quarter"]);
    });

    it("leaves out the week unless whole weeks are enabled", () => {
        expect(
            getAbsoluteGranularities(true, ["GDC.time.date", "GDC.time.week_us", "GDC.time.month"], false),
        ).toEqual(["GDC.time.date", "GDC.time.month"]);
    });

    it("offers nothing when the day would be the only tab", () => {
        expect(getAbsoluteGranularities(true, ["GDC.time.date", "GDC.time.hour"], true)).toEqual([]);
        expect(
            getAbsoluteGranularities(true, ["GDC.time.fiscal_month", "GDC.time.fiscal_year"], true),
        ).toEqual([]);
    });
});
