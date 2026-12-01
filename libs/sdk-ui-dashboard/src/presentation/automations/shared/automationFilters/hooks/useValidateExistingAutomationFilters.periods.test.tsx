// (C) 2026 GoodData Corporation

import { type ReactNode } from "react";

import { renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
    type FilterContextItem,
    type IAutomationMetadataObject,
    type IDateRangeParameterMetadataObject,
    type IExportDefinitionRequestPayload,
    type IFilter,
    type IInsightWidget,
    idRef,
    newDashboardParameterizedDateFilter,
    newParameterizedDateFilter,
    newRelativeDashboardDateFilter,
    newRelativeDateFilter,
} from "@gooddata/sdk-model";

import {
    AutomationsContextProvider,
    type IAutomationsContextValue,
} from "../../../contexts/AutomationsContext.js";
import { AUTOMATIONS_CONTEXT, SENTINEL_WIDGET } from "../../../tests/shared.test.helpers.js";

import { useValidateExistingAutomationFilters } from "./useValidateExistingAutomationFilters.js";

const period = idRef("lastQuarter", "parameter");
const closed = idRef("closed", "dataSet");

const lastQuarter: IDateRangeParameterMetadataObject = {
    type: "parameter",
    definition: { type: "DATE_RANGE", defaultValue: { granularity: "GDC.time.quarter", from: "2026-01" } },
    id: "lastQuarter",
    ref: period,
    uri: "/parameters/lastQuarter",
    title: "Last quarter",
    description: "",
    production: true,
    deprecated: false,
    unlisted: false,
};

const periodFilterItem = newDashboardParameterizedDateFilter(period, {
    dataSet: closed,
    localIdentifier: "closedFilter",
});

const classicFilterItem = newRelativeDashboardDateFilter("GDC.time.month", -3, 0, closed, "closedFilter");

const automationBase = {
    type: "automation",
    id: "automation-1",
    ref: idRef("automation-1", "automation"),
    uri: "/automation-1",
    title: "Automation",
    description: "",
    production: true,
    deprecated: false,
    unlisted: false,
} as const;

function scheduledExportWith(filters: FilterContextItem[]): IAutomationMetadataObject {
    const requestPayload: IExportDefinitionRequestPayload = {
        type: "dashboard",
        fileName: "export",
        format: "PDF",
        content: { dashboard: "dashboard-1", filters },
    };
    return {
        ...automationBase,
        metadata: { visibleFilters: [] },
        exportDefinitions: [
            {
                type: "exportDefinition",
                id: "export-1",
                ref: idRef("export-1", "exportDefinition"),
                uri: "/export-1",
                title: "Export",
                description: "",
                production: true,
                deprecated: false,
                unlisted: false,
                requestPayload,
            },
        ],
    };
}

function alertWith(filters: IFilter[]): IAutomationMetadataObject {
    return {
        ...automationBase,
        alert: {
            condition: { type: "comparison", operator: "GREATER_THAN", right: 1, left: { id: "m1" } },
            execution: { attributes: [], measures: [], filters },
            trigger: { state: "ACTIVE" },
        },
    };
}

function validationOf(
    automationToEdit: IAutomationMetadataObject,
    {
        dateRangeCatalog = [lastQuarter],
        dateRangeCatalogIsLoaded = true,
        availableFilters = [],
        hiddenFilters = [],
        lockedFilters = [],
        widget,
    }: {
        dateRangeCatalog?: IDateRangeParameterMetadataObject[];
        dateRangeCatalogIsLoaded?: boolean;
        availableFilters?: FilterContextItem[];
        hiddenFilters?: FilterContextItem[];
        lockedFilters?: FilterContextItem[];
        widget?: IInsightWidget;
    } = {},
) {
    const value: IAutomationsContextValue = {
        ...AUTOMATIONS_CONTEXT,
        availableFilters,
        hiddenFilters,
        lockedFilters,
        parameters: { ...AUTOMATIONS_CONTEXT.parameters, dateRangeCatalog, dateRangeCatalogIsLoaded },
    };
    const wrapper = ({ children }: { children: ReactNode }) => (
        <AutomationsContextProvider value={value}>{children}</AutomationsContextProvider>
    );

    return renderHook(() => useValidateExistingAutomationFilters({ automationToEdit, widget }), { wrapper })
        .result.current;
}

describe("useValidateExistingAutomationFilters — a stored period whose parameter was deleted", () => {
    it("is stale for a scheduled export", () => {
        const result = validationOf(scheduledExportWith([periodFilterItem]), {
            dateRangeCatalog: [],
            availableFilters: [periodFilterItem],
        });

        expect(result.filtersAreStale).toBe(true);
        expect(result.isValid).toBe(false);
    });

    it("is stale for an alert", () => {
        const result = validationOf(
            alertWith([newParameterizedDateFilter(closed, period, { localIdentifier: "closedFilter" })]),
            { dateRangeCatalog: [] },
        );

        expect(result.filtersAreStale).toBe(true);
        expect(result.isValid).toBe(false);
    });

    it("is not a stale parameter, so a parameter-only repair leaves the filters alone", () => {
        const result = validationOf(scheduledExportWith([periodFilterItem]), {
            dateRangeCatalog: [],
            availableFilters: [periodFilterItem],
        });

        expect(result.parametersAreStale).toBe(false);
    });
});

