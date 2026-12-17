// (C) 2026 GoodData Corporation

import { describe, expect, it } from "vitest";

import { type GenAIChatEffort, type IDashboard, type IInsight } from "@gooddata/sdk-model";

import {
    type IChatConversationLocal,
    type IChatConversationLocalItem,
    type IChatConversationMultipartLocalPart,
    makeAssistantItem,
    makeConversationItem,
    makeUserItem,
} from "../../model.js";
import { type RootState } from "../types.js";

import { conversationEffortSelector } from "./messagesSelectors.js";
import {
    activateConversationAction,
    applyPendingAgentSwitchAction,
    cancelAsyncAction,
    clearConversationLoadingAction,
    clearThreadAction,
    clearThreadErrorAction,
    dashboardSavedAction,
    evaluateMessageAction,
    evaluateMessageErrorAction,
    loadConversationSuccessAction,
    loadThreadErrorAction,
    messagesSliceName,
    messagesSliceReducer,
    newMessageAction,
    publisherDocumentSavedAction,
    setCurrentConversationAction,
    setSelectedAgentAction,
    setSelectedEffortAction,
    startNewConversationAction,
    upsertConversationAction,
} from "./messagesSlice.js";

const makeConversation = (id: string): IChatConversationLocal => ({
    id,
    localId: id,
    title: id,
    createdAt: new Date(1).toISOString(),
    updatedAt: new Date(1).toISOString(),
    agentId: "gold",
});

