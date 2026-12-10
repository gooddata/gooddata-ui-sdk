// (C) 2025-2026 GoodData Corporation

import { type KeyboardEvent, type MouseEvent, type ReactNode, useMemo } from "react";

import { useSelector } from "react-redux";

import { type GenAIObjectType } from "@gooddata/sdk-model";
import { useWorkspaceStrict } from "@gooddata/sdk-ui";

import { type IChatConversationLocal } from "../../../model.js";
import { settingsSelector } from "../../../store/chatWindow/chatWindowSelectors.js";
import { conversationSelector } from "../../../store/messages/messagesSelectors.js";
import { getPublisherDocumentHref } from "../../../utils.js";
import { type ExternalLinkHandlerEvent, type LinkHandlerEvent, useConfig } from "../../ConfigContext.js";

export type CustomHyperlinkOwnProps = {
    href: string;
    text: ReactNode;
};

type CustomHyperlinkProps = CustomHyperlinkOwnProps & {
    conversation?: IChatConversationLocal;
    reportsAppEnabled?: boolean;
};

/**
 * Similar to SDK Hyperlink, but can handle customer schemas
 * used for links management
 */
export function CustomHyperlinkComponent({
    href,
    text,
    conversation,
    reportsAppEnabled,
}: CustomHyperlinkProps) {
    const {
        linkHandler,
        allowNativeLinks,
        isLinkEnabled,
        canManage,
        canAnalyze,
        canCreateDocument,
        allowedExternalLinkPrefixes,
        onExternalLinkHandler,
    } = useConfig();
    const canManageMetrics = canManage || canAnalyze;
    const canManageVisualisations = canManage || canAnalyze;

    const parsedRef = useMemo(() => {
        if (!href) {
            return null;
        }

        const url = parseGooddataUrl(href);

        if (!url) {
            return null;
        }

        const workspaceId = url.searchParams.get("ws");
        const id = url.searchParams.get("id");
        const type = url.hostname;

        if (!workspaceId || !id) {
            return null;
        }

        const itemUrl = getItemUrl(workspaceId, id, type);

        if (!itemUrl) {
            return null;
        }

        return {
            type,
            workspaceId,
            id,
            itemUrl,
        };
    }, [href]);

    if (!parsedRef) {
        const matchedPrefix = allowedExternalLinkPrefixes?.find(
            (prefix) => prefix.length > 0 && href.startsWith(prefix),
        );

        if (!matchedPrefix || !onExternalLinkHandler || !isHttpUrl(href)) {
            return text;
        }

        return (
            <ExternalHyperlink
                href={href}
                text={text}
                matchedPrefix={matchedPrefix}
                onExternalLinkHandler={onExternalLinkHandler}
            />
        );
    }

    const handleLinkClick = (e: MouseEvent | KeyboardEvent, newTab: boolean = false) => {
        if (!linkHandler) {
            return;
        }

        return linkHandler({
            type: parsedRef.type as LinkHandlerEvent["type"],
            id: parsedRef.id,
            workspaceId: parsedRef.workspaceId,
            itemUrl: parsedRef.itemUrl,
            newTab: e.metaKey || e.ctrlKey || newTab,
            preventDefault: e.preventDefault.bind(e),
            action: "open",
            conversationId: conversation?.localId,
        });
    };

    // If the link is for a metric and the user cannot manage metrics,
    // we do not render the link
    if (parsedRef.type === "metric" && !canManageMetrics) {
        return text;
    }
    // If the link is for a visualization and the user cannot manage visualizations,
    // we do not render the link
    if (parsedRef.type === "visualization" && !canManageVisualisations) {
        return text;
    }
    if ((parsedRef.type === "report" || parsedRef.type === "document") && !reportsAppEnabled) {
        return text;
    }
    if (parsedRef.type === "report" && !canCreateDocument) {
        return text;
    }

    const policyType = parsedRef.type === "report" ? "document" : (parsedRef.type as GenAIObjectType);
    if (isLinkEnabled?.(policyType) === false) {
        return text;
    }

    if (allowNativeLinks) {
        return (
            <a
                className="gd-hyperlink"
                href={parsedRef.itemUrl}
                onClick={handleLinkClick}
                onAuxClick={(event) => {
                    if (event.button === 1) {
                        handleLinkClick(event, true);
                    }
                }}
            >
                <span className="gd-hyperlink-text">{text}</span>
            </a>
        );
    }

    return (
        <span
            className="gd-hyperlink"
            role="button"
            tabIndex={0}
            onClick={handleLinkClick}
            onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    handleLinkClick(e);
                }
            }}
        >
            <span className="gd-hyperlink-text">{text}</span>
        </span>
    );
}

function ExternalHyperlink({
    href,
    text,
    matchedPrefix,
    onExternalLinkHandler,
}: {
    href: string;
    text: ReactNode;
    matchedPrefix: string;
    onExternalLinkHandler: (event: ExternalLinkHandlerEvent) => void;
}) {
    const workspaceId = useWorkspaceStrict();

    const handleLinkClick = (e: MouseEvent | KeyboardEvent, newTab: boolean = false) => {
        onExternalLinkHandler({
            url: href,
            matchedPrefix,
            workspaceId,
            newTab: e.metaKey || e.ctrlKey || newTab,
            preventDefault: e.preventDefault.bind(e),
        });
    };

    return (
        <a
            className="gd-hyperlink"
            href={href}
            onClick={handleLinkClick}
            onAuxClick={(event) => {
                if (event.button === 1) {
                    handleLinkClick(event, true);
                }
            }}
        >
            <span className="gd-hyperlink-text">{text}</span>
        </a>
    );
}

// Decoding before parsing would turn an encoded "&" in an id into a parameter separator,
// so only an href encoded as a whole falls back to decoding.
const parseGooddataUrl = (href: string): URL | null => {
    return toGooddataUrl(() => href) ?? toGooddataUrl(() => decodeURIComponent(href));
};

const toGooddataUrl = (getHref: () => string): URL | null => {
    try {
        const url = new URL(getHref());
        return url.protocol === "gooddata:" ? url : null;
    } catch {
        return null;
    }
};

const getItemUrl = (workspaceId: string, id: string, objectType: string) => {
    switch (objectType) {
        case "visualization":
            return `/workspace/${workspaceId}/analyze/#/${id}/edit`;
        case "dashboard":
            return `/workspace/${workspaceId}/dashboards/#/dashboard/${id}`;
        case "metric":
            return `/workspace/${workspaceId}/metrics/metric/${id}`;
        case "report":
            return getPublisherDocumentHref(workspaceId, id, "aac-v1");
        case "document":
            return getPublisherDocumentHref(workspaceId, id, "aac-v2");
        default:
            return null;
    }
};

export function CustomHyperlink({ href, text }: CustomHyperlinkOwnProps) {
    const conversation = useSelector(conversationSelector);
    const settings = useSelector(settingsSelector);

    return (
        <CustomHyperlinkComponent
            href={href}
            text={text}
            conversation={conversation}
            reportsAppEnabled={!!settings?.enableBusinessBriefingReportsApp}
        />
    );
}

function isHttpUrl(href: string) {
    try {
        const protocol = new URL(href).protocol;
        return protocol === "http:" || protocol === "https:";
    } catch {
        return false;
    }
}
