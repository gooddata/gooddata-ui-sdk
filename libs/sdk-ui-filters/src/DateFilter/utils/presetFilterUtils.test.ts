// (C) 2026 GoodData Corporation

// @vitest-environment node

import { describe, expect, it } from "vitest";

import { type DateFilterGranularity, type IDateRangeParameterPeriod, idRef } from "@gooddata/sdk-model";

import {
    type IUiAbsoluteDateFilterForm,
    type IUiAbsoluteGranularityDateFilterForm,
    type IUiPeriodPreset,
} from "../interfaces/index.js";

import {
    ensureCompatibleAbsoluteGranularity,
    getDefaultCalendarTab,
    getFilteredPeriodPresets,
} from "./presetFilterUtils.js";

describe("ensureCompatibleAbsoluteGranularity", () => {
    const availableGranularities: DateFilterGranularity[] = [
        "GDC.time.date",
        "GDC.time.week_us",
        "GDC.time.month",
    ];

    const dayOption: IUiAbsoluteDateFilterForm = {
        localIdentifier: "ABSOLUTE_FORM",
        type: "absoluteForm",
        name: "",
        visible: true,
        from: "2026-01-01",
        to: "2026-01-31",
    };

    const monthOption: IUiAbsoluteGranularityDateFilterForm = {
        localIdentifier: "ABSOLUTE_FORM",
        type: "absoluteGranularityForm",
        name: "",
        visible: true,
        granularity: "GDC.time.month",
        from: "2026-01",
        to: "2026-03",
    };

    it("is a no-op when availableGranularities is empty", () => {
        expect(ensureCompatibleAbsoluteGranularity(dayOption, [])).toBe(dayOption);
    });

    it("is a no-op for whole periods whose tab is available", () => {
        expect(ensureCompatibleAbsoluteGranularity(monthOption, availableGranularities)).toBe(monthOption);
    });

    it("keeps whole periods whose tab is not available", () => {
        const quarterOption: IUiAbsoluteGranularityDateFilterForm = {
            ...monthOption,
            granularity: "GDC.time.quarter",
            from: "2026-1",
            to: "2026-2",
        };
        expect(ensureCompatibleAbsoluteGranularity(quarterOption, ["GDC.time.date", "GDC.time.year"])).toBe(
            quarterOption,
        );
    });

    describe("whole weeks while the week tab is hidden", () => {
        const weekOption: IUiAbsoluteGranularityDateFilterForm = {
            ...monthOption,
            granularity: "GDC.time.week",
            from: "2026-48",
            to: "2026-49",
            emptyValueHandling: "include",
        };

        it("turns them into the days they cover", () => {
            expect(
                ensureCompatibleAbsoluteGranularity(weekOption, ["GDC.time.date", "GDC.time.month"]),
            ).toEqual({
                localIdentifier: "ABSOLUTE_FORM",
                type: "absoluteForm",
                name: "",
                visible: true,
                granularity: "GDC.time.date",
                from: "2026-11-22",
                to: "2026-12-05",
                emptyValueHandling: "include",
            });
        });

        it("starts the weeks on the given day", () => {
            expect(
                ensureCompatibleAbsoluteGranularity(weekOption, ["GDC.time.date", "GDC.time.month"], {
                    weekStart: "Monday",
                }),
            ).toMatchObject({ from: "2026-11-23", to: "2026-12-06" });
        });

        it.each([
            [false, "2026-11-22 00:00", "2026-12-05 23:59"],
            [true, "2026-11-22 00:00:00", "2026-12-05 23:59:59"],
        ])(
            "stores the days with the time of day when time is enabled (seconds: %s)",
            (isSecondsForAbsoluteRangeEnabled, from, to) => {
                expect(
                    ensureCompatibleAbsoluteGranularity(weekOption, ["GDC.time.date", "GDC.time.month"], {
                        isTimeForAbsoluteRangeEnabled: true,
                        isSecondsForAbsoluteRangeEnabled,
                    }),
                ).toMatchObject({ from, to });
            },
        );

        it("keeps them when the week tab is available", () => {
            expect(ensureCompatibleAbsoluteGranularity(weekOption, availableGranularities)).toBe(weekOption);
        });

        it("keeps them when the day tab is not available either", () => {
            expect(ensureCompatibleAbsoluteGranularity(weekOption, ["GDC.time.month"])).toBe(weekOption);
        });
    });

    it("preserves days when Day is available", () => {
        expect(ensureCompatibleAbsoluteGranularity(dayOption, availableGranularities)).toBe(dayOption);
    });

    it("resets days to the empty option of the first available tab when Day is not available", () => {
        const result = ensureCompatibleAbsoluteGranularity({ ...dayOption, emptyValueHandling: "include" }, [
            "GDC.time.month",
            "GDC.time.year",
        ]);
        expect(result).toEqual({
            localIdentifier: "ABSOLUTE_FORM",
            type: "absoluteGranularityForm",
            name: "",
            visible: true,
            granularity: "GDC.time.month",
            emptyValueHandling: "include",
        });
    });

    it("resets days to the empty week option when the week is the first available tab", () => {
        const result = ensureCompatibleAbsoluteGranularity(dayOption, ["GDC.time.week_us", "GDC.time.year"]);
        expect(result).toMatchObject({ type: "absoluteGranularityForm", granularity: "GDC.time.week" });
        expect(result.from).toBeUndefined();
        expect(result.to).toBeUndefined();
    });
});

describe("named periods and calendar tabs", () => {
    const namedPeriod = (localIdentifier: string, period: IDateRangeParameterPeriod): IUiPeriodPreset => ({
        localIdentifier,
        type: "periodPreset",
        name: localIdentifier,
        visible: true,
        parameter: idRef(localIdentifier, "parameter"),
        period,
    });
    const weeks = namedPeriod("weeks", { granularity: "GDC.time.week", from: "2026-01", to: "2026-10" });
    const hours = namedPeriod("hours", { granularity: "GDC.time.hour", from: "2026-01-01 09" });
    const missing: IUiPeriodPreset = {
        ...namedPeriod("missing", { granularity: "GDC.time.year" }),
        period: undefined,
    };
    const bothTabs = { hasFiscal: true, hasStandard: true, showTabs: true };

    it("opens the standard tab for a selected period, also when fiscal is the default calendar", () => {
        expect(getDefaultCalendarTab({ standard: true, fiscal: true, default: "FISCAL" }, weeks)).toBe(
            "standard",
        );
    });

    it("lists periods of a day or longer on the standard tab", () => {
        expect(getFilteredPeriodPresets([weeks, hours, missing], bothTabs, "standard")).toEqual([weeks]);
    });

    it("lists only the periods of the groups the fiscal tab shares with the standard tab", () => {
        const years = namedPeriod("years", { granularity: "GDC.time.year", from: "2025", to: "2026" });
        expect(getFilteredPeriodPresets([weeks, years], bothTabs, "fiscal")).toEqual([weeks]);
    });

    it("lists only the fiscal tab's periods when only the fiscal calendar has presets, so no tabs are shown", () => {
        const fiscalOnly = { hasFiscal: true, hasStandard: false, showTabs: false };
        const months = namedPeriod("months", {
            granularity: "GDC.time.month",
            from: "2026-01",
            to: "2026-03",
        });
        expect(getFilteredPeriodPresets([weeks, months], fiscalOnly, "fiscal")).toEqual([weeks]);
    });

    it("lists nothing without periods", () => {
        expect(getFilteredPeriodPresets(undefined, bothTabs, "standard")).toEqual([]);
    });
});
