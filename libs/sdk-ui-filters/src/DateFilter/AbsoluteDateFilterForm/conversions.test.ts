// (C) 2026 GoodData Corporation

// @vitest-environment node

import { describe, expect, it } from "vitest";

import {
    type IUiAbsoluteDateFilterForm,
    type IUiAbsoluteGranularityDateFilterForm,
} from "../interfaces/index.js";

import {
    dateFilterValueToPeriodRange,
    dateRangeToDateFilterValue,
    periodRangeToAbsoluteGranularityForm,
    periodRangeToDateFilterValue,
    switchAbsoluteFormTab,
} from "./conversions.js";

const baseOption: IUiAbsoluteDateFilterForm = {
    localIdentifier: "ABSOLUTE_FORM",
    type: "absoluteForm",
    name: "",
    visible: true,
};

describe("dateRangeToDateFilterValue", () => {
    it("writes the days without a granularity", () => {
        const value = dateRangeToDateFilterValue(
            { from: new Date(2026, 3, 5), to: new Date(2026, 5, 30) },
            "ABS",
            false,
        );
        expect(value).toMatchObject({ from: "2026-04-05", to: "2026-06-30" });
        expect(value).not.toHaveProperty("granularity");
    });
});

describe("dateFilterValueToPeriodRange", () => {
    it.each([
        ["drops the seconds a time has when they are off", "2026-03-08 02:30:15", false, "2026-03-08 02:30"],
        ["adds seconds to a time without them", "2026-03-08 02:30", true, "2026-03-08 02:30:00"],
        ["pads a time", "2026-03-08 9:05", false, "2026-03-08 09:05"],
        ["leaves out a time that is not a time of day", "2026-03-08 09", false, "2026-03-08"],
        ["reads a loose day", "2026-3-8 09:00", false, "2026-03-08 09:00"],
        ["reads the day of an ISO date and time", "2026-03-08T09:00:00", false, "2026-03-08"],
    ])("%s", (_case, from, isSecondsEnabled, expected) => {
        expect(
            dateFilterValueToPeriodRange({ ...baseOption, from, to: "2026-03-09" }, { isSecondsEnabled })
                .from,
        ).toBe(expected);
    });

    it("strips the time-of-day suffix the classic time-enabled picker needs but PeriodRangePicker doesn't", () => {
        expect(
            dateFilterValueToPeriodRange({ ...baseOption, from: "2026-07-31 00:00", to: "2026-08-31 23:59" }),
        ).toEqual({ from: "2026-07-31", to: "2026-08-31" });
    });

    it("passes an already day-only value through unchanged", () => {
        expect(dateFilterValueToPeriodRange({ ...baseOption, from: "2026-07-31", to: "2026-08-31" })).toEqual(
            {
                from: "2026-07-31",
                to: "2026-08-31",
            },
        );
    });

    it("leaves missing dates undefined", () => {
        expect(dateFilterValueToPeriodRange({ ...baseOption, from: undefined, to: undefined })).toEqual({
            from: undefined,
            to: undefined,
        });
    });

    it.each([
        [false, "2026-07-31 09:15", "2026-08-31 17:30"],
        [true, "2026-07-31 09:15:00", "2026-08-31 17:30:45"],
    ])("keeps the time of day when the picker shows it (seconds: %s)", (isSecondsEnabled, from, to) => {
        expect(
            dateFilterValueToPeriodRange(
                { ...baseOption, from: "2026-07-31 09:15", to: "2026-08-31 17:30:45" },
                { isSecondsEnabled },
            ),
        ).toEqual({ from, to });
    });

    it("leaves days saved without a time to the picker when it shows the time", () => {
        expect(
            dateFilterValueToPeriodRange(
                { ...baseOption, from: "2026-07-31", to: "2026-08-31" },
                { isSecondsEnabled: false },
            ),
        ).toEqual({ from: "2026-07-31", to: "2026-08-31" });
    });
});

