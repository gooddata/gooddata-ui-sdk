// (C) 2026 GoodData Corporation

// @vitest-environment node

import { describe, expect, it } from "vitest";

import {
    type DashboardDateFilterConfigMode,
    type FilterContextItem,
    type IdentifierRef,
    idRef,
    newDashboardParameterizedDateFilter,
} from "@gooddata/sdk-model";

import {
    isFilterContextItemHidden,
    isFilterContextItemLocked,
    selectAllDashboardFiltersWithoutCrossFiltering,
    selectAutomationAvailableDashboardFilters,
    selectAutomationCommonDateFilterId,
    selectAutomationDefaultSelectedFilters,
    selectExecutableDashboardFilters,
    selectReportedRestrictedDashboardFilters,
    selectRestrictedDashboardFilterCount,
    selectRestrictedDashboardFilterLocalIdentifiers,
    selectRestrictedDashboardFilterLocalIdentifiersByTab,
    selectRestrictedDashboardFilterLocalIdentifiersForTab,
} from "./dashboardFilterSelectors.js";

// The combiners are called directly so we don't have to build the full dashboard state.
const combinerOf = (selector: unknown) =>
    (selector as { resultFunc: (...args: never[]) => any }).resultFunc as (...args: any[]) => any;

const restrictedLabel = idRef("restricted-label", "displayForm");

function attributeFilter(
    localIdentifier: string,
    displayForm = idRef("label", "displayForm"),
    negativeSelection = false,
) {
    return {
        attributeFilter: {
            displayForm,
            negativeSelection,
            attributeElements: { uris: [] },
            localIdentifier,
        },
    } as FilterContextItem;
}

const visibleFilter = attributeFilter("visible");
const forbiddenFilter = attributeFilter("forbidden", restrictedLabel);

describe("restricted filter selectors", () => {
    it("keeps restricted filters out of the executable ones", () => {
        const filters = [visibleFilter, forbiddenFilter];

        expect(combinerOf(selectExecutableDashboardFilters)(filters, [forbiddenFilter])).toEqual([
            visibleFilter,
        ]);
        expect(combinerOf(selectExecutableDashboardFilters)(filters, [])).toEqual(filters);
    });

    it("collects local identifiers of the restricted filters, for the active tab and a given tab", () => {
        expect([...combinerOf(selectRestrictedDashboardFilterLocalIdentifiers)([forbiddenFilter])]).toEqual([
            "forbidden",
        ]);

        const restrictedByTab = combinerOf(selectRestrictedDashboardFilterLocalIdentifiersByTab)({
            "tab-1": [],
            "tab-2": [forbiddenFilter],
        });
        const forTab = (tabId: string) =>
            combinerOf(selectRestrictedDashboardFilterLocalIdentifiersForTab(tabId))(restrictedByTab);

        expect([...forTab("tab-2")]).toEqual(["forbidden"]);
        expect([...forTab("tab-1")]).toEqual([]);
        expect([...forTab("unknown-tab")]).toEqual([]);
    });

    it("reports the restricted filters the viewer would otherwise see, but not the hidden ones", () => {
        const reported = (attributeFilterConfigs: { localIdentifier: string; mode: string }[]) =>
            combinerOf(selectReportedRestrictedDashboardFilters)(
                [forbiddenFilter],
                undefined,
                [],
                attributeFilterConfigs,
                [],
            );

        expect(reported([])).toEqual([forbiddenFilter]);
        expect(reported([{ localIdentifier: "forbidden", mode: "active" }])).toEqual([forbiddenFilter]);
        expect(reported([{ localIdentifier: "forbidden", mode: "hidden" }])).toEqual([]);
    });

    it("reports a restricted measure value filter unless the author hid that one too", () => {
        const forbiddenMeasureValueFilter = {
            dashboardMeasureValueFilter: { measure: idRef("metric"), localIdentifier: "forbidden-mvf" },
        } as FilterContextItem;
        const reported = (measureValueFilterConfigs: { localIdentifier: string; mode: string }[]) =>
            combinerOf(selectReportedRestrictedDashboardFilters)(
                [forbiddenMeasureValueFilter],
                undefined,
                [],
                [],
                measureValueFilterConfigs,
            );

        expect(reported([])).toEqual([forbiddenMeasureValueFilter]);
        expect(reported([{ localIdentifier: "forbidden-mvf", mode: "hidden" }])).toEqual([]);
    });

    it("counts what it reports", () => {
        expect(combinerOf(selectRestrictedDashboardFilterCount)([forbiddenFilter])).toBe(1);
        expect(combinerOf(selectRestrictedDashboardFilterCount)([])).toBe(0);
    });
});

// negativeSelection with no elements is the "all values" noop
const allValuesFilter = (localIdentifier: string, displayForm?: IdentifierRef) =>
    attributeFilter(localIdentifier, displayForm, true);

