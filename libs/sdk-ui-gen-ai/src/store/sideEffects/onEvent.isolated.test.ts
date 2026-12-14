// (C) 2026 GoodData Corporation

import { runSaga, stdChannel } from "redux-saga";
import { describe, expect, it, vi } from "vitest";

import {
    type GenAIAgent,
    type IChatConversationLocalContent,
    type IChatConversationLocalItem,
    makeUserItem,
} from "../../model.js";
import { setFullscreenAction } from "../chatWindow/chatWindowSlice.js";
import { type ChatEvent } from "../events.js";
import {
    evaluateMessageCompleteAction,
    evaluateMessageStreamingAction,
    filledFormAction,
    newMessageAction,
    saveVisualizationErrorAction,
    saveVisualizationSuccessAction,
    setAgentsAction,
} from "../messages/messagesSlice.js";

import {
    onClarificationQuestionsAnswered,
    onEvaluateMessageComplete,
    onEvaluateMessageStreaming,
    onEvent,
    onFullscreenChanged,
    onNewConversationStarted,
    onNewMessage,
    onSaveVisualizationError,
    onSaveVisualizationSuccess,
} from "./onEvent.js";

vi.mock("../chatWindow/chatWindowSelectors.js", () => ({
    agentSwitchingActiveSelector: (state: TestState) => !state.isPreview,
    isOpenSelector: (state: TestState) => state.isOpen ?? true,
}));

vi.mock("../messages/messagesSelectors.js", () => ({
    agentsSelector: (state: TestState) => state.agents,
    agentsStateSelector: (state: TestState) => state.agentsState ?? "loaded",
    selectedAgentIdSelector: (state: TestState) => state.selectedAgentId,
    conversationMessagesSelector: (state: TestState) => state.messages,
    conversationMessagesByIdSelector: (state: TestState, conversationId: string) =>
        state.messagesByConversation?.[conversationId] ?? [],
    conversationByIdOrLocalIdSelector: (state: TestState, conversationId: string) =>
        state.conversations?.find(
            (conversation) => conversation.localId === conversationId || conversation.id === conversationId,
        ),
    conversationSelector: (state: TestState) => state.conversations?.[0],
    threadIdSelector: (state: TestState) => state.threadId,
}));

type TestState = {
    messages: IChatConversationLocalItem[];
    threadId: string;
    messagesByConversation?: Record<string, IChatConversationLocalItem[]>;
    conversations?: { id: string; localId: string; agentId?: string }[];
    agents?: GenAIAgent[];
    agentsState?: "pending" | "loading" | "loaded";
    isOpen?: boolean;
    isPreview?: boolean;
    selectedAgentId?: string;
};

describe.each(["success", "error"] as const)("visualization save %s events", (outcome) => {
    const origin = { id: "origin-thread", localId: "origin-local" };
    const selected = { id: "selected-thread", localId: "selected-local" };

    it.each([
        {
            name: "originating conversation in the background",
            conversationId: origin.localId,
            conversations: [selected, origin],
            expectedThreadId: origin.id,
        },
        {
            name: "originating conversation still selected",
            conversationId: origin.localId,
            conversations: [origin],
            expectedThreadId: origin.id,
        },
        {
            name: "unknown originating conversation",
            conversationId: "unknown-origin",
            conversations: [selected, origin],
            expectedThreadId: undefined,
        },
        {
            name: "missing originating conversation ID",
            conversationId: undefined,
            conversations: [selected, origin],
            expectedThreadId: "selected-thread",
        },
        {
            name: "empty originating conversation ID",
            conversationId: "",
            conversations: [{ ...selected, localId: "" }, origin],
            expectedThreadId: "selected-thread",
        },
        {
            name: "originating conversation without a server ID",
            conversationId: origin.localId,
            conversations: [selected, { ...origin, id: "" }],
            expectedThreadId: undefined,
        },
        {
            name: "no conversation metadata",
            conversationId: origin.localId,
            conversations: [],
            expectedThreadId: undefined,
        },
    ])(
        "uses only the origin's server ID with $name",
        async ({ conversationId, conversations, expectedThreadId }) => {
            const dispatch = vi.fn<(event: ChatEvent) => void>();
            const options = {
                context: { eventDispatcher: { dispatch } },
                getState: (): TestState => ({
                    messages: [],
                    threadId: "stale-global-thread",
                    conversations,
                }),
            };
            const payload = {
                assistantMessageId: "assistant-message-id",
                visualizationId: "draft-visualization-id",
                conversationId,
            };
            const error = { name: "SaveError", message: "Could not save visualization" };

            if (outcome === "success") {
                await runSaga(
                    options,
                    onSaveVisualizationSuccess,
                    saveVisualizationSuccessAction({
                        ...payload,
                        savedVisualizationId: "saved-visualization-id",
                        explore: false,
                    }),
                ).toPromise();
            } else {
                await runSaga(
                    options,
                    onSaveVisualizationError,
                    saveVisualizationErrorAction({ ...payload, error }),
                ).toPromise();
            }

            expect(dispatch).toHaveBeenCalledExactlyOnceWith(
                outcome === "success"
                    ? {
                          type: "chatSaveVisualizationSuccess",
                          threadId: expectedThreadId,
                          savedVisualizationId: "saved-visualization-id",
                      }
                    : {
                          type: "chatSaveVisualizationError",
                          threadId: expectedThreadId,
                          errorMessage: error.message,
                          errorType: error.name,
                      },
            );
        },
    );
});