describe("messagesSlice", () => {
    it.each([false, true])(
        "registers a created conversation without losing its messages (navigated away: %s)",
        (navigateAway) => {
            const initial = messagesSliceReducer(undefined, startNewConversationAction());
            const draft = initial.currentConversation!;
            const withMessage = messagesSliceReducer(
                initial,
                newMessageAction(makeUserItem({ type: "text", text: "How are sales?" })),
            );
            const evaluating = messagesSliceReducer(
                withMessage,
                evaluateMessageAction({ message: makeAssistantItem(), conversationId: draft.localId }),
            );
            const state = navigateAway
                ? messagesSliceReducer(evaluating, startNewConversationAction())
                : evaluating;
            const created = { ...makeConversation("server-id"), localId: draft.localId };

            const updated = messagesSliceReducer(state, upsertConversationAction({ conversation: created }));

            expect(updated.conversations).toEqual([{ ...created, inProgress: true }]);
            expect(updated.conversationsData).toBe(state.conversationsData);
            expect(updated.loaded).toBe(state.loaded);
            expect(updated.selectedEffort).toBe(state.selectedEffort);
            expect(updated.currentConversation).toEqual(
                navigateAway ? state.currentConversation : { ...created, inProgress: true },
            );
            expect(updated.threadId).toBe(navigateAway ? state.threadId : created.id);
            expect(updated.selectedAgentId).toBe(navigateAway ? state.selectedAgentId : created.agentId);
        },
    );

    it.each(["server-id", "draft-id"])("updates existing history by %s without selecting it", (localId) => {
        const conversation = { ...makeConversation("server-id"), localId, pinned: true };
        const state = messagesSliceReducer(
            messagesSliceReducer(undefined, setCurrentConversationAction({ conversation })),
            startNewConversationAction(),
        );
        const updatedConversation = {
            ...makeConversation("server-id"),
            localId: "draft-id",
            title: "Updated title",
        };

        const updated = messagesSliceReducer(
            state,
            upsertConversationAction({ conversation: updatedConversation }),
        );

        expect(updated.conversations).toEqual([{ ...updatedConversation, pinned: true }]);
        expect(updated.currentConversation).toEqual(state.currentConversation);
        expect(updated.conversationsData).toBe(state.conversationsData);
    });

    it.each(["server-id", "local-id"])("activates a cached conversation by %s", (conversationId) => {
        const conversation = { ...makeConversation("server-id"), localId: "local-id" };
        const item = makeUserItem({ type: "text", text: "Build a dashboard" });
        const cached = messagesSliceReducer(
            messagesSliceReducer(undefined, setCurrentConversationAction({ conversation })),
            loadConversationSuccessAction({
                currentConversation: conversation,
                conversationItems: [item],
                threadId: conversation.id,
            }),
        );
        const away = messagesSliceReducer(cached, startNewConversationAction());
        const selected = messagesSliceReducer(away, activateConversationAction({ conversationId }));

        expect(selected.currentConversation).toEqual(conversation);
        expect(selected.threadId).toBe("server-id");
        expect(selected.loaded).toBe(true);
        expect(selected.conversationsData).toEqual(away.conversationsData);
    });

    it.each([loadThreadErrorAction, clearThreadErrorAction])(
        "clears a global error when starting a new conversation after %s",
        (errorAction) => {
            const conversation = makeConversation("failed-conversation");
            const cached = messagesSliceReducer(undefined, setCurrentConversationAction({ conversation }));
            const failed = messagesSliceReducer(cached, errorAction({ error: new Error("Load failed") }));
            expect(failed.globalError).toBeDefined();

            const restarted = messagesSliceReducer(
                messagesSliceReducer(failed, clearThreadAction()),
                startNewConversationAction(),
            );

            expect(restarted.globalError).toBeUndefined();
            expect(restarted.currentConversation?.id).toBeFalsy();
            expect(restarted.currentConversation?.localId).not.toBe(conversation.localId);
            expect(restarted.loaded).toBe(true);
            expect(restarted.conversations).toEqual(cached.conversations);
            expect(restarted.conversationsData[conversation.localId]?.asyncProcess).toBeUndefined();
        },
    );

    it("ignores an unknown conversation activation", () => {
        const state = messagesSliceReducer(undefined, { type: "test/init" });

        expect(messagesSliceReducer(state, activateConversationAction({ conversationId: "missing" }))).toBe(
            state,
        );
    });

    it("should store a pending agent switch without adding an item or blocking input", () => {
        const conversation: IChatConversationLocal = {
            id: "conversation-1",
            localId: "conversation-1",
            title: "Conversation",
            createdAt: new Date(1).toISOString(),
            updatedAt: new Date(1).toISOString(),
            agentId: "gold",
        };

        const state = messagesSliceReducer(
            {
                ...messagesSliceReducer(undefined, { type: "test/init" }),
                currentConversation: conversation,
                conversations: [conversation],
                conversationsData: {},
            },
            setSelectedAgentAction({
                agentId: "silver",
                showChangeEvent: true,
            }),
        );

        const data = state.conversationsData[conversation.localId];
        expect(data.order).toHaveLength(0);
        expect(data.asyncProcess).toBeUndefined();
        expect(data.pendingAgentSwitch).toEqual({ agentId: "silver", previousAgentId: "gold" });
    });

    it("should preserve the original previousAgentId when the agent is switched again before sending", () => {
        const conversation: IChatConversationLocal = {
            id: "conversation-1",
            localId: "conversation-1",
            title: "Conversation",
            createdAt: new Date(1).toISOString(),
            updatedAt: new Date(1).toISOString(),
            agentId: "gold",
        };

        const base = {
            ...messagesSliceReducer(undefined, { type: "test/init" }),
            currentConversation: conversation,
            conversations: [conversation],
            conversationsData: {},
        };

        const afterFirst = messagesSliceReducer(
            base,
            setSelectedAgentAction({ agentId: "silver", showChangeEvent: true }),
        );
        const afterSecond = messagesSliceReducer(
            afterFirst,
            setSelectedAgentAction({ agentId: "bronze", showChangeEvent: true }),
        );

        const data = afterSecond.conversationsData[conversation.localId];
        expect(data.pendingAgentSwitch).toEqual({ agentId: "bronze", previousAgentId: "gold" });
    });

    it("should clear the pending switch when switching back to the original BE-confirmed agent", () => {
        const conversation: IChatConversationLocal = {
            id: "conversation-1",
            localId: "conversation-1",
            title: "Conversation",
            createdAt: new Date(1).toISOString(),
            updatedAt: new Date(1).toISOString(),
            agentId: "gold",
        };

        const base = {
            ...messagesSliceReducer(undefined, { type: "test/init" }),
            currentConversation: conversation,
            conversations: [conversation],
            conversationsData: {},
        };

        const afterAtoB = messagesSliceReducer(
            base,
            setSelectedAgentAction({ agentId: "silver", showChangeEvent: true }),
        );
        const afterBtoA = messagesSliceReducer(
            afterAtoB,
            setSelectedAgentAction({ agentId: "gold", showChangeEvent: true }),
        );

        const data = afterBtoA.conversationsData[conversation.localId];
        expect(data.pendingAgentSwitch).toBeUndefined();
    });

    it("should insert the optimistic agent switch item before the user message", () => {
        const conversation: IChatConversationLocal = {
            id: "conversation-1",
            localId: "conversation-1",
            title: "Conversation",
            createdAt: new Date(1).toISOString(),
            updatedAt: new Date(1).toISOString(),
            agentId: "gold",
        };

        const userMessage = makeUserItem({ type: "text", text: "hello", objects: [] });
        const base = {
            ...messagesSliceReducer(undefined, { type: "test/init" }),
            currentConversation: conversation,
            conversations: [conversation],
            conversationsData: {
                [conversation.localId]: {
                    items: { [userMessage.localId]: userMessage },
                    order: [userMessage.localId],
                },
            },
        };

        const pendingState = messagesSliceReducer(
            base,
            setSelectedAgentAction({ agentId: "silver", showChangeEvent: true }),
        );
        const appliedState = messagesSliceReducer(
            pendingState,
            applyPendingAgentSwitchAction({
                conversationLocalId: conversation.localId,
                beforeItemLocalId: userMessage.localId,
            }),
        );

        const data = appliedState.conversationsData[conversation.localId];
        expect(data.pendingAgentSwitch).toBeUndefined();
        expect(data.order).toHaveLength(2);
        // switch item must come before the user message
        expect(data.items[data.order[0]]).toEqual(
            expect.objectContaining({
                id: "",
                role: "system",
                agentId: "silver",
                oldAgentId: "gold",
                content: { type: "system" },
            }),
        );
        expect(data.order[1]).toBe(userMessage.localId);
    });

    describe("reasoning effort per conversation", () => {
        const makeUserHistoryItem = (id: string, reasoningEffort?: GenAIChatEffort) =>
            makeConversationItem({
                id,
                type: "item",
                responseId: "",
                createdAt: 1,
                role: "user",
                reasoningEffort,
                content: { type: "text", text: "hello" },
            });

        it("attaches the selection to the conversation it was made in", () => {
            const conversation = makeConversation("conversation-a");

            const state = messagesSliceReducer(
                {
                    ...messagesSliceReducer(undefined, { type: "test/init" }),
                    currentConversation: conversation,
                    conversations: [conversation],
                    conversationsData: {},
                },
                setSelectedEffortAction({ effort: "MEDIUM" }),
            );

            expect(state.conversationsData[conversation.localId].reasoningEffort).toBe("MEDIUM");
            expect(state.selectedEffort).toBe("LOW");
        });

        it("keeps the selection global while no conversation is selected", () => {
            const state = messagesSliceReducer(
                messagesSliceReducer(undefined, { type: "test/init" }),
                setSelectedEffortAction({ effort: "MEDIUM" }),
            );

            expect(state.selectedEffort).toBe("MEDIUM");
        });

        it("seeds the effort from the loaded history", () => {
            const conversation = makeConversation("conversation-a");
            const items = [makeUserHistoryItem("1", "MEDIUM"), makeUserHistoryItem("2", "LOW")];

            const state = messagesSliceReducer(
                messagesSliceReducer(undefined, { type: "test/init" }),
                loadConversationSuccessAction({
                    currentConversation: conversation,
                    conversationItems: items,
                    threadId: conversation.id,
                }),
            );

            expect(state.conversationsData[conversation.localId].reasoningEffort).toBe("LOW");
        });

        it("does not let a load overwrite a selection made while the history was still loading", () => {
            const conversation = makeConversation("conversation-a");

            const afterSelect = messagesSliceReducer(
                {
                    ...messagesSliceReducer(undefined, { type: "test/init" }),
                    currentConversation: conversation,
                    conversations: [conversation],
                    conversationsData: {},
                },
                setSelectedEffortAction({ effort: "LOW" }),
            );

            const state = messagesSliceReducer(
                afterSelect,
                loadConversationSuccessAction({
                    currentConversation: conversation,
                    conversationItems: [makeUserHistoryItem("1", "MEDIUM")],
                    threadId: conversation.id,
                }),
            );

            expect(state.conversationsData[conversation.localId].reasoningEffort).toBe("LOW");
        });

        it("seeds from cached history when switching to a conversation that is not reloaded", () => {
            const conversationA = makeConversation("conversation-a");
            const conversationB = makeConversation("conversation-b");
            const item = makeUserHistoryItem("1", "LOW");

            const state = messagesSliceReducer(
                {
                    ...messagesSliceReducer(undefined, { type: "test/init" }),
                    currentConversation: conversationA,
                    conversations: [conversationA, conversationB],
                    conversationsData: {
                        [conversationA.localId]: { order: [], items: {}, reasoningEffort: "MEDIUM" },
                        [conversationB.localId]: {
                            order: [item.localId],
                            items: { [item.localId]: item },
                        },
                    },
                },
                setCurrentConversationAction({ conversation: conversationB }),
            );

            expect(state.conversationsData[conversationB.localId].reasoningEffort).toBe("LOW");
            expect(state.conversationsData[conversationA.localId].reasoningEffort).toBe("MEDIUM");
        });

        it("starts a new conversation with nothing recorded, so it opens on the default", () => {
            const conversation = makeConversation("conversation-a");

            const afterSelect = messagesSliceReducer(
                {
                    ...messagesSliceReducer(undefined, { type: "test/init" }),
                    currentConversation: conversation,
                    conversations: [conversation],
                    conversationsData: {},
                },
                setSelectedEffortAction({ effort: "LOW" }),
            );

            const state = messagesSliceReducer(afterSelect, startNewConversationAction());

            const newLocalId = state.currentConversation!.localId;
            expect(newLocalId).not.toBe(conversation.localId);
            expect(state.conversationsData[newLocalId]?.reasoningEffort).toBeUndefined();
            expect(state.conversationsData[conversation.localId].reasoningEffort).toBe("LOW");
        });

        it("records an effort picked right after a new conversation starts on that conversation", () => {
            const fresh = messagesSliceReducer(
                messagesSliceReducer(undefined, { type: "test/init" }),
                startNewConversationAction(),
            );

            const state = messagesSliceReducer(fresh, setSelectedEffortAction({ effort: "MEDIUM" }));

            expect(
                conversationEffortSelector(
                    { [messagesSliceName]: state } as RootState,
                    state.currentConversation!.localId,
                ),
            ).toBe("MEDIUM");
            expect(state.selectedEffort).toBe("LOW");
        });
    });

    describe("orphaned loading flag (LX-2577)", () => {
        it("cancelAsyncAction clears a loading flag left on a non-current conversation", () => {
            // conversationB was loading, then the user switched to conversationS before the
            // load resolved. The cleanup-dispatched cancelAsyncAction must not orphan B's flag.
            const conversationB = makeConversation("conversation-b");
            const conversationS = makeConversation("conversation-s");

            const state = messagesSliceReducer(
                {
                    ...messagesSliceReducer(undefined, { type: "test/init" }),
                    currentConversation: conversationS,
                    conversations: [conversationS, conversationB],
                    conversationsData: {
                        [conversationB.localId]: { order: [], items: {}, asyncProcess: "loading" },
                        [conversationS.localId]: { order: [], items: {} },
                    },
                },
                cancelAsyncAction(),
            );

            expect(state.conversationsData[conversationB.localId].asyncProcess).toBeUndefined();
        });

        it("cancelAsyncAction preserves a non-load async state on the current conversation", () => {
            const conversation = makeConversation("conversation-1");

            const state = messagesSliceReducer(
                {
                    ...messagesSliceReducer(undefined, { type: "test/init" }),
                    currentConversation: conversation,
                    conversations: [conversation],
                    conversationsData: {
                        [conversation.localId]: { order: [], items: {}, asyncProcess: "evaluating" },
                    },
                },
                clearConversationLoadingAction({ conversationLocalId: "another-conversation" }),
            );

            // clearConversationLoadingAction must only touch load flags, and only on the keyed id.
            expect(state.conversationsData[conversation.localId].asyncProcess).toBe("evaluating");
        });

        it("clearConversationLoadingAction clears only the keyed conversation's load flag", () => {
            const conversationB = makeConversation("conversation-b");
            const conversationS = makeConversation("conversation-s");

            const state = messagesSliceReducer(
                {
                    ...messagesSliceReducer(undefined, { type: "test/init" }),
                    currentConversation: conversationS,
                    conversations: [conversationS, conversationB],
                    conversationsData: {
                        [conversationB.localId]: { order: [], items: {}, asyncProcess: "loading" },
                        [conversationS.localId]: { order: [], items: {}, asyncProcess: "loading" },
                    },
                },
                clearConversationLoadingAction({ conversationLocalId: conversationB.localId }),
            );

            expect(state.conversationsData[conversationB.localId].asyncProcess).toBeUndefined();
            // The newer load that superseded B must keep its flag.
            expect(state.conversationsData[conversationS.localId].asyncProcess).toBe("loading");
        });

        it("startNewConversationAction releases a 'clearing' flag orphaned on the outgoing conversation (LX-2644)", () => {
            const conversationB = makeConversation("conversation-b");

            // Summarize seed flow: clearThreadAction marks B "clearing", then startNewConversationAction
            // navigates to a fresh draft - B must not be left "clearing" (skeleton spins forever on reopen).
            const afterClear = messagesSliceReducer(
                {
                    ...messagesSliceReducer(undefined, { type: "test/init" }),
                    currentConversation: conversationB,
                    conversations: [conversationB],
                    conversationsData: {
                        [conversationB.localId]: { order: ["m1"], items: {}, asyncProcess: undefined },
                    },
                },
                clearThreadAction(),
            );
            expect(afterClear.conversationsData[conversationB.localId].asyncProcess).toBe("clearing");

            const state = messagesSliceReducer(afterClear, startNewConversationAction());

            expect(state.conversationsData[conversationB.localId].asyncProcess).toBeUndefined();
            expect(state.currentConversation?.id).toBeFalsy();
            expect(state.currentConversation?.localId).not.toBe(conversationB.localId);
        });

        it("startNewConversationAction preserves an 'evaluating' flag on the outgoing conversation", () => {
            const conversationB = makeConversation("conversation-b");

            const state = messagesSliceReducer(
                {
                    ...messagesSliceReducer(undefined, { type: "test/init" }),
                    currentConversation: conversationB,
                    conversations: [conversationB],
                    conversationsData: {
                        [conversationB.localId]: { order: ["m1"], items: {}, asyncProcess: "evaluating" },
                    },
                },
                startNewConversationAction(),
            );

            expect(state.conversationsData[conversationB.localId].asyncProcess).toBe("evaluating");
        });

        it("clearThreadAction does not clobber an in-flight 'evaluating' marker (LX-2644)", () => {
            // Summarize while the current conversation is still streaming: clearThreadAction must leave
            // "evaluating" intact so the thread stays busy (Input.isBusy is driven purely by asyncProcess)
            // and no second message can be sent while its first reply is in flight.
            const conversationB = makeConversation("conversation-b");

            const afterClear = messagesSliceReducer(
                {
                    ...messagesSliceReducer(undefined, { type: "test/init" }),
                    currentConversation: conversationB,
                    conversations: [conversationB],
                    conversationsData: {
                        [conversationB.localId]: { order: ["m1"], items: {}, asyncProcess: "evaluating" },
                    },
                },
                clearThreadAction(),
            );
            expect(afterClear.conversationsData[conversationB.localId].asyncProcess).toBe("evaluating");

            // startNewConversationAction then leaves the still-streaming conversation untouched.
            const state = messagesSliceReducer(afterClear, startNewConversationAction());
            expect(state.conversationsData[conversationB.localId].asyncProcess).toBe("evaluating");
        });
    });
});

