// (C) 2024-2026 GoodData Corporation

import { type PayloadAction, type Reducer, createSlice } from "@reduxjs/toolkit";

import {
    type GenAIPublisherDocumentFormat,
    type IChatConversationInteractionStep,
    type IChatConversationItem,
} from "@gooddata/sdk-backend-spi";
import { type GenAIChatEffort, type GenAIChatInteractionUserFeedback } from "@gooddata/sdk-model";
import { type SdkErrorType } from "@gooddata/sdk-ui";

import { selectDefaultAgentId } from "../../components/utils/agentSelection.js";
import { DEFAULT_EFFORT, deriveConversationEffort } from "../../components/utils/effortSelection.js";
import {
    type GenAIAgent,
    type IChatConversationErrorContent,
    type IChatConversationLocal,
    type IChatConversationLocalContent,
    type IChatConversationLocalItem,
    type IChatConversationMultipartLocalPart,
    makeAgentChangeItem,
} from "../../model.js";
import { findPublisherDocumentPart } from "../../publisherDocumentPart.js";
import {
    type IChatConversationResponseTrace,
    type IChatConversationTracedAction,
    type StoredConversation,
} from "../../types.js";
import {
    createEmptyConversation,
    getConversationData,
    getConversationLocalId,
    isConversationWithLocalId,
} from "../utils.js";

type MessagesSliceState = {
    /**
     * A verbose mode defines how much information is shown in the chat.
     */
    verbose: boolean;
    /**
     * If the thread is loaded.
     */
    loaded: boolean;

    /**
     * A list of conversations.
     */
    conversations: IChatConversationLocal[] | undefined;
    /**
     * Indicates whether the conversations data has been successfully loaded.
     */
    conversationsLoaded: boolean;
    /**
     * The current conversation.
     *  - undefined: no conversation is selected
     */
    currentConversation: IChatConversationLocal | undefined;
    /**
     * The currently selected agent id for newly created conversations.
     */
    selectedAgentId: string | undefined;
    /**
     * The effort level the user selected for the next message, used only while no conversation is
     * selected. With conversations the effort lives per conversation in conversationsData.
     */
    selectedEffort: GenAIChatEffort;
    /**
     * The enabled agents available for new prompts.
     * Undefined means the agent list has not been evaluated yet.
     */
    agents: GenAIAgent[] | undefined;
    /**
     * Loading state of the agents.
     */
    agentsState: "pending" | "loading" | "loaded";
    /**
     * Conversation data
     */
    conversationsData: Record<string, StoredConversation>;

    /**
     * A global error object. I.e. if something unexpected went wrong,
     * not on the interaction level.
     */
    globalError?: Record<string, unknown>;
    /**
     * An ID of the conversation thread.
     * Not the same as threadIdSuffix in some of the REST APIs,
     * this one is the actual id from server, useful for telemetry.
     */
    threadId?: string;
    /**
     * A refocus counter. Used to force re-render of the input field.
     */
    refocus: number;
};

export const LS_VERBOSE_KEY = "gd-gen-ai-verbose";
export const messagesSliceName = "messages";

/**
 * Get the initial verbose state from the local storage,
 * but provide a fallback for Node.js when running unit tests.
 */
const getInitialVerboseState = () => {
    if (typeof window !== "undefined") {
        return window.localStorage.getItem(LS_VERBOSE_KEY) === "true";
    }

    return false;
};

const initialState: MessagesSliceState = {
    // Start with loading state to avoid re-render from empty state on startup
    loaded: false,
    verbose: getInitialVerboseState(),
    //conversations
    conversations: undefined,
    currentConversation: undefined,
    conversationsLoaded: false,
    selectedAgentId: undefined,
    selectedEffort: DEFAULT_EFFORT,
    agents: undefined,
    conversationsData: {},
    refocus: 0,
    agentsState: "pending",
};

const setNormalizedConversations = (state: MessagesSliceState, conversations: IChatConversationLocal[]) => {
    const originalConversations = state.conversations ?? [];

    // Iterate new conversations and try to find existing conversation by id
    // Load localId from existing conversation if available
    state.conversations = conversations.map((conv) => {
        const orig = originalConversations.find((c) => c.id === conv.id);
        if (orig) {
            return {
                ...conv,
                localId: orig.localId,
            };
        }
        return conv;
    });
    state.conversationsLoaded = true;
};

const setNormalizedConversation = (
    state: MessagesSliceState,
    conversation: IChatConversationLocal,
    conversationItems: IChatConversationLocalItem[] | undefined,
) => {
    state.currentConversation = conversation;
    state.loaded = true;

    const data = getConversationData(state.conversationsData, conversation.localId);
    const items = conversationItems ?? Object.values(data?.items ?? {});

    const normalizedItems = items.reduce(
        (acc, message) => {
            acc[message.localId] = message;
            return acc;
        },
        {} as Record<string, IChatConversationLocalItem>,
    );

    const normalizedOrder = conversationItems?.map((message) => message.localId) ?? data?.order ?? [];

    if (data) {
        data.order = normalizedOrder;
        data.items = normalizedItems;
    }
};

const seedConversationEffort = (state: MessagesSliceState, conversationLocalId: string | undefined) => {
    const data = getConversationData(state.conversationsData, conversationLocalId);

    if (!data || data.reasoningEffort !== undefined) {
        return;
    }

    data.reasoningEffort = deriveConversationEffort(data.order.map((localId) => data.items[localId]));
};

