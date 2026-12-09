// (C) 2022-2026 GoodData Corporation

// @vitest-environment node

import { describe, expect, it } from "vitest";

import { type IDateRangeParameterPeriod, idRef } from "@gooddata/sdk-model";
import { OverTimeComparisonTypes } from "@gooddata/sdk-ui";

import { ALL_TIME } from "../../../constants/presets.js";

import {
    type IDateFilterOption,
    type UncomparableDateFilter,
    buildDateFilterValueFromDateFilterOption,
    buildPeriodDateFilterOption,
    buildPeriodDateFilterOptionFromPreset,
    getUncomparableDateFilter,
    getUncomparableDateFilters,
    isOptionStoringEmptyValuesMode,
    matchDateFilterValueToDateFilterOption,
    withStoredLocalIdentifier,
} from "./dateFilterOptionFactory.js";
import {
    ALL_TIME_FILTER_OPTION,
    RELATIVE_PERIOD_FILTER_OPTION,
    STATIC_PERIOD_FILTER_OPTION,
} from "./defaultFilterOptions.js";
import { RELATIVE_DATE_FILTER_PRESETS } from "./presets.js";

describe("Date filter option factory", () => {
    describe("matchDateFilterValueToDateFilterOption", () => {
        it("should build expected option for undefined", () => {
            const result = matchDateFilterValueToDateFilterOption(undefined);
            expect(result).toMatchSnapshot();
        });

        it("should build expected option for all time filter", () => {
            const result = matchDateFilterValueToDateFilterOption({
                name: ALL_TIME,
                granularity: undefined,
                interval: undefined,
            });
            expect(result).toMatchSnapshot();
        });

        it("should build expected option for exact known preset", () => {
            const result = matchDateFilterValueToDateFilterOption({
                name: "LAST_4_QUARTERS",
                type: "relative",
                granularity: "GDC.time.quarter",
                interval: [-3, 0],
            });
            expect(result).toMatchSnapshot();
        });

        it("should build expected option for known preset with excluded period", () => {
            const result = matchDateFilterValueToDateFilterOption({
                name: "Last 4 quarters without current period",
                type: "relative",
                granularity: "GDC.time.quarter",
                interval: [-4, -1],
            });
            expect(result).toMatchSnapshot();
        });

        it("should build expected option for known preset with excluded period (with missing type)", () => {
            const result = matchDateFilterValueToDateFilterOption({
                name: "Last 4 quarters without current period",
                granularity: "GDC.time.quarter",
                interval: [-4, -1],
            });
            expect(result).toMatchSnapshot();
        });

        it("should build expected option for relative form not matching any preset", () => {
            const result = matchDateFilterValueToDateFilterOption({
                name: "My floating range",
                type: "relative",
                granularity: "GDC.time.year",
                interval: [-10, 69],
            });
            expect(result).toMatchSnapshot();
        });

        it("should build expected option for relative form without type not matching any preset", () => {
            const result = matchDateFilterValueToDateFilterOption({
                name: "My floating range",
                granularity: "GDC.time.year",
                interval: [-10, 69],
            });
            expect(result).toMatchSnapshot();
        });

        it("should build expected option for absolute form", () => {
            const result = matchDateFilterValueToDateFilterOption({
                name: "My static period",
                type: "absolute",
                granularity: "GDC.time.date",
                interval: ["01/01/2018", "12/31/2018"],
            });
            expect(result).toMatchSnapshot();
        });
    });

    describe("buildDateFilterValueFromDateFilterOption", () => {
        it("should build expected value for all time option", () => {
            const result = buildDateFilterValueFromDateFilterOption(ALL_TIME_FILTER_OPTION);
            expect(result).toMatchSnapshot();
        });

        it("should build expected value for absolute form option", () => {
            const result = buildDateFilterValueFromDateFilterOption({
                ...STATIC_PERIOD_FILTER_OPTION,
                from: "2019-12-24",
                to: "2019-12-26",
            });
            expect(result).toMatchSnapshot();
        });

        it("should build expected value for relative form option", () => {
            const result = buildDateFilterValueFromDateFilterOption({
                ...RELATIVE_PERIOD_FILTER_OPTION,
                from: -1,
                to: -6,
            });
            expect(result).toMatchSnapshot();
        });

        it("should build expected value for relative presets option", () => {
            const result = buildDateFilterValueFromDateFilterOption(
                RELATIVE_DATE_FILTER_PRESETS["GDC.time.month"].find(
                    (preset) => preset.localIdentifier === "LAST_MONTH",
                ),
            );
            expect(result).toMatchSnapshot();
        });
    });

    describe("whole periods of a granularity", () => {
        const months = {
            type: "absoluteGranularity",
            granularity: "GDC.time.month",
            from: "2026-01",
            to: "2026-03",
        } as const;

        it("should build the static period option of whole periods", () => {
            expect(matchDateFilterValueToDateFilterOption(months)).toEqual({
                filterOption: {
                    localIdentifier: "ABSOLUTE_FORM",
                    type: "absoluteGranularityForm",
                    name: "",
                    visible: true,
                    granularity: "GDC.time.month",
                    from: "2026-01",
                    to: "2026-03",
                },
                excludeCurrentPeriod: false,
            });
        });

        it("should share the identifier with the static period of days, so the picker selects it", () => {
            expect(matchDateFilterValueToDateFilterOption(months)?.filterOption.localIdentifier).toBe(
                STATIC_PERIOD_FILTER_OPTION.localIdentifier,
            );
        });

        it.each([
            ["the start", { type: "absoluteGranularity", granularity: "GDC.time.week", to: "2026-05" }],
            ["the end", { type: "absoluteGranularity", granularity: "GDC.time.year", from: "2026" }],
        ] as const)("should come back unchanged with a range open at %s", (_, config) => {
            const option = matchDateFilterValueToDateFilterOption(config);

            expect(buildDateFilterValueFromDateFilterOption(option!.filterOption)).toEqual(config);
        });

        it("should build the value of whole periods from their option", () => {
            const option = matchDateFilterValueToDateFilterOption(months);

            expect(buildDateFilterValueFromDateFilterOption(option!.filterOption)).toEqual(months);
        });

        it("should keep the stored local identifier when whole periods replace whole periods", () => {
            const picked = { ...months, to: "2026-06" };

            expect(withStoredLocalIdentifier(picked, { ...months, localIdentifier: "stored" })).toEqual({
                ...picked,
                localIdentifier: "stored",
            });
        });

        it.each([
            ["the stored filter has none", months],
            ["the stored filter is not on whole periods", { type: "absolute", interval: ["a", "b"] }],
            ["there is no stored filter", undefined],
        ])("should add no local identifier when %s", (_, stored) => {
            expect(withStoredLocalIdentifier(months, stored)).toBe(months);
        });

        it("should add no local identifier to a period that is not whole periods", () => {
            const days = { type: "absolute", granularity: "GDC.time.date", interval: ["a", "b"] };

            expect(withStoredLocalIdentifier(days, { ...months, localIdentifier: "stored" })).toBe(days);
        });

        it("should store its empty values mode itself, as a filter with a period does", () => {
            expect(isOptionStoringEmptyValuesMode(matchDateFilterValueToDateFilterOption(months)!)).toBe(
                true,
            );
            expect(
                isOptionStoringEmptyValuesMode({
                    filterOption: STATIC_PERIOD_FILTER_OPTION,
                    excludeCurrentPeriod: false,
                }),
            ).toBe(false);
        });
    });

    describe("comparison over time", () => {
        const { PREVIOUS_PERIOD, SAME_PERIOD_PREVIOUS_YEAR, NOTHING } = OverTimeComparisonTypes;
        const period = (range?: IDateRangeParameterPeriod) =>
            buildPeriodDateFilterOption(
                { type: "parameterized", parameterRef: idRef("sprint", "parameter") },
                "Sprint",
                range,
            );
        const allTime: IDateFilterOption = {
            filterOption: ALL_TIME_FILTER_OPTION,
            excludeCurrentPeriod: false,
        };
        const lastQuarter: IDateFilterOption = {
            filterOption: RELATIVE_PERIOD_FILTER_OPTION,
            excludeCurrentPeriod: false,
        };

        type RangeCase = [string, IDateRangeParameterPeriod | undefined, UncomparableDateFilter | undefined];

        it.each<RangeCase>([
            ["both ends", { granularity: "GDC.time.week", from: "2026-10", to: "2026-11" }, undefined],
            ["no end", { granularity: "GDC.time.week", from: "2026-10" }, "openEndedPeriod"],
            ["no start", { granularity: "GDC.time.week", to: "2026-11" }, "openEndedPeriod"],
            ["no range in the catalog", undefined, "unavailablePeriod"],
        ])("compares a date range parameter with %s to the previous period", (_, range, reason) => {
            expect(getUncomparableDateFilter(period(range), PREVIOUS_PERIOD)).toBe(reason);
        });

        it.each<RangeCase>([
            ["both ends", { granularity: "GDC.time.week", from: "2026-10", to: "2026-11" }, undefined],
            ["no end", { granularity: "GDC.time.week", from: "2026-10" }, undefined],
            ["no range in the catalog", undefined, "unavailablePeriod"],
        ])("compares a date range parameter with %s to the same period previous year", (_, range, reason) => {
            expect(getUncomparableDateFilter(period(range), SAME_PERIOD_PREVIOUS_YEAR)).toBe(reason);
        });

        it("compares All time to nothing and any other option to both", () => {
            expect(getUncomparableDateFilters(allTime)).toEqual({
                [PREVIOUS_PERIOD]: "allTime",
                [SAME_PERIOD_PREVIOUS_YEAR]: "allTime",
            });
            expect(getUncomparableDateFilters(lastQuarter)).toEqual({
                [PREVIOUS_PERIOD]: undefined,
                [SAME_PERIOD_PREVIOUS_YEAR]: undefined,
            });
        });

        it("finds no reason when nothing is compared", () => {
            expect(getUncomparableDateFilter(allTime, NOTHING)).toBeUndefined();
            expect(getUncomparableDateFilter(period(), NOTHING)).toBeUndefined();
        });

        it("builds the same option of a period from the list of periods and from the stored filter", () => {
            const range: IDateRangeParameterPeriod = { granularity: "GDC.time.year", from: "2025" };
            const picked = buildPeriodDateFilterOptionFromPreset({
                type: "periodPreset",
                localIdentifier: "period_ytd",
                name: "Year to date",
                visible: true,
                parameter: idRef("ytd", "parameter"),
                period: range,
            });
            const stored = buildPeriodDateFilterOption(
                {
                    type: "parameterized",
                    parameterRef: idRef("ytd", "parameter"),
                    granularity: "GDC.time.year",
                },
                "Year to date",
                range,
            );

            expect(picked).toEqual(stored);
            expect(stored.period?.range).toBe(range);
        });
    });
});
