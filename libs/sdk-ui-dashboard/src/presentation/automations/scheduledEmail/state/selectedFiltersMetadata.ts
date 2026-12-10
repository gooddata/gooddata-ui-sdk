// (C) 2026 GoodData Corporation

import {
    type FilterContextItem,
    type IAutomationMetadataObjectDefinition,
    isExportDefinitionDashboardRequestPayload,
} from "@gooddata/sdk-model";

/**
 * The filters selected in the dialog, as a dashboard export stores them: per tab on a dashboard with
 * tabs, otherwise flat. Both are undefined when the schedule does not store filters.
 */
export interface ISelectedFiltersToStore {
    filters?: FilterContextItem[];
    filtersByTab?: Record<string, FilterContextItem[]>;
}

/**
 * Keeps the selected filters of a schedule without a dashboard export in its metadata, because its widget
 * exports store them only without the filters their widgets ignore. A schedule with a dashboard export
 * keeps them there instead, so its metadata keeps none.
 */
export function withSelectedFiltersMetadata<T extends IAutomationMetadataObjectDefinition>(
    automation: T,
    { filters, filtersByTab }: ISelectedFiltersToStore,
): T {
    const hasDashboardExport = !!automation.exportDefinitions?.some(({ requestPayload }) =>
        isExportDefinitionDashboardRequestPayload(requestPayload),
    );
    const {
        selectedFilters: _selectedFilters,
        selectedFiltersByTab: _selectedFiltersByTab,
        ...metadata
    } = automation.metadata ?? {};
    const selected = hasDashboardExport
        ? {}
        : filtersByTab
          ? { selectedFiltersByTab: filtersByTab }
          : filters
            ? { selectedFilters: filters }
            : {};
    if (!automation.metadata && Object.keys(selected).length === 0) {
        return automation;
    }
    return { ...automation, metadata: { ...metadata, ...selected } };
}
