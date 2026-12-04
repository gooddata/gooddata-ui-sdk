// (C) 2026 GoodData Corporation

import { describe, expect, it } from "vitest";

import { isNonexistentDate } from "./nonexistentDate.js";

const LOCALE = "en_US";

describe("isNonexistentDate", () => {
    it.each([
        ["2/29/2026", "M/d/y"],
        ["02/30/2026", "MM/dd/yyyy"],
        ["30 Feb 2026", "d MMM y"],
    ])("is true for %s in %s", (text, pattern) => {
        expect(isNonexistentDate(text, pattern, LOCALE)).toBe(true);
    });

    it.each([
        ["2/29/2028", "M/d/y"],
        ["2-29-2026", "M/d/y"],
        ["2/29/2026", "MM/dd/yyyy"],
        ["02/28/2026", "M/d/y"],
        ["2/30/20", "M/d/y"],
        ["garbage", "M/d/y"],
    ])("is false for %s in %s", (text, pattern) => {
        expect(isNonexistentDate(text, pattern, LOCALE)).toBe(false);
    });
});
