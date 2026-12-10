// (C) 2026 GoodData Corporation

import { describe, expect, it } from "vitest";

import {
    idRef,
    newAbsoluteDateFilter,
    newAbsoluteGranularityDateFilter,
    newParameterizedDateFilter,
    newRelativeDateFilter,
} from "@gooddata/sdk-model";

import { mapDashboardDateFilterToDependentDateFilter } from "./dependentDateFilters.js";

const dataSet = idRef("closed", "dataSet");
const dataset = { identifier: { id: "closed", type: "dataset" } };

describe("mapDashboardDateFilterToDependentDateFilter", () => {
    it.each([
        ["days", "2026-07-22", "2026-07-28"],
        ["a datetime range", "2026-03-01 08:00", "2026-03-01 18:00"],
    ])("sends an absolute date filter of %s as it is", (_case, from, to) => {
        expect(
            mapDashboardDateFilterToDependentDateFilter(newAbsoluteDateFilter(dataSet, from, to)),
        ).toStrictEqual({
            dateFilter: {
                absoluteDateFilter: { dataset, from, to },
            },
        });
    });

    it("sends a relative date filter as a relative one", () => {
        expect(
            mapDashboardDateFilterToDependentDateFilter(
                newRelativeDateFilter(dataSet, "GDC.time.week_us", -10, -10),
            ),
        ).toStrictEqual({
            dateFilter: {
                relativeDateFilter: { dataset, granularity: "WEEK", from: -10, to: -10 },
            },
        });
    });

    it("sends an absolute date filter with granularity with both edges", () => {
        expect(
            mapDashboardDateFilterToDependentDateFilter(
                newAbsoluteGranularityDateFilter(dataSet, "GDC.time.month", "2026-03", "2026-05", {
                    localIdentifier: "dateFilterLocalId",
                }),
            ),
        ).toStrictEqual({
            dateFilter: {
                absoluteGranularityDateFilter: {
                    dataset,
                    granularity: "MONTH",
                    from: "2026-03",
                    to: "2026-05",
                },
            },
        });
    });

    it.each([
        ["from", newAbsoluteGranularityDateFilter(dataSet, "GDC.time.year", "2025"), { from: "2025" }],
        ["to", newAbsoluteGranularityDateFilter(dataSet, "GDC.time.year", undefined, "2025"), { to: "2025" }],
    ])("sends an absolute date filter with granularity with only %s", (_edge, filter, range) => {
        expect(mapDashboardDateFilterToDependentDateFilter(filter)).toStrictEqual({
            dateFilter: {
                absoluteGranularityDateFilter: { dataset, granularity: "YEAR", ...range },
            },
        });
    });

    it("sends a parameterized date filter with its parameter", () => {
        expect(
            mapDashboardDateFilterToDependentDateFilter(
                newParameterizedDateFilter(dataSet, idRef("period", "parameter"), {
                    localIdentifier: "dateFilterLocalId",
                    emptyValueHandling: "include",
                }),
            ),
        ).toStrictEqual({
            dateFilter: {
                parameterizedDateFilter: {
                    dataset,
                    parameter: { identifier: { id: "period", type: "parameter" } },
                },
            },
        });
    });
});
