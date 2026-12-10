// (C) 2026 GoodData Corporation

import { type AutomationMetadata, type ITigerFilterContextItem } from "@gooddata/api-client-tiger";
import { type FilterContextItem, type IAutomationMetadataObject } from "@gooddata/sdk-model";

import { convertSdkFiltersToTiger, convertTigerToSdkFilters } from "./storedFilterConverter.js";

type SdkAutomationMetadata = NonNullable<IAutomationMetadataObject["metadata"]>;

function mapTabs<From, To>(byTab: Record<string, From[]>, convert: (filters: From[]) => To[] | undefined) {
    return Object.fromEntries(
        Object.entries(byTab).map(([tabId, filters]) => [tabId, convert(filters) ?? []]),
    );
}

/**
 * Converts the automation metadata to the backend format. The selected filters are stored as the filters
 * of a dashboard export are; the other keys are sent as they are.
 */
export function convertAutomationMetadataToTiger(metadata: SdkAutomationMetadata): AutomationMetadata {
    const { selectedFilters, selectedFiltersByTab, ...rest } = metadata;
    return {
        ...rest,
        ...(selectedFilters ? { selectedFilters: convertSdkFiltersToTiger(selectedFilters) } : {}),
        ...(selectedFiltersByTab
            ? {
                  selectedFiltersByTab: mapTabs(selectedFiltersByTab, (filters: FilterContextItem[]) =>
                      convertSdkFiltersToTiger(filters),
                  ),
              }
            : {}),
    };
}

/**
 * Converts the automation metadata from the backend format, the reverse of
 * {@link convertAutomationMetadataToTiger}.
 */
export function convertAutomationMetadataFromTiger(metadata: AutomationMetadata): SdkAutomationMetadata {
    const { selectedFilters, selectedFiltersByTab, ...rest } = metadata;
    const tigerFilters: ITigerFilterContextItem[] | undefined = selectedFilters;
    const tigerFiltersByTab: Record<string, ITigerFilterContextItem[]> | undefined = selectedFiltersByTab;
    return {
        ...rest,
        ...(tigerFilters ? { selectedFilters: convertTigerToSdkFilters(tigerFilters) } : {}),
        ...(tigerFiltersByTab
            ? {
                  selectedFiltersByTab: mapTabs(tigerFiltersByTab, (filters: ITigerFilterContextItem[]) =>
                      convertTigerToSdkFilters(filters),
                  ),
              }
            : {}),
    };
}
