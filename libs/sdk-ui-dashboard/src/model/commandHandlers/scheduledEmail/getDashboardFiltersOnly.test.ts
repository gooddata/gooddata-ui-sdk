// (C) 2026 GoodData Corporation

import { describe, expect, it } from "vitest";

import {
    type FilterContextItem,
    type IAutomationCommonDateFilter,
    type IAutomationVisibleFilter,
    type IFilter,
    type IInsight,
    type IInsightWidget,
    idRef,
    newAllTimeDashboardDateFilter,
    newDashboardParameterizedDateFilter,
    newInsightDefinition,
    newParameterizedDateFilter,
    newPositiveAttributeFilter,
    newRelativeDashboardDateFilter,
    newRelativeDateFilter,
} from "@gooddata/sdk-model";

import { dashboardFilterToFilterContextItem } from "../../../_staging/dashboard/dashboardFilterContext.js";

import { getDashboardFiltersOnly } from "./initializeAutomationsHandler.js";

const CREATED = idRef("created", "dataSet");
const CLOSED = idRef("closed", "dataSet");
const LAST_QUARTER = idRef("last_quarter", "parameter");
const THIS_YEAR = idRef("this_year", "parameter");

const regionEmea = newPositiveAttributeFilter(idRef("label.region", "displayForm"), ["EMEA"], "region");

function insightWith(filters: IFilter[]): IInsight {
    const definition = newInsightDefinition("local:table", (b) => b.title("Deals").filters(filters));
    return {
        insight: {
            ...definition.insight,
            identifier: "deals",
            uri: "/deals",
            ref: idRef("deals", "insight"),
        },
    };
}

function insightFilteredBy(...filters: Parameters<typeof newParameterizedDateFilter>[]): IInsight {
    return insightWith(filters.map((args) => newParameterizedDateFilter(...args)));
}

const widgetOnClosedDate: IInsightWidget = {
    type: "insight",
    insight: idRef("deals", "insight"),
    ref: idRef("widget"),
    uri: "/widget",
    identifier: "widget",
    title: "Deals",
    description: "",
    drills: [],
    dateDataSet: CLOSED,
    ignoreDashboardFilters: [],
};

const commonDateFilter = newRelativeDashboardDateFilter("GDC.time.month", -3, -1, undefined, "common_date");
const dashboardWithoutCreatedFilter: FilterContextItem[] = [commonDateFilter];
// All time leaves the common date filter out of the filter context, the dashboard filters stand in for it
const dashboardAtAllTime: FilterContextItem[] = [newAllTimeDashboardDateFilter(undefined, "0_dateFilter")];
const dashboardWithCreatedPeriod: FilterContextItem[] = [
    commonDateFilter,
    newDashboardParameterizedDateFilter(THIS_YEAR, {
        dataSet: CREATED,
        localIdentifier: "dashboard_created",
    }),
];