describe("useValidateExistingAutomationFilters — a stored period the workspace still has", () => {
    it("leaves a scheduled export valid", () => {
        const result = validationOf(scheduledExportWith([periodFilterItem]), {
            availableFilters: [periodFilterItem],
        });

        expect(result.filtersAreStale).toBe(false);
        expect(result.isValid).toBe(true);
    });

    it("leaves an alert valid", () => {
        const result = validationOf(
            alertWith([newParameterizedDateFilter(closed, period, { localIdentifier: "closedFilter" })]),
        );

        expect(result.filtersAreStale).toBe(false);
        expect(result.isValid).toBe(true);
    });
});

describe("useValidateExistingAutomationFilters — periods without a loaded date range catalog", () => {
    // The catalog is empty while it loads, when it failed, and when enableDateRangeParameters gates
    // it off; none of those means the period was deleted.
    it("leaves the automation valid", () => {
        const result = validationOf(scheduledExportWith([periodFilterItem]), {
            dateRangeCatalog: [],
            dateRangeCatalogIsLoaded: false,
            availableFilters: [periodFilterItem],
        });

        expect(result.filtersAreStale).toBe(false);
        expect(result.isValid).toBe(true);
    });
});

describe("useValidateExistingAutomationFilters — an automation without a period", () => {
    it("is unaffected by an empty date range catalog", () => {
        const result = validationOf(scheduledExportWith([classicFilterItem]), {
            dateRangeCatalog: [],
            availableFilters: [classicFilterItem],
        });

        expect(result.filtersAreStale).toBe(false);
        expect(result.isValid).toBe(true);
    });
});

describe("useValidateExistingAutomationFilters — an alert on a dashboard whose common date filter has no local identifier", () => {
    const widget: IInsightWidget = { ...SENTINEL_WIDGET, dateDataSet: closed };
    const commonPeriod = newDashboardParameterizedDateFilter(period);
    const commonRange = newRelativeDashboardDateFilter("GDC.time.month", -3, -1);
    const thisYear = idRef("thisYear", "parameter");

    // the alert gave the common date filter a local identifier and recorded it
    function alertThatNamedIt(storedCommonDateFilter: IFilter): IAutomationMetadataObject {
        return {
            ...alertWith([storedCommonDateFilter]),
            metadata: {
                widget: "widget-1",
                visibleFilters: [],
                commonDateFilter: { localIdentifier: "0_dateFilter" },
            },
        };
    }
    const storedCommonPeriod = newParameterizedDateFilter(closed, period, {
        localIdentifier: "0_dateFilter",
    });
    const storedCommonRange = newRelativeDateFilter(closed, "GDC.time.month", -3, -1, "0_dateFilter");

    it.each([
        ["a period", commonPeriod, storedCommonPeriod],
        ["a range", commonRange, storedCommonRange],
    ])("leaves it valid when the dashboard hides it with %s", (_kind, commonDateFilter, stored) => {
        const result = validationOf(alertThatNamedIt(stored), {
            availableFilters: [commonDateFilter],
            hiddenFilters: [commonDateFilter],
            widget,
        });

        expect(result.filtersAreStale).toBe(false);
        expect(result.isValid).toBe(true);
    });

    it("reports no change in it when the dashboard locks it", () => {
        const result = validationOf(alertThatNamedIt(storedCommonPeriod), {
            availableFilters: [commonPeriod],
            lockedFilters: [commonPeriod],
            widget,
        });

        expect(result.lockedFilterIsMissingInSavedFilters).toBe(false);
        expect(result.lockedFilterHasDifferentValueInSavedFilter).toBe(false);
    });

    it("reports a change in it when the dashboard hides another period", () => {
        const otherPeriod = newDashboardParameterizedDateFilter(thisYear);

        const result = validationOf(alertThatNamedIt(storedCommonPeriod), {
            availableFilters: [otherPeriod],
            hiddenFilters: [otherPeriod],
            widget,
        });

        expect(result.hiddenFilterHasDifferentValueInSavedFilter).toBe(true);
        expect(result.isValid).toBe(false);
    });

    it("leaves an alert saved before it named the common date filter valid", () => {
        const alertSavedBefore: IAutomationMetadataObject = {
            ...alertWith([newParameterizedDateFilter(closed, period)]),
            metadata: { widget: "widget-1", visibleFilters: [] },
        };

        const result = validationOf(alertSavedBefore, {
            availableFilters: [commonPeriod],
            hiddenFilters: [commonPeriod],
            widget,
        });

        expect(result.filtersAreStale).toBe(false);
        expect(result.isValid).toBe(true);
    });
});
