// (C) 2025-2026 GoodData Corporation

import { type NotificationChannelDashboardLinkVisibility } from "@gooddata/sdk-model";

import { resolveDashboardUrlTemplate } from "./dashboardUrlTemplate.js";

/**
 * @internal
 */
export type IDashboardUrlBuilder = (params: {
    workspaceId?: string;
    dashboardId?: string;
    tabId?: string;
    automationId?: string;
    isEmbedded?: boolean;
    queryParams?: IDashboardUrlQueryParams;
    notificationChannel?: IDashboardUrlNotificationChannel;
}) => string | undefined;

/**
 * Dashboard link settings of the notification channel that an automation sends through.
 *
 * @internal
 */
export interface IDashboardUrlNotificationChannel {
    customDashboardUrl?: string;
    dashboardLinkVisibility?: NotificationChannelDashboardLinkVisibility;
}

/**
 * @internal
 */
export type IWidgetUrlBuilder = (params: {
    workspaceId?: string;
    dashboardId?: string;
    widgetId?: string;
    tabId?: string;
    automationId?: string;
    isEmbedded?: boolean;
    queryParams?: IWidgetUrlQueryParams;
    notificationChannel?: IDashboardUrlNotificationChannel;
}) => string | undefined;

/**
 * @internal
 */
export type IAutomationUrlBuilder = (params: {
    workspaceId?: string;
    dashboardId?: string;
    automationId?: string;
    isEmbedded?: boolean;
    queryParams?: IAutomationUrlQueryParams;
}) => string | undefined;

/**
 * Typed dashboard URL query params that should be propagated.
 *
 * @remarks
 * Keep this list minimal and extend only when new params are intentionally supported.
 *
 * @internal
 */
export interface IDashboardUrlQueryParams {
    recipient?: string;
    automationId?: string;
    openAutomationOnLoad?: string;
    widgetId?: string;
}

/**
 * Query params that can be propagated when building widget URLs.
 *
 * @remarks
 * `widgetId` is controlled by the builder (it is a core input).
 *
 * @internal
 */
export type IWidgetUrlQueryParams = Omit<IDashboardUrlQueryParams, "widgetId">;

/**
 * Query params that can be propagated when building automation URLs.
 *
 * @remarks
 * `automationId` is controlled by the builder (it is a core input).
 * `openAutomationOnLoad` is also controlled by the builder at runtime (forced to "true"), but it is allowed
 * in this type so it can be part of a single propagated params object.
 *
 * @internal
 */
export type IAutomationUrlQueryParams = Omit<IDashboardUrlQueryParams, "automationId">;

const appendQueryParams = (url: string, queryParams: IDashboardUrlQueryParams | undefined): string => {
    if (!queryParams) {
        return url;
    }

    const entries = Object.entries(queryParams).filter(([, v]) => v !== undefined) as Array<[string, string]>;
    if (entries.length === 0) {
        return url;
    }

    const searchParams = new URLSearchParams(entries);
    const serialized = searchParams.toString();
    return serialized.length > 0 ? `${url}?${serialized}` : url;
};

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

const appendEmbedQueryParams = (url: string, isEmbedded: boolean | undefined): string => {
    if (!isEmbedded || typeof window === "undefined") {
        return url;
    }
    const embedQuery = getEmbedQueryString(window.location.hash);
    if (!embedQuery) {
        return url;
    }
    return `${url}${url.includes("?") ? "&" : "?"}${embedQuery}`;
};

/**
 * Whether the automation's notification channel leaves this reader without a dashboard link, the same
 * rule its emails follow.
 *
 * @remarks
 * A list opened with `?recipient=<email>` shows the automations of that one external person, so its links
 * are read by an external recipient whether or not the dashboard is embedded. `internalOnly` hides the
 * link from them, `hidden` from everyone.
 */
function hidesDashboardLink(
    visibility: NotificationChannelDashboardLinkVisibility | undefined,
    isEmbedded: boolean | undefined,
    queryParams: IDashboardUrlQueryParams | undefined,
): boolean {
    const readsAsExternalRecipient = !!queryParams?.recipient;

    if (visibility === "hidden") {
        return !!isEmbedded || readsAsExternalRecipient;
    }
    return visibility === "internalOnly" && readsAsExternalRecipient;
}

/**
 * @remarks
 * In embedded mode, the allowlisted embed params of the current route (e.g. hideControl) are carried over.
 * In embedded mode, the notification channel's custom dashboard URL wins, the same link as in its emails,
 * and a channel with a hidden dashboard link gets no link. `automationId` fills that template's
 * \{automationId\} placeholder and changes nothing about the platform URL.
 *
 * A `recipient` query param means the list belongs to that external recipient, so a channel whose
 * dashboard link is `internalOnly` or `hidden` gives no link at all, embedded or not.
 *
 * @internal
 */
export const buildDashboardUrl: IDashboardUrlBuilder = ({
    workspaceId,
    dashboardId,
    tabId,
    automationId,
    isEmbedded,
    queryParams,
    notificationChannel,
}) => {
    if (!workspaceId || !dashboardId) {
        return undefined;
    }

    if (hidesDashboardLink(notificationChannel?.dashboardLinkVisibility, isEmbedded, queryParams)) {
        return undefined;
    }
    if (isEmbedded && notificationChannel?.customDashboardUrl) {
        return resolveDashboardUrlTemplate(
            notificationChannel.customDashboardUrl,
            workspaceId,
            dashboardId,
            automationId,
        );
    }

    const route = tabId ? `/dashboard/${dashboardId}/tab/${tabId}` : `/dashboard/${dashboardId}`;

    const basePath = isEmbedded
        ? `/embedded/workspace/${workspaceId}/dashboards/#`
        : `/workspace/${workspaceId}/dashboards/#`;
    return appendEmbedQueryParams(appendQueryParams(`${basePath}${route}`, queryParams), isEmbedded);
};

/**
 * @internal
 */
export const buildWidgetUrl: IWidgetUrlBuilder = ({
    workspaceId,
    dashboardId,
    widgetId,
    tabId,
    automationId,
    isEmbedded,
    queryParams,
    notificationChannel,
}) => {
    if (!widgetId) {
        return undefined;
    }

    return buildDashboardUrl({
        workspaceId,
        dashboardId,
        tabId,
        automationId,
        isEmbedded,
        notificationChannel,
        queryParams: {
            ...queryParams,
            widgetId,
        },
    });
};

/**
 * @internal
 */
export const buildAutomationUrl: IAutomationUrlBuilder = ({
    workspaceId,
    dashboardId,
    automationId,
    isEmbedded,
    queryParams,
}) => {
    if (!automationId) {
        return undefined;
    }

    // Allow callers to override openAutomationOnLoad if needed, but keep automationId controlled by this builder.
    const openAutomationOnLoad = queryParams?.openAutomationOnLoad ?? "true";
    const { openAutomationOnLoad: _ignored, ...restQueryParams } = queryParams ?? {};

    return buildDashboardUrl({
        workspaceId,
        dashboardId,
        isEmbedded,
        queryParams: {
            automationId,
            openAutomationOnLoad,
            ...restQueryParams,
        },
    });
};
