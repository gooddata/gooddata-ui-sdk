// (C) 2026 GoodData Corporation

import {
    type GenAIObjectType,
    type ISettings,
    type PluggableApplicationRegistryItem,
} from "@gooddata/sdk-model";
import { DefaultApplicationId } from "@gooddata/sdk-pluggable-application-model";

/**
 * Whether the header search may return Reports documents. Uses the same flags as the Analytics Catalog.
 */
export function canSearchDocuments(
    settings: Pick<ISettings, "enableBusinessBriefingReportsApp" | "enablePublisherV2">,
): boolean {
    return Boolean(settings.enableBusinessBriefingReportsApp && settings.enablePublisherV2);
}

/**
 * Whether search may return parameters. A parameter result opens the Analytics Catalog, so the catalog app
 * must be available.
 */
export function canSearchParameters(
    settings: Pick<ISettings, "enableParameters">,
    resolvedApplications: readonly PluggableApplicationRegistryItem[],
): boolean {
    return (
        Boolean(settings.enableParameters) &&
        resolvedApplications.some((app) => app.id === DefaultApplicationId.WORKSPACE_CATALOG)
    );
}

export interface ISearchObjectTypesOptions {
    canManage: boolean;
    includeDocuments: boolean;
    includeParameters: boolean;
}

/**
 * The object types the header search and the chat ask semantic search for.
 */
export function getSearchObjectTypes({
    canManage,
    includeDocuments,
    includeParameters,
}: ISearchObjectTypesOptions): GenAIObjectType[] {
    const types: GenAIObjectType[] = ["dashboard", "visualization"];

    if (canManage) {
        types.push("metric");
    }

    if (includeDocuments) {
        types.push("document");
    }

    if (includeParameters) {
        types.push("parameter");
    }

    return types;
}
