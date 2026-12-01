// (C) 2026 GoodData Corporation

// @vitest-environment node

import { describe, expect, it } from "vitest";

import { idRef, newDashboardParameterizedDateFilter, newParameterizedDateFilter } from "@gooddata/sdk-model";

import { dashboardFilterToFilterContextItem as stagingConverter } from "../../../../_staging/dashboard/dashboardFilterContext.js";

import {
    dashboardFilterToFilterContextItem as automationConverter,
    getAppliedWidgetFilters,
} from "./conversions.js";

const dataSet = idRef("closed", "dataSet");
const period = idRef("lastQuarter", "parameter");

describe.each([
    ["the automation converter", automationConverter],
    ["the staging converter", stagingConverter],
])("%s of a parameterized execution date filter", (_name, convert) => {
    it("keeps the data set, the parameter, the local identifier and the empty value handling", () => {
        const filter = newParameterizedDateFilter(dataSet, period, {
            localIdentifier: "closedFilter",
            emptyValueHandling: "include",
        });

        expect(convert(filter, true)).toEqual(
            newDashboardParameterizedDateFilter(period, {
                dataSet,
                localIdentifier: "closedFilter",
                emptyValueHandling: "include",
            }),
        );
    });

    it("drops the data set when the caller does not keep data sets, as the common date filter has none", () => {
        const filter = newParameterizedDateFilter(dataSet, period, { localIdentifier: "commonFilter" });

        expect(convert(filter, false)).toEqual(
            newDashboardParameterizedDateFilter(period, { localIdentifier: "commonFilter" }),
        );
    });
});

describe("getAppliedWidgetFilters of an alert without a widget", () => {
    it("leaves out a common period, which has no date data set to apply to", () => {
        const closedPeriod = newDashboardParameterizedDateFilter(period, {
            dataSet,
            localIdentifier: "closed",
        });

        const applied = getAppliedWidgetFilters(
            [newDashboardParameterizedDateFilter(period, { localIdentifier: "common" }), closedPeriod],
            [],
            undefined,
            undefined,
            "common",
            false,
            true,
        );

        expect(applied).toEqual([newParameterizedDateFilter(dataSet, period, { localIdentifier: "closed" })]);
    });
});
