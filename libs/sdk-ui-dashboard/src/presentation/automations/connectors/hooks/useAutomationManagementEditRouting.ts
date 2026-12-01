// (C) 2026 GoodData Corporation

import { useCallback } from "react";

import { type IAutomationMetadataObject } from "@gooddata/sdk-model";
import { buildAutomationUrl, navigate, useWorkspaceStrict } from "@gooddata/sdk-ui";

import { useDashboardSelector } from "../../../../model/react/DashboardStoreProvider.js";
import { selectExternalRecipient, selectIsEmbedded } from "../../../../model/store/config/configSelectors.js";
import { selectDashboardId } from "../../../../model/store/meta/metaSelectors.js";

/**
 * Mirrors QUERY_PARAM_WHITELIST of gdc-dashboards-runtime without aiBuilder and conversationId.
 * The runtime reads these from the route, so they must survive cross-dashboard navigation.
 */
const EMBED_QUERY_PARAMS = new Set([
    "initialcontent",
    "hidecontrol",
    "redirect-drill-url-to-message",
    "shownavigation",
    "sidebarcollapsed",
    "sidebarwidth",
    "exportid",
    "includeobjectswithtags",
    "excludeobjectswithtags",
    "preventdefault",
    "disableadexploremode",
    "disableadeditmode",
    "hidefilters",
    "showembedbutton",
    "crossfiltering",
    "filtersreset",
    "filterssave",
    "showassistant",
    "hideassistanttrigger",
    "apitokenauthentication",
    "externalproviderid",
]);

function getEmbedQueryString(hash: string): string {
    const queryStart = hash.indexOf("?");
    if (queryStart < 0) {
        return "";
    }
    return hash
        .slice(queryStart + 1)
        .split("&")
        .filter((part) => {
            if (!part) {
                return false;
            }
            const rawKey = part.split("=")[0];
            let key = rawKey;
            try {
                key = decodeURIComponent(rawKey);
            } catch {
                // keep the raw key
            }
            return EMBED_QUERY_PARAMS.has(key.toLowerCase());
        })
        .join("&");
}

/**
 * Handles cross-dashboard edit routing for automation management dialogs.
 *
 * When the automation belongs to a different dashboard, navigates there directly.
 * In embedded mode, embed params of the current route (e.g. hideControl) are carried over to the target URL.
 * Otherwise falls back to `onLocalEdit`.
 *
 * @internal
 */
export function useAutomationManagementEditRouting(
    onLocalEdit: (automation: IAutomationMetadataObject) => void,
): (automation: IAutomationMetadataObject) => void {
    const workspace = useWorkspaceStrict();
    const dashboardId = useDashboardSelector(selectDashboardId);
    const isEmbedded = useDashboardSelector(selectIsEmbedded);
    const externalRecipientOverride = useDashboardSelector(selectExternalRecipient);

    return useCallback(
        (automation: IAutomationMetadataObject) => {
            const targetDashboardId = automation.dashboard?.id;

            if (targetDashboardId && targetDashboardId !== dashboardId) {
                const url = buildAutomationUrl({
                    workspaceId: workspace,
                    dashboardId: targetDashboardId,
                    automationId: automation.id,
                    isEmbedded,
                    queryParams: externalRecipientOverride
                        ? { recipient: externalRecipientOverride }
                        : undefined,
                });
                const embedQuery = isEmbedded ? getEmbedQueryString(window.location.hash) : "";
                navigate(url && embedQuery ? url + (url.includes("?") ? "&" : "?") + embedQuery : url);
                return;
            }
            onLocalEdit(automation);
        },
        [onLocalEdit, dashboardId, workspace, isEmbedded, externalRecipientOverride],
    );
}
