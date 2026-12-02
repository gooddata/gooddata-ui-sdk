// (C) 2026 GoodData Corporation

// @vitest-environment node

import { describe, expect, it } from "vitest";

import { idRef, newAbsoluteGranularityDateFilter, newParameterizedDateFilter } from "@gooddata/sdk-model";

import { convertExtendedFilter, convertFilter } from "./FilterConverter.js";

// the visualization object that the "visualization saved" message carries to the embedding application
describe("convertExtendedFilter with a period", () => {
    const filter = newParameterizedDateFilter(idRef("closed", "dataSet"), idRef("lastQuarter", "parameter"), {
        localIdentifier: "period-filter",
        emptyValueHandling: "exclude",
    });

    it("keeps the date data set, the period, the local identifier and the empty values", () => {
        expect(convertExtendedFilter(filter)).toEqual({
            parameterizedDateFilter: {
                localIdentifier: "period-filter",
                dataSet: idRef("closed", "dataSet"),
                parameter: idRef("lastQuarter", "parameter"),
                emptyValueHandling: "exclude",
            },
        });
    });

    it("converts a metric's period filter the same way", () => {
        expect(convertFilter(filter)).toEqual(convertExtendedFilter(filter));
    });
});

describe("convertExtendedFilter with whole periods of a granularity", () => {
    const dataSet = idRef("closed", "dataSet");
    const filter = newAbsoluteGranularityDateFilter(dataSet, "GDC.time.month", "2026-01", "2026-03", {
        localIdentifier: "months-filter",
        emptyValueHandling: "exclude",
    });

    it("keeps the date data set, the granularity, the range, the empty values and the local identifier", () => {
        expect(convertExtendedFilter(filter)).toEqual({
            absoluteGranularityDateFilter: {
                dataSet,
                granularity: "GDC.time.month",
                from: "2026-01",
                to: "2026-03",
                emptyValueHandling: "exclude",
                localIdentifier: "months-filter",
            },
        });
    });

    it("has no empty values and no local identifier when the filter has none", () => {
        expect(
            convertExtendedFilter(
                newAbsoluteGranularityDateFilter(dataSet, "GDC.time.month", "2026-01", "2026-03"),
            ),
        ).toEqual({
            absoluteGranularityDateFilter: {
                dataSet,
                granularity: "GDC.time.month",
                from: "2026-01",
                to: "2026-03",
            },
        });
    });

    it("keeps a range open at one end open", () => {
        expect(
            convertExtendedFilter(
                newAbsoluteGranularityDateFilter(dataSet, "GDC.time.year", undefined, "2026"),
            ),
        ).toEqual({
            absoluteGranularityDateFilter: { dataSet, granularity: "GDC.time.year", to: "2026" },
        });
    });

    it("converts a metric's filter the same way", () => {
        expect(convertFilter(filter)).toEqual(convertExtendedFilter(filter));
    });
});
