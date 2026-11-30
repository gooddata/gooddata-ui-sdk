// (C) 2026 GoodData Corporation

// @vitest-environment node

import { describe, expect, it } from "vitest";

import {
    type FilterContextItem,
    type IExportDefinitionVisualizationObjectRequestPayload,
    idRef,
    newInsightDefinition,
    newMeasureValueFilter,
    newPositiveAttributeFilter,
} from "@gooddata/sdk-model";

import {
    extractExportDefinitionFilters,
    removeInsightAttributeFilters,
    removeInsightMVFs,
    sanitizeDateFilters,
} from "./initializeAutomationsHandler.js";

const dataSet = idRef("closed", "dataSet");

const wholePeriodFilter = (localIdentifier: string, withDataSet: boolean): FilterContextItem => ({
    dashboardAbsoluteGranularityDateFilter: {
        localIdentifier,
        granularity: "GDC.time.week",
        from: "2025-52",
        to: "2026-02",
        ...(withDataSet ? { dataSet } : {}),
    },
});

describe("sanitizeDateFilters", () => {
    it("removes the dataSet of the whole-period filter matching the common date filter", () => {
        expect(sanitizeDateFilters([wholePeriodFilter("common", true)], "common")).toEqual([
            wholePeriodFilter("common", false),
        ]);
    });

    it("keeps the dataSet of a whole-period filter with a dimension", () => {
        const withDimension = wholePeriodFilter("other", true);
        expect(sanitizeDateFilters([withDimension], "common")).toEqual([withDimension]);
    });
});

describe("extractExportDefinitionFilters", () => {
    it("keeps the whole-period filter context item of a widget export", () => {
        const item = wholePeriodFilter("common", false);
        const payload: IExportDefinitionVisualizationObjectRequestPayload = {
            type: "visualizationObject",
            fileName: "export",
            format: "PDF",
            content: {
                visualizationObject: "vis",
                widget: "widget",
                dashboard: "dashboard",
                filters: [item],
            },
        };

        expect(extractExportDefinitionFilters(payload)).toEqual([item]);
    });
});

describe("removing the insight filters", () => {
    const attributeFilter = (localIdentifier?: string) =>
        newPositiveAttributeFilter(idRef("label"), ["value"], localIdentifier);
    const measureValueFilter = (localIdentifier?: string) => ({
        measureValueFilter: {
            ...newMeasureValueFilter(idRef("metric", "measure"), "GREATER_THAN", 10).measureValueFilter,
            localIdentifier,
        },
    });

    it("removes the attribute filters of the insight but keeps the ones without a local identifier", () => {
        const insight = newInsightDefinition("local:table", (b) =>
            b.filters([attributeFilter("insight"), attributeFilter()]),
        );

        expect(
            removeInsightAttributeFilters([attributeFilter("insight"), attributeFilter()], insight),
        ).toEqual([attributeFilter()]);
    });

    it("removes the measure value filters of the insight but keeps the ones without a local identifier", () => {
        const insight = newInsightDefinition("local:table", (b) =>
            b.filters([measureValueFilter("insight"), measureValueFilter()]),
        );

        expect(removeInsightMVFs([measureValueFilter("insight"), measureValueFilter()], insight)).toEqual([
            measureValueFilter(),
        ]);
    });
});
