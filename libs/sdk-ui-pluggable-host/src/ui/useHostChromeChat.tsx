// (C) 2026 GoodData Corporation

import { type ReactNode, useCallback, useState } from "react";

import { type GenAIChatEffort, type IGenAIUserContext } from "@gooddata/sdk-model";
import {
    type IAiAssistantChatEvent,
    type IPlatformContext,
    type IPluggableAppTelemetryCallbacks,
} from "@gooddata/sdk-pluggable-application-model";
import { GenAIAssistantMode, useGenAiChatAvailability } from "@gooddata/sdk-ui-gen-ai";
import { type ISequencedAppEvent } from "@gooddata/sdk-ui-gen-ai/internal";

import { getBackend } from "../platformContext/backend.js";

import { GenAIChat, type GenAIChatEvent } from "./GenAIChat.js";
import { type IHostChromeWorkspaceFeatures } from "./useHostChromeWorkspaceFeatures.js";

export interface IHostChromeChat {
    /** The `<GenAIChat>` element to mount, or `null` when chat is gated off. */
    element: ReactNode;
    /** Whether the chat dialog is currently open. */
    isOpen: boolean;
    /**
     * The mode of the chat dialog.
     */
    mode: GenAIAssistantMode;
    /**
     * Determines whether the dialog is positioned on the left or right side.
     */
    dialogPosition: "left" | "right";
    /**
     * Whether the chat entry point should be visible in the header. Reflects both the
     * feature-flag/permission gate and the runtime LLM availability probe.
     */
    showChatItem: boolean;
    /** Open the chat dialog. */
    open: () => void;
    /** Close the chat dialog. */
    close: () => void;
    /** Toggle the chat dialog open/closed — used by the header chat button. */
    toggle: () => void;
    /**
     * Open the chat dialog with a pre-seeded user question and optional user-location context
     * (e.g. the active dashboard a hosted application forwards alongside the question).
     */
    askAiAssistant: (
        question: string,
        agentId?: string,
        userContext?: IGenAIUserContext,
        appendToChat?: boolean,
        replaceUserContext?: boolean,
        effort?: GenAIChatEffort,
    ) => void;
    /**
     * Open the chat dialog with optional user-location context (e.g. the active dashboard),
     * or select an existing conversation by ID.
     */
    openAiAssistant: (
        userContext?: IGenAIUserContext,
        replaceUserContext?: boolean,
        agentId?: string,
        conversationId?: string,
    ) => void;
    /**
     * Set the assistant's object-search tag scope, reflecting the active hosted application's
     * current view (e.g. AD's include/exclude tag route filters). Pass empty/undefined to clear.
     */
    setTags: (includeTags?: string[], excludeTags?: string[]) => void;
    /**
     * Set the ambient user context reported by the active hosted application (e.g. the open
     * dashboard and its live filter state). Persists across messages; pass undefined to clear.
     */
    setAmbientUserContext: (userContext?: IGenAIUserContext) => void;
    /**
     * Set the ambient user context loading state reported by the active hosted application.
     */
    setAmbientUserContextLoading: (loading: boolean) => void;
}

export interface IUseHostChromeChatArgs {
    features: IHostChromeWorkspaceFeatures;
    ctx: IPlatformContext;
    telemetry: IPluggableAppTelemetryCallbacks | undefined;
    /** Where to place the chat (e.g. an embedded dashboard's left/right `showassistant` param). */
    dialogPosition?: "left" | "right";
    /** Whether the active app is embedded; switches the chat to the embedded presentation. */
    embedded?: boolean;
    /**
     * Whether the chat is disabled.
     */
    disabled?: boolean;
    /** Delegates a chat link click to the active app; returns true if the app handled it. */
    onAppLinkClick?: (link: { type?: string; id?: string; itemUrl?: string; newTab?: boolean }) => boolean;
    /** Hands every chat event to the active app. */
    onAppEventReceive?: (event: IAiAssistantChatEvent) => void;
    /** Recent events the active application sent to the chat, oldest first, e.g. a save of an object the chat drafted. */
    appEvents: ReadonlyArray<ISequencedAppEvent>;
}

/**
 * Owns the GenAI chat state and renders the `<GenAIChat>` element for the host chrome.
 *
 * Encapsulates open/close state, the seeded-question flow used by the AI-assistant entry
 * points, the runtime availability probe (`useGenAiChatAvailability`) and forwarding chat
 * events to the host telemetry callbacks.
 */
