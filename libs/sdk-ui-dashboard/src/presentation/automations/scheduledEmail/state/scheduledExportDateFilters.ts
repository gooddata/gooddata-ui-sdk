// (C) 2026 GoodData Corporation

import {
    type FilterContextItem,
    type IAutomationMetadataObject,
    type IAutomationMetadataObjectDefinition,
    type IExportDefinitionMetadataObject,
    type IExportDefinitionMetadataObjectDefinition,
    type IFilter,
    isDashboardDateFilter,
    isExportDefinitionDashboardRequestPayload,
    isExportDefinitionVisualizationObjectRequestPayload,
} from "@gooddata/sdk-model";

/**
 * Stores the day as the granularity of every old absolute date filter of the schedule, in its exports and
 * its selected filters. The old absolute filter selects days, and the backend describes the filter in
 * notifications and exports by its granularity.
 */
export function withOldAbsoluteDateFiltersAsDays<
    T extends IAutomationMetadataObject | IAutomationMetadataObjectDefinition,
>(automation: T): T {
    const { exportDefinitions, metadata } = automation;
    return {
        ...automation,
        ...(exportDefinitions ? { exportDefinitions: exportDefinitions.map(withExportFiltersAsDays) } : {}),
        ...(metadata
            ? {
                  metadata: {
                      ...metadata,
                      ...(metadata.selectedFilters
                          ? { selectedFilters: withFiltersAsDays(metadata.selectedFilters) }
                          : {}),
                      ...(metadata.selectedFiltersByTab
                          ? { selectedFiltersByTab: withFiltersByTabAsDays(metadata.selectedFiltersByTab) }
                          : {}),
                  },
              }
            : {}),
    };
}

function withExportFiltersAsDays<
    E extends IExportDefinitionMetadataObject | IExportDefinitionMetadataObjectDefinition,
>(exportDefinition: E): E {
    const { requestPayload } = exportDefinition;
    if (isExportDefinitionDashboardRequestPayload(requestPayload)) {
        const { filters, filtersByTab } = requestPayload.content;
        return {
            ...exportDefinition,
            requestPayload: {
                ...requestPayload,
                content: {
                    ...requestPayload.content,
                    ...(filters ? { filters: withFiltersAsDays(filters) } : {}),
                    ...(filtersByTab ? { filtersByTab: withFiltersByTabAsDays(filtersByTab) } : {}),
                },
            },
        };
    }
    if (isExportDefinitionVisualizationObjectRequestPayload(requestPayload)) {
        const { filters } = requestPayload.content;
        if (!filters) {
            return exportDefinition;
        }
        return {
            ...exportDefinition,
            requestPayload: {
                ...requestPayload,
                content: {
                    ...requestPayload.content,
                    filters: withFiltersAsDays<IFilter | FilterContextItem>(filters) as
                        | IFilter[]
                        | FilterContextItem[],
                },
            },
        };
    }
    return exportDefinition;
}

function withFiltersByTabAsDays(
    filtersByTab: Record<string, FilterContextItem[]>,
): Record<string, FilterContextItem[]> {
    return Object.fromEntries(
        Object.entries(filtersByTab).map(([tabId, filters]) => [tabId, withFiltersAsDays(filters)]),
    );
}

function withFiltersAsDays<F extends IFilter | FilterContextItem>(filters: F[]): F[] {
    return filters.map((filter) =>
        isDashboardDateFilter(filter) && filter.dateFilter.type === "absolute"
            ? ({ ...filter, dateFilter: { ...filter.dateFilter, granularity: "GDC.time.date" } } as F)
            : filter,
    );
}
