// (C) 2026 GoodData Corporation

// @vitest-environment node

import { describe, expect, it } from "vitest";

import {
    type FilterContextItem,
    type IAutomationMetadataObject,
    type IExportDefinitionVisualizationObjectRequestPayload,
    idRef,
    newDashboardParameterizedDateFilter,
    newInsightDefinition,
    newMeasureValueFilter,
    newPositiveAttributeFilter,
    newRelativeDashboardDateFilter,
} from "@gooddata/sdk-model";

import {
    canOpenAutomationOnLoad,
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

    it("keeps the periods a widget export saved as filter context items", () => {
        const commonPeriod = newDashboardParameterizedDateFilter(idRef("last_quarter", "parameter"), {
            localIdentifier: "common_period",
        });
        const createdPeriod = newDashboardParameterizedDateFilter(idRef("this_year", "parameter"), {
            dataSet: idRef("created", "dataSet"),
            localIdentifier: "created_period",
        });
        const closedDate = newRelativeDashboardDateFilter("GDC.time.month", -3, -1, dataSet, "closed_date");
        const payload: IExportDefinitionVisualizationObjectRequestPayload = {
            type: "visualizationObject",
            fileName: "Deals",
            format: "XLSX",
            content: {
                visualizationObject: "deals",
                widget: "widget",
                dashboard: "dashboard",
                filters: [commonPeriod, createdPeriod, closedDate],
            },
        };

        expect(extractExportDefinitionFilters(payload)).toEqual([commonPeriod, createdPeriod, closedDate]);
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

describe("canOpenAutomationOnLoad", () => {
    const automation = { createdBy: { login: "admin" } } as IAutomationMetadataObject;

    it("does not open the dialog for a user who neither manages the workspace nor created it", () => {
        expect(canOpenAutomationOnLoad(automation, { login: "viewer" }, false)).toBe(false);
        expect(canOpenAutomationOnLoad(automation, undefined, false)).toBe(false);
    });

    it("opens the dialog for the creator and for a workspace manager", () => {
        expect(canOpenAutomationOnLoad(automation, { login: "admin" }, false)).toBe(true);
        expect(canOpenAutomationOnLoad(automation, { login: "viewer" }, true)).toBe(true);
    });
});
