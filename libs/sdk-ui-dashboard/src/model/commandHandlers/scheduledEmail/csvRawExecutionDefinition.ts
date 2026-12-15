// (C) 2025-2026 GoodData Corporation

import {
    type FilterContextItem,
    type IExecutionDefinition,
    type IExportDefinitionVisualizationObjectRequestPayload,
    type IFilter,
    type IInsight,
    type IInsightParameterValue,
    filterContextItemsToDashboardFiltersByWidget,
    isFilterContextItemOfAnyType,
    isFilterOfAnyType,
    isInsightWidget,
    isWidget,
    mergeFilters,
    newAllTimeFilter,
    objRefToString,
} from "@gooddata/sdk-model";

import { exportParametersToValues } from "../../../_staging/automation/index.js";
import { type ExtendedDashboardWidget } from "../../types/layoutTypes.js";

export function prepareCsvRawExecutionDefinition({
    executionDefinition,
    csvRawRequest,
    insight,
    insightParameterValues,
    widget,
    commonDateFilterId,
    tabId,
}: {
    executionDefinition: IExecutionDefinition;
    csvRawRequest: IExportDefinitionVisualizationObjectRequestPayload;
    insight: IInsight | undefined;
    insightParameterValues: IInsightParameterValue[];
    widget: ExtendedDashboardWidget | undefined;
    commonDateFilterId: string | undefined;
    /**
     * Local identifier of the widget's tab. When known, only the stored parameters of that tab apply.
     */
    tabId?: string;
}): IExecutionDefinition {
    const withFilters = applyExportFilters(
        executionDefinition,
        csvRawRequest,
        insight,
        widget,
        commonDateFilterId,
    );
    return applyExportParameters(withFilters, csvRawRequest, insightParameterValues, tabId);
}

function applyExportFilters(
    executionDefinition: IExecutionDefinition,
    csvRawRequest: IExportDefinitionVisualizationObjectRequestPayload,
    insight: IInsight | undefined,
    widget: ExtendedDashboardWidget | undefined,
    commonDateFilterId: string | undefined,
): IExecutionDefinition {
    const filters = csvRawRequest?.content?.filters;

    // an empty stored list is a choice of no dashboard filter, so it replaces the live filters too
    if (!filters || !insight) {
        return executionDefinition;
    }

    const executionFilters = exportRequestFiltersToExecutionFilters(filters, widget);
    const dateDataSet = isInsightWidget(widget) ? widget.dateDataSet : undefined;
    const baseFilters = insight.insight?.filters ?? [];
    const mergedFilters = mergeFilters(
        baseFilters,
        // All time is not stored; put first, it yields to a stored date filter of the same date data set
        dateDataSet ? [newAllTimeFilter(dateDataSet), ...executionFilters] : executionFilters,
        commonDateFilterId,
    );

    return {
        ...executionDefinition,
        filters: mergedFilters,
    };
}

// Dialog overrides (`parametersByTab`) on top of the caller-resolved insight base. The base comes
// from a selector, not the live execution, whose no-data fallback (`newDefForInsight`) has no params.
function applyExportParameters(
    executionDefinition: IExecutionDefinition,
    csvRawRequest: IExportDefinitionVisualizationObjectRequestPayload,
    insightParameterValues: IInsightParameterValue[],
    tabId: string | undefined,
): IExecutionDefinition {
    const parametersByTab = csvRawRequest?.content?.parametersByTab ?? {};
    const tabEntry = tabId && Object.hasOwn(parametersByTab, tabId) ? parametersByTab[tabId] : undefined;
    // a schedule that sends more than one object stores the overrides of every tab with each export
    const stored = tabId ? (tabEntry ?? []) : Object.values(parametersByTab).flat();
    const parameterValues = mergeParameterValues(insightParameterValues, exportParametersToValues(stored));

    if (parameterValues.length === 0) {
        // only an emptied entry of the widget's tab drops the live values, a missing entry keeps them
        return tabEntry ? withoutParameterValues(executionDefinition) : executionDefinition;
    }

    return {
        ...executionDefinition,
        executionConfig: {
            ...executionDefinition.executionConfig,
            parameterValues,
        },
    };
}

function withoutParameterValues(executionDefinition: IExecutionDefinition): IExecutionDefinition {
    if (!executionDefinition.executionConfig?.parameterValues) {
        return executionDefinition;
    }
    const { parameterValues: _parameterValues, ...executionConfig } = executionDefinition.executionConfig;
    return { ...executionDefinition, executionConfig };
}

// Overlay overrides onto base by ref; override wins, base order preserved (`Map.set` on an existing
// key keeps its position).
function mergeParameterValues(
    base: IInsightParameterValue[],
    overrides: IInsightParameterValue[],
): IInsightParameterValue[] {
    const byRef = new Map(base.map((parameter) => [objRefToString(parameter.ref), parameter]));
    for (const override of overrides) {
        byRef.set(objRefToString(override.ref), override);
    }
    return [...byRef.values()];
}

function exportRequestFiltersToExecutionFilters(
    filters: (FilterContextItem | IFilter)[],
    widget: ExtendedDashboardWidget | undefined,
): IFilter[] {
    const executionFilters = filters.filter(isFilterOfAnyType);
    const filterContextItems = filters.filter(isFilterContextItemOfAnyType);

    if (!filterContextItems.length) {
        return executionFilters;
    }

    const filterableWidget = isWidget(widget) ? widget : undefined;
    const dashboardFilters = filterContextItemsToDashboardFiltersByWidget(
        filterContextItems,
        filterableWidget,
    );

    return [...executionFilters, ...dashboardFilters];
}
