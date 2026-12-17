// (C) 2026 GoodData Corporation

import { format } from "date-fns";
import { describe, expect, it } from "vitest";

import {
    type PeriodGridKey,
    type PeriodGridType,
    getInitialActiveDate,
    getPageShowing,
    isDateShown,
    moveActiveDate,
} from "./periodGridNavigation.js";

const CURRENT_YEAR = 2026;

function move(type: PeriodGridType, date: Date, key: PeriodGridKey, weekStartDay = 0): string {
    return format(moveActiveDate(type, date, key, { weekStartDay, currentYear: CURRENT_YEAR }), "yyyy-MM-dd");
}

describe("periodGridNavigation", () => {
    describe("getInitialActiveDate", () => {
        const own = new Date(2026, 2, 1);
        const other = new Date(2026, 4, 1);
        const now = new Date(2026, 2, 25);

        it.each([
            ["the field's own date", own, other, own],
            ["the other field's date when the field has none", null, other, other],
            ["now when neither field has one", null, null, now],
        ])("returns %s", (_name, ownDate, otherDate, expected) => {
            expect(getInitialActiveDate(ownDate, otherDate, now)).toBe(expected);
        });
    });

    describe("moveActiveDate", () => {
        it.each<[PeriodGridType, string, PeriodGridKey, string]>([
            ["date", "2026-03-31", "ArrowRight", "2026-04-01"],
            ["date", "2026-03-01", "ArrowLeft", "2026-02-28"],
            ["date", "2026-03-10", "ArrowUp", "2026-03-03"],
            ["date", "2026-03-28", "ArrowDown", "2026-04-04"],
            ["date", "2028-02-29", "PageDown", "2029-02-28"],
            ["date", "2028-02-29", "PageUp", "2027-02-28"],
            ["month", "2026-12-01", "ArrowRight", "2027-01-01"],
            ["month", "2026-01-01", "ArrowLeft", "2025-12-01"],
            ["month", "2026-02-01", "ArrowUp", "2025-11-01"],
            ["month", "2026-11-01", "ArrowDown", "2027-02-01"],
            ["month", "2026-03-01", "PageDown", "2027-03-01"],
            ["month", "2026-05-01", "Home", "2026-04-01"],
            ["month", "2026-05-01", "End", "2026-06-01"],
            ["quarter", "2026-10-01", "ArrowRight", "2027-01-01"],
            ["quarter", "2026-04-01", "ArrowUp", "2025-04-01"],
            ["quarter", "2026-04-01", "PageUp", "2025-04-01"],
            ["quarter", "2026-04-01", "Home", "2026-01-01"],
            ["quarter", "2026-04-01", "End", "2026-10-01"],
            ["year", "2026-01-01", "ArrowRight", "2027-01-01"],
            ["year", "2026-01-01", "ArrowDown", "2031-01-01"],
            ["year", "2026-01-01", "PageDown", "2041-01-01"],
            ["year", "2026-01-01", "Home", "2024-01-01"],
            ["year", "2026-01-01", "End", "2028-01-01"],
        ])("moves a %s cell from %s with %s to %s", (type, from, key, expected) => {
            expect(move(type, new Date(`${from}T00:00`), key)).toBe(expected);
        });

        it("starts the period of any day in it", () => {
            expect(move("month", new Date(2026, 0, 31), "ArrowRight")).toBe("2026-02-01");
        });

        it.each([
            [0, "Home", "2026-03-08"],
            [0, "End", "2026-03-14"],
            [1, "Home", "2026-03-09"],
            [1, "End", "2026-03-15"],
        ] as const)(
            "goes to the row edge of a day with week start %i and %s",
            (weekStartDay, key, expected) => {
                // 2026-03-11 is a Wednesday.
                expect(move("date", new Date(2026, 2, 11), key, weekStartDay)).toBe(expected);
            },
        );
    });

    describe("page", () => {
        it.each<[PeriodGridType, Date, Date, boolean]>([
            ["date", new Date(2026, 3, 30), new Date(2026, 2, 15), true],
            ["date", new Date(2026, 4, 1), new Date(2026, 2, 15), false],
            ["date", new Date(2026, 1, 28), new Date(2026, 2, 15), false],
            ["month", new Date(2027, 11, 1), new Date(2026, 2, 1), true],
            ["month", new Date(2028, 0, 1), new Date(2026, 2, 1), false],
            ["quarter", new Date(2025, 9, 1), new Date(2026, 0, 1), false],
            ["year", new Date(2033, 0, 1), new Date(2026, 0, 1), true],
            ["year", new Date(2034, 0, 1), new Date(2026, 0, 1), false],
        ])("tells whether a %s period %s is shown on the page of %s", (type, date, page, expected) => {
            expect(isDateShown(type, date, page, CURRENT_YEAR)).toBe(expected);
        });

        it("keeps a page that shows the date", () => {
            const page = new Date(2026, 2, 15);
            expect(getPageShowing("date", new Date(2026, 3, 1), page, CURRENT_YEAR)).toBe(page);
        });

        it.each<[PeriodGridType, Date, string]>([
            ["date", new Date(2026, 1, 28), "2026-02-01"],
            ["date", new Date(2026, 4, 1), "2026-04-01"],
            ["month", new Date(2028, 0, 1), "2027-01-01"],
            ["month", new Date(2025, 11, 1), "2025-01-01"],
            ["year", new Date(2034, 0, 1), "2034-01-01"],
            ["year", new Date(2018, 0, 1), "2004-01-01"],
        ])("moves the page for a %s period %s to %s", (type, date, expected) => {
            const page = new Date(2026, 2, 15);
            expect(format(getPageShowing(type, date, page, CURRENT_YEAR), "yyyy-MM-dd")).toBe(expected);
        });
    });
});
