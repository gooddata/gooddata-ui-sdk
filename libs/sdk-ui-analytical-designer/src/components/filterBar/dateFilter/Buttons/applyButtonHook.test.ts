// (C) 2026 GoodData Corporation

import { renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { type IDateRangeParameterPeriod, idRef } from "@gooddata/sdk-model";
import { type OverTimeComparisonType, OverTimeComparisonTypes } from "@gooddata/sdk-ui";

import { type EmptyDateValuesFilterMode } from "../../../../store/filter_bar/filter_bar_types.js";
import { withIntl } from "../../../../utils/with_intl.js";
import { type IDateFilterOption } from "../dateFilterOptionFactory.js";

import {
    isApplicableAbsoluteGranularityRange,
    useApplyButtonEnabled,
    useDisabledApplyButtonTooltip,
} from "./applyButtonHook.js";

const dateDataset = { identifier: "created", title: "Created", ref: idRef("created", "dataSet") };
const allTime: IDateFilterOption = {
    filterOption: { type: "allTime", localIdentifier: "ALL_TIME", name: "", visible: true },
    excludeCurrentPeriod: false,
};
const lastYear: IDateFilterOption = {
    filterOption: {
        type: "relativePreset",
        localIdentifier: "LAST_YEAR",
        name: "",
        visible: true,
        granularity: "GDC.time.year",
        from: -1,
        to: -1,
    },
    excludeCurrentPeriod: false,
};
// a period (DATE_RANGE parameter) sits on an All time option, but it is a period for the empty values mode
const periodOption = (range?: IDateRangeParameterPeriod): IDateFilterOption => ({
    ...allTime,
    period: {
        config: { type: "parameterized", parameterRef: idRef("lastQuarter", "parameter") },
        title: "Most recent quarter",
        ...(range ? { range } : {}),
    },
});
// the catalog does not have it
const unavailablePeriod = periodOption();
const closedPeriod = periodOption({ granularity: "GDC.time.quarter", from: "2025-1", to: "2025-4" });
const openEndedPeriod = periodOption({ granularity: "GDC.time.quarter", from: "2025-1" });

const isApplyEnabled = (
    filter: IDateFilterOption,
    selectedMode: EmptyDateValuesFilterMode | undefined,
    originalMode: EmptyDateValuesFilterMode | undefined,
) =>
    renderHook(() =>
        useApplyButtonEnabled(
            filter,
            filter,
            dateDataset,
            dateDataset,
            "nothing",
            "nothing",
            [],
            [],
            [],
            [],
            true,
            selectedMode,
            originalMode,
            true,
        ),
    ).result.current;

describe("useApplyButtonEnabled empty date values mode", () => {
    it("treats include on All time as no mode, since it is not stored", () => {
        expect(isApplyEnabled(allTime, "include", undefined)).toBe(false);
        expect(isApplyEnabled(allTime, undefined, "include")).toBe(false);
    });

    it.each<EmptyDateValuesFilterMode>(["include", "exclude", "only"])(
        "sees %s added to a period without a mode as a change",
        (mode) => {
            expect(isApplyEnabled(lastYear, mode, undefined)).toBe(true);
        },
    );

    it("sees exclude added to All time as a change", () => {
        expect(isApplyEnabled(allTime, "exclude", undefined)).toBe(true);
    });

    it.each<EmptyDateValuesFilterMode>(["include", "exclude", "only"])(
        "sees %s added to a date range parameter without a mode as a change, like for any period",
        (mode) => {
            expect(isApplyEnabled(closedPeriod, mode, undefined)).toBe(true);
        },
    );

    it("sees the same mode as no change", () => {
        expect(isApplyEnabled(lastYear, "include", "include")).toBe(false);
    });
});

describe("comparison over time", () => {
    const comparedOption = (selectedFilter: IDateFilterOption, comparison: OverTimeComparisonType) => {
        const { result } = renderHook(
            () => ({
                isEnabled: useApplyButtonEnabled(
                    selectedFilter,
                    lastYear,
                    dateDataset,
                    dateDataset,
                    comparison,
                    OverTimeComparisonTypes.NOTHING,
                    [],
                    [],
                    [],
                    [],
                    true,
                ),
                tooltip: useDisabledApplyButtonTooltip(selectedFilter, comparison, true),
            }),
            { wrapper: withIntl(({ children }) => children) },
        );
        return result.current;
    };

    it.each<[string, IDateFilterOption, OverTimeComparisonType, string]>([
        [
            "All time",
            allTime,
            OverTimeComparisonTypes.PREVIOUS_PERIOD,
            "You can't compare All time to previous period.",
        ],
        [
            "All time",
            allTime,
            OverTimeComparisonTypes.SAME_PERIOD_PREVIOUS_YEAR,
            "You can't compare All time to same period previous year.",
        ],
        [
            "an unavailable date range parameter",
            unavailablePeriod,
            OverTimeComparisonTypes.PREVIOUS_PERIOD,
            "You can't compare an unavailable date range parameter to previous period.",
        ],
        [
            "an unavailable date range parameter",
            unavailablePeriod,
            OverTimeComparisonTypes.SAME_PERIOD_PREVIOUS_YEAR,
            "You can't compare an unavailable date range parameter to same period previous year.",
        ],
        [
            "a date range parameter open at one end",
            openEndedPeriod,
            OverTimeComparisonTypes.PREVIOUS_PERIOD,
            "You can't compare a date range parameter without a start or an end to previous period.",
        ],
    ])("blocks Apply for %s compared to %s and says why", (_filter, selectedFilter, comparison, tooltip) => {
        expect(comparedOption(selectedFilter, comparison)).toEqual({ isEnabled: false, tooltip });
    });

    it.each<[string, IDateFilterOption, OverTimeComparisonType]>([
        ["a date range parameter with both ends", closedPeriod, OverTimeComparisonTypes.PREVIOUS_PERIOD],
        [
            "a date range parameter with both ends",
            closedPeriod,
            OverTimeComparisonTypes.SAME_PERIOD_PREVIOUS_YEAR,
        ],
        [
            "a date range parameter open at one end",
            openEndedPeriod,
            OverTimeComparisonTypes.SAME_PERIOD_PREVIOUS_YEAR,
        ],
    ])("allows Apply for %s compared to %s", (_filter, selectedFilter, comparison) => {
        expect(comparedOption(selectedFilter, comparison)).toEqual({ isEnabled: true, tooltip: undefined });
    });

    it.each([
        ["All time", allTime],
        ["an unavailable date range parameter", unavailablePeriod],
    ])("allows Apply for %s without a comparison", (_filter, selectedFilter) => {
        expect(comparedOption(selectedFilter, OverTimeComparisonTypes.NOTHING)).toEqual({
            isEnabled: true,
            tooltip: undefined,
        });
    });

    it("allows Apply for a preset with a comparison", () => {
        const lastQuarter: IDateFilterOption = {
            ...lastYear,
            filterOption: { ...lastYear.filterOption, localIdentifier: "LAST_QUARTER" },
        };

        expect(comparedOption(lastQuarter, OverTimeComparisonTypes.PREVIOUS_PERIOD)).toEqual({
            isEnabled: true,
            tooltip: undefined,
        });
    });
});

describe("useApplyButtonEnabled with whole periods of a granularity", () => {
    const wholeMonths = (from?: string, to?: string): IDateFilterOption => ({
        filterOption: {
            type: "absoluteGranularityForm",
            localIdentifier: "ABSOLUTE_FORM",
            name: "",
            visible: true,
            granularity: "GDC.time.month",
            ...(from ? { from } : {}),
            ...(to ? { to } : {}),
        },
        excludeCurrentPeriod: false,
    });
    // the empty values mode changes too, so the Apply button depends on the range alone
    const isApplyEnabledAfterChange = (selected: IDateFilterOption, original: IDateFilterOption = allTime) =>
        renderHook(() =>
            useApplyButtonEnabled(
                selected,
                original,
                dateDataset,
                dateDataset,
                "nothing",
                "nothing",
                [],
                [],
                [],
                [],
                true,
                "include",
                undefined,
                true,
            ),
        ).result.current;

    it("applies a picked range of whole months", () => {
        expect(isApplyEnabledAfterChange(wholeMonths("2026-01", "2026-03"))).toBe(true);
    });

    it.each([
        ["without an end", wholeMonths("2026-01")],
        ["without a start", wholeMonths(undefined, "2026-03")],
        ["without both ends", wholeMonths()],
        ["that ends before it starts", wholeMonths("2026-03", "2026-01")],
        ["with a month that does not exist", wholeMonths("2026-01", "2026-13")],
    ])("does not apply a picked range %s", (_, selected) => {
        expect(isApplyEnabledAfterChange(selected)).toBe(false);
        expect(isApplicableAbsoluteGranularityRange(selected.filterOption)).toBe(false);
    });

    it("does not apply another change to a filter stored with a range open at one end", () => {
        const stored = wholeMonths("2026-01");

        expect(isApplyEnabledAfterChange(stored, stored)).toBe(false);
    });

    it("applies a stored range open at one end once it is completed", () => {
        expect(isApplyEnabledAfterChange(wholeMonths("2026-01", "2026-03"), wholeMonths("2026-01"))).toBe(
            true,
        );
    });

    it("does not apply a range open at one end picked over a stored one", () => {
        expect(isApplyEnabledAfterChange(wholeMonths("2026-02"), wholeMonths("2026-01"))).toBe(false);
    });

    it("passes the options that are not whole periods", () => {
        expect(isApplicableAbsoluteGranularityRange(allTime.filterOption)).toBe(true);
        expect(isApplicableAbsoluteGranularityRange(lastYear.filterOption)).toBe(true);
    });
});

describe("useApplyButtonEnabled with a static period of days", () => {
    const days = (from?: string, to?: string): IDateFilterOption => ({
        filterOption: {
            type: "absoluteForm",
            localIdentifier: "ABSOLUTE_FORM",
            name: "",
            visible: true,
            ...(from ? { from } : {}),
            ...(to ? { to } : {}),
        },
        excludeCurrentPeriod: false,
    });
    const isApplyEnabledAfterChange = (selected: IDateFilterOption) =>
        renderHook(() =>
            useApplyButtonEnabled(
                selected,
                allTime,
                dateDataset,
                dateDataset,
                "nothing",
                "nothing",
                [],
                [],
                [],
                [],
                true,
            ),
        ).result.current;

    it.each([
        ["days", days("2026-03-02", "2026-03-10"), true],
        ["times of one day in order", days("2026-03-08 02:30", "2026-03-08 03:15"), true],
        ["the same start and end time", days("2026-03-08 09:00", "2026-03-08 09:00:00"), true],
        ["times of one day reversed", days("2026-03-08 03:10", "2026-03-08 02:30"), false],
        ["days reversed", days("2026-03-10", "2026-03-02"), false],
        ["no end", days("2026-03-02"), false],
    ])("checks a range of %s as the shared date filter does", (_, selected, isEnabled) => {
        expect(isApplyEnabledAfterChange(selected)).toBe(isEnabled);
    });

    it("does not apply a range with a null start, which untyped stored data can hold", () => {
        const nullStart = days(undefined, "2026-03-10");
        const selected = {
            ...nullStart,
            filterOption: { ...nullStart.filterOption, from: null as unknown as string },
        };

        expect(isApplyEnabledAfterChange(selected as unknown as IDateFilterOption)).toBe(false);
    });
});