describe("new conversation events", () => {
    it("reports the new conversation without the thread of the one left", async () => {
        const dispatch = vi.fn<(event: ChatEvent) => void>();
        const fresh = { id: "", localId: "fresh-local" };

        await runSaga(
            {
                context: { eventDispatcher: { dispatch } },
                getState: (): TestState => ({
                    messages: [],
                    threadId: "left-thread",
                    conversations: [fresh],
                }),
            },
            onNewConversationStarted,
        ).toPromise();

        expect(dispatch).toHaveBeenCalledExactlyOnceWith({
            type: "chatConversationChanged",
            threadId: undefined,
            conversation: fresh,
        });
    });
});

describe("mode change events", () => {
    function setup(modeProp?: "docked" | "fullscreen") {
        const dispatch = vi.fn<(event: ChatEvent) => void>();
        let mode = modeProp;
        const optionsDispatcher = {
            getMode: () => mode,
            setMode: (next: "docked" | "fullscreen") => {
                mode = next;
            },
        };
        const setFullscreen = (isFullscreen: boolean) =>
            runSaga(
                {
                    context: { eventDispatcher: { dispatch }, optionsDispatcher },
                    getState: (): TestState => ({ messages: [], threadId: "thread-id" }),
                },
                onFullscreenChanged,
                setFullscreenAction({ isFullscreen }),
            ).toPromise();
        const modes = () =>
            dispatch.mock.calls.map(([event]) => (event.type === "onModeChange" ? event.mode : event.type));

        return { setFullscreen, modes, applyModeProp: optionsDispatcher.setMode };
    }

    it("reports each change once", async () => {
        const { setFullscreen, modes } = setup();

        await setFullscreen(true);
        await setFullscreen(true);
        await setFullscreen(false);

        expect(modes()).toEqual(["fullscreen", "docked"]);
    });

    it("does not report a change that follows the mode prop", async () => {
        const { setFullscreen, modes, applyModeProp } = setup("docked");

        applyModeProp("fullscreen");
        await setFullscreen(true);

        expect(modes()).toEqual([]);
    });

    it("reports a change back to the mode of an unchanged mode prop", async () => {
        const { setFullscreen, modes } = setup("docked");

        await setFullscreen(true);
        await setFullscreen(false);

        expect(modes()).toEqual(["fullscreen", "docked"]);
    });
});

const clarificationMessage = {
    id: "interaction-id",
    localId: "local-id",
    role: "assistant",
    content: {
        type: "multipart",
        parts: [
            {
                type: "clarifyingQuestions",
                questions: [
                    {
                        text: "Which region?",
                        control: {
                            options: [{ text: "East" }, { text: "West" }],
                        },
                    },
                ],
            },
        ],
    },
} as IChatConversationLocalItem;

const state: TestState = {
    messages: [clarificationMessage],
    threadId: "thread-id",
    messagesByConversation: { "thread-id": [clarificationMessage] },
};

describe("user message events", () => {
    describe.each(["text", "clarifyingAnswers"] as const)("%s conversation identity", (type) => {
        it.each([
            { id: "", expectedThreadId: undefined },
            { id: "current-thread", expectedThreadId: "current-thread" },
        ])("does not reuse the previous thread for conversation '$id'", async ({ id, expectedThreadId }) => {
            const dispatch = vi.fn<(event: ChatEvent) => void>();
            const conversation = { id, localId: "new-local-conversation" };

            await runSaga(
                {
                    context: { eventDispatcher: { dispatch } },
                    getState: () => ({
                        ...state,
                        threadId: "previous-thread",
                        conversations: [conversation],
                    }),
                },
                onNewMessage,
                newMessageAction(
                    makeUserItem(
                        type === "text"
                            ? { type, text: "Explain my data" }
                            : { type, questionsItemId: "questions", answers: [] },
                    ),
                ),
            ).toPromise();

            expect(dispatch).toHaveBeenCalledExactlyOnceWith(
                expect.objectContaining({
                    type: type === "text" ? "chatUserMessage" : "chatUserAnswers",
                    conversationId: conversation.localId,
                    threadId: expectedThreadId,
                }),
            );
        });
    });

    it.each(["text", "clarifyingAnswers"] as const)(
        "includes the stable local conversation ID for %s before a server thread exists",
        async (type) => {
            const dispatch = vi.fn<(event: ChatEvent) => void>();
            const conversation = { id: "", localId: "local-conversation" };

            await runSaga(
                {
                    context: { eventDispatcher: { dispatch } },
                    getState: () => ({ ...state, threadId: undefined, conversations: [conversation] }),
                },
                onNewMessage,
                newMessageAction(
                    makeUserItem(
                        type === "text"
                            ? { type, text: "Edit this dashboard" }
                            : { type, questionsItemId: "questions", answers: [] },
                    ),
                ),
            ).toPromise();

            expect(dispatch).toHaveBeenCalledExactlyOnceWith(
                expect.objectContaining({
                    type: type === "text" ? "chatUserMessage" : "chatUserAnswers",
                    conversationId: conversation.localId,
                    threadId: undefined,
                }),
            );
        },
    );
});