export function useHostChromeChat({
    features,
    ctx,
    telemetry,
    dialogPosition = "right",
    embedded,
    disabled,
    onAppLinkClick,
    onAppEventReceive,
    appEvents,
}: IUseHostChromeChatArgs): IHostChromeChat {
    const [isChatOpen, setIsChatOpen] = useState(false);
    const [askedQuestion, setAskedQuestion] = useState<string | null>(null);
    const [appendToChat, setAppendToChat] = useState(false);
    const [agentId, setAgentId] = useState<string | undefined>(undefined);
    const [conversationId, setConversationId] = useState<string | undefined>(undefined);
    const [replaceUserContext, setReplaceUserContext] = useState(false);
    const [effort, setEffort] = useState<GenAIChatEffort | undefined>(undefined);
    const [mode, setMode] = useState<GenAIAssistantMode>("docked");
    // A new workspace builds a new chat store that starts docked and emits no mode event,
    // so the mode known here is reset with it instead of going stale.
    const [modeWorkspaceId, setModeWorkspaceId] = useState(features.workspaceId);
    if (modeWorkspaceId !== features.workspaceId) {
        setModeWorkspaceId(features.workspaceId);
        setMode("docked");
    }
    // Bumped on every ask so the chat re-seeds (clears the thread + sends the message) even when the
    // same prompt is asked again — e.g. "Summarize" clicked twice, or repeated after a close (the
    // seeding effect is otherwise keyed on the question text, which does not change on a repeat).
    const [askSeq, setAskSeq] = useState(0);
    const [userContext, setUserContext] = useState<IGenAIUserContext | undefined>(undefined);
    const [ambientUserContext, setAmbientUserContext] = useState<IGenAIUserContext | undefined>(undefined);
    const [ambientUserContextLoading, setAmbientUserContextLoading] = useState<boolean>(false);
    const [includeTags, setIncludeTags] = useState<string[] | undefined>(undefined);
    const [excludeTags, setExcludeTags] = useState<string[] | undefined>(undefined);

    const open = useCallback(() => {
        setIsChatOpen(true);
    }, []);

    const close = useCallback(() => {
        setIsChatOpen(false);
    }, []);

    // The header chat button toggles the dialog (click to open, click again to close),
    // matching the standalone apps' behavior (LX-2544).
    const toggle = useCallback(() => {
        setIsChatOpen((isOpen) => !isOpen);
    }, []);

    const askAiAssistant = useCallback(
        (
            question: string,
            agentId?: string,
            questionUserContext?: IGenAIUserContext,
            appendToChat?: boolean,
            replaceUserContext?: boolean,
            effort?: GenAIChatEffort,
        ) => {
            setAskedQuestion(question);
            setAgentId(agentId);
            setConversationId(undefined);
            setEffort(effort);
            setUserContext(questionUserContext);
            setAskSeq((seq) => seq + 1);
            setAppendToChat(appendToChat ?? false);
            setReplaceUserContext(replaceUserContext ?? false);
            setIsChatOpen(true);
        },
        [],
    );

    const openAiAssistant = useCallback(
        (
            questionUserContext?: IGenAIUserContext,
            replaceUserContext?: boolean,
            agentId?: string,
            conversationId?: string,
        ) => {
            setAskedQuestion(null);
            setEffort(undefined);
            setAppendToChat(false);
            setAgentId(agentId);
            setConversationId(conversationId);
            setUserContext(questionUserContext);
            setReplaceUserContext(replaceUserContext ?? false);
            setAskSeq((seq) => seq + 1);
            setIsChatOpen(true);
        },
        [],
    );

    const setTags = useCallback((nextIncludeTags?: string[], nextExcludeTags?: string[]) => {
        // Normalize empty arrays to undefined so the chat treats "no scope" uniformly.
        setIncludeTags(nextIncludeTags?.length ? nextIncludeTags : undefined);
        setExcludeTags(nextExcludeTags?.length ? nextExcludeTags : undefined);
    }, []);

    const handleChatEvent = useCallback(
        (event: GenAIChatEvent) => {
            telemetry?.trackEvent(event.name, event.payload as unknown as Record<string, unknown>);
            if (event.name === "chat.mode-changed") {
                setMode(event.payload.mode);
            }
            onAppEventReceive?.(event);
        },
        [telemetry, onAppEventReceive],
    );

    const showChatItem = useGenAiChatAvailability(
        getBackend(),
        features.workspaceId,
        features.showChat,
        features.canManageProject,
    );

    const element: ReactNode =
        features.showChat && features.workspaceId ? (
            <GenAIChat
                workspaceId={features.workspaceId}
                open={isChatOpen}
                disabled={disabled}
                onOpen={open}
                onClose={close}
                askedQuestion={askedQuestion}
                appendToChat={appendToChat}
                agentId={agentId}
                conversationId={conversationId}
                effort={effort}
                replaceUserContext={replaceUserContext}
                askSeq={askSeq}
                userContext={userContext}
                ambientUserContext={ambientUserContext}
                ambientUserContextLoading={ambientUserContextLoading}
                appEvents={appEvents}
                includeTags={includeTags}
                excludeTags={excludeTags}
                canManageProject={features.canManageProject}
                canAnalyzeProject={features.canAnalyzeWorkspace}
                canFullControl={features.canFullControl}
                canCreateDocument={features.canCreateDocument}
                objectTypes={features.searchObjectTypes}
                settings={ctx.workspaceSettings}
                dialogPosition={dialogPosition}
                embedded={embedded}
                onAppLinkClick={onAppLinkClick}
                onEvent={handleChatEvent}
            />
        ) : null;

    return {
        element,
        isOpen: isChatOpen,
        showChatItem,
        dialogPosition,
        mode,
        open,
        close,
        toggle,
        askAiAssistant,
        openAiAssistant,
        setTags,
        setAmbientUserContext,
        setAmbientUserContextLoading,
    };
}
