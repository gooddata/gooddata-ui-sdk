// (C) 2026 GoodData Corporation

// @vitest-environment node

import { describe, expect, it } from "vitest";

import {
    type FilterContextItem,
    type IDashboardDateFilterReference,
    type IInsightWidget,
    type ObjRef,
    idRef,
    newAbsoluteDateFilter,
    newDashboardParameterizedDateFilter,
    newParameterizedDateFilter,
} from "@gooddata/sdk-model";

import { areFiltersEqual, getNonHiddenFilters, isFilterIgnoredByWidget } from "./utils.js";

describe("areFiltersEqual with parameterized date filters", () => {
    const ref = idRef("date", "dataSet");

    it("compares them by the referenced parameter", () => {
        expect(
            areFiltersEqual(
                newParameterizedDateFilter(ref, "period1"),
                newParameterizedDateFilter(ref, "period1"),
            ),
        ).toBe(true);
        expect(
            areFiltersEqual(
                newParameterizedDateFilter(ref, "period1"),
                newParameterizedDateFilter(ref, "period2"),
            ),
        ).toBe(false);
    });

    it("matches a parameter ref with and without its type", () => {
        expect(
            areFiltersEqual(
                newParameterizedDateFilter(ref, idRef("period")),
                newParameterizedDateFilter(ref, idRef("period", "parameter")),
            ),
        ).toBe(true);
    });

    it("compares them by the data set", () => {
        expect(
            areFiltersEqual(
                newParameterizedDateFilter(ref, "period"),
                newParameterizedDateFilter(idRef("other", "dataSet"), "period"),
            ),
        ).toBe(false);
    });

    it("treats a missing empty value handling as exclude", () => {
        expect(
            areFiltersEqual(
                newParameterizedDateFilter(ref, "period"),
                newParameterizedDateFilter(ref, "period", { emptyValueHandling: "exclude" }),
            ),
        ).toBe(true);
    });

    it("treats a parameterized and a fixed date filter as unequal", () => {
        expect(
            areFiltersEqual(
                newParameterizedDateFilter(ref, "period"),
                newAbsoluteDateFilter(ref, "2026-01-01", "2026-03-31"),
            ),
        ).toBe(false);
    });
});

describe("dashboard filters of a parameterized date filter context item", () => {
    const period = idRef("lastQuarter", "parameter");
    const closed = idRef("closed", "dataSet");
    const commonPeriodFilter = newDashboardParameterizedDateFilter(period, {
        localIdentifier: "commonFilter",
    });
    const dimensionedPeriodFilter = newDashboardParameterizedDateFilter(period, {
        dataSet: closed,
        localIdentifier: "closedFilter",
    });

    describe("getNonHiddenFilters", () => {
        const nonHidden = (filters: FilterContextItem[], isCommonDateFilterHidden: boolean) =>
            getNonHiddenFilters(
                filters,
                [],
                [{ dateDataSet: closed, config: { mode: "hidden", filterName: "Closed" } }],
                [],
                isCommonDateFilterHidden,
                false,
            );

        it("keeps the common one while the common date filter is shown", () => {
            expect(nonHidden([commonPeriodFilter], false)).toEqual([commonPeriodFilter]);
        });

        it("drops the common one while the common date filter is hidden", () => {
            expect(nonHidden([commonPeriodFilter], true)).toEqual([]);
        });

        it("drops the one whose date data set the dashboard hides", () => {
            expect(nonHidden([dimensionedPeriodFilter], false)).toEqual([]);
        });
    });

    describe("isFilterIgnoredByWidget", () => {
        const widget = (
            dateDataSet: ObjRef | undefined,
            ignored: IDashboardDateFilterReference[],
        ): IInsightWidget => ({
            type: "insight",
            insight: idRef("insight"),
            ref: idRef("widget"),
            uri: "/widget",
            identifier: "widget",
            title: "Widget",
            description: "",
            drills: [],
            dateDataSet,
            ignoreDashboardFilters: ignored,
        });

        it("ignores the common one when the widget has no date data set", () => {
            expect(isFilterIgnoredByWidget(commonPeriodFilter, widget(undefined, []))).toBe(true);
            expect(isFilterIgnoredByWidget(commonPeriodFilter, widget(closed, []))).toBe(false);
        });

        it("ignores the dimensioned one the widget lists by its date data set", () => {
            const reference: IDashboardDateFilterReference = {
                type: "dateFilterReference",
                dataSet: closed,
            };

            expect(isFilterIgnoredByWidget(dimensionedPeriodFilter, widget(closed, [reference]))).toBe(true);
            expect(isFilterIgnoredByWidget(dimensionedPeriodFilter, widget(closed, []))).toBe(false);
        });
    });
});