describe("publisherDocumentSavedAction", () => {
    const documentItem = (
        id: string,
        parts: { ref?: string | null; saved?: string | null; baseDocumentId?: string | null }[],
    ): IChatConversationLocalItem =>
        makeConversationItem({
            id,
            type: "item",
            role: "assistant",
            createdAt: 1,
            responseId: `response-${id}`,
            content: {
                type: "multipart",
                parts: parts.map((part) => ({
                    type: "publisherDocumentV2",
                    publisherDocument: null,
                    ...part,
                })),
            },
        });
    const savedOf = (state: ReturnType<typeof messagesSliceReducer>, itemId: string) => {
        const data = state.conversationsData["c1"];
        const item = Object.values(data?.items ?? {}).find((candidate) => candidate.id === itemId);
        return item?.content.type === "multipart"
            ? item.content.parts.map((part) => (part.type === "publisherDocumentV2" ? part.saved : undefined))
            : [];
    };
    const stateWith = (items: IChatConversationLocalItem[]) =>
        messagesSliceReducer(
            messagesSliceReducer(undefined, { type: "test/init" }),
            loadConversationSuccessAction({
                currentConversation: makeConversation("c1"),
                conversationItems: items,
                threadId: "c1",
            }),
        );

    it("marks the document of the item that carries the given name as saved", () => {
        const state = messagesSliceReducer(
            stateWith([documentItem("i1", [{ ref: "report_1" }, { ref: "report_2" }])]),
            publisherDocumentSavedAction({
                conversationId: "c1",
                itemId: "i1",
                documentRef: "report_2",
                savedDocumentId: "r9",
            }),
        );

        expect(savedOf(state, "i1")).toEqual([undefined, "r9"]);
    });

    it("marks the document of the item as saved when no name is given", () => {
        const state = messagesSliceReducer(
            stateWith([documentItem("i1", [{ ref: null }])]),
            publisherDocumentSavedAction({ conversationId: "c1", itemId: "i1", savedDocumentId: "r9" }),
        );

        expect(savedOf(state, "i1")).toEqual(["r9"]);
    });

    it("marks only the first document of the item as saved when no name is given", () => {
        const state = messagesSliceReducer(
            stateWith([documentItem("i1", [{ ref: null }, { ref: null }])]),
            publisherDocumentSavedAction({ conversationId: "c1", itemId: "i1", savedDocumentId: "r9" }),
        );

        expect(savedOf(state, "i1")).toEqual(["r9", undefined]);
    });

    it("leaves the documents of the other items alone", () => {
        const state = messagesSliceReducer(
            stateWith([documentItem("i1", [{ ref: "report_1" }]), documentItem("i2", [{ ref: "report_1" }])]),
            publisherDocumentSavedAction({
                conversationId: "c1",
                itemId: "i2",
                documentRef: "report_1",
                savedDocumentId: "r9",
            }),
        );

        expect(savedOf(state, "i1")).toEqual([undefined]);
        expect(savedOf(state, "i2")).toEqual(["r9"]);
    });

    it("replaces the document an earlier save recorded", () => {
        const state = messagesSliceReducer(
            stateWith([documentItem("i1", [{ ref: "report_1", saved: "r1" }])]),
            publisherDocumentSavedAction({
                conversationId: "c1",
                itemId: "i1",
                documentRef: "report_1",
                savedDocumentId: "r2",
            }),
        );

        expect(savedOf(state, "i1")).toEqual(["r2"]);
    });

    it.each([
        ["a conversation that is not loaded", { conversationId: "other", itemId: "i1" }],
        ["an item the conversation does not have", { conversationId: "c1", itemId: "missing" }],
    ])("changes nothing for %s", (_description, target) => {
        const before = stateWith([documentItem("i1", [{ ref: "report_1" }])]);

        const state = messagesSliceReducer(
            before,
            publisherDocumentSavedAction({ ...target, savedDocumentId: "r9" }),
        );

        expect(state).toEqual(before);
    });
});

