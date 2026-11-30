// (C) 2026 GoodData Corporation

import { describe, expect, it } from "vitest";

import { idRef } from "@gooddata/sdk-model";
import { type IUiAbsoluteGranularityDateFilterForm, type IUiPeriodPreset } from "@gooddata/sdk-ui-filters";

import { dateFilterOptionToDashboardDateFilter } from "./dashboardFilterConverter.js";

describe("dateFilterOptionToDashboardDateFilter", () => {
    const dataSet = idRef("date", "dataSet");

    it("should convert whole periods to the absolute date filter with granularity", () => {
        const option: IUiAbsoluteGranularityDateFilterForm = {
            localIdentifier: "option",
            type: "absoluteGranularityForm",
            visible: true,
            granularity: "GDC.time.quarter",
            from: "2026-1",
            to: "2026-3",
            emptyValueHandling: "exclude",
        };

        expect(dateFilterOptionToDashboardDateFilter(option, false, undefined, "df")).toStrictEqual({
            dashboardAbsoluteGranularityDateFilter: {
                granularity: "GDC.time.quarter",
                from: "2026-1",
                to: "2026-3",
                dataSet: undefined,
                localIdentifier: "df",
                emptyValueHandling: "exclude",
            },
        });
    });

    it("should keep the date dataset and only one bound of whole periods", () => {
        const option: IUiAbsoluteGranularityDateFilterForm = {
            localIdentifier: "option",
            type: "absoluteGranularityForm",
            visible: true,
            granularity: "GDC.time.year",
            to: "2026",
        };

        expect(dateFilterOptionToDashboardDateFilter(option, false, dataSet)).toEqual({
            dashboardAbsoluteGranularityDateFilter: {
                granularity: "GDC.time.year",
                to: "2026",
                dataSet,
            },
        });
    });

    describe("named period", () => {
        const period: IUiPeriodPreset = {
            localIdentifier: "period_last_13_months",
            type: "periodPreset",
            name: "Last 13 months",
            visible: true,
            parameter: idRef("last_13_months", "parameter"),
            period: { granularity: "GDC.time.month", from: "2025-08", to: "2026-08" },
            emptyValueHandling: "include",
        };

        it("should convert a period to the parameterized date filter that refers to its parameter", () => {
            expect(dateFilterOptionToDashboardDateFilter(period, false, dataSet, "df")).toStrictEqual({
                dashboardParameterizedDateFilter: {
                    parameter: idRef("last_13_months", "parameter"),
                    dataSet,
                    localIdentifier: "df",
                    emptyValueHandling: "include",
                },
            });
        });

        it("should keep the filter without a date dataset and ignore excluding the current period", () => {
            const { emptyValueHandling: _, ...withoutEmptyValues } = period;
            expect(dateFilterOptionToDashboardDateFilter(withoutEmptyValues, true)).toStrictEqual({
                dashboardParameterizedDateFilter: {
                    parameter: idRef("last_13_months", "parameter"),
                },
            });
        });
    });
});
