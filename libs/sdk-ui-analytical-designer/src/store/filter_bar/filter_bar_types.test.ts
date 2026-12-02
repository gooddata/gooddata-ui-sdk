// (C) 2021-2026 GoodData Corporation

// @vitest-environment node
import { describe, expect, it } from "vitest";

import { idRef } from "@gooddata/sdk-model";

import {
    FilterBar,
    type IRankingFilter,
    getDateFilterConfigGranularity,
    isAbsoluteGranularityDateFilterConfig,
    isDateFilterConfigWithoutInterval,
} from "./filter_bar_types.js";
import { type IParameterFilter, isParameterFilter } from "./parameter_filter_types.js";

describe("FilterBar", () => {
    describe("isParameterFilter", () => {
        const parameterFilter: IParameterFilter = {
            type: "parameter",
            localIdentifier: "local-1",
            parameterRef: idRef("threshold", "parameter"),
            name: "Threshold",
            value: 10,
            definition: { type: "NUMBER", defaultValue: 5 },
        };

        const rankingFilter: IRankingFilter = {
            type: "ranking",
            localIdentifier: "local-2",
            measureLocalIdentifier: "m1",
            operator: "TOP",
            value: 10,
        };

        it("should return true for parameter filters", () => {
            expect(isParameterFilter(parameterFilter)).toBe(true);
        });

        it("should return false for ranking filters", () => {
            expect(isParameterFilter(rankingFilter)).toBe(false);
        });
    });

    describe("isAttributeFilterSelectAll", () => {
        it("should return true when there is no selected element", () => {
            const result = FilterBar.isAttributeFilterSelectAll({
                selectedElements: [],
                isInverted: false,
                totalElementsCount: 0,
            });
            expect(result).toBe(true);
        });

        it("should return false if filter is not inverted and there are some selected elements", () => {
            const result = FilterBar.isAttributeFilterSelectAll({
                selectedElements: [
                    {
                        title: "element",
                        available: true,
                        uri: "/gdc/md/160?id=42",
                    },
                ],
                isInverted: false,
                totalElementsCount: 1,
            });
            expect(result).toBe(false);
        });

        it("should return false if filter is inverted and there are some selected elements not explicitly marked as not available", () => {
            const result = FilterBar.isAttributeFilterSelectAll({
                selectedElements: [
                    {
                        title: "element",
                        uri: "/gdc/md/160?id=42",
                    },
                ],
                isInverted: true,
                totalElementsCount: 1,
            });
            expect(result).toBe(false);
        });

        it("should return true if filter is inverted and there are some selected elements that are not available", () => {
            const result = FilterBar.isAttributeFilterSelectAll({
                selectedElements: [
                    {
                        title: "element",
                        available: false,
                        uri: "/gdc/md/160?id=42",
                    },
                ],
                isInverted: true,
                totalElementsCount: 1,
            });
            expect(result).toBe(true);
        });

        it("should return false if filter is inverted and there are some selected elements that are available", () => {
            const result = FilterBar.isAttributeFilterSelectAll({
                selectedElements: [
                    {
                        title: "element",
                        available: true,
                        uri: "/gdc/md/160?id=42",
                    },
                ],
                isInverted: true,
                totalElementsCount: 1,
            });
            expect(result).toBe(false);
        });
    });

    describe("date filter config on whole periods of a granularity", () => {
        const wholeWeeks = { type: "absoluteGranularity", granularity: "GDC.time.week", from: "2026-05" };
        const period = { type: "parameterized", parameterRef: idRef("lastQuarter", "parameter") };
        const days = {
            type: "absolute",
            granularity: "GDC.time.date",
            interval: ["2026-01-01", "2026-01-31"],
        };

        it("is told apart from a period and from days", () => {
            expect(isAbsoluteGranularityDateFilterConfig(wholeWeeks)).toBe(true);
            expect(isAbsoluteGranularityDateFilterConfig(period)).toBe(false);
            expect(isAbsoluteGranularityDateFilterConfig(days)).toBe(false);
            expect(isAbsoluteGranularityDateFilterConfig(undefined)).toBe(false);
        });

        it("has no interval to read, as a period has none", () => {
            expect(isDateFilterConfigWithoutInterval(wholeWeeks)).toBe(true);
            expect(isDateFilterConfigWithoutInterval(period)).toBe(true);
            expect(isDateFilterConfigWithoutInterval(days)).toBe(false);
            expect(isDateFilterConfigWithoutInterval(undefined)).toBe(false);
        });

        it("names the week by the week attribute Analytical Designer filters", () => {
            expect(
                getDateFilterConfigGranularity({
                    type: "absoluteGranularity",
                    granularity: "GDC.time.week",
                    from: "2026-05",
                }),
            ).toBe("GDC.time.week_us");
            expect(
                getDateFilterConfigGranularity({
                    type: "absoluteGranularity",
                    granularity: "GDC.time.quarter",
                    from: "2026-1",
                }),
            ).toBe("GDC.time.quarter");
            expect(getDateFilterConfigGranularity(undefined)).toBeUndefined();
        });
    });
});