describe("dashboardSavedAction", () => {
    const dashboardItem = (
        id: string,
        dashboardId: string,
        insightIds: string[],
    ): IChatConversationLocalItem =>
        makeConversationItem({
            id,
            type: "item",
            role: "assistant",
            createdAt: 1,
            responseId: `response-${id}`,
            content: {
                type: "multipart",
                parts: [
                    ...insightIds.map((identifier) => ({
                        type: "visualization" as const,
                        visualization: { insight: { identifier } } as IInsight,
                    })),
                    {
                        type: "dashboard",
                        insights: null,
                        dashboard: { identifier: dashboardId } as IDashboard,
                    },
                ],
            },
        });
    const stateWith = (items: IChatConversationLocalItem[]) =>
        messagesSliceReducer(
            messagesSliceReducer(undefined, { type: "test/init" }),
            loadConversationSuccessAction({
                currentConversation: makeConversation("c1"),
                conversationItems: items,
                threadId: "c1",
            }),
        );
    const savedParts = (state: ReturnType<typeof messagesSliceReducer>, conversationId = "c1") =>
        Object.values(state.conversationsData[conversationId]?.items ?? {}).flatMap((item) =>
            item.content.type === "multipart"
                ? item.content.parts.map((part) => {
                      if (part.type === "visualization") {
                          return {
                              type: part.type,
                              id: part.visualization?.insight.identifier,
                              saved: (part as IChatConversationMultipartLocalPart).saved,
                          };
                      }
                      if (part.type === "dashboard") {
                          return { type: part.type, id: part.dashboard?.identifier, saved: part.saved };
                      }
                      return { type: part.type };
                  })
                : [],
        );

    it("marks the dashboard and its saved insights across conversation items as saved", () => {
        const state = messagesSliceReducer(
            stateWith([
                dashboardItem("i1", "draft-dashboard", ["draft-insight-1", "unrelated-insight"]),
                dashboardItem("i2", "unrelated-dashboard", ["draft-insight-2"]),
            ]),
            dashboardSavedAction({
                conversationId: "c1",
                originalDashboardId: "draft-dashboard",
                savedDashboardId: "saved-dashboard",
                savedInsights: [
                    { originalInsightId: "draft-insight-1", savedInsightId: "saved-insight-1" },
                    { originalInsightId: "draft-insight-2", savedInsightId: "saved-insight-2" },
                ],
            }),
        );

        expect(savedParts(state)).toEqual([
            { type: "visualization", id: "draft-insight-1", saved: "saved-insight-1" },
            { type: "visualization", id: "unrelated-insight", saved: undefined },
            { type: "dashboard", id: "draft-dashboard", saved: "saved-dashboard" },
            { type: "visualization", id: "draft-insight-2", saved: "saved-insight-2" },
            { type: "dashboard", id: "unrelated-dashboard", saved: undefined },
        ]);
    });

    it("updates a loaded conversation that is not current", () => {
        const current = makeConversation("current");
        const background = makeConversation("background");
        const item = dashboardItem("i1", "draft-dashboard", ["draft-insight"]);
        const before = {
            ...stateWith([]),
            currentConversation: current,
            conversations: [current, background],
            conversationsData: {
                current: { order: [], items: {} },
                background: { order: [item.localId], items: { [item.localId]: item } },
            },
        };

        const state = messagesSliceReducer(
            before,
            dashboardSavedAction({
                conversationId: "background",
                originalDashboardId: "draft-dashboard",
                savedDashboardId: "saved-dashboard",
                savedInsights: [{ originalInsightId: "draft-insight", savedInsightId: "saved-insight" }],
            }),
        );

        expect(savedParts(state, "background")).toEqual([
            { type: "visualization", id: "draft-insight", saved: "saved-insight" },
            { type: "dashboard", id: "draft-dashboard", saved: "saved-dashboard" },
        ]);
        expect(state.conversationsData["current"]).toEqual(before.conversationsData["current"]);
    });

    it("changes nothing when the conversation is not loaded", () => {
        const before = stateWith([dashboardItem("i1", "draft-dashboard", ["draft-insight"])]);

        const state = messagesSliceReducer(
            before,
            dashboardSavedAction({
                conversationId: "missing",
                originalDashboardId: "draft-dashboard",
                savedDashboardId: "saved-dashboard",
                savedInsights: [{ originalInsightId: "draft-insight", savedInsightId: "saved-insight" }],
            }),
        );

        expect(state).toEqual(before);
    });
});