const setConversationInProgress = (
    state: MessagesSliceState,
    inProgress: boolean,
    localConversationId?: string,
) => {
    if (!localConversationId) {
        return;
    }

    state.conversations = state.conversations?.map((conversation) =>
        conversation.localId === localConversationId ? { ...conversation, inProgress } : conversation,
    );

    if (isConversationWithLocalId(state.currentConversation, localConversationId)) {
        state.currentConversation = {
            ...state.currentConversation,
            inProgress,
        };
    }
};

const getResponseTrace = (
    state: MessagesSliceState,
    conversationId: string,
    responseId: string,
): IChatConversationResponseTrace | undefined => {
    const data = getConversationData(state.conversationsData, conversationId);
    if (!data) {
        return undefined;
    }
    const trace = (data.interactionTrace ??= {});
    return (trace[responseId] ??= { steps: [], detailsByStepId: {}, responseDetails: [] });
};

const getAssistantMessageStrict = (
    state: MessagesSliceState,
    assistantMessageId: string,
    conversationId?: string,
): IChatConversationLocalItem => {
    const data = getConversationData(state.conversationsData, conversationId);
    if (!data) {
        throw new Error(`Unexpected error during message evaluation.`);
    }
    const message = data.items[assistantMessageId];
    if (message.role !== "assistant") {
        throw new Error(`Unexpected error during message evaluation.`);
    }
    return message;
};

const getVisualizationPart = (
    state: MessagesSliceState,
    assistantMessageId: string,
    visualizationId: string,
    conversationId?: string,
): Extract<IChatConversationMultipartLocalPart, { type: "visualization" }> | undefined => {
    const assistantMessage = getAssistantMessageStrict(state, assistantMessageId, conversationId);

    if (assistantMessage.content.type !== "multipart") {
        throw new Error("Unexpected message type");
    }

    return assistantMessage.content.parts
        .filter((filter) => filter.type === "visualization")
        .find((content) => content.visualization?.insight.identifier === visualizationId);
};

const getUserMessageStrict = (
    state: MessagesSliceState,
    assistantMessageId: string,
    conversationId?: string,
): IChatConversationLocalItem => {
    const data = getConversationData(state.conversationsData, conversationId);
    if (!data) {
        throw new Error(`Unexpected error during message evaluation.`);
    }
    const message = data.items[assistantMessageId];
    if (message.role !== "user") {
        throw new Error(`Unexpected error during message evaluation.`);
    }
    return message;
};

const getMessageExists = (
    state: MessagesSliceState,
    assistantMessageId: string,
    conversationId?: string,
): boolean => {
    if (!conversationId) {
        return false;
    }
    const data = getConversationData(state.conversationsData, conversationId);
    return !!data?.items[assistantMessageId];
};

const shouldIgnoreAssistantMessageUpdate = (
    data: StoredConversation | undefined,
    assistantMessageId: string,
): boolean =>
    (!!data?.activeAssistantMessageId && data.activeAssistantMessageId !== assistantMessageId) ||
    !!data?.items[assistantMessageId]?.cancelled;

/**
 * Get the user message before the assistant message, or undefined if there isn't one.
 * This is useful for dynamically created assistant messages that don't have a preceding user message.
 */
const getUserMessageBeforeSafe = (
    state: MessagesSliceState,
    assistantMessageId: string,
    conversationId?: string,
): IChatConversationLocalItem | undefined => {
    const data = getConversationData(state.conversationsData, conversationId);
    if (!data) {
        return undefined;
    }
    const messageIndex = data.order.indexOf(assistantMessageId);
    if (messageIndex <= 0) {
        return undefined;
    }
    const message = data.items[data.order[messageIndex - 1]];
    return message.role === "user" ? message : undefined;
};

