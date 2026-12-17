// (C) 2024-2026 GoodData Corporation

import { type PropsWithChildren, createContext, useContext, useMemo } from "react";

import { type CatalogItem, type GenAIObjectType, type IDashboard, type IInsight } from "@gooddata/sdk-model";

export type ConfigContext = {
    allowNativeLinks?: boolean;
    isLinkEnabled?: (type: GenAIObjectType) => boolean;
    canManage?: boolean;
    canAnalyze?: boolean;
    canFullControl?: boolean;
    canCreateDocument?: boolean;
    linkHandler?: (linkClickEvent: LinkHandlerEvent) => string | undefined;
    allowedExternalLinkPrefixes?: string[];
    onExternalLinkHandler?: (event: ExternalLinkHandlerEvent) => void;
    catalogItems?: CatalogItem[];
    inputPlaceholder?: string;
    inputVariant?: GenAIAssistantInputVariant;
    /**
     * A stored conversation is only read: nothing that would continue or change it, or save from it,
     * is offered, and such controls are hidden. Open on a dashboard or document card is the exception:
     * as the card's main action it stays visible but disabled, with a tooltip saying why.
     */
    readOnly?: boolean;
};

/**
 * Event passed to a link handler when the Gen AI assistant requests to open or copy a link.
 *
 * @public
 */
export type LinkHandlerEvent = {
    /**
     * Type of the linked object, or `setting` for a settings action.
     */
    type: "setting" | "report" | GenAIObjectType;
    /**
     * Identifier of the linked object or draft, or the action identifier for a settings link.
     */
    id: string;
    /**
     * Identifier of the workspace associated with the link.
     */
    workspaceId: string;
    /**
     * Whether the interaction requests opening the link in a new tab.
     */
    newTab: boolean;
    /**
     * Default URL of the linked item. May be relative to the application or absolute.
     */
    itemUrl: string;
    /**
     * Prevents the default browser action of the originating interaction, such as native link navigation.
     */
    preventDefault: () => void;
    /**
     * Local conversation ID, which remains stable when a new conversation receives its backend thread ID.
     */
    conversationId?: string;
    /**
     * Persistent backend conversation ID associated with the link, when available.
     */
    threadId?: string;
    /**
     * Settings section to open. Provided for links to AI settings.
     *  - ai - Requested open ai section in settings
     */
    section?: "ai";

    /**
     * Requested link action.
     *  - copy - Requested copy to clipboard action
     *  - open - Requested open link action
     */
    action: "copy" | "open";

    //DASHBOARD RELATED

    /**
     * Dashboard definition matching `id` and `dashboardStatus`, when included in a dashboard link event.
     */
    dashboard?: IDashboard;
    /**
     * Insights referenced by `dashboard`, using draft or persisted identifiers to match its status.
     */
    insights?: IInsight[];
    /**
     * Dashboard link's open mode (`saved` or `draft`). Conversation links always use `draft`,
     * including for already-saved dashboards.
     */
    dashboardStatus?: "saved" | "draft";

    //VISUALISATION RELATED

    /**
     * Insight definition matching `id` and `visualizationStatus`, when included in a visualization link event.
     */
    visualization?: IInsight;
    /**
     * Whether the visualization exists in metadata (`saved`) or is a generated draft that must be saved (`draft`).
     * @remarks When copilot editing already saved visualization, its still get status draft.
     */
    visualizationStatus?: "saved" | "draft";
};

/**
 * Event passed to the external link handler when a user opens an allowed link in an assistant answer.
 *
 * @public
 */
export type ExternalLinkHandlerEvent = {
    /** The complete URL of the external link. */
    url: string;
    /** The first configured URL prefix that matched the link. */
    matchedPrefix: string;
    /** Identifier of the workspace in which the assistant is running. */
    workspaceId: string;
    /** Whether the user requested opening the link in a new tab (Meta-click). */
    newTab: boolean;
    /** Prevents the default browser action for the link. */
    preventDefault: () => void;
};

