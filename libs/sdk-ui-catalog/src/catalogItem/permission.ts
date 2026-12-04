// (C) 2025-2026 GoodData Corporation

import {
    type ISettings,
    type IUser,
    type IWorkspacePermissions,
    canEditMetric,
    canEditVisualization,
    canShareMetric,
    canShareVisualization,
} from "@gooddata/sdk-model";

import { COMPUTED_ATTRIBUTE_FEATURE_FLAG } from "../computedAttribute/gate.js";
import { CATALOG_DOCUMENT_FLAGS } from "../document/flags.js";

import {
    isCatalogItemAttribute,
    isCatalogItemComputedAttribute,
    isCatalogItemDashboard,
    isCatalogItemDocument,
    isCatalogItemFact,
    isCatalogItemInsight,
    isCatalogItemMeasure,
} from "./guards.js";
import type { ICatalogItem } from "./types.js";

export function canEditCatalogItem(
    workspacePermissions?: IWorkspacePermissions,
    item?: ICatalogItem | null,
    settings?: ISettings,
    user?: IUser,
) {
    // If the workspace permissions or the item is not provided, the user cannot update it.
    if (!workspacePermissions || !item) {
        return false;
    }

    // If the item is locked, the user cannot update it at all.
    if (item.isLocked) {
        return false;
    }

    // A document is edited only while the catalog lists documents, by a manager or its creator, as in
    // Reports.
    if (isCatalogItemDocument(item)) {
        if (CATALOG_DOCUMENT_FLAGS.some((flag) => !settings?.[flag])) {
            return false;
        }
        return (
            workspacePermissions.canManageProject ||
            (Boolean(user?.login) && item.creatorLogin === user?.login)
        );
    }

    // If the user has WS.Manage project permission, they can update the item no matter what
    // type of item it is.
    if (workspacePermissions.canManageProject) {
        return true;
    }

    // If the item is not editable, the user cannot update it.
    if (!item.isEditable) {
        return false;
    }

    // A metric is edited through its own EDIT permission.
    if (isCatalogItemMeasure(item)) {
        return canEditMetric(
            item.permissions,
            workspacePermissions,
            Boolean(settings?.enableMetricPermissions),
        );
    }

    // A computed attribute is edited through its own EDIT permission, which the backend grants to its
    // creator and to whom it is shared with for editing. Creating computed attributes alone grants
    // no edit of existing ones.
    if (isCatalogItemComputedAttribute(item)) {
        return item.permissions?.includes("EDIT") ?? false;
    }

    // A visualization is edited through its own EDIT permission.
    if (isCatalogItemInsight(item)) {
        return canEditVisualization(
            item.permissions,
            workspacePermissions,
            Boolean(settings?.enableVisualizationPermissions),
        );
    }

    // The ANALYZE role updates dashboards it has access to; creating visualizations plays no part here.
    return isCatalogItemDashboard(item) && workspacePermissions.canAnalyzeWorkspace;
}

/**
 * Whether the user may share the item. Metrics and visualizations are gated by their own permissions
 * flag and then by their own SHARE, deliberately not derived from EDIT. Attributes and facts have no object-level
 * permissions, so their column-level-permissions flag decides and the backend refuses the access
 * list to anyone who may not manage them. The two flags are independent. A computed
 * attribute follows the attribute rule and additionally needs the computed-attributes
 * flag, which gates the whole entity in the catalog.
 */
export function canShareCatalogItem(
    workspacePermissions?: IWorkspacePermissions,
    item?: ICatalogItem | null,
    settings?: ISettings,
) {
    if (!workspacePermissions || !item) {
        return false;
    }

    if (isCatalogItemMeasure(item)) {
        return canShareMetric(
            item.permissions,
            workspacePermissions,
            Boolean(settings?.enableMetricPermissions),
        );
    }

    if (isCatalogItemInsight(item)) {
        return canShareVisualization(
            item.permissions,
            workspacePermissions,
            Boolean(settings?.enableVisualizationPermissions),
        );
    }

    if (isCatalogItemAttribute(item) || isCatalogItemFact(item)) {
        return Boolean(settings?.enableColumnLevelPermissions);
    }

    if (isCatalogItemComputedAttribute(item)) {
        return (
            Boolean(settings?.enableColumnLevelPermissions) &&
            Boolean(settings?.[COMPUTED_ATTRIBUTE_FEATURE_FLAG])
        );
    }

    return false;
}