describe("getDashboardFiltersOnly", () => {
    it("keeps the dashboard filters an alert saved and drops the insight's own period", () => {
        const insight = insightFilteredBy([CREATED, LAST_QUARTER]);
        const alertFilters = [newParameterizedDateFilter(CREATED, LAST_QUARTER), regionEmea];

        expect(
            getDashboardFiltersOnly(alertFilters, insight, widgetOnClosedDate, dashboardWithoutCreatedFilter),
        ).toEqual([regionEmea]);
    });

    it("drops the insight's own period after the insight switched to another one", () => {
        const insight = insightFilteredBy([CREATED, THIS_YEAR, { localIdentifier: "created_period" }]);
        const savedPeriod = newParameterizedDateFilter(CREATED, LAST_QUARTER, {
            localIdentifier: "created_period",
        });

        expect(
            getDashboardFiltersOnly(
                [savedPeriod, regionEmea],
                insight,
                widgetOnClosedDate,
                dashboardWithoutCreatedFilter,
            ),
        ).toEqual([regionEmea]);
    });

    it("drops the insight's own period after the insight switched to a relative range", () => {
        const insight = insightWith([
            newRelativeDateFilter(CREATED, "GDC.time.month", -3, -1, "created_period"),
        ]);
        const savedPeriod = newParameterizedDateFilter(CREATED, LAST_QUARTER, {
            localIdentifier: "created_period",
        });

        expect(
            getDashboardFiltersOnly(
                [savedPeriod, regionEmea],
                insight,
                widgetOnClosedDate,
                dashboardWithoutCreatedFilter,
            ),
        ).toEqual([regionEmea]);
    });

    it("drops the insight's own period without a local identifier", () => {
        const insight = insightFilteredBy([CREATED, THIS_YEAR]);
        const savedPeriod = newParameterizedDateFilter(CREATED, LAST_QUARTER);

        expect(
            getDashboardFiltersOnly(
                [savedPeriod, regionEmea],
                insight,
                widgetOnClosedDate,
                dashboardWithoutCreatedFilter,
            ),
        ).toEqual([regionEmea]);
    });

    it("restores a common dashboard period without a local identifier as the common date filter", () => {
        const insight = insightFilteredBy([CREATED, LAST_QUARTER]);
        const commonPeriod = newDashboardParameterizedDateFilter(LAST_QUARTER);
        const savedPeriod = newParameterizedDateFilter(CLOSED, LAST_QUARTER);

        const restored = getDashboardFiltersOnly([savedPeriod, regionEmea], insight, widgetOnClosedDate, [
            commonPeriod,
        ]);

        expect(restored.map((filter) => dashboardFilterToFilterContextItem(filter, true))).toEqual([
            commonPeriod,
            dashboardFilterToFilterContextItem(regionEmea, true),
        ]);
    });

    it("restores a date filter made from the common date filter as the common date filter", () => {
        const insight = insightFilteredBy([CREATED, LAST_QUARTER]);
        const savedCommonDateFilter = newRelativeDateFilter(CLOSED, "GDC.time.month", -3, -1, "common_date");

        const restored = getDashboardFiltersOnly(
            [savedCommonDateFilter, regionEmea],
            insight,
            widgetOnClosedDate,
            dashboardWithoutCreatedFilter,
        );

        expect(restored.map((filter) => dashboardFilterToFilterContextItem(filter, true))).toEqual([
            commonDateFilter,
            dashboardFilterToFilterContextItem(regionEmea, true),
        ]);
    });

    it.each([
        ["without a local identifier", undefined],
        ["with a local identifier of its own", "reporting_date"],
    ])(
        "restores a common period stored %s on a dashboard at All time as the common date filter",
        (_desc, localIdentifier) => {
            const insight = insightFilteredBy([CREATED, LAST_QUARTER]);
            const savedPeriod = newParameterizedDateFilter(CLOSED, LAST_QUARTER, { localIdentifier });

            const restored = getDashboardFiltersOnly(
                [savedPeriod, regionEmea],
                insight,
                widgetOnClosedDate,
                dashboardAtAllTime,
            );

            expect(restored.map((filter) => dashboardFilterToFilterContextItem(filter, true))).toEqual([
                newDashboardParameterizedDateFilter(LAST_QUARTER, { localIdentifier }),
                dashboardFilterToFilterContextItem(regionEmea, true),
            ]);
        },
    );

    it("drops a period on the widget's date data set whose filter left the dashboard when the alert had the common date filter at All time", () => {
        const insight = insightFilteredBy([CREATED, LAST_QUARTER]);
        const savedPeriod = newParameterizedDateFilter(CLOSED, THIS_YEAR, {
            localIdentifier: "closed_period",
        });
        const visibleFilters: IAutomationVisibleFilter[] = [
            { localIdentifier: "0_dateFilter", title: "Date range", isAllTimeDateFilter: true },
            { localIdentifier: "closed_period", title: "Closed", isAllTimeDateFilter: false },
        ];

        const restored = getDashboardFiltersOnly(
            [savedPeriod, regionEmea],
            insight,
            widgetOnClosedDate,
            dashboardAtAllTime,
            visibleFilters,
        );

        expect(restored.map((filter) => dashboardFilterToFilterContextItem(filter, true))).toEqual([
            dashboardFilterToFilterContextItem(regionEmea, true),
        ]);
    });

    it("drops a period on the widget's date data set whose filter left the dashboard next to the common date filter the alert has", () => {
        const insight = insightFilteredBy([CREATED, LAST_QUARTER]);
        const savedCommonDateFilter = newRelativeDateFilter(CLOSED, "GDC.time.month", -3, -1, "common_date");
        const savedPeriod = newParameterizedDateFilter(CLOSED, THIS_YEAR, {
            localIdentifier: "closed_period",
        });

        const restored = getDashboardFiltersOnly(
            [savedPeriod, savedCommonDateFilter, regionEmea],
            insight,
            widgetOnClosedDate,
            dashboardWithoutCreatedFilter,
        );

        expect(restored.map((filter) => dashboardFilterToFilterContextItem(filter, true))).toEqual([
            commonDateFilter,
            dashboardFilterToFilterContextItem(regionEmea, true),
        ]);
    });

    it("keeps a dashboard period on the widget's date data set as that date filter", () => {
        const insight = insightFilteredBy([CREATED, LAST_QUARTER]);
        const closedPeriod = newDashboardParameterizedDateFilter(THIS_YEAR, {
            dataSet: CLOSED,
            localIdentifier: "closed_period",
        });
        const savedPeriod = newParameterizedDateFilter(CLOSED, THIS_YEAR, {
            localIdentifier: "closed_period",
        });

        const restored = getDashboardFiltersOnly([savedPeriod, regionEmea], insight, widgetOnClosedDate, [
            ...dashboardAtAllTime,
            closedPeriod,
        ]);

        expect(restored.map((filter) => dashboardFilterToFilterContextItem(filter, true))).toEqual([
            closedPeriod,
            dashboardFilterToFilterContextItem(regionEmea, true),
        ]);
    });

    it("keeps a dashboard period on the insight's data set, told apart by its local identifier", () => {
        const insight = insightFilteredBy([CREATED, LAST_QUARTER, { localIdentifier: "created_period" }]);
        const dashboardPeriod = newParameterizedDateFilter(CREATED, THIS_YEAR, {
            localIdentifier: "dashboard_created",
        });

        expect(
            getDashboardFiltersOnly(
                [dashboardPeriod, regionEmea],
                insight,
                widgetOnClosedDate,
                dashboardWithCreatedPeriod,
            ),
        ).toEqual([dashboardPeriod, regionEmea]);
    });

    it("keeps a dashboard period on the data set of an insight date filter without a local identifier", () => {
        const insight = insightFilteredBy([CREATED, LAST_QUARTER]);
        const dashboardPeriod = newParameterizedDateFilter(CREATED, THIS_YEAR, {
            localIdentifier: "dashboard_created",
        });

        expect(
            getDashboardFiltersOnly(
                [dashboardPeriod, regionEmea],
                insight,
                widgetOnClosedDate,
                dashboardWithCreatedPeriod,
            ),
        ).toEqual([dashboardPeriod, regionEmea]);
    });

    it("drops the insight's own period after the insight switched to a relative range without a local identifier", () => {
        const insight = insightWith([newRelativeDateFilter(CREATED, "GDC.time.month", -3, -1)]);
        const savedPeriod = newParameterizedDateFilter(CREATED, LAST_QUARTER, {
            localIdentifier: "created_period",
        });

        expect(
            getDashboardFiltersOnly(
                [savedPeriod, regionEmea],
                insight,
                widgetOnClosedDate,
                dashboardWithoutCreatedFilter,
            ),
        ).toEqual([regionEmea]);
    });

    describe("after a date filter left the dashboard", () => {
        // The common date filter was hidden at All time, so the alert stores neither a filter nor a visible
        // filter for it, and the period of the filter that left is on the widget's date data set.
        const periodOfRemovedFilter = newParameterizedDateFilter(CLOSED, THIS_YEAR, {
            localIdentifier: "closed_period",
        });
        const visibleFiltersWithHiddenCommonDateFilter: IAutomationVisibleFilter[] = [
            { localIdentifier: "closed_period", title: "Closed", isAllTimeDateFilter: false },
        ];
        // The common period has a local identifier the dashboard at All time no longer has, and the filter
        // that left was All time, so the alert stores no filter for it.
        const commonPeriod = newParameterizedDateFilter(CLOSED, LAST_QUARTER, {
            localIdentifier: "reporting_date",
        });
        const visibleFiltersWithRemovedAllTimeFilter: IAutomationVisibleFilter[] = [
            { localIdentifier: "reporting_date", title: "Date range", isAllTimeDateFilter: false },
            { localIdentifier: "closed_all_time", title: "Closed", isAllTimeDateFilter: true },
        ];

        function restore(
            alertFilters: IFilter[],
            visibleFilters: IAutomationVisibleFilter[],
            commonDateFilter?: IAutomationCommonDateFilter,
        ) {
            return getDashboardFiltersOnly(
                [...alertFilters, regionEmea],
                insightFilteredBy([CREATED, LAST_QUARTER]),
                widgetOnClosedDate,
                dashboardAtAllTime,
                visibleFilters,
                commonDateFilter,
            ).map((filter) => dashboardFilterToFilterContextItem(filter, true));
        }

        it("drops its period when the alert recorded a hidden common date filter at All time", () => {
            expect(
                restore([periodOfRemovedFilter], visibleFiltersWithHiddenCommonDateFilter, {
                    localIdentifier: "0_dateFilter",
                    isAllTimeDateFilter: true,
                }),
            ).toEqual([dashboardFilterToFilterContextItem(regionEmea, true)]);
        });

        it("restores the common period the alert recorded next to a date filter at All time", () => {
            expect(
                restore([commonPeriod], visibleFiltersWithRemovedAllTimeFilter, {
                    localIdentifier: "reporting_date",
                }),
            ).toEqual([
                newDashboardParameterizedDateFilter(LAST_QUARTER, { localIdentifier: "reporting_date" }),
                dashboardFilterToFilterContextItem(regionEmea, true),
            ]);
        });

        // An alert saved before it recorded its common date filter keeps the guess from the date data set
        // and the visible filters, which these two cases get wrong.
        it("applies its period as the common date filter for an alert without a recorded one", () => {
            expect(restore([periodOfRemovedFilter], visibleFiltersWithHiddenCommonDateFilter)).toEqual([
                newDashboardParameterizedDateFilter(THIS_YEAR, { localIdentifier: "closed_period" }),
                dashboardFilterToFilterContextItem(regionEmea, true),
            ]);
        });

        it("drops the common period next to a date filter at All time for an alert without a recorded one", () => {
            expect(restore([commonPeriod], visibleFiltersWithRemovedAllTimeFilter)).toEqual([
                dashboardFilterToFilterContextItem(regionEmea, true),
            ]);
        });
    });

    it("restores the recorded common period on a dashboard whose common date filter has no local identifier", () => {
        // the alert gave the common date filter a local identifier, as it had none
        const savedCommonPeriod = newParameterizedDateFilter(CLOSED, LAST_QUARTER, {
            localIdentifier: "0_dateFilter",
        });

        const restored = getDashboardFiltersOnly(
            [savedCommonPeriod, regionEmea],
            insightFilteredBy([CREATED, LAST_QUARTER]),
            widgetOnClosedDate,
            [newDashboardParameterizedDateFilter(THIS_YEAR)],
            [],
            { localIdentifier: "0_dateFilter" },
        );

        expect(restored.map((filter) => dashboardFilterToFilterContextItem(filter, true))).toEqual([
            newDashboardParameterizedDateFilter(LAST_QUARTER, { localIdentifier: "0_dateFilter" }),
            dashboardFilterToFilterContextItem(regionEmea, true),
        ]);
    });
});
