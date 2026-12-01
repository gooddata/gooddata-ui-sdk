// (C) 2026 GoodData Corporation

// @vitest-environment node

import { describe, expect, it } from "vitest";

import {
    type IFilter,
    type IInsight,
    idRef,
    newInsightDefinition,
    newParameterizedDateFilter,
    newRelativeDateFilter,
    uriRef,
} from "@gooddata/sdk-model";

import { getDateFilterItems } from "./dateFilters.js";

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
});
