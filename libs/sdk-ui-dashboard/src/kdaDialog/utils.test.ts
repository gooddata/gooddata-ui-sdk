// (C) 2026 GoodData Corporation

import { describe, expect, it } from "vitest";

import { type IKdaDataPoint } from "./types.js";
import { formatKeyDriverAnalysisDateRange } from "./utils.js";

// The range carries the backend wall-clock in UTC and must show it unchanged in every browser timezone.
// The tests run in the timezone of the machine (this package runs its tests in worker threads, where the
// TZ variable cannot be changed); a browser timezone east of UTC would shift every value below.
describe("formatKeyDriverAnalysisDateRange", () => {
    const point = (date: string, pattern: string, locale = "en-US", timezone?: string): IKdaDataPoint => ({
        date,
        value: undefined,
        format: { locale, pattern, timezone },
    });

    const single = (
        date: string,
        pattern: string,
        ...rest: [locale?: string, timezone?: string]
    ): [IKdaDataPoint, IKdaDataPoint] => [point(date, pattern, ...rest), point(date, pattern, ...rest)];

    it("should return a placeholder for a missing range", () => {
        expect(formatKeyDriverAnalysisDateRange(undefined, "-")).toBe(" - ");
    });

    describe("locale", () => {
        it("should use the locale of the format instead of the given locale", () => {
            expect(
                formatKeyDriverAnalysisDateRange(
                    [point("2024-05-01", "MMMM yyyy", "fr-FR"), point("2024-06-01", "MMMM yyyy", "fr-FR")],
                    "-",
                    "de-DE",
                ),
            ).toBe("mai 2024 - juin 2024");
        });

        it("should use the given locale for a range without a format", () => {
            const from: IKdaDataPoint = { date: "2024-05-01", value: undefined };
            const to: IKdaDataPoint = { date: "2024-06-01", value: undefined };
            expect(formatKeyDriverAnalysisDateRange([from, to], "-", "de-DE")).toBe(
                "2024-05-01 - 2024-06-01",
            );
        });

        it("should use the built-in pattern of the granularity for a range without a format", () => {
            const from: IKdaDataPoint = { date: "2026-03-29T01:00:00.000Z", value: undefined };
            const to: IKdaDataPoint = { date: "2026-03-29T02:00:00.000Z", value: undefined };
            expect(formatKeyDriverAnalysisDateRange([from, to], "-", "en-US", "GDC.time.hour")).toBe(
                "3/29/2026, 1 AM - 3/29/2026, 2 AM",
            );
        });

        it.each([
            ["de-DE", "Januar 2026"],
            ["cs-CZ", "ledna 2026"],
            ["en-US-x-24h", "January 2026"],
            ["xx-XX", "January 2026"],
        ])("should print month names in the %s format locale", (locale, expected) => {
            expect(
                formatKeyDriverAnalysisDateRange(single("2026-01-26", "MMMM yyyy", locale), "-", "en-US"),
            ).toBe(expected);
        });
    });

    describe("ICU pattern", () => {
        it("should keep quoted text unchanged", () => {
            expect(
                formatKeyDriverAnalysisDateRange(
                    [point("2026-01-26", "'Week' w/YYYY"), point("2026-02-02", "'Week' w/YYYY")],
                    "-",
                    "en-US",
                    "GDC.time.week_us",
                ),
            ).toBe("Week 5/2026 - Week 6/2026");
        });

        it("should keep quoted text with week letters on a date granularity", () => {
            expect(
                formatKeyDriverAnalysisDateRange(
                    single("2026-03-16", "'Week of' d MMM yyyy"),
                    "-",
                    "en-US",
                    "GDC.time.date",
                ),
            ).toBe("Week of 16 Mar 2026");
        });

        it("should print the day of the year", () => {
            expect(
                formatKeyDriverAnalysisDateRange(
                    single("2026-02-01", "D/yyyy"),
                    "-",
                    "en-US",
                    "GDC.time.date",
                ),
            ).toBe("32/2026");
        });

        it.each(["GDC.time.week_us", "GDC.time.week", undefined] as const)(
            "should print ISO weeks for the %s granularity",
            (granularity) => {
                expect(
                    formatKeyDriverAnalysisDateRange(
                        [point("2021-01-01", "YYYY-'W'ww"), point("2021-01-04", "YYYY-'W'ww")],
                        "-",
                        "de-DE",
                        granularity,
                    ),
                ).toBe("2020-W53 - 2021-W01");
            },
        );

        it("should print the calendar year of a week pattern with the y field", () => {
            expect(
                formatKeyDriverAnalysisDateRange(
                    single("2021-01-01", "w/y"),
                    "-",
                    "en-US",
                    "GDC.time.week_us",
                ),
            ).toBe("53/2021");
        });
    });

    describe("pattern that cannot be applied", () => {
        it.each([
            ["an unsupported field", "W MMM", "GDC.time.month", "Jan 2026"],
            ["a two-digit week year", "w/YY", "GDC.time.week_us", "5/2026"],
            ["an unclosed quote", "'Week w/Y", "GDC.time.week_us", "5/2026"],
            ["a letter that is not a field", "MMM j", "GDC.time.date", "2026-01-26"],
            ["an unsupported field and no granularity", "W MMM", undefined, "2026-01-26"],
        ] as const)("should use the built-in pattern for %s", (_, pattern, granularity, expected) => {
            expect(
                formatKeyDriverAnalysisDateRange(single("2026-01-26", pattern), "-", "en-US", granularity),
            ).toBe(expected);
        });

        it("should show the raw value of an invalid date", () => {
            expect(formatKeyDriverAnalysisDateRange(single("not a date", "MMM y"), "-")).toBe("not a date");
        });
    });

    describe("range", () => {
        it("should print a range with the same text on both ends once", () => {
            expect(formatKeyDriverAnalysisDateRange(single("2024-05-01", "MMMM yyyy"), "-")).toBe("May 2024");
        });

        it("should print both ends of a range within one day", () => {
            expect(
                formatKeyDriverAnalysisDateRange(
                    [
                        point("2026-03-29T01:00:00.000Z", "M/d/y, h a"),
                        point("2026-03-29T02:00:00.000Z", "M/d/y, h a"),
                    ],
                    "vs",
                    "en-US",
                    "GDC.time.hour",
                ),
            ).toBe("3/29/2026, 1 AM vs 3/29/2026, 2 AM");
        });

        it("should show the dates as the backend computed them", () => {
            expect(
                formatKeyDriverAnalysisDateRange(
                    [
                        point("2026-03-28T00:00:00.000Z", "dd.MM.yyyy"),
                        point("2026-03-29T00:00:00.000Z", "dd.MM.yyyy"),
                    ],
                    "-",
                ),
            ).toBe("28.03.2026 - 29.03.2026");
        });

        it("should show the times as the backend computed them, also in a browser timezone gap", () => {
            // 2026-03-29 02:30 does not exist in Europe/Prague
            expect(
                formatKeyDriverAnalysisDateRange(
                    [
                        point("2026-03-29T01:30:00.000Z", "dd.MM.yyyy, HH:mm"),
                        point("2026-03-29T02:30:00.000Z", "dd.MM.yyyy, HH:mm"),
                    ],
                    "-",
                ),
            ).toBe("29.03.2026, 01:30 - 29.03.2026, 02:30");
        });

        it("should tell the days apart by the backend wall-clock", () => {
            // the same local day in the browser timezones east of UTC, different days for the backend
            expect(
                formatKeyDriverAnalysisDateRange(
                    [
                        point("2026-03-28T23:30:00.000Z", "dd.MM.yyyy, HH:mm"),
                        point("2026-03-29T00:30:00.000Z", "dd.MM.yyyy, HH:mm"),
                    ],
                    "-",
                ),
            ).toBe("28.03.2026, 23:30 - 29.03.2026, 00:30");
        });
    });

    describe("timezone tokens", () => {
        const pattern = "MM/dd/y, HH:mm z";

        it("should print the timezone of the format", () => {
            expect(
                formatKeyDriverAnalysisDateRange(
                    [
                        point("2026-01-15T10:00:00.000Z", pattern, "en-US", "Europe/Prague"),
                        point("2026-07-15T10:00:00.000Z", pattern, "en-US", "Europe/Prague"),
                    ],
                    "-",
                    "en-US",
                    "GDC.time.minute",
                ),
            ).toBe("01/15/2026, 10:00 GMT+1 - 07/15/2026, 10:00 GMT+2");
        });

        it.each([
            ["no timezone", undefined],
            ["a timezone the browser does not know", "Mars/Phobos"],
        ])("should print no timezone for a format with %s", (_, timezone) => {
            expect(
                formatKeyDriverAnalysisDateRange(
                    single("2026-07-15T10:00:00.000Z", pattern, "en-US", timezone),
                    "-",
                    "en-US",
                    "GDC.time.minute",
                ),
            ).toBe("07/15/2026, 10:00");
        });

        it("should keep the letters of quoted text", () => {
            expect(
                formatKeyDriverAnalysisDateRange(
                    single("2026-07-15T10:00:00.000Z", "HH:mm 'zone'"),
                    "-",
                    "en-US",
                    "GDC.time.minute",
                ),
            ).toBe("10:00 zone");
        });
    });
});
