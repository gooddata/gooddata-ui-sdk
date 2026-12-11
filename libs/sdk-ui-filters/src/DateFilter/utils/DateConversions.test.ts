// (C) 2019-2026 GoodData Corporation

// @vitest-environment node

// import moment from "moment";
import { describe, expect, it, vi } from "vitest";

import {
    convertDateToPlatformDateString,
    convertPlatformDateStringToDate,
    hasPlatformTime,
    normalizePlatformTime,
    splitPlatformDateTime,
} from "./DateConversions.js";

describe("convertDateToPlatformDate", () => {
    it("should convert Date object to string in platform date", () => {
        const date = convertDateToPlatformDateString(new Date(2019, 11, 1));
        expect(date).toBe("2019-12-01");
    });

    it("should return undefined to undefined Date object", () => {
        const date = convertDateToPlatformDateString(undefined);
        expect(date).toBe(undefined);
    });

    it("should return null to null Date object", () => {
        const date = convertDateToPlatformDateString(null);
        expect(date).toBe(null);
    });
});

describe("convertPlatformDateStringToDate", () => {
    it("should return undefined to undefined input value", () => {
        const date = convertPlatformDateStringToDate(undefined);
        expect(date).toBe(undefined);
    });

    it('should return null to null input value"', () => {
        const date = convertPlatformDateStringToDate(null);
        expect(date).toBe(null);
    });

    it("should convert platform date string to Date object", () => {
        const dateNow = vi.spyOn(Date, "now").mockReturnValue(1575158400000);
        const getTimezoneOffset = vi.spyOn(Date.prototype, "getTimezoneOffset").mockReturnValue(270);
        const date = convertPlatformDateStringToDate("2019-12-01");
        expect(date!.toISOString()).toBe(new Date(1575174600000).toISOString());

        getTimezoneOffset.mockRestore();
        dateNow.mockRestore();
    });
});

describe("splitPlatformDateTime", () => {
    it.each([
        ["2026-03-02", { date: "2026-03-02" }],
        ["2026-03-02 09:00", { date: "2026-03-02", time: "09:00" }],
        ["2026-03-02 09:00:15", { date: "2026-03-02", time: "09:00:15" }],
    ])("splits %s into its day and its time", (platformDate, expected) => {
        expect(splitPlatformDateTime(platformDate)).toEqual(expected);
    });
});

describe("hasPlatformTime", () => {
    it.each([
        ["2026-03-02", false],
        ["2026-03-02 09:00", true],
        ["2026-03-02 09:00:15", true],
        [undefined, false],
    ])("tells whether %s has a time: %s", (platformDate, expected) => {
        expect(hasPlatformTime(platformDate)).toBe(expected);
    });
});

describe("normalizePlatformTime", () => {
    it.each([
        ["9:05", false, "09:05"],
        ["09:05:07", false, "09:05"],
        ["09:05", true, "09:05:00"],
        ["9:5:7", true, "09:05:07"],
        ["23:59:59", true, "23:59:59"],
        ["09", false, undefined],
        ["24:00", false, undefined],
        ["09:60", false, undefined],
        ["", false, undefined],
        [undefined, false, undefined],
    ])("reads %s, with seconds: %s, as %s", (time, withSeconds, expected) => {
        expect(normalizePlatformTime(time, withSeconds)).toBe(expected);
    });
});
