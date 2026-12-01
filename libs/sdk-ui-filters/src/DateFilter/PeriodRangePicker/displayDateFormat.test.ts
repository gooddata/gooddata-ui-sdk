// (C) 2026 GoodData Corporation

import { describe, expect, it } from "vitest";

import { toDisplayDateFormat } from "./displayDateFormat.js";

describe("toDisplayDateFormat", () => {
    it.each([
        ["M/d/y", "M/D/YYYY"],
        ["dd/MM/y", "DD/MM/YYYY"],
        ["y.MM.dd", "YYYY.MM.DD"],
        ["MM/dd/yyyy", "MM/DD/YYYY"],
        ["d/M/yy", "D/M/YY"],
        ["yyyy-'year'-MM-dd", "YYYY-year-MM-DD"],
        ["yyyy-'day' d", "YYYY-day D"],
        ["yyyy-MM-dd'T'", "YYYY-MM-DDT"],
    ])("rewrites %s to %s", (input, expected) => {
        expect(toDisplayDateFormat(input)).toBe(expected);
    });
});
