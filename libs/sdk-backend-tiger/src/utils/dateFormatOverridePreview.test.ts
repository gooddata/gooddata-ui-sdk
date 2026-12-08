// (C) 2026 GoodData Corporation

import { describe, expect, it } from "vitest";

import { formatDateFormatOverrideSample } from "./dateFormatOverridePreview.js";

const SAMPLE = new Date(Date.UTC(2022, 9, 17, 13, 10));

describe("formatDateFormatOverrideSample", () => {
    it("formats a day pattern with names of the locale", () => {
        expect(formatDateFormatOverrideSample("DAY", "EEEE, d MMMM y", "en-US", SAMPLE)).toBe(
            "Monday, 17 October 2022",
        );
        expect(formatDateFormatOverrideSample("DAY", "d MMMM y", "de-DE", SAMPLE)).toBe("17 Oktober 2022");
    });

    it("formats a week pattern with the week year", () => {
        expect(formatDateFormatOverrideSample("WEEK", "'W'w/YYYY", "en-US", SAMPLE)).toBe("W42/2022");
    });

    it("formats a minute pattern", () => {
        expect(formatDateFormatOverrideSample("MINUTE", "yyyy-MM-dd HH:mm", "en-US", SAMPLE)).toBe(
            "2022-10-17 13:10",
        );
    });

    it("shows the fields below the granularity as zeros, as dashboards do", () => {
        const withSeconds = new Date(Date.UTC(2022, 9, 17, 13, 10, 20));
        expect(formatDateFormatOverrideSample("MINUTE", "HH:mm:ss", "en-US", withSeconds)).toBe("13:10:00");
        expect(formatDateFormatOverrideSample("HOUR", "yyyy-MM-dd HH:mm", "en-US", withSeconds)).toBe(
            "2022-10-17 13:00",
        );
    });

    it("formats the day of week of the date", () => {
        expect(formatDateFormatOverrideSample("DAY_OF_WEEK", "EEEE", "en-US", SAMPLE)).toBe("Monday");
    });

    it("returns undefined for a pattern that cannot render", () => {
        expect(formatDateFormatOverrideSample("DAY", "'unclosed", "en-US", SAMPLE)).toBeUndefined();
    });
});
