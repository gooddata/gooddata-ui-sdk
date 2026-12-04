// (C) 2026 GoodData Corporation

import {
    type FilterContextItem,
    type IAutomationMetadataObject,
    type IDashboard,
    type IFilter,
    isExportDefinitionDashboardRequestPayload,
    isExportDefinitionVisualizationObjectRequestPayload,
} from "@gooddata/sdk-model";

export function dashboardFilterContextFilters(dashboard: IDashboard | undefined): FilterContextItem[] {
    return [dashboard?.filterContext, ...(dashboard?.tabs ?? []).map((tab) => tab.filterContext)].flatMap(
        (filterContext) => filterContext?.filters ?? [],
    );
}

export function automationExportFilters(
    automation: IAutomationMetadataObject | undefined,
): (IFilter | FilterContextItem)[] {
    return (automation?.exportDefinitions ?? []).flatMap(
        ({ requestPayload }): (IFilter | FilterContextItem)[] => {
            if (isExportDefinitionVisualizationObjectRequestPayload(requestPayload)) {
                return requestPayload.content.filters ?? [];
            }
            if (isExportDefinitionDashboardRequestPayload(requestPayload)) {
                return [
                    ...(requestPayload.content.filters ?? []),
                    ...Object.values(requestPayload.content.filtersByTab ?? {}).flat(),
                ];
            }
            return [];
        },
    );
}