describe("clarification question events", () => {
    it("reports questions from the originating conversation even when another one is active", async () => {
        const dispatch = vi.fn<(event: ChatEvent) => void>();
        const backgroundState: TestState = {
            messages: [],
            threadId: "unrelated-thread",
            messagesByConversation: { "local-conversation": [clarificationMessage] },
            conversations: [{ id: "origin-thread", localId: "local-conversation" }],
        };

        await runSaga(
            {
                context: { eventDispatcher: { dispatch } },
                getState: () => backgroundState,
            },
            onEvaluateMessageStreaming,
            evaluateMessageStreamingAction({
                assistantMessageId: clarificationMessage.localId,
                conversationId: "local-conversation",
            }),
        ).toPromise();

        expect(dispatch).toHaveBeenCalledWith(
            expect.objectContaining({
                type: "chatClarificationQuestions",
                threadId: "origin-thread",
                interactionId: clarificationMessage.id,
            }),
        );
    });

    it("emits structured user answers", async () => {
        const dispatch = vi.fn<(event: ChatEvent) => void>();
        const answers = [
            {
                questionIndex: 0,
                questionText: "Which region?",
                answer: {
                    type: "singleChoice" as const,
                    optionIndex: 1,
                    optionText: "West",
                },
            },
            {
                questionIndex: 2,
                questionText: "Which year?",
                answer: {
                    type: "singleChoice" as const,
                    optionIndex: 0,
                    optionText: "2026",
                },
            },
        ];

        await runSaga(
            {
                context: { eventDispatcher: { dispatch } },
                getState: () => state,
            },
            onNewMessage,
            newMessageAction(
                makeUserItem({
                    type: "clarifyingAnswers",
                    questionsItemId: clarificationMessage.id,
                    answers,
                }),
            ),
        ).toPromise();

        expect(dispatch).toHaveBeenCalledWith({
            type: "chatUserAnswers",
            threadId: "thread-id",
            interactionId: "interaction-id",
            answers,
        });
    });

    it("emits presentation before an answer and does not emit it again on completion", async () => {
        const dispatch = vi.fn<(event: ChatEvent) => void>();
        const sagaOptions = {
            context: { eventDispatcher: { dispatch } },
            getState: () => state,
        };

        await runSaga(
            sagaOptions,
            onEvaluateMessageStreaming,
            evaluateMessageStreamingAction({
                assistantMessageId: clarificationMessage.localId,
                content: clarificationMessage.content as IChatConversationLocalContent,
                interactionId: clarificationMessage.id,
                conversationId: "thread-id",
                threadId: "thread-id",
            }),
        ).toPromise();
        await runSaga(
            sagaOptions,
            onClarificationQuestionsAnswered,
            filledFormAction({
                assistantMessageId: clarificationMessage.localId,
                responses: { "Which region?": "East" },
            }),
        ).toPromise();
        await runSaga(
            sagaOptions,
            onEvaluateMessageComplete,
            evaluateMessageCompleteAction({
                assistantMessageId: clarificationMessage.localId,
                conversationId: "thread-id",
                threadId: "thread-id",
            }),
        ).toPromise();

        expect(dispatch).toHaveBeenNthCalledWith(1, {
            type: "chatClarificationQuestions",
            interactionId: "interaction-id",
            threadId: "thread-id",
            questions: [
                {
                    text: "Which region?",
                    control: {
                        type: "singleChoice",
                        options: [{ text: "East" }, { text: "West" }],
                    },
                },
            ],
        });
        expect(dispatch).toHaveBeenNthCalledWith(
            2,
            expect.objectContaining({
                type: "chatClarificationQuestions",
                responses: { "Which region?": "East" },
            }),
        );
        expect(dispatch).toHaveBeenNthCalledWith(
            3,
            expect.objectContaining({
                type: "chatAssistantMessage",
            }),
        );
        expect(dispatch).toHaveBeenCalledTimes(3);
    });

    it.each([
        ["submitted", { "Which region?": "East" }],
        ["cancelled", null],
    ])("emits %s responses", async (_state, responses) => {
        const dispatch = vi.fn<(event: ChatEvent) => void>();

        await runSaga(
            {
                context: { eventDispatcher: { dispatch } },
                getState: () => state,
            },
            onClarificationQuestionsAnswered,
            filledFormAction({
                assistantMessageId: clarificationMessage.localId,
                responses,
            }),
        ).toPromise();

        expect(dispatch).toHaveBeenCalledWith(
            expect.objectContaining({
                type: "chatClarificationQuestions",
                interactionId: "interaction-id",
                responses,
            }),
        );
    });
});

