// (C) 2026 GoodData Corporation

import {
    type IAutomationMetadataObject,
    type ObjRef,
    isDashboardParameterizedDateFilter,
    isParameterizedDateFilter,
} from "@gooddata/sdk-model";

import { automationExportFilters } from "./absoluteGranularityDateFilters.js";

export const PARAMETERIZED_DATE_FILTER_NOT_SUPPORTED =
    "Dashboards do not support parameterized date filters yet.";

/**
 * Refs of the date range parameters the automation's saved filters take their period from. Covers
 * every filter an automation stores: the export payloads' filter context items (flat and per tab)
 * and the AFM filters of an alert execution or a visualization export.
 */
export function automationPeriodParameterRefs(automation: IAutomationMetadataObject | undefined): ObjRef[] {
    const savedFilters = [
        ...(automation?.alert?.execution.filters ?? []),
        ...automationExportFilters(automation),
    ];
    return savedFilters.flatMap((filter) => {
        if (isDashboardParameterizedDateFilter(filter)) {
            return [filter.dashboardParameterizedDateFilter.parameter];
        }
        if (isParameterizedDateFilter(filter)) {
            return [filter.parameterizedDateFilter.parameter];
        }
        return [];
    });
}
