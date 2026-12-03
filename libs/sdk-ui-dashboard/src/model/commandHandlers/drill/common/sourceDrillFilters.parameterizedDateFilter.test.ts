// (C) 2026 GoodData Corporation

// @vitest-environment node

import { describe, expect, it } from "vitest";

import {
    type IFilter,
    type IInsight,
    type IMeasureFilter,
    idRef,
    localIdRef,
    newAbsoluteDateFilter,
    newBucket,
    newInsightDefinition,
    newMeasure,
    newParameterizedDateFilter,
} from "@gooddata/sdk-model";

import {
    getIncludedSourceFiltersForDashboard,
    getIncludedSourceInsightFilters,
} from "./sourceDrillFilters.js";

const closed = idRef("closed", "dataSet");
const created = idRef("created", "dataSet");

function insightWithFilters(filters: IFilter[], measureFilters: IMeasureFilter[] = []): IInsight {
    const measure = newMeasure(idRef("amount", "measure"), (m) => m.localId("m1").filters(...measureFilters));
    const definition = newInsightDefinition("local:table", (builder) =>
        builder.buckets([newBucket("measures", measure)]).filters(filters),
    );
    return {
        insight: {
            ...definition.insight,
            identifier: "source",
            uri: "/source",
            ref: idRef("source", "insight"),
        },
    };
}

describe("source drill filters with a parameterized date filter", () => {
    const parameterized = newParameterizedDateFilter(closed, "period");
    const absolute = newAbsoluteDateFilter(created, "2026-01-01", "2026-03-31");
    const includedSourceInsightFiltersObjRefs = [
        { type: "dateFilter" as const, dataSet: closed },
        { type: "dateFilter" as const, dataSet: created },
    ];

    it("passes it to a target insight", () => {
        const insight = insightWithFilters([parameterized, absolute]);

        expect(getIncludedSourceInsightFilters(insight, includedSourceInsightFiltersObjRefs)).toEqual([
            parameterized,
            absolute,
        ]);
    });

    it("passes the visualization's period to a target dashboard like its other date filters", () => {
        const insight = insightWithFilters([parameterized, absolute]);

        expect(
            getIncludedSourceFiltersForDashboard(insight, {
                origin: { type: "drillFromAttribute", attribute: idRef("attr") },
                includedSourceInsightFiltersObjRefs,
            }),
        ).toEqual([parameterized, absolute]);
    });

    it("passes the period of the drilled metric to a target dashboard", () => {
        const insight = insightWithFilters([], [parameterized]);

        expect(
            getIncludedSourceFiltersForDashboard(insight, {
                origin: { type: "drillFromMeasure", measure: localIdRef("m1") },
                includedSourceMeasureFiltersObjRefs: [{ type: "dateFilter", dataSet: closed }],
            }),
        ).toEqual([parameterized]);
    });

    it("leaves out the visualization's period the drill does not include", () => {
        const insight = insightWithFilters([parameterized, absolute]);

        expect(
            getIncludedSourceFiltersForDashboard(insight, {
                origin: { type: "drillFromAttribute", attribute: idRef("attr") },
                includedSourceInsightFiltersObjRefs: [{ type: "dateFilter", dataSet: created }],
            }),
        ).toEqual([absolute]);
    });
});
