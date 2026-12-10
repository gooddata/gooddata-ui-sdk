// (C) 2026 GoodData Corporation

// @vitest-environment node

import { describe, expect, it } from "vitest";

import {
    idRef,
    newAbsoluteDateFilter,
    newAbsoluteGranularityDateFilter,
    newAllTimeDashboardDateFilter,
} from "@gooddata/sdk-model";

import { applyDateFilter, changeDateFilterSelectionOfAnyType } from "./filters.js";

describe("applyDateFilter", () => {
    it("applies the days of an absolute date filter", () => {
        const filter = newAbsoluteDateFilter(idRef("closed", "dataSet"), "2026-03-01", "2026-04-30");

        expect(applyDateFilter(filter).payload).toMatchObject({
            type: "absolute",
            granularity: "GDC.time.date",
            from: "2026-03-01",
            to: "2026-04-30",
        });
    });

    it("applies an absolute date filter with granularity as a change of a date filter of any type", () => {
        const filter = newAbsoluteGranularityDateFilter(
            idRef("closed", "dataSet"),
            "GDC.time.month",
            "2026-03",
            "2026-04",
            { localIdentifier: "date" },
        );

        expect(applyDateFilter(filter, "correlation")).toEqual(
            changeDateFilterSelectionOfAnyType(
                {
                    dashboardAbsoluteGranularityDateFilter: {
                        granularity: "GDC.time.month",
                        from: "2026-03",
                        to: "2026-04",
                        dataSet: idRef("closed", "dataSet"),
                        localIdentifier: "date",
                    },
                },
                { correlationId: "correlation" },
            ),
        );
    });

    it("applies an absolute date filter with granularity with only one bound", () => {
        const filter = newAbsoluteGranularityDateFilter(
            idRef("closed", "dataSet"),
            "GDC.time.week",
            undefined,
            "2026-05",
        );

        expect(applyDateFilter(filter).payload.filter).toEqual({
            dashboardAbsoluteGranularityDateFilter: {
                granularity: "GDC.time.week",
                to: "2026-05",
                dataSet: idRef("closed", "dataSet"),
            },
        });
    });
});

describe("changeDateFilterSelectionOfAnyType", () => {
    it("creates the command with the options", () => {
        const filter = newAllTimeDashboardDateFilter();

        expect(
            changeDateFilterSelectionOfAnyType(filter, {
                dateFilterOptionLocalId: "option",
                isWorkingSelectionChange: true,
                correlationId: "correlation",
            }),
        ).toEqual({
            type: "GDC.DASH/CMD.FILTER_CONTEXT.DATE_FILTER_OF_ANY_TYPE.CHANGE_SELECTION",
            correlationId: "correlation",
            payload: {
                filter,
                dateFilterOptionLocalId: "option",
                isWorkingSelectionChange: true,
            },
        });
    });
});