const messagesSlice = createSlice({
    name: messagesSliceName,
    initialState,
    reducers: {
        loadThreadAction: (state) => {
            const data = getConversationData(state.conversationsData, state.currentConversation?.localId);
            if (data) {
                data.asyncProcess = "loading";
            }
        },
        loadThreadErrorAction: (state, { payload: { error } }: PayloadAction<{ error: Error }>) => {
            state.globalError = errorToObject(error);
            state.loaded = true;
            state.conversationsLoaded = true;
            const data = getConversationData(state.conversationsData, state.currentConversation?.localId);
            delete data?.asyncProcess;
        },
        loadConversationsSuccessAction: (
            state,
            {
                payload: { conversations },
            }: PayloadAction<{
                conversations: IChatConversationLocal[];
            }>,
        ) => {
            setNormalizedConversations(state, conversations);
        },
        loadConversationSuccessAction: (
            state,
            {
                payload: { currentConversation, conversationItems, threadId },
            }: PayloadAction<{
                currentConversation: IChatConversationLocal;
                conversationItems?: IChatConversationLocalItem[];
                threadId?: string;
            }>,
        ) => {
            setNormalizedConversation(state, currentConversation, conversationItems);
            state.selectedAgentId = currentConversation.agentId ?? state.selectedAgentId;
            seedConversationEffort(state, currentConversation.localId);
            state.threadId = threadId;
            const data = getConversationData(state.conversationsData, state.currentConversation?.localId);
            delete data?.asyncProcess;
        },
        clearThreadAction: (state) => {
            // Don't clobber an in-flight reply's "evaluating" marker: in multi-conversation mode this
            // "clear" navigates to a fresh draft and leaves the outgoing conversation intact, so it must
            // stay busy until its reply resolves (LX-2644).
            const data = getConversationData(state.conversationsData, state.currentConversation?.localId);
            if (data && data.asyncProcess !== "evaluating") {
                data.asyncProcess = "clearing";
            }
        },
        clearThreadErrorAction: (state, { payload: { error } }: PayloadAction<{ error: Error }>) => {
            state.globalError = errorToObject(error);
            const data = getConversationData(state.conversationsData, state.currentConversation?.localId);
            delete data?.asyncProcess;
        },
        clearConversationSuccessAction: (
            state,
            {
                payload: { conversation, threadId },
            }: PayloadAction<{ conversation: IChatConversationLocal; threadId: string }>,
        ) => {
            state.conversations = [conversation, ...(state.conversations ?? [])];
            state.currentConversation = conversation;
            state.threadId = threadId;
            state.loaded = false;
            delete state.globalError;
            const data = getConversationData(state.conversationsData, state.currentConversation.localId);
            delete data?.asyncProcess;
        },
        newMessageAction: (state, action: PayloadAction<IChatConversationLocalItem>) => {
            const message = action.payload;

            // keep list of conversations, but clear current conversation data in the view
            if (!state.currentConversation) {
                state.currentConversation = createEmptyConversation();
            }
            const currentConversation = state.currentConversation;
            currentConversation.updatedAt = new Date().toISOString();
            state.conversations = state.conversations?.map((conversation) => {
                if (conversation.localId === currentConversation.localId) {
                    return {
                        ...conversation,
                        updatedAt: currentConversation.updatedAt,
                    };
                }
                return conversation;
            });

            const data = getConversationData(state.conversationsData, currentConversation.localId);
            if (data) {
                // We need to mark all messages as filled
                Object.values(data.items).forEach((item) => {
                    item.filled = true;
                });
                data.items[message.localId] = message;
                data.order.push(message.localId);
            }
            state.loaded = true;
        },
        stopResponseAction: (state, _action: PayloadAction<{ conversationLocalId: string }>) => state,
        evaluateMessageAction: (
            state,
            {
                payload: { message, conversationId },
            }: PayloadAction<{
                message: IChatConversationLocalItem;
                conversationId?: string;
            }>,
        ) => {
            if (!conversationId) {
                throw new Error("Working with conversation message but thread mode is active.");
            }
            const data = getConversationData(state.conversationsData, conversationId);
            if (data) {
                data.items[message.localId] = message;
                data.order.push(message.localId);
                data.asyncProcess = "evaluating";
                data.activeAssistantMessageId = message.localId;
            }
            setConversationInProgress(state, true, conversationId);
        },
        evaluateMessageErrorAction: (
            state,
            {
                payload,
            }: PayloadAction<{
                error: IChatConversationErrorContent;
                assistantMessageId: string;
                conversationId?: string;
            }>,
        ) => {
            const data = getConversationData(state.conversationsData, payload.conversationId);
            if (shouldIgnoreAssistantMessageUpdate(data, payload.assistantMessageId)) {
                return;
            }
            if (data) {
                delete data.asyncProcess;
            }

            if (!getMessageExists(state, payload.assistantMessageId, payload.conversationId)) {
                return;
            }

            const assistantMessage = getAssistantMessageStrict(
                state,
                payload.assistantMessageId,
                payload.conversationId,
            );

            assistantMessage.complete = true;
            assistantMessage.streaming = false;
            assistantMessage.content = payload.error;
        },
        evaluateMessageStreamingAction: (
            state,
            {
                payload,
            }: PayloadAction<{
                conversationId: string;
                threadId?: string;
                item?: IChatConversationItem;
                content?: IChatConversationLocalContent | IChatConversationErrorContent;
                assistantMessageId: string;
                interactionId?: string;
            }>,
        ) => {
            //NOTE: During streaming a message, user can choose to close or reset a chat
            // and without this check, we would get an unwanted error
            const exists = getMessageExists(state, payload.assistantMessageId, payload.conversationId);
            if (!exists) {
                return;
            }

            // Update assistant message
            const assistantMessage = getAssistantMessageStrict(
                state,
                payload.assistantMessageId,
                payload.conversationId,
            );
            if (assistantMessage.complete || assistantMessage.cancelled) {
                return;
            }
            assistantMessage.id = payload.interactionId ?? assistantMessage.id;
            assistantMessage.content = payload.content ?? {
                type: "text",
                text: "",
            };
            assistantMessage.streaming = true;
            assistantMessage.cancelled = false;
            assistantMessage.responseId = payload.item?.responseId ?? "";
            assistantMessage.replyTo = payload.item?.replyTo;
            assistantMessage.agentId = payload.item?.agentId ?? assistantMessage.agentId;

            // Also update the interaction id in the relevant user message (if one exists)
            // Note: dynamically created assistant messages (for multi-interaction streams)
            // may not have a preceding user message
            const userMessage = getUserMessageBeforeSafe(
                state,
                payload.assistantMessageId,
                payload.conversationId,
            );
            if (userMessage) {
                userMessage.id = payload.interactionId ?? userMessage.id;
            }
        },
        evaluateConversationTitleAction: (
            state,
            {
                payload,
            }: PayloadAction<{
                conversation: IChatConversationLocal;
                generatingTitle: boolean;
                title?: string;
            }>,
        ) => {
            const conversation = state.conversations?.find((c) => c.localId === payload.conversation.localId);
            if (!conversation) {
                return;
            }

            conversation.generatingTitle = payload.generatingTitle;
            if (payload.title) {
                conversation.title = payload.title;
                if (isConversationWithLocalId(state.currentConversation, conversation.localId)) {
                    state.currentConversation.title = payload.title;
                }
            }
        },
        evaluateMessageUpdateAction: (
            state,
            {
                payload,
            }: PayloadAction<{
                userMessageId: string;
                conversation: IChatConversationLocal;
                message: IChatConversationItem;
                isStartMessage: boolean;
                interactionId?: string;
                conversationId?: string;
            }>,
        ) => {
            //NOTE: During streaming a message, user can choose to close or reset a chat
            // and without this check, we would get an unwanted error
            const exists = getMessageExists(state, payload.userMessageId, payload.conversationId);
            if (!exists) {
                return;
            }

            // Update assistant message
            const userMessage = getUserMessageStrict(state, payload.userMessageId, payload.conversationId);
            userMessage.id = payload.interactionId ?? userMessage.id;

            const message = payload.message as IChatConversationItem;
            userMessage.responseId = message.responseId;
            userMessage.replyTo = message.replyTo;
            userMessage.createdAt = message.createdAt;
            userMessage.agentId = message.agentId ?? userMessage.agentId;
        },
        evaluateMessageCompleteAction: (
            state,
            {
                payload,
            }: PayloadAction<{
                assistantMessageId: string;
                conversationId: string;
                threadId?: string;
                cancelled?: boolean;
                responseCompleted?: boolean;
            }>,
        ) => {
            const data = getConversationData(state.conversationsData, payload.conversationId);
            if (shouldIgnoreAssistantMessageUpdate(data, payload.assistantMessageId)) {
                return;
            }
            setConversationInProgress(state, false, payload.conversationId);
            if (data) {
                delete data.asyncProcess;
                delete data.activeAssistantMessageId;
            }

            if (!getMessageExists(state, payload.assistantMessageId, payload.conversationId)) {
                return;
            }

            const assistantMessage = getAssistantMessageStrict(
                state,
                payload.assistantMessageId,
                payload.conversationId,
            );
            assistantMessage.complete = true;
            assistantMessage.cancelled = payload.cancelled ?? assistantMessage.cancelled;
            assistantMessage.streaming = false;
        },
        setMessagesAction: (
            state,
            { payload: { items } }: PayloadAction<{ items?: IChatConversationLocalItem[] }>,
        ) => {
            const conversation = state.currentConversation;
            if (conversation) {
                setNormalizedConversation(state, conversation, items ?? []);
            }
        },
        setVerboseAction: (state, { payload: { verbose } }: PayloadAction<{ verbose: boolean }>) => {
            state.verbose = verbose;
        },
        startNewConversationAction: (state) => {
            // Release the outgoing conversation's orphaned load/clear flag so its skeleton doesn't spin
            // forever when reopened (LX-2644). A still-streaming reply keeps its "evaluating" marker
            // (clearThreadAction no longer clobbers it) and is left untouched here.
            if (state.currentConversation) {
                const data = getConversationData(state.conversationsData, state.currentConversation.localId);
                if (data?.asyncProcess === "clearing" || data?.asyncProcess === "loading") {
                    delete data.asyncProcess;
                }
            }
            // keep list of conversations, but clear current conversation data in the view
            state.currentConversation = createEmptyConversation();
            // mark as loaded to prevent auto-loading last conversation while on landing
            state.loaded = true;
            // clear global error so new conversation can be loaded
            delete state.globalError;
        },
        setCurrentConversationAction: (
            state,
            { payload }: PayloadAction<{ conversation: IChatConversationLocal }>,
        ) => {
            const existing = state.conversations?.find(
                (c) => c.localId === payload.conversation.localId || c.id === payload.conversation.id,
            );

            if (existing) {
                const data = getConversationData(state.conversationsData, existing.localId);
                state.currentConversation = existing;
                state.loaded = !!data?.order.length;
                state.threadId = payload.conversation.id;
                existing.id = payload.conversation.id;
                existing.localId = payload.conversation.localId;
                existing.agentId = payload.conversation.agentId;
            } else {
                state.conversations = [payload.conversation, ...(state.conversations ?? [])];
                state.currentConversation = payload.conversation;
                state.threadId = payload.conversation.id;
                state.loaded = true;
            }
            state.selectedAgentId = payload.conversation.agentId ?? state.selectedAgentId;
            seedConversationEffort(state, state.currentConversation?.localId);
        },
        upsertConversationAction: (
            state,
            { payload }: PayloadAction<{ conversation: IChatConversationLocal }>,
        ) => {
            const existing = state.conversations?.find(
                (conversation) =>
                    conversation.localId === payload.conversation.localId ||
                    (payload.conversation.id && conversation.id === payload.conversation.id),
            );
            if (existing) {
                state.conversations = state.conversations?.map((conversation) =>
                    conversation === existing ? { ...conversation, ...payload.conversation } : conversation,
                );
            } else {
                state.conversations = [payload.conversation, ...(state.conversations ?? [])];
            }

            // Async preparation must not select a conversation the user has left.
            if (isConversationWithLocalId(state.currentConversation, payload.conversation.localId)) {
                state.currentConversation = { ...state.currentConversation, ...payload.conversation };
                state.threadId = payload.conversation.id;
                state.selectedAgentId = payload.conversation.agentId ?? state.selectedAgentId;
            }

            if (state.conversationsData[payload.conversation.localId]?.asyncProcess === "evaluating") {
                setConversationInProgress(state, true, payload.conversation.localId);
            }
        },
        activateConversationAction: (
            state,
            { payload: { conversationId } }: PayloadAction<{ conversationId: string }>,
        ) => {
            const conversation = [state.currentConversation, ...(state.conversations ?? [])].find(
                (candidate) => candidate?.id === conversationId || candidate?.localId === conversationId,
            );
            if (!conversation || conversation.localId === state.currentConversation?.localId) {
                return;
            }

            state.currentConversation = conversation;
            state.threadId = conversation.id;
            state.loaded = !!state.conversationsData[conversation.localId]?.order.length;
            state.selectedAgentId = conversation.agentId ?? state.selectedAgentId;
            seedConversationEffort(state, conversation.localId);
        },
        setSelectedAgentAction: (
            state,
            {
                payload,
            }: PayloadAction<{
                agentId: string | undefined;
                previousAgentId?: string | undefined;
                showChangeEvent?: boolean;
            }>,
        ) => {
            const previousAgentId = state.currentConversation?.agentId;
            state.selectedAgentId = payload.agentId;

            // Silent defaults (no showChangeEvent) must not stamp a persisted conversation's agentId.
            if (state.currentConversation && payload.showChangeEvent) {
                state.currentConversation.agentId = payload.agentId;
                state.conversations = state.conversations?.map((conversation) =>
                    conversation.localId === state.currentConversation?.localId
                        ? {
                              ...conversation,
                              agentId: payload.agentId,
                          }
                        : conversation,
                );

                const data = getConversationData(state.conversationsData, state.currentConversation.localId);
                // Only persisted conversations (with an id) need a backend switchAgent call.
                // A draft conversation is created with the selected agent on the first message.
                if (
                    data &&
                    state.currentConversation.id &&
                    payload.agentId &&
                    previousAgentId !== payload.agentId
                ) {
                    // Track the last BE-confirmed agent so a round-trip switch (A→B→A) is a no-op.
                    const originalPreviousAgentId =
                        data.pendingAgentSwitch?.previousAgentId ?? previousAgentId;
                    if (payload.agentId === originalPreviousAgentId) {
                        // User switched back to the BE-confirmed agent — no switch needed.
                        delete data.pendingAgentSwitch;
                    } else {
                        data.pendingAgentSwitch = {
                            agentId: payload.agentId,
                            previousAgentId: originalPreviousAgentId,
                        };
                    }
                }
            }
        },
        setSelectedEffortAction: (state, { payload }: PayloadAction<{ effort: GenAIChatEffort }>) => {
            const data = getConversationData(state.conversationsData, state.currentConversation?.localId);

            if (data) {
                data.reasoningEffort = payload.effort;
            } else {
                state.selectedEffort = payload.effort;
            }
        },
        appendInteractionStepAction: (
            state,
            {
                payload,
            }: PayloadAction<{
                conversationId: string;
                step: IChatConversationInteractionStep;
            }>,
        ) => {
            const trace = getResponseTrace(state, payload.conversationId, payload.step.responseId);
            if (!trace) {
                return;
            }
            // Defensive: a redelivered step must not be counted twice.
            if (trace.steps.some((step) => step.stepId === payload.step.stepId)) {
                return;
            }
            trace.steps.push(payload.step);
            if (trace.traceId === undefined) {
                trace.traceId = payload.step.traceId;
            }
        },
        appendTracedActionAction: (
            state,
            {
                payload,
            }: PayloadAction<{
                conversationId: string;
                responseId: string;
                stepId: string;
                action: IChatConversationTracedAction;
            }>,
        ) => {
            const trace = getResponseTrace(state, payload.conversationId, payload.responseId);
            if (!trace) {
                return;
            }
            const actions = (trace.detailsByStepId[payload.stepId] ??= []);
            if (actions.some((action) => action.itemId === payload.action.itemId)) {
                return;
            }
            actions.push(payload.action);
        },
        appendResponseDetailAction: (
            state,
            {
                payload,
            }: PayloadAction<{
                conversationId: string;
                responseId: string;
                action: IChatConversationTracedAction;
            }>,
        ) => {
            const trace = getResponseTrace(state, payload.conversationId, payload.responseId);
            if (!trace) {
                return;
            }
            // `??=` backfills a trace created before this field existed.
            const actions = (trace.responseDetails ??= []);
            if (actions.some((action) => action.itemId === payload.action.itemId)) {
                return;
            }
            actions.push(payload.action);
        },
        applyPendingAgentSwitchAction: (
            state,
            { payload }: PayloadAction<{ conversationLocalId: string; beforeItemLocalId?: string }>,
        ) => {
            const data = state.conversationsData[payload.conversationLocalId];
            if (!data?.pendingAgentSwitch) {
                return;
            }
            const { agentId, previousAgentId } = data.pendingAgentSwitch;
            // Optimistically insert the agentChange event before the user message so the order is:
            //   [...prior items, switch_item, user_message, assistant_placeholder]
            // The backend persists its own agentChange item, which replaces this one when the
            // conversation history is reloaded (onThreadLoad drops unconfirmed optimistic system
            // items before merging the backend version).
            const item = makeAgentChangeItem({ agentId, oldAgentId: previousAgentId });
            data.items[item.localId] = item;
            const insertIdx = payload.beforeItemLocalId ? data.order.indexOf(payload.beforeItemLocalId) : -1;
            if (insertIdx >= 0) {
                data.order.splice(insertIdx, 0, item.localId);
            } else {
                data.order.push(item.localId);
            }
            delete data.pendingAgentSwitch;
        },
        revertAgentSwitchAction: (
            state,
            {
                payload,
            }: PayloadAction<{
                previousAgentId: string | undefined;
                failedAgentId: string;
                conversationLocalId: string;
            }>,
        ) => {
            // Only revert the dropdown when the user is still on the failed conversation.
            if (state.currentConversation?.localId === payload.conversationLocalId) {
                // The conversation itself goes back to its previous agent (possibly none - the
                // server never switched), but the dropdown needs a concrete selection that is
                // actually available, otherwise it would flip into the loading state until a
                // default is re-resolved.
                const isPreviousAgentAvailable =
                    !!payload.previousAgentId &&
                    (state.agents ?? []).some((agent) => agent.id === payload.previousAgentId);
                state.selectedAgentId = isPreviousAgentAvailable
                    ? payload.previousAgentId
                    : selectDefaultAgentId(state.agents ?? [], state.conversations);
                state.currentConversation.agentId = payload.previousAgentId;
            }

            state.conversations = state.conversations?.map((conversation) =>
                conversation.localId === payload.conversationLocalId
                    ? { ...conversation, agentId: payload.previousAgentId }
                    : conversation,
            );

            const data = state.conversationsData[payload.conversationLocalId];
            if (data) {
                const optimisticId = [...data.order].reverse().find((id) => {
                    const item = data.items[id];
                    return item.role === "system" && item.agentId === payload.failedAgentId && item.id === "";
                });
                if (optimisticId) {
                    data.order.splice(data.order.indexOf(optimisticId), 1);
                    delete data.items[optimisticId];
                }
            }
        },
        setAgentsAction: (state, { payload }: PayloadAction<{ agents: GenAIAgent[] | undefined }>) => {
            state.agents = payload.agents;
            state.agentsState = "loaded";
        },
        setAgentsLoadingAction: (state) => {
            state.agentsState = "loading";
        },
        setGlobalErrorAction: (state, { payload: { error } }: PayloadAction<{ error: Error }>) => {
            state.globalError = errorToObject(error);
        },
        cancelAsyncAction: (state) => {
            // Aborting the in-flight thread load. A conversation switch can move
            // currentConversation between load-start (loadThreadAction) and this cancel
            // (the useThreadLoading cleanup runs after the new conversation is already
            // current), so keying the clear only to the live current conversation would
            // orphan the "loading" flag on the conversation that was actually loading -
            // its skeleton then spins forever when it is reopened (LX-2577). Clear the
            // load flag wherever it sits; there is only ever one load in flight.
            for (const data of Object.values(state.conversationsData)) {
                if (data.asyncProcess === "loading" || data.asyncProcess === "restoring") {
                    delete data.asyncProcess;
                }
            }
            // Loading cleanup must not make a still-running reply appear idle.
            const data = getConversationData(state.conversationsData, state.currentConversation?.localId);
            if (data?.asyncProcess !== "evaluating") {
                delete data?.asyncProcess;
            }
        },
        /**
         * Clear the "loading"/"restoring" flag for a specific conversation.
         *
         * Used when a thread load is superseded by a newer one (takeLatest cancels the
         * running onThreadLoad saga without dispatching cancelAsyncAction). The clear must
         * target the conversation that was actually loading - identified by its localId -
         * rather than whichever conversation is current now, which may already have changed.
         */
        clearConversationLoadingAction: (
            state,
            { payload: { conversationLocalId } }: PayloadAction<{ conversationLocalId?: string }>,
        ) => {
            if (conversationLocalId) {
                const data = state.conversationsData[conversationLocalId];
                if (data?.asyncProcess === "loading" || data?.asyncProcess === "restoring") {
                    delete data.asyncProcess;
                }
            }
        },
        filledFormAction: (
            state,
            {
                payload,
            }: PayloadAction<{
                assistantMessageId: string;
                responses: Record<string, string> | null;
            }>,
        ) => {
            const conversationId = getConversationLocalId(state.currentConversation);
            const assistantMessage = getAssistantMessageStrict(
                state,
                payload.assistantMessageId,
                conversationId,
            );

            assistantMessage.filled = true;
        },
        refocusInput: (state) => {
            state.refocus++;
        },
        setUserFeedback: (
            state,
            {
                payload,
            }: PayloadAction<{
                assistantMessageId: string;
                feedback: GenAIChatInteractionUserFeedback;
                userTextFeedback?: string;
            }>,
        ) => {
            const conversationId = getConversationLocalId(state.currentConversation);
            const assistantMessage = getAssistantMessageStrict(
                state,
                payload.assistantMessageId,
                conversationId,
            );

            const original = assistantMessage.feedback ?? {
                type: "feedback",
                createdAt: new Date().getTime(),
                updatedAt: new Date().getTime(),
            };
            assistantMessage.feedback = {
                ...original,
                feedback: payload.feedback,
            };
        },
        setUserFeedbackError: (
            state,
            {
                payload,
            }: PayloadAction<{
                assistantMessageId: string;
                conversationId?: string;
                error: string;
            }>,
        ) => {
            // Reset feedback to NONE and set error when submission fails
            const assistantMessage = getAssistantMessageStrict(
                state,
                payload.assistantMessageId,
                payload.conversationId,
            );

            const original = assistantMessage.feedback ?? {
                type: "feedback",
                createdAt: new Date().getTime(),
                updatedAt: new Date().getTime(),
            };

            assistantMessage.feedback = {
                ...original,
                feedback: "NONE",
                error: payload.error,
            };
        },
        saveVisualizationAction: (
            state,
            {
                payload,
            }: PayloadAction<{
                visualizationId: string;
                visualizationTitle: string;
                assistantMessageId: string;
                explore: boolean;
            }>,
        ) => {
            const conversationId = getConversationLocalId(state.currentConversation);
            const visualization = getVisualizationPart(
                state,
                payload.assistantMessageId,
                payload.visualizationId,
                conversationId,
            );

            if (visualization?.visualization) {
                visualization.visualization.insight.title = payload.visualizationTitle;
                visualization.saving = {
                    started: true,
                    completed: false,
                };
            }
        },
        savedVisualizationAction: (
            state,
            {
                payload,
            }: PayloadAction<{
                visualizationId: string;
                assistantMessageId: string;
            }>,
        ) => {
            const conversationId = getConversationLocalId(state.currentConversation);
            const visualization = getVisualizationPart(
                state,
                payload.assistantMessageId,
                payload.visualizationId,
                conversationId,
            );

            if (visualization) {
                delete visualization.saving;
            }
        },
        saveVisualizationErrorAction: (
            state,
            {
                payload,
            }: PayloadAction<{
                error: {
                    name: string;
                    message: string;
                };
                visualizationId: string;
                assistantMessageId: string;
                conversationId?: string;
            }>,
        ) => {
            const visualization = getVisualizationPart(
                state,
                payload.assistantMessageId,
                payload.visualizationId,
                payload.conversationId,
            );

            if (visualization) {
                visualization.saving = {
                    started: false,
                    completed: false,
                };
                visualization.error = payload.error;
            }
        },
        saveVisualizationSuccessAction: (
            state,
            {
                payload,
            }: PayloadAction<{
                visualizationId: string;
                assistantMessageId: string;
                savedVisualizationId: string;
                conversationId?: string;
                explore: boolean;
            }>,
        ) => {
            const visualization = getVisualizationPart(
                state,
                payload.assistantMessageId,
                payload.visualizationId,
                payload.conversationId,
            );

            if (visualization?.visualization) {
                visualization.saving = {
                    started: true,
                    completed: true,
                };
                visualization.visualization.insight.identifier = payload.savedVisualizationId;
            }
        },
        publisherDocumentSavedAction: (
            state,
            {
                payload,
            }: PayloadAction<{
                conversationId: string;
                itemId: string;
                documentRef?: string;
                savedDocumentId: string;
                format?: GenAIPublisherDocumentFormat;
                savedInsights?: ReadonlyArray<{
                    originalInsightId: string;
                    savedInsightId: string;
                }>;
            }>,
        ) => {
            const conversation = [state.currentConversation, ...(state.conversations ?? [])].find(
                (candidate) =>
                    candidate?.id === payload.conversationId || candidate?.localId === payload.conversationId,
            );
            const data = conversation && state.conversationsData[conversation.localId];
            const item = Object.values(data?.items ?? {}).find(
                (candidate) => candidate.id === payload.itemId,
            );
            if (item?.content.type !== "multipart") {
                return;
            }
            const target = findPublisherDocumentPart(item.content.parts, payload.documentRef);
            if (target) {
                target.saved = payload.savedDocumentId;
                // The saved charts exist now: the card's version must not create them again.
                const saved = new Set(payload.savedInsights?.map((insight) => insight.originalInsightId));
                if (target.type === "publisherDocumentV2" && target.insights && saved.size > 0) {
                    target.insights = target.insights.filter(
                        (insight) => !saved.has(insight.insight.identifier),
                    );
                }
            }
        },
        dashboardSavedAction: (
            state,
            {
                payload,
            }: PayloadAction<{
                conversationId: string;
                originalDashboardId: string;
                savedDashboardId: string;
                savedInsights: ReadonlyArray<{
                    originalInsightId: string;
                    savedInsightId: string;
                }>;
            }>,
        ) => {
            const conversation = [state.currentConversation, ...(state.conversations ?? [])].find(
                (candidate) =>
                    candidate?.id === payload.conversationId || candidate?.localId === payload.conversationId,
            );
            const data = conversation && state.conversationsData[conversation.localId];
            const insightIds = new Map(
                payload.savedInsights.map(({ originalInsightId, savedInsightId }) => [
                    originalInsightId,
                    savedInsightId,
                ]),
            );

            Object.values(data?.items ?? {}).forEach((item) => {
                if (item.content.type !== "multipart") {
                    return;
                }
                item.content.parts.forEach((part) => {
                    if (part.type === "visualization" && part.visualization) {
                        const localPart: IChatConversationMultipartLocalPart = part;
                        const savedInsightId = insightIds.get(part.visualization.insight.identifier);
                        if (savedInsightId) {
                            localPart.saved = savedInsightId;
                        }
                    }
                    if (
                        part.type === "dashboard" &&
                        part.dashboard?.identifier === payload.originalDashboardId
                    ) {
                        part.saved = payload.savedDashboardId;
                    }
                });
            });
        },
        saveVisualisationRenderStatusAction: (
            state,
            _action: PayloadAction<{
                visualizationId: string;
                assistantMessageId: string;
                status: "SUCCESSFUL" | "UNEXPECTED_ERROR" | "TOO_MANY_DATA_POINTS" | "NO_DATA" | "NO_RESULTS";
            }>,
        ) => state,
        saveVisualisationRenderStatusSuccessAction: (
            state,
            {
                payload,
            }: PayloadAction<{
                visualizationId: string;
                assistantMessageId: string;
                status: "SUCCESSFUL" | "UNEXPECTED_ERROR" | "TOO_MANY_DATA_POINTS" | "NO_DATA" | "NO_RESULTS";
            }>,
        ) => {
            const conversationId = getConversationLocalId(state.currentConversation);
            const visualization = getVisualizationPart(
                state,
                payload.assistantMessageId,
                payload.visualizationId,
                conversationId,
            );

            if (visualization) {
                delete visualization.reporting;
            }
        },
        visualizationErrorAction: (
            state,
            _action: PayloadAction<{
                errorType: SdkErrorType;
                errorMessage?: string;
            }>,
        ) => state,
        pinConversationAction: (
            state,
            _action: PayloadAction<{
                conversation: IChatConversationLocal;
                pinned: boolean;
            }>,
        ) => state,
        pinConversationSuccessAction: (
            state,
            { payload }: PayloadAction<{ conversation: IChatConversationLocal; pinned: boolean }>,
        ) => {
            state.conversations = state.conversations?.map((conversation) =>
                conversation.localId === payload.conversation.localId
                    ? {
                          ...conversation,
                          pinned: payload.pinned,
                      }
                    : conversation,
            );

            if (isConversationWithLocalId(state.currentConversation, payload.conversation.localId)) {
                state.currentConversation = {
                    ...state.currentConversation,
                    pinned: payload.pinned,
                };
            }
        },
        pinConversationFailureAction: (
            state,
            {
                payload,
            }: PayloadAction<{ conversation: IChatConversationLocal; error: Error; pinned?: boolean }>,
        ) => {
            state.conversations = state.conversations?.map((conversation) =>
                conversation.localId === payload.conversation.localId
                    ? {
                          ...conversation,
                          pinned: payload.pinned,
                      }
                    : conversation,
            );

            if (isConversationWithLocalId(state.currentConversation, payload.conversation.localId)) {
                state.currentConversation = {
                    ...state.currentConversation,
                    pinned: payload.pinned,
                };
            }
        },
        renameConversationAction: (
            state,
            _action: PayloadAction<{
                conversation: IChatConversationLocal;
                title: string;
            }>,
        ) => state,
        renameConversationSuccessAction: (
            state,
            { payload }: PayloadAction<{ conversation: IChatConversationLocal; title: string }>,
        ) => {
            state.conversations = state.conversations?.map((conversation) =>
                conversation.localId === payload.conversation.localId
                    ? {
                          ...conversation,
                          title: payload.title,
                      }
                    : conversation,
            );

            if (isConversationWithLocalId(state.currentConversation, payload.conversation.localId)) {
                state.currentConversation = {
                    ...state.currentConversation,
                    title: payload.title,
                };
            }
        },
        renameConversationFailureAction: (
            state,
            {
                payload,
            }: PayloadAction<{ conversation: IChatConversationLocal; error: Error; title?: string }>,
        ) => {
            state.conversations = state.conversations?.map((conversation) =>
                conversation.localId === payload.conversation.localId
                    ? {
                          ...conversation,
                          title: payload.title,
                      }
                    : conversation,
            );

            if (isConversationWithLocalId(state.currentConversation, payload.conversation.localId)) {
                state.currentConversation = {
                    ...state.currentConversation,
                    title: payload.title,
                };
            }
        },
        deleteConversationAction: (state, _action: PayloadAction<{ conversation: IChatConversationLocal }>) =>
            state,
        deleteConversationStartAction: (
            state,
            { payload }: PayloadAction<{ conversation: IChatConversationLocal }>,
        ) => {
            if (isConversationWithLocalId(state.currentConversation, payload.conversation.localId)) {
                // keep list of conversations, but clear current conversation data in the view
                state.currentConversation = createEmptyConversation();
            }
            delete state.conversationsData[payload.conversation.localId];
            state.conversations = state.conversations?.filter(
                (conversation) => conversation.localId !== payload.conversation.localId,
            );
        },
        deleteConversationSuccessAction: (
            state,
            _action: PayloadAction<{ conversation: IChatConversationLocal }>,
        ) => state,
        deleteConversationFailureAction: (
            state,
            { payload }: PayloadAction<{ conversation: IChatConversationLocal; error: Error }>,
        ) => {
            state.conversations = [...(state.conversations ?? []), payload.conversation];
        },
    },
});

