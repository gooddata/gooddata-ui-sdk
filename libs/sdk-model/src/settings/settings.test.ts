// (C) 2026 GoodData Corporation

import { describe, expect, it } from "vitest";

import { type ISettings, resolveWeekStart } from "./index.js";
import { isFiscalYearDefaultCalendar, isFiscalYearMonthOffset } from "./settings.js";

describe("resolveWeekStart", () => {
    it("defaults to Sunday when settings are missing", () => {
        const empty: ISettings = {};
        expect(resolveWeekStart(undefined)).toBe("Sunday");
        expect(resolveWeekStart(empty)).toBe("Sunday");
    });

    it("honors the weekStart setting when the Monday feature flags are not both set", () => {
        expect(resolveWeekStart({ weekStart: "Monday" })).toBe("Monday");
        expect(resolveWeekStart({ weekStart: "Sunday" })).toBe("Sunday");
    });

    it("forces Monday only when both feature flags are enabled", () => {
        // both flags → Monday, overriding weekStart
        expect(
            resolveWeekStart({
                enableNewUIWeekStartChange: true,
                weekStartOnMondayEnabled: true,
                weekStart: "Sunday",
            }),
        ).toBe("Monday");
        // only one flag → falls back to weekStart
        expect(
            resolveWeekStart({
                enableNewUIWeekStartChange: true,
                weekStartOnMondayEnabled: false,
                weekStart: "Sunday",
            }),
        ).toBe("Sunday");
    });
});

describe("fiscal year type guards", () => {
    it("recognizes a month offset, including January (0) and the previous year (-1)", () => {
        expect(isFiscalYearMonthOffset({ monthOffset: 3, yearPrefix: "FY" })).toBe(true);
        expect(isFiscalYearMonthOffset({ monthOffset: 0 })).toBe(true);
        expect(isFiscalYearMonthOffset({ monthOffset: -1 })).toBe(true);
        expect(isFiscalYearMonthOffset({ defaultCalendar: "retail" })).toBe(false);
    });

    it("recognizes a custom calendar, also when stored prefixes sit next to it", () => {
        expect(isFiscalYearDefaultCalendar({ defaultCalendar: "retail", yearPrefix: "FY" })).toBe(true);
        expect(isFiscalYearDefaultCalendar({ defaultCalendar: "" })).toBe(false);
        expect(isFiscalYearDefaultCalendar({ monthOffset: 3 })).toBe(false);
    });

    it("recognizes neither in a missing or unrelated value", () => {
        for (const value of [undefined, null, {}, "x", 3]) {
            expect(isFiscalYearMonthOffset(value)).toBe(false);
            expect(isFiscalYearDefaultCalendar(value)).toBe(false);
        }
    });
});
