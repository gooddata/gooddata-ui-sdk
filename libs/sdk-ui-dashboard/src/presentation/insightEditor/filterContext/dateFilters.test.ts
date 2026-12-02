// (C) 2026 GoodData Corporation

// @vitest-environment node

import { describe, expect, it } from "vitest";

import {
    type IDashboardAbsoluteGranularityDateFilter,
    type IFilter,
    type IInsight,
    type IWidget,
    idRef,
    newAbsoluteDateFilter,
    newAbsoluteGranularityDateFilter,
    newInsightDefinition,
    newParameterizedDateFilter,
    newRelativeDateFilter,
    uriRef,
} from "@gooddata/sdk-model";

import { getDateFilterItems, getWidgetDateFilterItem } from "./dateFilters.js";

function insightWithFilters(filters: IFilter[]): IInsight {
    const definition = newInsightDefinition("local:table", (builder) => builder.filters(filters));
    return {
        insight: {
            ...definition.insight,
            identifier: "insight",
            uri: "/insight",
            ref: idRef("insight", "insight"),
        },
    };
}

const created = idRef("created", "dataSet");
const closed = idRef("closed", "dataSet");
const lastQuarter = idRef("lastQuarter", "parameter");
const lastYear = idRef("lastYear", "parameter");

describe("getDateFilterItems", () => {
    it("passes the period of the common date filter and of a data set date filter", () => {
        const applied = [
            newParameterizedDateFilter(created, lastQuarter, { localIdentifier: "commonDateFilter" }),
            newParameterizedDateFilter(closed, lastYear, { localIdentifier: "closedDateFilter" }),
        ];

        expect(getDateFilterItems(applied, insightWithFilters([]))).toEqual([
            { parameterizedDateFilter: { dataSet: created, parameter: lastQuarter } },
            { parameterizedDateFilter: { dataSet: closed, parameter: lastYear } },
        ]);
    });

    it("passes a period of the insight next to a range of the dashboard", () => {
        const applied = [newRelativeDateFilter(created, "GDC.time.month", -2, 0)];
        const insight = insightWithFilters([newParameterizedDateFilter(closed, lastQuarter)]);

        expect(getDateFilterItems(applied, insight)).toEqual([
            { relativeDateFilter: { dataSet: created, granularity: "GDC.time.month", from: -2, to: 0 } },
            { parameterizedDateFilter: { dataSet: closed, parameter: lastQuarter } },
        ]);
    });

    it("passes the empty values mode of a dashboard period", () => {
        const applied = [newParameterizedDateFilter(created, lastQuarter, { emptyValueHandling: "only" })];

        expect(getDateFilterItems(applied, insightWithFilters([]))).toEqual([
            {
                parameterizedDateFilter: {
                    dataSet: created,
                    parameter: lastQuarter,
                    emptyValueHandling: "only",
                },
            },
        ]);
    });

    it("keeps the empty values mode of a period of the insight that the dashboard does not override", () => {
        const applied = [newRelativeDateFilter(created, "GDC.time.month", -2, 0)];
        const insight = insightWithFilters([
            newParameterizedDateFilter(closed, lastQuarter, { emptyValueHandling: "include" }),
        ]);

        expect(getDateFilterItems(applied, insight)).toEqual([
            { relativeDateFilter: { dataSet: created, granularity: "GDC.time.month", from: -2, to: 0 } },
            {
                parameterizedDateFilter: {
                    dataSet: closed,
                    parameter: lastQuarter,
                    emptyValueHandling: "include",
                },
            },
        ]);
    });

    it("skips a period referenced by URI, which setFilterContext does not take", () => {
        const applied = [
            newRelativeDateFilter(created, "GDC.time.month", -2, 0),
            newParameterizedDateFilter(closed, uriRef("/parameters/lastQuarter")),
        ];

        expect(getDateFilterItems(applied, insightWithFilters([]))).toEqual([
            { relativeDateFilter: { dataSet: created, granularity: "GDC.time.month", from: -2, to: 0 } },
        ]);
    });

    it("passes absolute date filters with granularity of the dashboard, common and with a dimension, with their empty values", () => {
        // the common date filter arrives resolved to the date data set of the widget
        const applied = [
            newAbsoluteGranularityDateFilter(created, "GDC.time.month", "2026-01", "2026-03", {
                localIdentifier: "common",
                emptyValueHandling: "exclude",
            }),
            newAbsoluteGranularityDateFilter(closed, "GDC.time.week", "2026-01", "2026-05"),
        ];

        expect(getDateFilterItems(applied, insightWithFilters([]))).toEqual([
            {
                absoluteGranularityDateFilter: {
                    dataSet: created,
                    granularity: "GDC.time.month",
                    from: "2026-01",
                    to: "2026-03",
                    emptyValueHandling: "exclude",
                },
            },
            {
                absoluteGranularityDateFilter: {
                    dataSet: closed,
                    granularity: "GDC.time.week",
                    from: "2026-01",
                    to: "2026-05",
                },
            },
        ]);
    });

    it("keeps a range open at one end open", () => {
        const applied = [newAbsoluteGranularityDateFilter(created, "GDC.time.year", undefined, "2026")];

        expect(getDateFilterItems(applied, insightWithFilters([]))).toEqual([
            { absoluteGranularityDateFilter: { dataSet: created, granularity: "GDC.time.year", to: "2026" } },
        ]);
    });

    it("passes an absolute date filter with granularity of the insight, unless the dashboard filters its date data set", () => {
        const applied = [newAbsoluteDateFilter(created, "2026-01-01", "2026-03-31")];
        const insight = insightWithFilters([
            newAbsoluteGranularityDateFilter(created, "GDC.time.quarter", "2025-1", "2025-4"),
            newAbsoluteGranularityDateFilter(closed, "GDC.time.quarter", "2026-1", "2026-2"),
        ]);

        expect(getDateFilterItems(applied, insight)).toEqual([
            { absoluteDateFilter: { dataSet: created, from: "2026-01-01", to: "2026-03-31" } },
            {
                absoluteGranularityDateFilter: {
                    dataSet: closed,
                    granularity: "GDC.time.quarter",
                    from: "2026-1",
                    to: "2026-2",
                },
            },
        ]);
    });
});

describe("getWidgetDateFilterItem", () => {
    const widget = { dateDataSet: idRef("created", "dataSet") } as IWidget;

    it("passes the common absolute date filter with granularity on the date data set of the widget", () => {
        const commonDateFilter: IDashboardAbsoluteGranularityDateFilter = {
            dashboardAbsoluteGranularityDateFilter: {
                granularity: "GDC.time.month",
                from: "2026-01",
                to: "2026-03",
                localIdentifier: "common",
                emptyValueHandling: "exclude",
            },
        };

        expect(getWidgetDateFilterItem(widget, commonDateFilter)).toEqual({
            absoluteGranularityDateFilter: {
                dataSet: idRef("created", "dataSet"),
                granularity: "GDC.time.month",
                from: "2026-01",
                to: "2026-03",
                emptyValueHandling: "exclude",
            },
        });
    });

    it("passes all time instead of a common parameterized date filter", () => {
        expect(
            getWidgetDateFilterItem(widget, {
                dashboardParameterizedDateFilter: { parameter: idRef("period", "parameter") },
            }),
        ).toEqual({
            relativeDateFilter: {
                dataSet: idRef("created", "dataSet"),
                granularity: "ALL_TIME_GRANULARITY",
                from: -1,
                to: 1,
            },
        });
    });
});
