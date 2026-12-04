// (C) 2026 GoodData Corporation

// @vitest-environment node

import { describe, expect, it } from "vitest";

import {
    type IDrillToInsight,
    type IFilter,
    type IInsight,
    type IMeasure,
    idRef,
    insightFilters,
    localIdRef,
    newAbsoluteGranularityDateFilter,
    newBucket,
    newInsightDefinition,
    newMeasure,
    newRelativeDateFilter,
} from "@gooddata/sdk-model";

import { type IDashboardDrillEvent } from "../../../types.js";

import { addDrillFiltersToInsight } from "./drillToInsightUtils.js";

const closed = idRef("closed", "dataSet");
const created = idRef("created", "dataSet");
const wholeMonths = newAbsoluteGranularityDateFilter(closed, "GDC.time.month", "2026-03", "2026-04");
const lastYearClosed = newRelativeDateFilter(closed, "GDC.time.year", -1, -1);
const lastYearCreated = newRelativeDateFilter(created, "GDC.time.year", -1, -1);

const insight = (id: string, filters: IFilter[], measure: IMeasure): IInsight => {
    const definition = newInsightDefinition("local:table", (builder) =>
        builder.buckets([newBucket("measures", measure)]).filters(filters),
    );
    return {
        insight: { ...definition.insight, identifier: id, uri: `/${id}`, ref: idRef(id, "insight") },
    } as IInsight;
};

const drillEvent = {
    dataView: {} as never,
    drillContext: { type: "table", element: "cell", intersection: [] },
    drillDefinitions: [],
} as unknown as IDashboardDrillEvent;

const drillDefinition = (definition: Partial<IDrillToInsight>): IDrillToInsight => ({
    type: "drillToInsight",
    transition: "pop-up",
    origin: { type: "drillFromMeasure", measure: localIdRef("m1") },
    target: idRef("target", "insight"),
    ...definition,
});

describe("addDrillFiltersToInsight", () => {
    const targetMeasure = newMeasure(idRef("amount", "measure"), (m) => m.localId("m1"));

    it("replaces the target date filter of the same date dataset by the source absolute date filter with granularity", () => {
        const source = insight("source", [wholeMonths], targetMeasure);
        const target = insight("target", [lastYearClosed, lastYearCreated], targetMeasure);

        const result = addDrillFiltersToInsight(
            target,
            source,
            drillDefinition({
                includedSourceInsightFiltersObjRefs: [{ type: "dateFilter", dataSet: closed }],
            }),
            drillEvent,
            false,
        );

        expect(insightFilters(result)).toEqual([lastYearCreated, wholeMonths]);
    });

    it("adds the absolute date filter with granularity of the source measure", () => {
        const source = insight(
            "source",
            [],
            newMeasure(idRef("amount", "measure"), (m) => m.localId("m1").filters(wholeMonths)),
        );
        const target = insight("target", [lastYearCreated], targetMeasure);

        const result = addDrillFiltersToInsight(
            target,
            source,
            drillDefinition({
                includedSourceMeasureFiltersObjRefs: [{ type: "dateFilter", dataSet: closed }],
            }),
            drillEvent,
            false,
        );

        expect(insightFilters(result)).toEqual([lastYearCreated, wholeMonths]);
    });
});