describe("periodRangeToDateFilterValue", () => {
    const range = { from: "2026-04-01", to: "2026-04-30" };

    it("keeps bare dates when time is not enabled", () => {
        expect(
            periodRangeToDateFilterValue({
                range,
                localIdentifier: "ABS",
                isTimeForAbsoluteRangeEnabled: false,
            }),
        ).toMatchObject({ from: "2026-04-01", to: "2026-04-30" });
    });

    it("extends to start/end of day when time is enabled", () => {
        expect(
            periodRangeToDateFilterValue({
                range,
                localIdentifier: "ABS",
                isTimeForAbsoluteRangeEnabled: true,
            }),
        ).toMatchObject({ from: "2026-04-01 00:00", to: "2026-04-30 23:59" });
    });

    it("extends to start/end of day with seconds when seconds are enabled", () => {
        expect(
            periodRangeToDateFilterValue({
                range,
                localIdentifier: "ABS",
                isTimeForAbsoluteRangeEnabled: true,
                isSecondsForAbsoluteRangeEnabled: true,
            }),
        ).toMatchObject({ from: "2026-04-01 00:00:00", to: "2026-04-30 23:59:59" });
    });

    it("keeps the time the days already carry", () => {
        expect(
            periodRangeToDateFilterValue({
                range: { from: "2026-04-01 09:15", to: "2026-04-30 17:30" },
                localIdentifier: "ABS",
                isTimeForAbsoluteRangeEnabled: true,
            }),
        ).toMatchObject({ from: "2026-04-01 09:15", to: "2026-04-30 17:30" });
    });

    it("leaves undefined from/to untouched", () => {
        expect(
            periodRangeToDateFilterValue({
                range: {},
                localIdentifier: "ABS",
                isTimeForAbsoluteRangeEnabled: true,
            }),
        ).toMatchObject({ from: undefined, to: undefined });
    });

    it("writes the days without a granularity", () => {
        const value = periodRangeToDateFilterValue({
            range,
            localIdentifier: "ABS",
            isTimeForAbsoluteRangeEnabled: false,
        });
        expect(value).toMatchObject({ type: "absoluteForm" });
        expect(value).not.toHaveProperty("granularity");
    });
});

describe("dateFilterValueToPeriodRange of whole periods", () => {
    it("passes the period literals through", () => {
        const option: IUiAbsoluteGranularityDateFilterForm = {
            localIdentifier: "ABSOLUTE_FORM",
            type: "absoluteGranularityForm",
            name: "",
            visible: true,
            granularity: "GDC.time.week",
            from: "2026-07",
            to: "2026-09",
        };
        expect(dateFilterValueToPeriodRange(option)).toEqual({ from: "2026-07", to: "2026-09" });
    });
});

describe("periodRangeToAbsoluteGranularityForm", () => {
    it("writes the period literals with their granularity", () => {
        expect(
            periodRangeToAbsoluteGranularityForm(
                { from: "2026-04", to: "2026-06" },
                "GDC.time.month",
                "ABS",
                "exclude",
            ),
        ).toEqual({
            type: "absoluteGranularityForm",
            localIdentifier: "ABS",
            name: "",
            visible: true,
            granularity: "GDC.time.month",
            from: "2026-04",
            to: "2026-06",
            emptyValueHandling: "exclude",
        });
    });
});

describe("switchAbsoluteFormTab", () => {
    const dayOption: IUiAbsoluteDateFilterForm = {
        ...baseOption,
        from: "2026-04-01",
        to: "2026-04-30",
        emptyValueHandling: "include",
    };

    it("switches days to the empty week option, keeping the identity and empty value handling", () => {
        expect(switchAbsoluteFormTab(dayOption, "GDC.time.week_us")).toEqual({
            localIdentifier: "ABSOLUTE_FORM",
            type: "absoluteGranularityForm",
            name: "",
            visible: true,
            granularity: "GDC.time.week",
            emptyValueHandling: "include",
        });
    });

    it("switches whole periods to the empty day option", () => {
        const monthOption = switchAbsoluteFormTab(dayOption, "GDC.time.month");
        expect(
            switchAbsoluteFormTab({ ...monthOption, from: "2026-04", to: "2026-05" }, "GDC.time.date"),
        ).toEqual({
            localIdentifier: "ABSOLUTE_FORM",
            type: "absoluteForm",
            name: "",
            visible: true,
            emptyValueHandling: "include",
        });
    });
});