const errorToObject = (error: Error) =>
    Object.fromEntries(Object.getOwnPropertyNames(error).map((key) => [key, (error as any)[key]]));

export const messagesSliceReducer: Reducer<MessagesSliceState> = messagesSlice.reducer;
export const {
    activateConversationAction,
    loadThreadAction,
    loadThreadErrorAction,
    loadConversationsSuccessAction,
    loadConversationSuccessAction,
    clearThreadErrorAction,
    clearConversationSuccessAction,
    evaluateConversationTitleAction,
    evaluateMessageAction,
    evaluateMessageErrorAction,
    evaluateMessageStreamingAction,
    evaluateMessageUpdateAction,
    evaluateMessageCompleteAction,
    stopResponseAction,
    setMessagesAction,
    setVerboseAction,
    setGlobalErrorAction,
    cancelAsyncAction,
    clearConversationLoadingAction,
    setUserFeedback,
    setUserFeedbackError,
    saveVisualizationAction,
    savedVisualizationAction,
    saveVisualizationErrorAction,
    saveVisualizationSuccessAction,
    saveVisualisationRenderStatusAction,
    saveVisualisationRenderStatusSuccessAction,
    visualizationErrorAction,
    appendInteractionStepAction,
    appendTracedActionAction,
    appendResponseDetailAction,
    applyPendingAgentSwitchAction,
    revertAgentSwitchAction,
    setAgentsAction,
    setAgentsLoadingAction,
    upsertConversationAction,
    pinConversationSuccessAction,
    pinConversationFailureAction,
    renameConversationSuccessAction,
    renameConversationFailureAction,
    deleteConversationStartAction,
    deleteConversationSuccessAction,
    deleteConversationFailureAction,
    filledFormAction,
    refocusInput,

    /**
     * @alpha
     */
    publisherDocumentSavedAction,
    /**
     * @alpha
     */
    dashboardSavedAction,
    /**
     * @public
     */
    renameConversationAction,
    /**
     * @public
     */
    pinConversationAction,
    /**
     * @public
     */
    deleteConversationAction,
    /**
     * @public
     */
    setSelectedAgentAction,
    /**
     * @public
     */
    setSelectedEffortAction,
    /**
     * @public
     */
    setCurrentConversationAction,
    /**
     * @public
     */
    startNewConversationAction,
    /**
     * @public
     */
    clearThreadAction,
    /**
     * @public
     */
    newMessageAction,
} = messagesSlice.actions;