/**
 * Request to open a dashboard proposal, including its complete rendering definitions.
 *
 * @remarks
 * Use {@link isDashboardProposalOpenEvent} to distinguish proposals from generic dashboard links.
 * Conversation proposal cards request `draft` mode even after the dashboard has been saved.
 *
 * @public
 */
export type DashboardProposalOpenEvent = LinkHandlerEvent & {
    /** Type of the proposed object. */
    type: "dashboard";
    /** Requested action. */
    action: "open";
    /** Dashboard definition to render by value. */
    dashboard: IDashboard;
    /** Complete insight definitions referenced by the dashboard. */
    insights: IInsight[];
    /** Requested opening mode, not a check of whether the dashboard exists in metadata. */
    dashboardStatus: "draft" | "saved";
};

/**
 * Tests whether a link event opens a dashboard proposal with its rendering definitions.
 *
 * @param event - Link event received by the assistant's link handler.
 * @public
 */
export function isDashboardProposalOpenEvent(event: LinkHandlerEvent): event is DashboardProposalOpenEvent {
    return (
        event.type === "dashboard" &&
        event.action === "open" &&
        event.dashboard !== undefined &&
        Array.isArray(event.insights) &&
        (event.dashboardStatus === "draft" || event.dashboardStatus === "saved")
    );
}

/**
 * Mode of the Gen AI assistant.
 * @public
 */
export type GenAIAssistantMode = "docked" | "fullscreen";

/**
 * Display mode of the Gen AI assistant.
 * @public
 */
export type GenAIAssistantDisplayMode = "inline" | "modal";

/**
 * Appearance of the Gen AI assistant input.
 * @public
 */
export type GenAIAssistantInputVariant = "default" | "prominent";

const configContext = createContext<ConfigContext>({});

export function ConfigProvider({
    children,
    allowNativeLinks,
    isLinkEnabled,
    linkHandler,
    catalogItems,
    canManage,
    canAnalyze,
    canFullControl,
    canCreateDocument,
    allowedExternalLinkPrefixes,
    onExternalLinkHandler,
    inputPlaceholder,
    inputVariant,
    readOnly,
}: PropsWithChildren<ConfigContext>) {
    const parentConfig = useConfig();

    const value = useMemo(
        () => ({
            allowNativeLinks: allowNativeLinks ?? parentConfig.allowNativeLinks,
            isLinkEnabled: isLinkEnabled ?? parentConfig.isLinkEnabled,
            linkHandler: linkHandler
                ? (event: LinkHandlerEvent) => {
                      const resultParent = parentConfig.linkHandler?.(event);
                      const resultCurrent = linkHandler?.(event);
                      return resultCurrent ?? resultParent;
                  }
                : parentConfig.linkHandler,
            catalogItems: catalogItems ?? parentConfig.catalogItems,
            canManage: canManage ?? parentConfig.canManage,
            canAnalyze: canAnalyze ?? parentConfig.canAnalyze,
            canFullControl: canFullControl ?? parentConfig.canFullControl,
            canCreateDocument: canCreateDocument ?? parentConfig.canCreateDocument,
            allowedExternalLinkPrefixes:
                allowedExternalLinkPrefixes ?? parentConfig.allowedExternalLinkPrefixes,
            onExternalLinkHandler: onExternalLinkHandler ?? parentConfig.onExternalLinkHandler,
            inputPlaceholder: inputPlaceholder ?? parentConfig.inputPlaceholder,
            inputVariant: inputVariant ?? parentConfig.inputVariant,
            readOnly: readOnly ?? parentConfig.readOnly,
        }),
        [
            allowNativeLinks,
            isLinkEnabled,
            parentConfig,
            linkHandler,
            catalogItems,
            canManage,
            canAnalyze,
            canFullControl,
            canCreateDocument,
            allowedExternalLinkPrefixes,
            onExternalLinkHandler,
            inputPlaceholder,
            inputVariant,
            readOnly,
        ],
    );

    return <configContext.Provider value={value}>{children}</configContext.Provider>;
}

export const useConfig = (): ConfigContext => {
    return useContext(configContext);
};
