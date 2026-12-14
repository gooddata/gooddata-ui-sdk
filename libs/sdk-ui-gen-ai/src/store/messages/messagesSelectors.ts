// (C) 2024-2026 GoodData Corporation

import { createSelector } from "@reduxjs/toolkit";

import { type GenAIChatEffort } from "@gooddata/sdk-model";

import { DEFAULT_EFFORT } from "../../components/utils/effortSelection.js";
import { type IChatConversationLocal, type IChatConversationLocalItem } from "../../model.js";
import { type IChatConversationResponseTrace } from "../../types.js";
import { type RootState } from "../types.js";

import { messagesSliceName } from "./messagesSlice.js";

const messagesSliceSelector = (state: RootState) => state[messagesSliceName];

export const loadedSelector: (state: RootState) => boolean = createSelector(
    messagesSliceSelector,
    (state) => state.loaded && state.conversationsLoaded,
);

export const isVerboseSelector: (state: RootState) => boolean = createSelector(
    messagesSliceSelector,
    (state) => state.verbose,
);

export const hasMessagesSelector: (state: RootState) => boolean = createSelector(
    messagesSliceSelector,
    (state) => {
        const data = state.conversationsData[state.currentConversation?.localId ?? ""];
        return (data?.order ?? []).length > 0;
    },
);

export const asyncProcessSelector: (
    state: RootState,
) => "loading" | "restoring" | "clearing" | "evaluating" | undefined = createSelector(
    messagesSliceSelector,
    (state) => {
        if (state.currentConversation) {
            const data = state.conversationsData[state.currentConversation.localId];
            return data?.asyncProcess;
        }
        return state.loaded && state.conversationsLoaded ? undefined : "loading";
    },
);

export const pendingAgentSwitchSelector = (
    state: RootState,
    conversationLocalId: string,
): { agentId: string; previousAgentId: string | undefined } | undefined =>
    state[messagesSliceName].conversationsData[conversationLocalId]?.pendingAgentSwitch;

export const globalErrorSelector: (state: RootState) => Record<string, unknown> | null = createSelector(
    messagesSliceSelector,
    (state) => state.globalError ?? null,
);

export const threadIdSelector: (state: RootState) => string | undefined = createSelector(
    messagesSliceSelector,
    (state) => state.threadId,
);

export const agentsStateSelector: (state: RootState) => RootState["messages"]["agentsState"] = createSelector(
    messagesSliceSelector,
    (state) => {
        return state.agentsState;
    },
);

export const conversationMessagesSelector: (state: RootState) => IChatConversationLocalItem[] =
    createSelector(messagesSliceSelector, (state) => {
        const data = state.conversationsData[state.currentConversation?.localId ?? ""];
        return data?.order.map((id) => data.items[id]) ?? [];
    });

export const conversationMessagesByIdSelector: (
    state: RootState,
    conversationId?: string,
) => IChatConversationLocalItem[] = createSelector(
    [messagesSliceSelector, (_state: RootState, conversationId?: string) => conversationId],
    (state, conversationId) => {
        const data = state.conversationsData[conversationId ?? ""];
        if (!data) {
            return [];
        }

        return data.order.map((id) => data.items[id]);
    },
);

const EMPTY_TRACE: IChatConversationResponseTrace = {
    steps: [],
    detailsByStepId: {},
    responseDetails: [],
};

/**
 * The "Interaction Intelligence" trace of one response of the current conversation. Empty until the
 * turn's steps have streamed in.
 */
export const interactionTraceByResponseIdSelector: (
    state: RootState,
    responseId: string,
) => IChatConversationResponseTrace = createSelector(
    [messagesSliceSelector, (_state: RootState, responseId: string) => responseId],
    (state, responseId) => {
        const data = state.conversationsData[state.currentConversation?.localId ?? ""];
        return data?.interactionTrace?.[responseId] ?? EMPTY_TRACE;
    },
);

export const conversationSelector: (state: RootState) => IChatConversationLocal | undefined = createSelector(
    messagesSliceSelector,
    (state) => state.currentConversation,
);

export const selectedAgentIdSelector: (state: RootState) => string | undefined = createSelector(
    messagesSliceSelector,
    (state) => state.selectedAgentId,
);