describe("evaluateMessageErrorAction", () => {
    it("sets error content from object payload", () => {
        const conversation = makeConversation("c1");
        const assistantMessage: IChatConversationLocalItem = {
            id: "msg-1",
            localId: "msg-1",
            type: "item",
            role: "assistant",
            createdAt: 1,
            responseId: "resp-1",
            content: { type: "text", text: "" },
        };

        const stateWithMsg = messagesSliceReducer(
            {
                ...messagesSliceReducer(undefined, { type: "test/init" }),
                currentConversation: conversation,
                conversations: [conversation],
                conversationsData: {
                    c1: {
                        order: ["msg-1"],
                        items: { "msg-1": assistantMessage },
                        asyncProcess: "evaluating",
                    },
                },
            },
            evaluateMessageErrorAction({
                conversationId: "c1",
                assistantMessageId: "msg-1",
                error: {
                    type: "error",
                    message: "UnexpectedResponseError: Gateway down",
                    code: 503,
                    traceId: "trace-xyz",
                },
            }),
        );

        const updated = stateWithMsg.conversationsData["c1"]?.items["msg-1"];
        expect(updated?.complete).toBe(true);
        expect(updated?.streaming).toBe(false);
        expect(updated?.content).toEqual({
            type: "error",
            message: "UnexpectedResponseError: Gateway down",
            code: 503,
            traceId: "trace-xyz",
        });
        expect(stateWithMsg.conversationsData["c1"]?.asyncProcess).toBeUndefined();
    });
});
