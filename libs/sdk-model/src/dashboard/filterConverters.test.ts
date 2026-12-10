// (C) 2026 GoodData Corporation

import { describe, expect, it } from "vitest";

import {
    newAbsoluteDateFilter,
    newAbsoluteGranularityDateFilter,
    newParameterizedDateFilter,
    newPositiveAttributeFilter,
} from "../execution/filter/factory.js";
import { idRef, uriRef } from "../objRef/factory.js";

import {
    type FilterContextItem,
    type IDashboardAbsoluteGranularityDateFilter,
    type IDashboardDateFilter,
    newDashboardParameterizedDateFilter,
} from "./filterContext.js";
import { dashboardAttributeFilter } from "./filterContext.test.helpers.js";
import {
    filterContextItemsToDashboardFiltersByDateDataSet,
    filterContextItemsToDashboardFiltersByRichTextWidget,
    filterContextItemsToDashboardFiltersByWidget,
} from "./filterConverters.js";

const widgetDataSet = idRef("widget", "dataSet");
const ownDataSet = idRef("closed", "dataSet");
const requestedDataSet = idRef("requested", "dataSet");

const commonGranularityDateFilter: IDashboardAbsoluteGranularityDateFilter = {
    dashboardAbsoluteGranularityDateFilter: {
        granularity: "GDC.time.month",
        from: "2026-01",
        to: "2026-03",
        localIdentifier: "common",
    },
};

const granularityDateFilterWithDataSet: IDashboardAbsoluteGranularityDateFilter = {
    dashboardAbsoluteGranularityDateFilter: {
        granularity: "GDC.time.week",
        from: "2026-05",
        dataSet: ownDataSet,
        localIdentifier: "withDataSet",
        emptyValueHandling: "include",
    },
};

const openStartGranularityDateFilter: IDashboardAbsoluteGranularityDateFilter = {
    dashboardAbsoluteGranularityDateFilter: {
        granularity: "GDC.time.quarter",
        to: "2026-2",
        localIdentifier: "openStart",
    },
};

const filterContextItems: FilterContextItem[] = [
    dashboardAttributeFilter,
    commonGranularityDateFilter,
    granularityDateFilterWithDataSet,
    openStartGranularityDateFilter,
];

const attributeFilter = newPositiveAttributeFilter(uriRef("/displayForm"), { uris: [] });

describe("filter context with an absolute date filter with granularity", () => {
    it.each([
        ["filterContextItemsToDashboardFiltersByWidget", filterContextItemsToDashboardFiltersByWidget],
        [
            "filterContextItemsToDashboardFiltersByRichTextWidget",
            filterContextItemsToDashboardFiltersByRichTextWidget,
        ],
    ])(
        "%s should use the data set of the widget only for filters without their own data set",
        (_name, convert) => {
            expect(convert(filterContextItems, { dateDataSet: widgetDataSet })).toEqual([
                attributeFilter,
                newAbsoluteGranularityDateFilter(widgetDataSet, "GDC.time.month", "2026-01", "2026-03", {
                    localIdentifier: "common",
                }),
                newAbsoluteGranularityDateFilter(ownDataSet, "GDC.time.week", "2026-05", undefined, {
                    localIdentifier: "withDataSet",
                    emptyValueHandling: "include",
                }),
                newAbsoluteGranularityDateFilter(widgetDataSet, "GDC.time.quarter", undefined, "2026-2", {
                    localIdentifier: "openStart",
                }),
            ]);
        },
    );

    it("filterContextItemsToDashboardFiltersByDateDataSet should use the given data set", () => {
        expect(
            filterContextItemsToDashboardFiltersByDateDataSet(filterContextItems, requestedDataSet),
        ).toEqual([
            attributeFilter,
            newAbsoluteGranularityDateFilter(requestedDataSet, "GDC.time.month", "2026-01", "2026-03", {
                localIdentifier: "common",
            }),
            newAbsoluteGranularityDateFilter(requestedDataSet, "GDC.time.week", "2026-05", undefined, {
                localIdentifier: "withDataSet",
                emptyValueHandling: "include",
            }),
            newAbsoluteGranularityDateFilter(requestedDataSet, "GDC.time.quarter", undefined, "2026-2", {
                localIdentifier: "openStart",
            }),
        ]);
    });
});

describe("filter context with an absolute date filter at the deprecated granularity of 11.62.0", () => {
    const storedMonths: IDashboardDateFilter = {
        dateFilter: {
            type: "absolute",
            granularity: "GDC.time.month",
            from: "2026-01-01",
            to: "2026-03-31",
            localIdentifier: "months",
        },
    };

    it("filterContextItemsToDashboardFiltersByWidget should filter by its days", () => {
        expect(
            filterContextItemsToDashboardFiltersByWidget([storedMonths], { dateDataSet: widgetDataSet }),
        ).toEqual([
            newAbsoluteDateFilter(widgetDataSet, "2026-01-01", "2026-03-31", { localIdentifier: "months" }),
        ]);
    });

    it("filterContextItemsToDashboardFiltersByDateDataSet should filter by its days", () => {
        expect(filterContextItemsToDashboardFiltersByDateDataSet([storedMonths], requestedDataSet)).toEqual([
            newAbsoluteDateFilter(requestedDataSet, "2026-01-01", "2026-03-31", {
                localIdentifier: "months",
            }),
        ]);
    });
});

describe("filter context with a parameterized date filter", () => {
    const parameter = idRef("period", "parameter");
    const commonPeriod = newDashboardParameterizedDateFilter(parameter, {
        localIdentifier: "period",
        emptyValueHandling: "include",
    });
    const ownPeriod = newDashboardParameterizedDateFilter(parameter, {
        dataSet: ownDataSet,
        localIdentifier: "own",
    });

    it.each([
        ["filterContextItemsToDashboardFiltersByWidget", filterContextItemsToDashboardFiltersByWidget],
        [
            "filterContextItemsToDashboardFiltersByRichTextWidget",
            filterContextItemsToDashboardFiltersByRichTextWidget,
        ],
    ])("%s should filter by the period on the date dataset of the widget or its own", (_name, convert) => {
        expect(convert([commonPeriod, ownPeriod], { dateDataSet: widgetDataSet })).toEqual([
            newParameterizedDateFilter(widgetDataSet, parameter, {
                localIdentifier: "period",
                emptyValueHandling: "include",
            }),
            newParameterizedDateFilter(ownDataSet, parameter, { localIdentifier: "own" }),
        ]);
    });

    it("filterContextItemsToDashboardFiltersByWidget should leave the common period out for a widget without a date dataset", () => {
        expect(
            filterContextItemsToDashboardFiltersByWidget([dashboardAttributeFilter, commonPeriod], {}),
        ).toHaveLength(1);
    });

    it("filterContextItemsToDashboardFiltersByWidget should throw on the common period without a widget", () => {
        expect(() => filterContextItemsToDashboardFiltersByWidget([commonPeriod])).toThrow();
    });

    it("filterContextItemsToDashboardFiltersByDateDataSet should filter by the period on the requested date dataset", () => {
        expect(filterContextItemsToDashboardFiltersByDateDataSet([commonPeriod], requestedDataSet)).toEqual([
            newParameterizedDateFilter(requestedDataSet, parameter, {
                localIdentifier: "period",
                emptyValueHandling: "include",
            }),
        ]);
    });
});
