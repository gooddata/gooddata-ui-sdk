// (C) 2026 GoodData Corporation

import { describe, expect, it } from "vitest";

import { getTrialCountdown } from "./trialCountdown.js";

describe("getTrialCountdown", () => {
    const now = new Date(2026, 11, 17, 12);

    it.each([
        ["2026-12-16", undefined],
        ["2026-12-17", { unit: "lastDay" }],
        ["2026-12-18", { unit: "days", count: 2 }],
        ["2027-01-14", { unit: "days", count: 29 }],
        ["2027-01-15", { unit: "months", count: 1 }],
        ["2027-01-16", { unit: "months", count: 1 }],
        ["2027-01-17", { unit: "months", count: 2 }],
        ["2027-03-17", { unit: "months", count: 4 }],
        ["2027-03-18", undefined],
    ])("returns the countdown for the expiration date %s", (expiredDate, expected) => {
        expect(getTrialCountdown(expiredDate, now)).toEqual(expected);
    });
});
