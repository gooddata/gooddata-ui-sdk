// (C) 2026 GoodData Corporation

import { renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { idRef } from "@gooddata/sdk-model";
import { type OverTimeComparisonType, OverTimeComparisonTypes } from "@gooddata/sdk-ui";

import { type EmptyDateValuesFilterMode } from "../../../../store/filter_bar/filter_bar_types.js";
import { withIntl } from "../../../../utils/with_intl.js";
import { type IDateFilterOption } from "../dateFilterOptionFactory.js";

import { useApplyButtonEnabled, useDisabledApplyButtonTooltip } from "./applyButtonHook.js";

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
const namedPeriod: IDateFilterOption = {
    ...allTime,
    period: {
        config: { type: "parameterized", parameterRef: idRef("lastQuarter", "parameter") },
        title: "Most recent quarter",
    },
};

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
        "sees %s added to a named period without a mode as a change, like for any period",
        (mode) => {
            expect(isApplyEnabled(namedPeriod, mode, undefined)).toBe(true);
        },
    );

    it("sees the same mode as no change", () => {
        expect(isApplyEnabled(lastYear, "include", "include")).toBe(false);
    });
});

describe("comparison over time with a date filter that has no previous period", () => {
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
            "a named period",
            namedPeriod,
            OverTimeComparisonTypes.PREVIOUS_PERIOD,
            "You can't compare a named period to previous period.",
        ],
        [
            "a named period",
            namedPeriod,
            OverTimeComparisonTypes.SAME_PERIOD_PREVIOUS_YEAR,
            "You can't compare a named period to same period previous year.",
        ],
    ])("blocks Apply for %s compared to %s and says why", (_filter, selectedFilter, comparison, tooltip) => {
        expect(comparedOption(selectedFilter, comparison)).toEqual({ isEnabled: false, tooltip });
    });

    it.each([
        ["All time", allTime],
        ["a named period", namedPeriod],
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