export const selectedEffortSelector: (state: RootState) => GenAIChatEffort = createSelector(
    messagesSliceSelector,
    (state) => {
        if (!state.currentConversation) {
            return state.selectedEffort;
        }
        return state.conversationsData[state.currentConversation.localId]?.reasoningEffort ?? DEFAULT_EFFORT;
    },
);

export const conversationEffortSelector = (state: RootState, conversationLocalId?: string): GenAIChatEffort =>
    state[messagesSliceName].conversationsData[conversationLocalId ?? ""]?.reasoningEffort ?? DEFAULT_EFFORT;

export const agentsSelector = createSelector(messagesSliceSelector, (state) => state.agents);

export const agentsAvailableSelector: (state: RootState) => boolean | undefined = createSelector(
    agentsSelector,
    (agents) => (agents ? agents.length > 0 : undefined),
);

export const conversationByIdSelector: (
    state: RootState,
    conversationId: string,
) => IChatConversationLocal | undefined = createSelector(
    [messagesSliceSelector, (_state: RootState, conversationId: string) => conversationId],
    (state, conversationId) =>
        state.conversations?.find((conversation) => conversation.localId === conversationId),
);

export const conversationByIdOrLocalIdSelector: (
    state: RootState,
    conversationId: string,
) => IChatConversationLocal | undefined = createSelector(
    [messagesSliceSelector, (_state: RootState, conversationId: string) => conversationId],
    (state, conversationId) =>
        [state.currentConversation, ...(state.conversations ?? [])].find(
            (conversation) => conversation?.id === conversationId || conversation?.localId === conversationId,
        ),
);

export const conversationsSelector: (state: RootState) => IChatConversationLocal[] | undefined =
    createSelector(messagesSliceSelector, (state) => state.conversations);

export const conversationsLoadedSelector: (state: RootState) => boolean = createSelector(
    messagesSliceSelector,
    (state) => state.conversationsLoaded,
);

export const refocusSelector: (state: RootState) => number = createSelector(
    messagesSliceSelector,
    (state) => state.refocus,
);

/**
 * State of the answer to the last question of the current conversation.
 *
 * @alpha
 */
export type GenAiConversationAnswerStatus =
    | "idle"
    | "answering"
    | "loading"
    | "pending"
    | "ready"
    | "stopped"
    | "error";

/**
 * Last question of the current conversation and the state of its answer.
 *
 * @alpha
 */
export type GenAiConversationStatus = {
    /**
     * Text of the last text message of the user. Undefined when the conversation has no text question.
     * An answer to a clarifying question is not a question: the text question before it stays the
     * last question, and the clarifying turn counts among its answers.
     */
    lastQuestion: string | undefined;
    /**
     * `idle` when there is no question, `answering` while the assistant responds,
     * `loading` while the conversation loads, restores or clears,
     * `stopped` when the user cancelled the last answer, `error` when the answer failed,
     * `ready` when a complete answer is available, `pending` when the question has no
     * complete answer and none of the other states applies.
     */
    status: GenAiConversationAnswerStatus;
};

function getQuestionText(item: IChatConversationLocalItem): string | undefined {
    return item.role === "user" && item.content.type === "text" ? item.content.text : undefined;
}

export const conversationStatusSelector: (state: RootState) => GenAiConversationStatus = createSelector(
    conversationMessagesSelector,
    asyncProcessSelector,
    (items, asyncProcess) => {
        const lastQuestionIndex = items.reduce(
            (found, item, index) => (getQuestionText(item) === undefined ? found : index),
            -1,
        );
        if (lastQuestionIndex < 0) {
            return { lastQuestion: undefined, status: "idle" };
        }
        const lastQuestion = getQuestionText(items[lastQuestionIndex]);
        if (asyncProcess === "evaluating") {
            return { lastQuestion, status: "answering" };
        }
        if (asyncProcess) {
            return { lastQuestion, status: "loading" };
        }
        const answers = items.slice(lastQuestionIndex + 1).filter((item) => item.role === "assistant");
        if (answers.some((item) => item.cancelled)) {
            return { lastQuestion, status: "stopped" };
        }
        if (answers.some((item) => item.content.type === "error")) {
            return { lastQuestion, status: "error" };
        }
        return { lastQuestion, status: answers.some((item) => item.complete) ? "ready" : "pending" };
    },
);