describe("assistant message events", () => {
    describe("agent loading", () => {
        const agent: GenAIAgent = { id: "responding-agent", title: "Responding agent" };
        const skills = [{ name: "dashboard_builder", title: "Build dashboard" }];
        const message = {
            ...clarificationMessage,
            agentId: agent.id,
            content: { type: "skillsActivated", skills },
        } as IChatConversationLocalItem;

        it.each([
            { agentsState: "pending" as const, isOpen: true },
            { agentsState: "loading" as const, isOpen: true },
            { agentsState: "loading" as const, isOpen: false },
        ])(
            "preserves streaming order and ownership while agents are $agentsState (open: $isOpen)",
            async ({ agentsState, isOpen }) => {
                const channel = stdChannel();
                const dispatch = vi.fn<(event: ChatEvent) => void>();
                let state: TestState = {
                    messages: [message],
                    threadId: "origin-thread",
                    conversations: [{ id: "origin-thread", localId: "origin-local" }],
                    messagesByConversation: { "origin-local": [message] },
                    agentsState,
                    isOpen,
                };
                const task = runSaga(
                    { channel, context: { eventDispatcher: { dispatch } }, getState: () => state },
                    onEvent,
                );
                const payload = { assistantMessageId: message.localId, conversationId: "origin-local" };

                try {
                    channel.put(evaluateMessageStreamingAction(payload));
                    state = {
                        ...state,
                        messagesByConversation: {
                            "origin-local": [{ ...message, content: { type: "text", text: "Done" } }],
                        },
                    };
                    channel.put(evaluateMessageCompleteAction({ ...payload, responseCompleted: true }));
                    expect(dispatch).not.toHaveBeenCalled();

                    state = {
                        messages: [],
                        threadId: "unrelated-thread",
                        conversations: [{ id: "unrelated-thread", localId: "unrelated-local" }],
                        agentsState: "loaded",
                        agents: [agent],
                    };
                    channel.put(setAgentsAction({ agents: [agent] }));

                    expect(dispatch).toHaveBeenNthCalledWith(1, {
                        type: "chatAssistantMessage",
                        interactionId: message.id,
                        threadId: "origin-thread",
                        useCase: "GENERAL",
                        agent,
                        skills,
                    });
                    expect(dispatch).toHaveBeenNthCalledWith(
                        2,
                        expect.objectContaining({
                            type: "chatAssistantMessage",
                            interactionId: message.id,
                            threadId: "origin-thread",
                            agent,
                            responseCompleted: true,
                        }),
                    );
                    expect(dispatch).toHaveBeenCalledTimes(2);
                } finally {
                    task.cancel();
                    await task.toPromise();
                }
            },
        );

        it("emits service errors without waiting for agent loading", async () => {
            const dispatch = vi.fn<(event: ChatEvent) => void>();
            const error = {
                type: "error" as const,
                message: "The AI service is temporarily unavailable",
                code: 503,
            };
            const task = runSaga(
                {
                    channel: stdChannel(),
                    context: { eventDispatcher: { dispatch } },
                    getState: (): TestState => ({
                        messages: [{ ...message, content: error }],
                        threadId: "origin-thread",
                        agentsState: "loading",
                    }),
                },
                onEvaluateMessageComplete,
                evaluateMessageCompleteAction({ assistantMessageId: message.localId, conversationId: "" }),
            );

            try {
                expect(dispatch).toHaveBeenCalledExactlyOnceWith(
                    expect.objectContaining({ type: "chatAssistantMessage", useCase: "INVALID", error }),
                );
            } finally {
                task.cancel();
                await task.toPromise();
            }
        });

        it.each([
            { agentsState: "pending" as const, agents: undefined },
            { agentsState: "loading" as const, agents: undefined },
            { agentsState: "pending" as const, agents: [agent] },
            { agentsState: "loading" as const, agents: [agent] },
        ])(
            "emits cancellation without waiting while agents are $agentsState",
            async ({ agentsState, agents }) => {
                const dispatch = vi.fn<(event: ChatEvent) => void>();
                const task = runSaga(
                    {
                        channel: stdChannel(),
                        context: { eventDispatcher: { dispatch } },
                        getState: (): TestState => ({
                            messages: [message],
                            threadId: "origin-thread",
                            agentsState,
                            agents,
                        }),
                    },
                    onEvaluateMessageComplete,
                    evaluateMessageCompleteAction({
                        assistantMessageId: message.localId,
                        conversationId: "",
                        cancelled: true,
                        responseCompleted: true,
                    }),
                );

                try {
                    expect(task.isRunning()).toBe(false);
                    await task.toPromise();
                    expect(dispatch).toHaveBeenCalledExactlyOnceWith({
                        type: "chatAssistantMessage",
                        interactionId: message.id,
                        useCase: "GENERAL",
                        agent: agents?.[0],
                        skills,
                        threadId: undefined,
                        cancelled: true,
                    });
                } finally {
                    task.cancel();
                }
            },
        );

        it("finishes successful responses after agent load failure", async () => {
            const channel = stdChannel();
            const dispatch = vi.fn<(event: ChatEvent) => void>();
            let state: TestState = { messages: [message], threadId: "origin-thread", agentsState: "loading" };
            const task = runSaga(
                { channel, context: { eventDispatcher: { dispatch } }, getState: () => state },
                onEvaluateMessageComplete,
                evaluateMessageCompleteAction({
                    assistantMessageId: message.localId,
                    conversationId: "",
                }),
            );

            try {
                expect(dispatch).not.toHaveBeenCalled();
                state = { ...state, agentsState: "loaded", agents: [] };
                channel.put(setAgentsAction({ agents: [] }));
                await task.toPromise();
                expect(dispatch).toHaveBeenCalledExactlyOnceWith(
                    expect.objectContaining({
                        type: "chatAssistantMessage",
                        agent: undefined,
                    }),
                );
            } finally {
                task.cancel();
            }
        });

        it.each([
            { name: "preview", isPreview: true, agentsState: "pending" as const },
            { name: "preview with an in-flight load", isPreview: true, agentsState: "loading" as const },
            { name: "closed chat without a load", isOpen: false, agentsState: "pending" as const },
            { name: "terminal load", agentsState: "loaded" as const },
        ])("does not wait in $name", async (testCase) => {
            const dispatch = vi.fn<(event: ChatEvent) => void>();
            const task = runSaga(
                {
                    context: { eventDispatcher: { dispatch } },
                    getState: (): TestState => ({
                        messages: [message],
                        threadId: "origin-thread",
                        ...testCase,
                    }),
                },
                onEvaluateMessageStreaming,
                evaluateMessageStreamingAction({ assistantMessageId: message.localId, conversationId: "" }),
            );
            try {
                expect(task.isRunning()).toBe(false);
                await task.toPromise();
                expect(dispatch).toHaveBeenCalledOnce();
            } finally {
                task.cancel();
            }
        });

        it("cancels the attribution wait without emitting a late event", async () => {
            const channel = stdChannel();
            const dispatch = vi.fn<(event: ChatEvent) => void>();
            let state: TestState = { messages: [message], threadId: "origin-thread", agentsState: "loading" };
            const task = runSaga(
                { channel, context: { eventDispatcher: { dispatch } }, getState: () => state },
                onEvaluateMessageStreaming,
                evaluateMessageStreamingAction({ assistantMessageId: message.localId, conversationId: "" }),
            );

            task.cancel();
            await task.toPromise();
            state = { ...state, agentsState: "loaded", agents: [agent] };
            channel.put(setAgentsAction({ agents: [agent] }));
            expect(dispatch).not.toHaveBeenCalled();
        });

        it("does not wait without a responding agent ID", async () => {
            const dispatch = vi.fn<(event: ChatEvent) => void>();
            const task = runSaga(
                {
                    context: { eventDispatcher: { dispatch } },
                    getState: (): TestState => ({
                        messages: [{ ...message, agentId: undefined }],
                        threadId: "origin-thread",
                        agentsState: "loading",
                    }),
                },
                onEvaluateMessageStreaming,
                evaluateMessageStreamingAction({ assistantMessageId: message.localId, conversationId: "" }),
            );

            try {
                expect(task.isRunning()).toBe(false);
                await task.toPromise();
                expect(dispatch).toHaveBeenCalledExactlyOnceWith(
                    expect.objectContaining({ agent: undefined }),
                );
            } finally {
                task.cancel();
            }
        });
    });

    describe.each(["completion", "streaming"] as const)("%s agent details", (kind) => {
        const supportedAgent: GenAIAgent = {
            id: "dashboard-agent",
            title: "Dashboard agent",
            description: "Builds and edits dashboards",
            effectiveSkills: ["dashboard_builder", "dashboard_editor"],
        };
        const unsupportedAgent: GenAIAgent = {
            id: "other-agent",
            title: "Other agent",
            effectiveSkills: ["alert"],
        };
        const origin = { id: "origin-thread", localId: "origin-local", agentId: supportedAgent.id };
        const selected = { id: "selected-thread", localId: "selected-local", agentId: unsupportedAgent.id };

        it.each<{
            name: string;
            conversationId?: string;
            conversations?: TestState["conversations"];
            agents?: GenAIAgent[];
            selectedAgentId?: string;
            agentId?: string;
            expectedAgent: GenAIAgent | undefined;
        }>([
            { name: "agent with dashboard skills", expectedAgent: supportedAgent },
            {
                name: "agent without dashboard skills",
                agentId: unsupportedAgent.id,
                conversations: [{ ...origin, agentId: unsupportedAgent.id }],
                selectedAgentId: supportedAgent.id,
                expectedAgent: unsupportedAgent,
            },
            {
                name: "unknown responding agent",
                agentId: "unknown-agent",
                conversations: [{ ...origin, agentId: "unknown-agent" }],
                expectedAgent: undefined,
            },
            { name: "unloaded agents", agents: undefined, expectedAgent: undefined },
            { name: "empty agents", agents: [], expectedAgent: undefined },
            {
                name: "selected conversation without an agent ID",
                agentId: unsupportedAgent.id,
                conversations: [{ ...origin, agentId: undefined }],
                expectedAgent: unsupportedAgent,
            },
            {
                name: "no origin with a selected conversation agent",
                conversationId: undefined,
                expectedAgent: supportedAgent,
            },
            {
                name: "no origin or selected conversation",
                agentId: unsupportedAgent.id,
                conversationId: undefined,
                conversations: [],
                expectedAgent: unsupportedAgent,
            },
            {
                name: "unknown responding and selected agent",
                agentId: "unknown-agent",
                conversationId: undefined,
                conversations: [],
                selectedAgentId: "unknown-agent",
                expectedAgent: undefined,
            },
            {
                name: "no agent ID",
                agentId: undefined,
                conversationId: undefined,
                conversations: [],
                selectedAgentId: undefined,
                expectedAgent: undefined,
            },
            {
                name: "background conversation with its own agent",
                conversations: [selected, origin],
                expectedAgent: supportedAgent,
            },
            {
                name: "background conversation without an agent ID",
                conversations: [selected, { ...origin, agentId: undefined }],
                expectedAgent: supportedAgent,
            },
            {
                name: "unknown origin with a selected conversation",
                conversationId: "unknown-origin",
                expectedAgent: supportedAgent,
            },
            {
                name: "unknown origin without a selected conversation",
                conversationId: "unknown-origin",
                conversations: [],
                expectedAgent: supportedAgent,
            },
            {
                name: "origin identified by server ID",
                conversationId: origin.id,
                conversations: [selected, origin],
                expectedAgent: supportedAgent,
            },
            {
                name: "selection changed to an unsupported agent during the response",
                conversations: [{ ...origin, agentId: unsupportedAgent.id }],
                expectedAgent: supportedAgent,
            },
            {
                name: "selection changed to a supported agent during the response",
                agentId: unsupportedAgent.id,
                selectedAgentId: supportedAgent.id,
                expectedAgent: unsupportedAgent,
            },
            {
                name: "missing response agent despite a known selection",
                agentId: undefined,
                expectedAgent: undefined,
            },
        ])("includes only the responding agent for $name", async (testCase) => {
            const dispatch = vi.fn<(event: ChatEvent) => void>();
            const { conversationId, agentId } = {
                conversationId: origin.localId,
                agentId: supportedAgent.id,
                ...testCase,
            };
            const message = {
                ...clarificationMessage,
                agentId,
                content: {
                    type: "skillsActivated",
                    skills: [{ name: "dashboard_builder", title: "Build dashboard" }],
                },
            } as IChatConversationLocalItem;
            const options = {
                context: { eventDispatcher: { dispatch } },
                getState: (): TestState => ({
                    messages: [message],
                    threadId: "selected-thread",
                    conversations: [origin],
                    agents: [supportedAgent, unsupportedAgent],
                    selectedAgentId: unsupportedAgent.id,
                    ...testCase,
                    messagesByConversation: { [conversationId ?? ""]: [message] },
                }),
            };
            const payload = { assistantMessageId: message.localId, conversationId };

            if (kind === "streaming") {
                await runSaga(
                    options,
                    onEvaluateMessageStreaming,
                    evaluateMessageStreamingAction(payload),
                ).toPromise();
            } else {
                await runSaga(
                    options,
                    onEvaluateMessageComplete,
                    evaluateMessageCompleteAction(payload),
                ).toPromise();
            }

            expect(dispatch).toHaveBeenCalledExactlyOnceWith(
                expect.objectContaining({
                    type: "chatAssistantMessage",
                    agent: testCase.expectedAgent,
                }),
            );
        });
    });

    describe.each(["skills", "clarification", "completion", "cancellation"] as const)(
        "%s conversation identity",
        (kind) => {
            it.each(["origin-thread", undefined])(
                "does not substitute a local ID when metadata is missing (threadId: %s)",
                async (threadId) => {
                    const dispatch = vi.fn<(event: ChatEvent) => void>();
                    const message =
                        kind === "skills"
                            ? ({
                                  ...clarificationMessage,
                                  content: {
                                      type: "skillsActivated",
                                      skills: [{ name: "dashboard_builder", title: "Build dashboard" }],
                                  },
                              } as IChatConversationLocalItem)
                            : clarificationMessage;
                    const options = {
                        context: { eventDispatcher: { dispatch } },
                        getState: () => ({
                            messages: [],
                            threadId: "unrelated-thread",
                            conversations: [{ id: "unrelated-thread", localId: "other-conversation" }],
                            messagesByConversation: { "local-conversation": [message] },
                        }),
                    };
                    const payload = {
                        assistantMessageId: message.localId,
                        conversationId: "local-conversation",
                        threadId,
                    };

                    if (kind === "skills" || kind === "clarification") {
                        await runSaga(
                            options,
                            onEvaluateMessageStreaming,
                            evaluateMessageStreamingAction(payload),
                        ).toPromise();
                    } else {
                        await runSaga(
                            options,
                            onEvaluateMessageComplete,
                            evaluateMessageCompleteAction({ ...payload, cancelled: kind === "cancellation" }),
                        ).toPromise();
                    }

                    expect(dispatch).toHaveBeenCalledExactlyOnceWith(
                        expect.objectContaining({
                            type:
                                kind === "clarification"
                                    ? "chatClarificationQuestions"
                                    : "chatAssistantMessage",
                            interactionId: message.id,
                            threadId,
                        }),
                    );
                },
            );
        },
    );

    it.each(["dashboard_builder", "dashboard_editor"] as const)(
        "reports %s activation while the skill item is still streaming",
        async (name) => {
            const dispatch = vi.fn<(event: ChatEvent) => void>();
            const message = {
                ...clarificationMessage,
                content: { type: "skillsActivated", skills: [{ name, title: name }] },
            } as IChatConversationLocalItem;

            await runSaga(
                {
                    context: { eventDispatcher: { dispatch } },
                    getState: () => ({
                        messages: [],
                        threadId: "unrelated-thread",
                        messagesByConversation: { "local-conversation": [message] },
                        conversations: [{ id: "origin-thread", localId: "local-conversation" }],
                    }),
                },
                onEvaluateMessageStreaming,
                evaluateMessageStreamingAction({
                    assistantMessageId: message.localId,
                    conversationId: "local-conversation",
                }),
            ).toPromise();

            expect(dispatch).toHaveBeenCalledExactlyOnceWith({
                type: "chatAssistantMessage",
                interactionId: message.id,
                threadId: "origin-thread",
                useCase: "GENERAL",
                skills: [{ name, title: name }],
            });
        },
    );

    it("does not report ordinary streamed text as a completed assistant message", async () => {
        const dispatch = vi.fn<(event: ChatEvent) => void>();
        const message = {
            ...clarificationMessage,
            content: { type: "text", text: "Working" },
        } as IChatConversationLocalItem;

        await runSaga(
            {
                context: { eventDispatcher: { dispatch } },
                getState: () => ({ ...state, messagesByConversation: { "thread-id": [message] } }),
            },
            onEvaluateMessageStreaming,
            evaluateMessageStreamingAction({
                assistantMessageId: message.localId,
                conversationId: "thread-id",
            }),
        ).toPromise();

        expect(dispatch).not.toHaveBeenCalled();
    });

    it.each([false, true])(
        "emits completion after the active conversation switches (cancelled: %s)",
        async (cancelled) => {
            const dispatch = vi.fn<(event: ChatEvent) => void>();
            const backgroundState: TestState = {
                messages: [],
                threadId: "unrelated-thread",
                messagesByConversation: { "local-conversation": [clarificationMessage] },
                conversations: [{ id: "origin-thread", localId: "local-conversation" }],
            };

            await runSaga(
                {
                    context: { eventDispatcher: { dispatch } },
                    getState: () => backgroundState,
                },
                onEvaluateMessageComplete,
                evaluateMessageCompleteAction({
                    assistantMessageId: clarificationMessage.localId,
                    conversationId: "local-conversation",
                    cancelled,
                }),
            ).toPromise();

            expect(dispatch).toHaveBeenCalledExactlyOnceWith({
                type: "chatAssistantMessage",
                interactionId: clarificationMessage.id,
                useCase: "GENERAL",
                skills: undefined,
                threadId: "origin-thread",
                conversationId: "local-conversation",
                ...(cancelled ? { cancelled: true } : {}),
            });
        },
    );

    it.each(["local-conversation", "unknown-origin", ""])(
        "preserves an unthreaded failure's origin after switching chats: %s",
        async (conversationId) => {
            const dispatch = vi.fn<(event: ChatEvent) => void>();
            const message = {
                ...clarificationMessage,
                content: { type: "error", code: 503, message: "Unavailable" },
            } as IChatConversationLocalItem;

            await runSaga(
                {
                    context: { eventDispatcher: { dispatch } },
                    getState: (): TestState => ({
                        messages: [message],
                        threadId: "unrelated-thread",
                        messagesByConversation: { [conversationId]: [message] },
                        conversations: [
                            { id: "unrelated-thread", localId: "selected-local" },
                            { id: "", localId: "local-conversation" },
                        ],
                    }),
                },
                onEvaluateMessageComplete,
                evaluateMessageCompleteAction({
                    assistantMessageId: message.localId,
                    conversationId,
                }),
            ).toPromise();

            expect(dispatch).toHaveBeenCalledExactlyOnceWith(
                expect.objectContaining({
                    type: "chatAssistantMessage",
                    useCase: "INVALID",
                    threadId: undefined,
                    ...(conversationId ? { conversationId } : {}),
                }),
            );
            expect("conversationId" in dispatch.mock.calls[0][0]).toBe(Boolean(conversationId));
        },
    );

    it("emits cancellation so dashboard builds can be unlocked", async () => {
        const dispatch = vi.fn<(event: ChatEvent) => void>();
        const message = {
            id: "interaction-id",
            localId: "local-id",
            role: "assistant",
            content: { type: "text", text: "Working" },
        } as IChatConversationLocalItem;

        await runSaga(
            {
                context: { eventDispatcher: { dispatch } },
                getState: () => ({
                    messages: [message],
                    threadId: "thread-id",
                    messagesByConversation: { "thread-id": [message] },
                }),
            },
            onEvaluateMessageComplete,
            evaluateMessageCompleteAction({
                assistantMessageId: message.localId,
                conversationId: "thread-id",
                cancelled: true,
            }),
        ).toPromise();

        expect(dispatch).toHaveBeenCalledWith(
            expect.objectContaining({ type: "chatAssistantMessage", cancelled: true }),
        );
    });

    it("marks the final assistant event when the response completed successfully", async () => {
        const dispatch = vi.fn<(event: ChatEvent) => void>();
        const message = {
            id: "interaction-id",
            localId: "local-id",
            role: "assistant",
            content: { type: "text", text: "Please approve this" },
        } as IChatConversationLocalItem;

        await runSaga(
            {
                context: { eventDispatcher: { dispatch } },
                getState: () => ({
                    messages: [message],
                    threadId: "thread-id",
                    messagesByConversation: { "thread-id": [message] },
                }),
            },
            onEvaluateMessageComplete,
            evaluateMessageCompleteAction({
                assistantMessageId: message.localId,
                conversationId: "thread-id",
                responseCompleted: true,
            }),
        ).toPromise();

        expect(dispatch).toHaveBeenCalledWith(
            expect.objectContaining({ type: "chatAssistantMessage", responseCompleted: true }),
        );
    });

    it("reports structured prompt errors without marking successful response completion", async () => {
        const dispatch = vi.fn<(event: ChatEvent) => void>();
        const message = {
            id: "interaction-id",
            localId: "local-id",
            role: "assistant",
            content: {
                type: "error",
                code: 401,
                reason: "NOT_AUTHENTICATED",
                message: "Failed",
                traceId: "trace",
            },
        } as unknown as IChatConversationLocalItem;

        await runSaga(
            {
                context: { eventDispatcher: { dispatch } },
                getState: () => ({
                    messages: [message],
                    threadId: "thread-id",
                    messagesByConversation: { "thread-id": [message] },
                }),
            },
            onEvaluateMessageComplete,
            evaluateMessageCompleteAction({
                assistantMessageId: message.localId,
                conversationId: "thread-id",
                responseCompleted: true,
            }),
        ).toPromise();

        expect(dispatch).toHaveBeenCalledWith(
            expect.objectContaining({
                type: "chatAssistantMessage",
                useCase: "INVALID",
                error: message.content,
            }),
        );
        expect(dispatch.mock.calls[0][0]).not.toHaveProperty("responseCompleted");
    });

    it("emits activated skills", async () => {
        const dispatch = vi.fn<(event: ChatEvent) => void>();
        const skills = [
            { name: "create_visualization", title: "Create visualization" },
            { name: "forecast", title: "Forecast" },
        ];
        const skillActivatedMessage = {
            id: "interaction-id",
            localId: "local-id",
            role: "assistant",
            content: {
                type: "skillsActivated",
                skills,
            },
        } as IChatConversationLocalItem;

        await runSaga(
            {
                context: { eventDispatcher: { dispatch } },
                getState: () => ({
                    messages: [skillActivatedMessage],
                    threadId: "thread-id",
                    messagesByConversation: { "thread-id": [skillActivatedMessage] },
                }),
            },
            onEvaluateMessageComplete,
            evaluateMessageCompleteAction({
                assistantMessageId: skillActivatedMessage.localId,
                conversationId: "thread-id",
                threadId: "thread-id",
            }),
        ).toPromise();

        expect(dispatch).toHaveBeenCalledWith({
            type: "chatAssistantMessage",
            interactionId: "interaction-id",
            useCase: "GENERAL",
            threadId: "thread-id",
            conversationId: "thread-id",
            skills,
        });
    });
});
