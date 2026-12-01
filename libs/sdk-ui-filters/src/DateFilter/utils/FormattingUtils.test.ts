// (C) 2026 GoodData Corporation

import { describe, expect, it } from "vitest";

import { formatAbsoluteDateRange } from "./FormattingUtils.js";

describe("formatAbsoluteDateRange", () => {
    it.each([
        ["2024-05-01", "2024-06-01", "MMMM yyyy", "Mai 2024 - Juni 2024"],
        ["2024-05-01", "2024-05-01", "MMMM yyyy", "Mai 2024"],
        ["2024-05-01 09:00", "2024-05-01 10:00", "d MMMM yyyy, HH:mm", "1 Mai 2024, 09:00 - 10:00"],
        ["2024-05-01 00:00", "2024-05-02 23:59", "d MMMM yyyy, HH:mm", "1 Mai 2024 - 2 Mai 2024"],
    ])("localizes %s to %s using %s", (from, to, pattern, expected) => {
        expect(formatAbsoluteDateRange(from, to, pattern, "-", "de-DE")).toBe(expected);
    });

    it.each([undefined, "unsupported"])("defaults to English for locale %s", (locale) => {
        expect(formatAbsoluteDateRange("2024-05-01", "2024-06-01", "MMMM yyyy", "-", locale)).toBe(
            "May 2024 - June 2024",
        );
    });
});
