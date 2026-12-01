// (C) 2026 GoodData Corporation

// @vitest-environment node

import { describe, expect, it } from "vitest";

import {
    type FilterContextItem,
    type IInsightWidget,
    filterContextItemsToDashboardFiltersByWidget,
    idRef,
    newDashboardParameterizedDateFilter,
    newRelativeDashboardDateFilter,
} from "@gooddata/sdk-model";

import {
    filtersToCompare,
    sanitizeCommonDateFilter,
    validateExistingAutomationFilters,
} from "./useValidateExistingAutomationFilters.js";

const period = idRef("lastQuarter", "parameter");
const commonDateFilterId = "commonDateFilter";

const commonPeriodFilter: FilterContextItem = newDashboardParameterizedDateFilter(period, {
    localIdentifier: commonDateFilterId,
});

// What the dialog stores for a dashboard schedule: filter context items converted to execution
// filters, with the common date filter's data set dropped.
const savedAsExecutionFilters = (filters: FilterContextItem[]) =>
    filtersToCompare(filters).map((filter) => sanitizeCommonDateFilter(filter, commonDateFilterId));

describe("validateExistingAutomationFilters with a parameterized common date filter", () => {
    it("reports no change for a dashboard automation that stored it unchanged", () => {
        const result = validateExistingAutomationFilters({
            savedAutomationFilters: savedAsExecutionFilters([commonPeriodFilter]),
            savedAutomationVisibleFilters: [
                { localIdentifier: commonDateFilterId, title: "Date", isAllTimeDateFilter: false },
            ],
            hiddenFilters: [],
            lockedFilters: [],
            ignoredFilters: [],
            dashboardFilters: [commonPeriodFilter],
            commonDateFilterId,
        });

        expect(result).toMatchObject({
            isValid: true,
            commonDateFilterIsMissingInSavedVisibleFilters: false,
            visibleFilterIsMissingInSavedFilters: false,
            removedFilterIsAppliedInSavedFilters: false,
        });
    });

    it("reports no change when the dashboard hides it and the automation stored it", () => {
        const result = validateExistingAutomationFilters({
            savedAutomationFilters: savedAsExecutionFilters([commonPeriodFilter]),
            savedAutomationVisibleFilters: [],
            hiddenFilters: [commonPeriodFilter],
            lockedFilters: [],
            ignoredFilters: [],
            // Hidden filters are left out of the filters an automation may select.
            dashboardFilters: [],
            existingFilters: [commonPeriodFilter],
            commonDateFilterId,
        });

        expect(result).toMatchObject({
            isValid: true,
            hiddenFilterIsMissingInSavedFilters: false,
            hiddenFilterHasDifferentValueInSavedFilter: false,
        });
    });

    it("reports a change when the dashboard period is a different one", () => {
        const result = validateExistingAutomationFilters({
            savedAutomationFilters: savedAsExecutionFilters([commonPeriodFilter]),
            savedAutomationVisibleFilters: [],
            hiddenFilters: [
                newDashboardParameterizedDateFilter(idRef("thisYear", "parameter"), {
                    localIdentifier: commonDateFilterId,
                }),
            ],
            lockedFilters: [],
            ignoredFilters: [],
            dashboardFilters: [],
            existingFilters: [commonPeriodFilter],
            commonDateFilterId,
        });

        expect(result.hiddenFilterHasDifferentValueInSavedFilter).toBe(true);
    });

    it("misses the common date filter in the stored visible filters when it was never stored", () => {
        const result = validateExistingAutomationFilters({
            savedAutomationFilters: savedAsExecutionFilters([commonPeriodFilter]),
            savedAutomationVisibleFilters: [],
            hiddenFilters: [],
            lockedFilters: [],
            ignoredFilters: [],
            dashboardFilters: [commonPeriodFilter],
            commonDateFilterId,
        });

        expect(result.commonDateFilterIsMissingInSavedVisibleFilters).toBe(true);
    });
});

describe("validateExistingAutomationFilters for a dashboard export whose common date filter is hidden", () => {
    const lastMonth = newRelativeDashboardDateFilter("GDC.time.month", -1, -1, undefined, commonDateFilterId);

    it.each([
        ["a period", commonPeriodFilter],
        ["a relative range", lastMonth],
    ])("reports no change when the hidden filter is %s stored unchanged", (_kind, hiddenFilter) => {
        const result = validateExistingAutomationFilters({
            savedAutomationFilters: savedAsExecutionFilters([hiddenFilter]),
            savedAutomationVisibleFilters: [],
            hiddenFilters: [hiddenFilter],
            lockedFilters: [],
            ignoredFilters: [],
            // The automations context hands over every dashboard filter, hidden ones included.
            dashboardFilters: [hiddenFilter],
            commonDateFilterId,
        });

        expect(result).toMatchObject({
            isValid: true,
            commonDateFilterIsMissingInSavedVisibleFilters: false,
            hiddenFilterHasDifferentValueInSavedFilter: false,
        });
    });
});

describe("validateExistingAutomationFilters for a widget alert with a locked common date filter", () => {
    const widget: IInsightWidget = {
        type: "insight",
        insight: idRef("deals", "insight"),
        ref: idRef("widget"),
        uri: "/widget",
        identifier: "widget",
        title: "Deals",
        description: "",
        drills: [],
        dateDataSet: idRef("closed", "dataSet"),
        ignoreDashboardFilters: [],
    };

    // What an alert stores: the filters it runs with, the common date filter on the widget's data set.
    const savedAsAlertFilters = (filters: FilterContextItem[]) =>
        filterContextItemsToDashboardFiltersByWidget(filters, widget);

    const lastMonth = newRelativeDashboardDateFilter("GDC.time.month", -1, -1, undefined, commonDateFilterId);

    it.each([
        ["a period", commonPeriodFilter],
        ["a relative range", lastMonth],
    ])("reports no change when the alert stored %s unchanged", (_kind, lockedFilter) => {
        const result = validateExistingAutomationFilters({
            savedAutomationFilters: savedAsAlertFilters([lockedFilter]),
            savedAutomationVisibleFilters: [
                { localIdentifier: commonDateFilterId, title: "Date", isAllTimeDateFilter: false },
            ],
            hiddenFilters: [],
            lockedFilters: [lockedFilter],
            ignoredFilters: [],
            dashboardFilters: [lockedFilter],
            widget,
            commonDateFilterId,
        });

        expect(result).toMatchObject({
            isValid: true,
            lockedFilterIsMissingInSavedFilters: false,
            lockedFilterHasDifferentValueInSavedFilter: false,
        });
    });

    it("reports a change when the locked period is a different one", () => {
        const result = validateExistingAutomationFilters({
            savedAutomationFilters: savedAsAlertFilters([commonPeriodFilter]),
            savedAutomationVisibleFilters: [
                { localIdentifier: commonDateFilterId, title: "Date", isAllTimeDateFilter: false },
            ],
            hiddenFilters: [],
            lockedFilters: [
                newDashboardParameterizedDateFilter(idRef("thisYear", "parameter"), {
                    localIdentifier: commonDateFilterId,
                }),
            ],
            ignoredFilters: [],
            dashboardFilters: [commonPeriodFilter],
            widget,
            commonDateFilterId,
        });

        expect(result.lockedFilterHasDifferentValueInSavedFilter).toBe(true);
    });
});