describe("automation filter selectors", () => {
    it("keeps a restricted filter available to an automation, unlike the executable ones", () => {
        const automationFilters = combinerOf(selectAllDashboardFiltersWithoutCrossFiltering)(
            [visibleFilter, forbiddenFilter],
            [],
        );
        expect(automationFilters).toEqual(expect.arrayContaining([visibleFilter, forbiddenFilter]));

        expect(
            combinerOf(selectAutomationAvailableDashboardFilters)(automationFilters, undefined, [], []),
        ).toEqual(expect.arrayContaining([visibleFilter, forbiddenFilter]));
    });

    it("leaves a restricted filter out of a new automation's preselection", () => {
        const emptyReadable = allValuesFilter("empty-readable");
        const emptyForbidden = allValuesFilter("empty-forbidden", restrictedLabel);

        expect(
            combinerOf(selectAutomationDefaultSelectedFilters)(
                [visibleFilter, forbiddenFilter, emptyReadable, emptyForbidden],
                new Set(["forbidden", "empty-forbidden"]),
            ),
        ).toEqual([visibleFilter]);
    });

    describe("with a common date filter that selects whole periods", () => {
        const wholePeriodCommonDateFilter: FilterContextItem = {
            dashboardAbsoluteGranularityDateFilter: {
                localIdentifier: "common-date",
                granularity: "GDC.time.month",
                from: "2026-01",
                to: "2026-03",
            },
        };

        it("does not add an all-time common date filter next to it", () => {
            expect(
                combinerOf(selectAutomationAvailableDashboardFilters)(
                    [wholePeriodCommonDateFilter, visibleFilter],
                    undefined,
                    [],
                    [],
                ),
            ).toEqual([wholePeriodCommonDateFilter, visibleFilter]);
        });

        it("takes it as the common date filter", () => {
            expect(
                combinerOf(selectAutomationCommonDateFilterId)([visibleFilter, wholePeriodCommonDateFilter]),
            ).toBe("common-date");
        });
    });
});

describe("isFilterContextItemHidden and isFilterContextItemLocked", () => {
    const dataSet = idRef("closed", "dataSet");
    const withDimension: FilterContextItem = {
        dashboardAbsoluteGranularityDateFilter: {
            granularity: "GDC.time.month",
            from: "2026-03",
            dataSet,
        },
    };
    const common: FilterContextItem = {
        dashboardAbsoluteGranularityDateFilter: { granularity: "GDC.time.month", from: "2026-03" },
    };
    const configurations = (mode: "hidden" | "readonly", commonMode?: "hidden" | "readonly") => ({
        commonDateFilterConfig: commonMode ? { filterName: "", mode: commonMode } : undefined,
        dateFilterWithDimensionConfigs: [
            { dateDataSet: idRef("closed", "dataSet"), config: { filterName: "", mode } },
        ],
        attributeFilterConfigs: [],
    });

    it.each([
        ["hidden", isFilterContextItemHidden],
        ["readonly", isFilterContextItemLocked],
    ] as const)("follows the %s configuration of the dimension of the new type", (mode, isInMode) => {
        expect(isInMode(withDimension, configurations(mode))).toBe(true);
        expect(isInMode(common, configurations(mode))).toBe(false);
    });

    it.each([
        ["hidden", isFilterContextItemHidden],
        ["readonly", isFilterContextItemLocked],
    ] as const)(
        "follows the %s configuration of the common date filter of the new type",
        (mode, isInMode) => {
            expect(isInMode(common, configurations(mode, mode))).toBe(true);
        },
    );
});

describe("hidden and read-only periods", () => {
    const dataSet = idRef("closed", "dataSet");
    const commonPeriod = newDashboardParameterizedDateFilter(idRef("period", "parameter"));
    const dataSetPeriod = newDashboardParameterizedDateFilter(idRef("period", "parameter"), { dataSet });
    const configurations = (mode: DashboardDateFilterConfigMode) => ({
        commonDateFilterConfig: { filterName: "", mode },
        dateFilterWithDimensionConfigs: [{ dateDataSet: dataSet, config: { filterName: "", mode } }],
        attributeFilterConfigs: [],
    });

    it.each([
        ["the common date filter", commonPeriod],
        ["the date filter of a date dataset", dataSetPeriod],
    ])("hides a period in %s", (_desc, period) => {
        expect(isFilterContextItemHidden(period, configurations("hidden"))).toBe(true);
        expect(isFilterContextItemHidden(period, configurations("active"))).toBe(false);
    });

    it.each([
        ["the common date filter", commonPeriod],
        ["the date filter of a date dataset", dataSetPeriod],
    ])("locks a period in %s", (_desc, period) => {
        expect(isFilterContextItemLocked(period, configurations("readonly"))).toBe(true);
        expect(isFilterContextItemLocked(period, configurations("active"))).toBe(false);
    });
});
