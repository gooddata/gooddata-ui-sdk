// (C) 2026 GoodData Corporation

import { invariant } from "ts-invariant";
import { describe, expect, it, vi } from "vitest";

import { type DateAttributeGranularity } from "@gooddata/sdk-model";

import { createDateValueFormatter, guardDateValueFormatter } from "./dateValueFormatter.js";
import { type FormattingLocale, defaultDateFormatter } from "./defaultDateFormatter.js";

describe("custom ICU patterns rendered by the default date formatter", () => {
    const formatter = createDateValueFormatter(defaultDateFormatter);

    it.each<[string, DateAttributeGranularity, FormattingLocale, string, string]>([
        ["2024-01-23", "GDC.time.date", "en-US", "yyyy-MM-dd", "2024-01-23"],
        ["2024-01-23 13:10", "GDC.time.minute", "en-US", "yyyy-MM-dd HH:mm", "2024-01-23 13:10"],
        ["2026-12", "GDC.time.week_us", "en-US", "'W'w/YYYY", "W12/2026"],
        ["2026-03-16", "GDC.time.date", "de-DE", "EEEE, dd.MM.yyyy", "Montag, 16.03.2026"],
        ["2026-03-16", "GDC.time.date", "ja-JP", "y'年'M'月'd'日'", "2026年3月16日"],
        ["2026-01", "GDC.time.week_us", "en-US", "'Week of' d MMM yyyy", "Week of 29 Dec 2025"],
        ["2026-01", "GDC.time.week_us", "en-US", "w/YYYY", "1/2026"],
        ["05", "GDC.time.week_in_year", "en-US", "ww", "05"],
        ["2026", "GDC.time.year", "en-US", "'yyyy''s' y", "yyyy's 2026"],
        ["2026-1", "GDC.time.quarter", "en-US", "'Q'Q yy", "Q1 26"],
        ["2026-03", "GDC.time.month", "cs-CZ", "LLLL y", "březen 2026"],
        ["2026-03-16", "GDC.time.date", "en-US", "D. 'day of' y", "75. day of 2026"],
        ["2026-03-16 14:05:09", "GDC.time.second", "en-US", "dd.MM.y h:mm:ss a", "16.03.2026 2:05:09 PM"],
        ["14", "GDC.time.hour_in_day", "en-US", "HH", "14"],
        ["01", "GDC.time.day_in_week", "en-US", "EEEE", "Monday"],
        ["03", "GDC.time.month_in_year", "en-US", "MMMM", "March"],
    ])("should format %s on %s in %s by %s as %s", (value, granularity, locale, pattern, expected) => {
        expect(formatter(value, granularity, locale, pattern)).toBe(expected);
    });

    it.each<[string, DateAttributeGranularity, string, string]>([
        ["2026-03-17", "GDC.time.date", "EEEE '#'F 'in' MMMM", "2026-03-17"],
        ["01", "GDC.time.day_in_week", "e", "Mon"],
        ["2026-03-16 14:05", "GDC.time.minute", "HH:mm VV", "2026-03-16, 2:05 PM"],
        ["2026-03-16", "GDC.time.date", "d 'of MMM", "2026-03-16"],
    ])(
        "should format %s on %s by the default pattern when %s can't be rendered",
        (value, granularity, pattern, expected) => {
            const warn = vi.spyOn(invariant, "warn").mockImplementation(() => {});
            const fallbackFormatter = guardDateValueFormatter(formatter, "label", "defaultPattern");
            expect(fallbackFormatter(value, granularity, "en-US", pattern)).toBe(expected);
            expect(warn).toHaveBeenCalledOnce();
            warn.mockRestore();
        },
    );

    it.each<[string, DateAttributeGranularity, FormattingLocale, string]>([
        ["2026-12", "GDC.time.week_us", "en-US", "12/2026"],
        ["2026-01", "GDC.time.week_us", "en-US", "1/2026"],
        ["2020-53", "GDC.time.week_us", "en-US", "53/2020"],
        ["2026-1", "GDC.time.quarter", "en-US", "Q1 2026"],
        ["2026-1", "GDC.time.quarter", "cs-CZ", "1. čtvrtletí 2026"],
        ["2026-03-16 14:05", "GDC.time.minute", "en-US", "3/16/2026, 2:05 PM"],
    ])(
        "should format %s on %s in %s by the default pattern as %s",
        (value, granularity, locale, expected) => {
            expect(formatter(value, granularity, locale)).toBe(expected);
        },
    );
});
