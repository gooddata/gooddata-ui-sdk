// (C) 2026 GoodData Corporation

// @vitest-environment node

import { describe, expect, it } from "vitest";

import {
    idRef,
    newAbsoluteGranularityDateFilter,
    newParameterizedDateFilter,
    uriRef,
} from "@gooddata/sdk-model";

import { convertFilter as convertBearFilter } from "../../convertors/fromBackend/VisualizationConverter.js";

import { convertExtendedFilter, convertFilter } from "./FilterConverter.js";

describe("convertExtendedFilter with a period", () => {
    const filter = newParameterizedDateFilter(idRef("closed", "dataSet"), idRef("lastQuarter", "parameter"), {
        localIdentifier: "period-filter",
        emptyValueHandling: "exclude",
    });

    it("keeps the date data set, the period, the local identifier and the empty values", () => {
        expect(convertExtendedFilter(filter, false)).toEqual({
            parameterizedDateFilter: {
                localIdentifier: "period-filter",
                dataSet: { identifier: "closed" },
                parameter: { identifier: "lastQuarter" },
                emptyValueHandling: "exclude",
            },
        });
    });

    it("adds no keys that the stored filter does not have", () => {
        expect(convertExtendedFilter(newParameterizedDateFilter("closed", "lastQuarter"), false)).toEqual({
            parameterizedDateFilter: {
                dataSet: { identifier: "closed" },
                parameter: { identifier: "lastQuarter" },
            },
        });
    });

    it("converts a metric's period filter the same way", () => {
        expect(convertFilter(filter, false)).toEqual(convertExtendedFilter(filter, false));
    });

    it("keeps uri references", () => {
        const byUri = newParameterizedDateFilter(uriRef("/closed"), uriRef("/lastQuarter"));
        expect(convertExtendedFilter(byUri, false)).toEqual({
            parameterizedDateFilter: { dataSet: { uri: "/closed" }, parameter: { uri: "/lastQuarter" } },
        });
    });

    it("comes back unchanged through the save converter", () => {
        expect(convertBearFilter(convertExtendedFilter(filter, false))).toEqual(filter);
    });
});

describe("convertExtendedFilter with whole periods of a granularity", () => {
    const filter = newAbsoluteGranularityDateFilter(
        idRef("closed", "dataSet"),
        "GDC.time.month",
        "2026-01",
        "2026-03",
        { localIdentifier: "months-filter", emptyValueHandling: "exclude" },
    );

    it("keeps the date data set, the granularity, the range, the local identifier and the empty values", () => {
        expect(convertExtendedFilter(filter, false)).toEqual({
            absoluteGranularityDateFilter: {
                localIdentifier: "months-filter",
                dataSet: { identifier: "closed" },
                granularity: "GDC.time.month",
                from: "2026-01",
                to: "2026-03",
                emptyValueHandling: "exclude",
            },
        });
    });

    it.each([
        [
            "the end",
            newAbsoluteGranularityDateFilter("closed", "GDC.time.week", "2026-05"),
            { from: "2026-05" },
        ],
        [
            "the start",
            newAbsoluteGranularityDateFilter("closed", "GDC.time.year", undefined, "2026"),
            { to: "2026" },
        ],
    ])("adds no key for %s that the stored range does not have", (_, openRange, range) => {
        expect(convertExtendedFilter(openRange, false)).toEqual({
            absoluteGranularityDateFilter: {
                dataSet: { identifier: "closed" },
                granularity: openRange.absoluteGranularityDateFilter.granularity,
                ...range,
            },
        });
    });

    it("converts a metric's filter the same way", () => {
        expect(convertFilter(filter, false)).toEqual(convertExtendedFilter(filter, false));
    });

    it("comes back unchanged through the save converter", () => {
        expect(convertBearFilter(convertExtendedFilter(filter, false))).toEqual(filter);
    });
});
