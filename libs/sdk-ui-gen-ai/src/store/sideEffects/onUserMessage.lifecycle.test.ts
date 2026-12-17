// (C) 2026 GoodData Corporation

import { type UnknownAction, configureStore } from "@reduxjs/toolkit";
import { type Task, runSaga, stdChannel } from "redux-saga";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
    type IChatConversation,
    type IChatConversationItem,
    type IChatConversationThreadQuery,
    NotAuthenticated,
} from "@gooddata/sdk-backend-spi";

import { type IChatConversationLocal, makeUserItem } from "../../model.js";
import { chatWindowSliceReducer, setOpenAction } from "../chatWindow/chatWindowSlice.js";
import { type EventDispatcher } from "../events.js";
import { conversationMessagesByIdSelector } from "../messages/messagesSelectors.js";
import {
    activateConversationAction,
    applyPendingAgentSwitchAction,
    cancelAsyncAction,
    clearThreadAction,
    evaluateMessageAction,
    evaluateMessageCompleteAction,
    evaluateMessageErrorAction,
    evaluateMessageStreamingAction,
    messagesSliceReducer,
    newMessageAction,
    pinConversationSuccessAction,
    renameConversationSuccessAction,
    revertAgentSwitchAction,
    setCurrentConversationAction,
    setSelectedAgentAction,
    startNewConversationAction,
    stopResponseAction,
    upsertConversationAction,
} from "../messages/messagesSlice.js";

import { onUserMessage } from "./onUserMessage.js";
import { watchConversationEvaluations } from "./watchConversationEvaluations.js";

const conversation: IChatConversationLocal = {
    id: "server-conversation",
    localId: "runtime-conversation",
    title: "Existing conversation",
    createdAt: "2026-01-01T00:00:00Z",
    updatedAt: "2026-01-01T00:00:00Z",
    agentId: "previous-agent",
};
const draft = { ...conversation, id: "", agentId: undefined };
const created: IChatConversation = { ...conversation, id: "created-conversation", agentId: undefined };
const tasks: Task[] = [];

afterEach(async () => {
    for (const task of tasks.splice(0)) {
        task.cancel();
        await task.toPromise();
    }
    vi.restoreAllMocks();
});

function deferred<T>() {
    let resolve!: (value: T) => void;
    let reject!: (reason: unknown) => void;
    const promise = new Promise<T>((done, fail) => {
        resolve = done;
        reject = fail;
    });
    return { promise, resolve, reject };
}

function setup({
    current = conversation,
    selectedAgentId,
    pendingAgentId,
    isPreview = false,
    content = { type: "text", text: "How are sales?" },
}: {
    current?: IChatConversationLocal;
    selectedAgentId?: string;
    pendingAgentId?: string;
    isPreview?: boolean;
    content?: Parameters<typeof makeUserItem>[0];
} = {}) {
    const store = configureStore({
        reducer: { messages: messagesSliceReducer, chatWindow: chatWindowSliceReducer },
        preloadedState: {
            messages: { ...messagesSliceReducer(undefined, { type: "init" }), selectedAgentId },
            chatWindow: { ...chatWindowSliceReducer(undefined, { type: "init" }), isPreview },
        },
        // the dev checks print a warning when one takes longer than warnAfter (32ms by default), and
        // a warning fails the CI build; on a busy runner dispatches here can take ~45ms
        middleware: (getDefaultMiddleware) =>
            getDefaultMiddleware({
                immutableCheck: { warnAfter: 250 },
                serializableCheck: { warnAfter: 250 },
            }),
    });
    store.dispatch(setCurrentConversationAction({ conversation: current }));
    if (pendingAgentId) {
        store.dispatch(setSelectedAgentAction({ agentId: pendingAgentId, showChangeEvent: true }));
    }
    const action = newMessageAction(makeUserItem(content));
    store.dispatch(action);

    const trace: string[] = [];
    const stream = vi.fn(() => {
        trace.push("stream");
        return new ReadableStream<IChatConversationItem>({
            start(controller) {
                controller.enqueue({
                    type: "item",
                    id: "answer",
                    responseId: "response-1",
                    role: "assistant",
                    content: { type: "text", text: "Sales are growing." },
                    createdAt: 1,
                });
                controller.close();
            },
        });
    });
    const queryBuilder: IChatConversationThreadQuery = {
        withSearchLimit: () => queryBuilder,
        withCreateLimit: () => queryBuilder,
        withUserContext: () => queryBuilder,
        withObjectTypes: () => queryBuilder,
        withAllowedRelationshipTypes: () => queryBuilder,
        withIncludeTags: () => queryBuilder,
        withExcludeTags: () => queryBuilder,
        withEffort: () => queryBuilder,
        stream,
    };
    const query = vi.fn(() => {
        trace.push("query");
        return queryBuilder;
    });
    const api = {
        cancel: vi.fn(async (_id: string): Promise<void> => {}),
        create: vi.fn(async (_options?: { agentId?: string }): Promise<IChatConversation> => {
            trace.push("create");
            return created;
        }),
        update: vi.fn(async (_id: string, _changes: { title?: string }): Promise<IChatConversation> => {
            trace.push("update");
            return { ...created, title: "Server title" };
        }),
        switchAgent: vi.fn(async (_id: string, agentId: string): Promise<IChatConversation> => {
            trace.push("switch");
            return { ...conversation, agentId };
        }),
        getConversationThread: vi.fn(() => ({ query })),
    };
    const getChatConversations = vi.fn(() => api);
    const workspace = vi.fn(() => ({ genAI: () => ({ getChatConversations }) }));
    const dispatchEvent = vi.fn<EventDispatcher["dispatch"]>((event) => {
        trace.push(event.type === "chatReasoning" ? "reasoning" : event.type);
    });
    const actions: UnknownAction[] = [];
    const channel = stdChannel();

    return {
        store,
        api,
        query,
        stream,
        workspace,
        getChatConversations,
        dispatchEvent,
        actions,
        trace,
        action,
        send(action: UnknownAction) {
            store.dispatch(action);
            channel.put(action);
        },
        startWatching(onComplete?: () => void) {
            const task = runSaga(
                {
                    channel,
                    context: {
                        backend: { workspace },
                        workspace: "workspace-1",
                        isPreview,
                        eventDispatcher: { dispatch: dispatchEvent },
                    },
                    getState: store.getState,
                    dispatch(action: UnknownAction) {
                        actions.push(action);
                        const result = store.dispatch(action);
                        // oxlint-disable-next-line unicorn/prefer-regexp-test -- RTK action matcher, not String#match
                        if (evaluateMessageCompleteAction.match(action)) {
                            onComplete?.();
                        }
                        return result;
                    },
                },
                watchConversationEvaluations,
            );
            tasks.push(task);
            channel.put(action);
            return task;
        },
        start(messageAction = action) {
            const task = runSaga(
                {
                    context: {
                        backend: { workspace },
                        workspace: "workspace-1",
                        isPreview,
                        eventDispatcher: { dispatch: dispatchEvent },
                    },
                    getState: store.getState,
                    dispatch(action: UnknownAction) {
                        trace.push(action.type);
                        actions.push(action);
                        return store.dispatch(action);
                    },
                },
                onUserMessage,
                messageAction,
            );
            tasks.push(task);
            return task;
        },
        messages: () => conversationMessagesByIdSelector(store.getState(), current.localId),
    };
}

describe("conversation-scoped Stop orchestration", () => {
    const stop = stopResponseAction({ conversationLocalId: conversation.localId });

    it.each(["create", "update"] as const)(
        "retains the created conversation when Stop arrives during %s",
        async (stage) => {
            const run = setup({ current: draft });
            const pending = deferred<IChatConversation>();
            run.api[stage].mockReturnValueOnce(pending.promise);
            run.startWatching();
            await vi.waitFor(() => expect(run.api[stage]).toHaveBeenCalledOnce());

            run.send(stop);
            run.send(stop);
            pending.resolve({ ...created, title: "Server title" });

            await vi.waitFor(() =>
                expect(run.store.getState().messages.currentConversation).toMatchObject({
                    id: created.id,
                    localId: draft.localId,
                    title: "Server title",
                    inProgress: false,
                }),
            );
            expect(run.messages().at(-1)).toMatchObject({ complete: true, cancelled: true });
            expect(run.stream).not.toHaveBeenCalled();
            expect(run.api.cancel).toHaveBeenCalledExactlyOnceWith(created.id);

            run.send(newMessageAction(makeUserItem({ type: "text", text: "Continue" })));
            await vi.waitFor(() => expect(run.stream).toHaveBeenCalledOnce());
            expect(run.api.create).toHaveBeenCalledOnce();
            expect(run.api.getConversationThread).toHaveBeenCalledExactlyOnceWith(created.id);
        },
    );

    it("keeps a pending Stop scoped when another conversation starts evaluating", async () => {
        const run = setup({ current: draft });
        const pending = deferred<IChatConversation>();
        run.api.create.mockReturnValueOnce(pending.promise);
        run.stream.mockReturnValueOnce(new ReadableStream<IChatConversationItem>());
        run.startWatching();
        run.send(stop);

        const other = { ...conversation, id: "other-backend", localId: "other-local" };
        run.send(setCurrentConversationAction({ conversation: other }));
        run.send(newMessageAction(makeUserItem({ type: "text", text: "Other prompt" })));
        const selected = run.store.getState().messages.currentConversation;
        const otherData = run.store.getState().messages.conversationsData[other.localId];
        pending.resolve(created);

        await vi.waitFor(() => expect(run.messages().at(-1)?.cancelled).toBe(true));
        expect(run.store.getState().messages.currentConversation).toEqual(selected);
        expect(run.store.getState().messages.conversationsData[other.localId]).toEqual(otherData);
        expect(otherData.asyncProcess).toBe("evaluating");
        expect(run.api.cancel).toHaveBeenCalledExactlyOnceWith(created.id);
        expect(run.api.getConversationThread).toHaveBeenCalledExactlyOnceWith(other.id);
    });

    it("retains the created ID and reports a title update failure after Stop", async () => {
        const run = setup({ current: draft });
        const pending = deferred<IChatConversation>();
        run.api.update.mockReturnValueOnce(pending.promise);
        run.startWatching();
        await vi.waitFor(() => expect(run.api.update).toHaveBeenCalledOnce());
        expect(run.store.getState().messages.currentConversation?.id).toBe(created.id);

        run.send(stop);
        pending.reject(new Error("Title update failed"));

        await vi.waitFor(() => expect(run.messages().at(-1)?.complete).toBe(true));
        expect(run.messages().at(-1)?.content).toMatchObject({
            type: "error",
            message: "Error: Title update failed",
        });
        expect(run.api.cancel).not.toHaveBeenCalled();
        expect(run.stream).not.toHaveBeenCalled();
        run.send(newMessageAction(makeUserItem({ type: "text", text: "Continue" })));
        await vi.waitFor(() => expect(run.stream).toHaveBeenCalledOnce());
        expect(run.api.create).toHaveBeenCalledOnce();
        expect(run.api.getConversationThread).toHaveBeenCalledExactlyOnceWith(created.id);
    });

    it.each([
        { name: "starting a new conversation", actions: [clearThreadAction(), startNewConversationAction()] },
        {
            name: "switching conversations",
            actions: [
                setCurrentConversationAction({
                    conversation: { ...conversation, id: "other-backend", localId: "other-local" },
                }),
            ],
        },
        {
            name: "closing and reopening the dialog",
            actions: [setOpenAction({ isOpen: false }), cancelAsyncAction(), setOpenAction({ isOpen: true })],
        },
    ])("keeps generating without cancellation when $name", async ({ actions }) => {
        const run = setup();
        let controller!: ReadableStreamDefaultController<IChatConversationItem>;
        const cancel = vi.fn();
        run.stream.mockReturnValueOnce(
            new ReadableStream<IChatConversationItem>({
                start(value) {
                    controller = value;
                },
                cancel,
            }),
        );
        run.startWatching();

        for (const action of actions) {
            run.send(action);
        }

        expect(run.store.getState().messages.conversationsData[conversation.localId].asyncProcess).toBe(
            "evaluating",
        );
        expect(run.messages().at(-1)?.complete).not.toBe(true);
        expect(run.messages().at(-1)?.cancelled).not.toBe(true);
        expect(cancel).not.toHaveBeenCalled();
        expect(run.api.cancel).not.toHaveBeenCalled();

        controller.enqueue({
            type: "item",
            id: "background-answer",
            responseId: "background-response",
            role: "assistant",
            content: { type: "text", text: "Still generating" },
            createdAt: 1,
        });
        await vi.waitFor(() =>
            expect(run.messages().at(-1)?.content).toEqual({ type: "text", text: "Still generating" }),
        );
        controller.close();
        await vi.waitFor(() => expect(run.messages().at(-1)?.complete).toBe(true));
        expect(run.messages().at(-1)?.cancelled).toBe(false);
        expect(cancel).not.toHaveBeenCalled();
        expect(run.api.cancel).not.toHaveBeenCalled();
    });

    it("finishes a background reply without changing a newer conversation's evaluation", async () => {
        const run = setup();
        const other = { ...conversation, id: "other-backend", localId: "other-local" };
        let controller!: ReadableStreamDefaultController<IChatConversationItem>;
        const cancel = vi.fn();
        run.stream
            .mockReturnValueOnce(
                new ReadableStream<IChatConversationItem>({
                    start(value) {
                        controller = value;
                    },
                    cancel,
                }),
            )
            .mockReturnValueOnce(new ReadableStream<IChatConversationItem>());
        run.startWatching();
        run.send(setCurrentConversationAction({ conversation: other }));
        run.send(newMessageAction(makeUserItem({ type: "text", text: "Another question" })));
        const selected = run.store.getState().messages.currentConversation;
        const otherData = run.store.getState().messages.conversationsData[other.localId];

        controller.enqueue({
            type: "item",
            id: "background-answer",
            responseId: "background-response",
            role: "assistant",
            content: { type: "text", text: "Background answer" },
            createdAt: 1,
        });
        controller.close();
        await vi.waitFor(() => expect(run.messages().at(-1)?.complete).toBe(true));

        expect(run.messages().at(-1)?.content).toEqual({ type: "text", text: "Background answer" });
        expect(run.messages().at(-1)?.cancelled).toBe(false);
        expect(run.store.getState().messages.currentConversation).toEqual(selected);
        expect(run.store.getState().messages.conversationsData[other.localId]).toEqual(otherData);
        expect(otherData.asyncProcess).toBe("evaluating");
        expect(cancel).not.toHaveBeenCalled();
        expect(run.api.cancel).not.toHaveBeenCalled();

        run.send(stopResponseAction({ conversationLocalId: other.localId }));
        expect(run.api.cancel).toHaveBeenCalledExactlyOnceWith(other.id);
    });

    it("finishes preparation before honoring Stop when creation is pending", async () => {
        const run = setup({ current: draft });
        const pending = deferred<IChatConversation>();
        run.api.create.mockReturnValueOnce(pending.promise);
        run.startWatching();

        run.send(stop);
        run.send(stop);

        expect(run.store.getState().messages.conversationsData[draft.localId].asyncProcess).toBe(
            "evaluating",
        );
        expect(run.api.cancel).not.toHaveBeenCalled();
        pending.resolve(created);
        await vi.waitFor(() => expect(run.messages().at(-1)?.cancelled).toBe(true));
        expect(run.messages().at(-1)).toMatchObject({ complete: true, cancelled: true, streaming: false });
        expect(run.store.getState().messages.conversationsData[draft.localId].asyncProcess).toBeUndefined();
        expect(run.store.getState().messages.currentConversation?.id).toBe(created.id);
        expect(run.api.update).toHaveBeenCalledExactlyOnceWith(created.id, { title: "How are sales?" });
        expect(run.api.cancel).toHaveBeenCalledExactlyOnceWith(created.id);
        expect(run.stream).not.toHaveBeenCalled();
    });

    it("captures the created backend ID before title preparation completes", async () => {
        const run = setup({ current: draft });
        const pending = deferred<IChatConversation>();
        run.api.update.mockReturnValueOnce(pending.promise);
        run.startWatching();
        await vi.waitFor(() => expect(run.api.update).toHaveBeenCalledOnce());

        run.send(stop);
        expect(run.api.cancel).not.toHaveBeenCalled();
        pending.resolve(created);
        await vi.waitFor(() => expect(run.messages().at(-1)?.cancelled).toBe(true));
        expect(run.api.cancel).toHaveBeenCalledExactlyOnceWith(created.id);
        expect(run.stream).not.toHaveBeenCalled();
        expect(run.store.getState().messages.currentConversation?.id).toBe(created.id);
    });

    it("stops a pending agent switch without applying its late result or starting a stream", async () => {
        const run = setup({ pendingAgentId: "next-agent" });
        const pending = deferred<IChatConversation>();
        run.api.switchAgent.mockReturnValueOnce(pending.promise);
        run.startWatching();
        run.send(stop);
        run.send(stop);

        expect(run.api.cancel).toHaveBeenCalledExactlyOnceWith(conversation.id);
        pending.resolve({ ...conversation, id: "late-id", agentId: "next-agent" });
        await Promise.resolve();
        expect(run.query).not.toHaveBeenCalled();
        expect(run.actions.some(revertAgentSwitchAction.match)).toBe(false);
        expect(run.store.getState().messages.currentConversation?.id).toBe(conversation.id);
        expect(run.messages().at(-1)).toMatchObject({ complete: true, cancelled: true });
    });

    it.each([
        undefined,
        { type: "text", text: "Partial answer" },
        { type: "reasoning", summary: "Thinking" },
    ] as const)(
        "retains interrupted content and releases evaluation without waiting for the hook: %j",
        async (content) => {
            const run = setup();
            let controller!: ReadableStreamDefaultController<IChatConversationItem>;
            const pendingCleanup = deferred<void>();
            const cancelReader = vi.fn(() => pendingCleanup.promise);
            run.stream.mockReturnValueOnce(
                new ReadableStream<IChatConversationItem>({
                    start(value) {
                        controller = value;
                    },
                    cancel: cancelReader,
                }),
            );
            const pendingHook = deferred<void>();
            run.api.cancel.mockReturnValueOnce(pendingHook.promise);
            run.startWatching();
            if (content) {
                controller.enqueue({
                    type: "item",
                    id: "partial",
                    responseId: "response",
                    role: "assistant",
                    content,
                    createdAt: 1,
                });
            }
            await vi.waitFor(() =>
                expect(run.messages().at(-1)?.content).toEqual(content ?? { type: "reasoning", summary: "" }),
            );
            const interrupted = run.messages().at(-1)!;

            run.send(stop);
            run.send(stop);

            expect(run.messages().at(-1)).toMatchObject({
                localId: interrupted.localId,
                content: interrupted.content,
                complete: true,
                cancelled: true,
                streaming: false,
            });
            expect(cancelReader).toHaveBeenCalledOnce();
            expect(run.api.cancel).toHaveBeenCalledExactlyOnceWith(conversation.id);
            expect(run.store.getState().messages.currentConversation?.inProgress).toBe(false);
            expect(
                run.store.getState().messages.conversationsData[conversation.localId].asyncProcess,
            ).toBeUndefined();

            run.send(newMessageAction(makeUserItem({ type: "text", text: "Follow up" })));
            await vi.waitFor(() => expect(run.messages().at(-1)?.complete).toBe(true));
            expect(run.stream).toHaveBeenCalledTimes(2);
            expect(run.messages().find((item) => item.localId === interrupted.localId)?.cancelled).toBe(true);
            pendingCleanup.resolve();
            pendingHook.resolve();
        },
    );

    it.each([false, true])(
        "isolates late cleanup settlement from an active immediate follow-up (reject: %s)",
        async (reject) => {
            const run = setup();
            const logged = vi.spyOn(console, "error").mockImplementation(() => {});
            const pendingCleanup = deferred<void>();
            const pendingHook = deferred<void>();
            const controllers: ReadableStreamDefaultController<IChatConversationItem>[] = [];
            const cancelReader = vi.fn(() => pendingCleanup.promise);
            run.stream.mockImplementation(
                () =>
                    new ReadableStream<IChatConversationItem>({
                        start(controller) {
                            controllers.push(controller);
                        },
                        cancel: cancelReader,
                    }),
            );
            run.api.cancel.mockReturnValueOnce(pendingHook.promise);
            run.startWatching();
            controllers[0].enqueue({
                type: "item",
                id: "partial",
                responseId: "response",
                role: "assistant",
                content: { type: "text", text: "Keep this partial answer" },
                createdAt: 1,
            });
            await vi.waitFor(() =>
                expect(run.messages().at(-1)?.content).toEqual({
                    type: "text",
                    text: "Keep this partial answer",
                }),
            );

            run.send(stop);
            const stopped = run.messages().at(-1)!;
            expect(stopped).toMatchObject({ complete: true, cancelled: true, streaming: false });
            run.send(newMessageAction(makeUserItem({ type: "text", text: "Immediate follow-up" })));
            expect(run.stream).toHaveBeenCalledTimes(2);
            expect(cancelReader).toHaveBeenCalledOnce();
            expect(run.api.cancel).toHaveBeenCalledExactlyOnceWith(conversation.id);
            const active = run.messages().at(-1)!;
            const selected = run.store.getState().messages.currentConversation;
            const beforeSettlement = run.store.getState().messages.conversationsData[conversation.localId];
            expect(beforeSettlement.asyncProcess).toBe("evaluating");
            expect(active.localId).not.toBe(stopped.localId);
            expect(active.complete).not.toBe(true);

            const error = new Error("Late cancellation failure");
            if (reject) {
                pendingCleanup.reject(error);
                pendingHook.reject(error);
            } else {
                pendingCleanup.resolve();
                pendingHook.resolve();
            }
            await Promise.allSettled([pendingCleanup.promise, pendingHook.promise]);
            expect(logged.mock.calls).toEqual(
                reject ? [["Failed to cancel backend conversation", error]] : [],
            );

            expect(run.store.getState().messages.currentConversation).toEqual(selected);
            expect(run.store.getState().messages.conversationsData[conversation.localId]).toEqual(
                beforeSettlement,
            );
            expect(run.messages().find((item) => item.localId === stopped.localId)).toEqual({
                ...stopped,
                filled: true,
            });
            expect(run.actions.some(evaluateMessageErrorAction.match)).toBe(false);
            controllers[1].enqueue({
                type: "item",
                id: "follow-up",
                responseId: "next-response",
                role: "assistant",
                content: { type: "text", text: "Follow-up answer" },
                createdAt: 2,
            });
            controllers[1].close();
            await vi.waitFor(() => expect(run.messages().at(-1)?.complete).toBe(true));
            expect(run.messages().at(-1)).toMatchObject({
                localId: active.localId,
                cancelled: false,
                content: { type: "text", text: "Follow-up answer" },
            });
            expect(run.messages().find((item) => item.localId === stopped.localId)).toEqual({
                ...stopped,
                filled: true,
            });
        },
    );

    it("stops only the specified conversation and uses its backend ID after selection changes", async () => {
        const run = setup();
        run.stream.mockImplementation(() => new ReadableStream<IChatConversationItem>());
        run.startWatching();
        const other = { ...conversation, id: "other-backend", localId: "other-local" };
        run.send(setCurrentConversationAction({ conversation: other }));
        run.send(newMessageAction(makeUserItem({ type: "text", text: "Other prompt" })));
        const selected = run.store.getState().messages.currentConversation;

        run.send(stop);
        run.send(stop);

        expect(run.api.cancel).toHaveBeenCalledExactlyOnceWith(conversation.id);
        expect(run.store.getState().messages.currentConversation).toEqual(selected);
        expect(selected?.inProgress).toBe(true);
        expect(run.store.getState().messages.conversationsData[other.localId].asyncProcess).toBe(
            "evaluating",
        );
        expect(run.messages().at(-1)?.cancelled).toBe(true);
    });

    it("handles hook rejection without changing the stopped message or a newer evaluation", async () => {
        const run = setup();
        const logged = vi.spyOn(console, "error").mockImplementation(() => {});
        const error = new Error("Cancellation unavailable");
        run.api.cancel.mockRejectedValueOnce(error);
        run.stream.mockImplementation(() => new ReadableStream<IChatConversationItem>());
        run.startWatching();
        run.send(stop);
        const stopped = run.messages().at(-1)!;
        run.send(newMessageAction(makeUserItem({ type: "text", text: "Continue" })));

        await vi.waitFor(() =>
            expect(logged).toHaveBeenCalledWith("Failed to cancel backend conversation", error),
        );
        expect(run.messages().find((item) => item.localId === stopped.localId)).toEqual({
            ...stopped,
            filled: true,
        });
        expect(run.store.getState().messages.conversationsData[conversation.localId].asyncProcess).toBe(
            "evaluating",
        );
        expect(run.actions.some(evaluateMessageErrorAction.match)).toBe(false);
    });

    it("does not invoke the hook for an idle or normally completed evaluation", async () => {
        const run = setup();
        run.startWatching();
        run.send(stopResponseAction({ conversationLocalId: "idle" }));
        await vi.waitFor(() => expect(run.messages().at(-1)?.complete).toBe(true));
        run.send(stop);

        expect(run.api.cancel).not.toHaveBeenCalled();
        expect(run.messages().at(-1)?.cancelled).toBe(false);
    });

    it("does not invoke the hook when normal completion wins the Stop race", async () => {
        const run = setup();
        run.startWatching(() => run.send(stop));
        await vi.waitFor(() => expect(run.messages().at(-1)?.complete).toBe(true));

        expect(run.api.cancel).not.toHaveBeenCalled();
        expect(run.messages().at(-1)?.cancelled).toBe(false);
    });

    it("uses the backend-returned ID after a successful agent switch", async () => {
        const run = setup({ pendingAgentId: "next-agent" });
        run.api.switchAgent.mockResolvedValueOnce({
            ...conversation,
            id: "switched-backend",
            agentId: "next-agent",
        });
        run.stream.mockReturnValueOnce(new ReadableStream<IChatConversationItem>());
        run.startWatching();
        await vi.waitFor(() => expect(run.stream).toHaveBeenCalledOnce());

        run.send(stop);

        expect(run.api.cancel).toHaveBeenCalledExactlyOnceWith("switched-backend");
        expect(run.api.getConversationThread).toHaveBeenCalledExactlyOnceWith("switched-backend");
    });

    it("does not invoke the cancellation hook for an ordinary generation failure", async () => {
        const run = setup();
        run.stream.mockReturnValueOnce(
            new ReadableStream<IChatConversationItem>({
                start(controller) {
                    controller.error(new Error("Stream failed"));
                },
            }),
        );
        vi.spyOn(console, "error").mockImplementation(() => {});
        run.startWatching();
        await vi.waitFor(() => expect(run.messages().at(-1)?.complete).toBe(true));
        run.send(stop);

        expect(run.messages().at(-1)?.content.type).toBe("error");
        expect(run.api.cancel).not.toHaveBeenCalled();
    });

    it("does not invoke the backend hook when the saga is cancelled without deliberate Stop", async () => {
        const run = setup();
        run.stream.mockReturnValueOnce(new ReadableStream<IChatConversationItem>());
        const task = run.startWatching();

        task.cancel();
        await task.toPromise();

        expect(run.messages().at(-1)).toMatchObject({ complete: true, cancelled: true });
        expect(run.api.cancel).not.toHaveBeenCalled();
    });

    it("does not let an older normally completed segment clear a newer evaluation", async () => {
        const run = setup();
        run.startWatching();
        await vi.waitFor(() => expect(run.messages().at(-1)?.complete).toBe(true));
        const completed = run.messages().at(-1)!;
        run.stream.mockReturnValueOnce(new ReadableStream<IChatConversationItem>());
        run.send(newMessageAction(makeUserItem({ type: "text", text: "Continue" })));
        run.send(
            evaluateMessageErrorAction({
                conversationId: conversation.localId,
                assistantMessageId: completed.localId,
                error: { type: "error", message: "Stale error" },
            }),
        );
        run.send(
            evaluateMessageCompleteAction({
                conversationId: conversation.localId,
                assistantMessageId: completed.localId,
                cancelled: false,
            }),
        );

        expect(run.messages().find((item) => item.localId === completed.localId)).toEqual({
            ...completed,
            filled: true,
        });
        expect(run.store.getState().messages.conversationsData[conversation.localId].asyncProcess).toBe(
            "evaluating",
        );
        expect(run.store.getState().messages.currentConversation?.inProgress).toBe(true);
        expect(run.api.cancel).not.toHaveBeenCalled();
    });

    it("ignores a final chunk already queued when Stop wins the race", async () => {
        const run = setup();
        let controller!: ReadableStreamDefaultController<IChatConversationItem>;
        run.stream.mockReturnValueOnce(
            new ReadableStream<IChatConversationItem>({
                start(value) {
                    controller = value;
                },
            }),
        );
        run.startWatching();
        controller.enqueue({
            type: "item",
            id: "late",
            responseId: "response",
            role: "assistant",
            content: { type: "text", text: "Too late" },
            createdAt: 1,
        });
        controller.close();
        run.send(stop);
        await Promise.resolve();

        expect(run.messages().at(-1)).toMatchObject({
            content: { type: "reasoning", summary: "" },
            complete: true,
            cancelled: true,
        });
        expect(run.actions.some(evaluateMessageStreamingAction.match)).toBe(false);
        expect(run.actions.filter(evaluateMessageCompleteAction.match)).toHaveLength(1);
        expect(run.api.cancel).toHaveBeenCalledExactlyOnceWith(conversation.id);
    });

    it("does not let stale finalization or streaming clear a newer evaluation", () => {
        const run = setup();
        run.stream.mockImplementation(() => new ReadableStream<IChatConversationItem>());
        run.startWatching();
        run.send(stop);
        const stopped = run.messages().at(-1)!;
        run.send(newMessageAction(makeUserItem({ type: "text", text: "Continue" })));
        run.send(
            evaluateMessageCompleteAction({
                conversationId: conversation.localId,
                assistantMessageId: stopped.localId,
                cancelled: false,
            }),
        );
        run.send(
            evaluateMessageStreamingAction({
                conversationId: conversation.localId,
                assistantMessageId: stopped.localId,
                content: { type: "text", text: "Late content" },
            }),
        );

        expect(run.messages().find((item) => item.localId === stopped.localId)).toEqual({
            ...stopped,
            filled: true,
        });
        expect(run.store.getState().messages.conversationsData[conversation.localId].asyncProcess).toBe(
            "evaluating",
        );
        expect(run.store.getState().messages.currentConversation?.inProgress).toBe(true);
    });
});

describe("onUserMessage conversation preparation", () => {
    it.each([
        { stage: "create", navigation: "existing" },
        { stage: "create", navigation: "new" },
        { stage: "update", navigation: "existing" },
        { stage: "update", navigation: "new" },
    ] as const)(
        "keeps the $navigation conversation selected when $stage finishes in the background",
        async ({ stage, navigation }) => {
            const run = setup({ current: draft, selectedAgentId: "original-agent" });
            const pending = deferred<IChatConversation>();
            run.api[stage].mockReturnValueOnce(pending.promise);
            run.stream.mockReturnValueOnce(
                new ReadableStream<IChatConversationItem>({
                    start(controller) {
                        controller.enqueue({
                            type: "item",
                            id: "answer",
                            responseId: "response-1",
                            role: "assistant",
                            content: { type: "text", text: "Sales are growing." },
                            createdAt: 1,
                        });
                        controller.close();
                    },
                }),
            );

            const task = run.start();
            await vi.waitFor(() => expect(run.api[stage]).toHaveBeenCalledOnce());
            if (navigation === "existing") {
                run.store.dispatch(
                    setCurrentConversationAction({
                        conversation: { ...conversation, localId: "other-conversation" },
                    }),
                );
            } else {
                run.store.dispatch(startNewConversationAction());
                run.store.dispatch(setSelectedAgentAction({ agentId: "other-agent" }));
            }
            const selected = run.store.getState().messages;

            pending.resolve({ ...created, agentId: "original-agent" });
            await task.toPromise();

            const state = run.store.getState().messages;
            expect(state.currentConversation).toEqual(selected.currentConversation);
            expect(state.threadId).toBe(selected.threadId);
            expect(state.loaded).toBe(selected.loaded);
            expect(state.selectedAgentId).toBe(selected.selectedAgentId);
            expect(state.conversations?.find((item) => item.id === created.id)).toMatchObject({
                localId: draft.localId,
                agentId: "original-agent",
            });
            expect(run.api.getConversationThread).toHaveBeenCalledExactlyOnceWith(created.id);
            expect(run.messages().map((message) => message.role)).toEqual(["user", "assistant"]);
            expect(run.messages().at(-1)).toMatchObject({
                content: { type: "text", text: "Sales are growing." },
                complete: true,
                streaming: false,
            });
            expect(
                conversationMessagesByIdSelector(run.store.getState(), selected.currentConversation!.localId),
            ).toEqual([]);

            run.store.dispatch(activateConversationAction({ conversationId: created.id }));
            expect(run.store.getState().messages.currentConversation?.localId).toBe(draft.localId);
            expect(run.store.getState().messages.loaded).toBe(true);
            expect(run.messages().at(-1)?.content).toEqual({ type: "text", text: "Sales are growing." });
        },
    );

    it("keeps the newer conversation selected when two creations finish out of order", async () => {
        const run = setup({ current: draft });
        const pending = deferred<IChatConversation>();
        run.api.create
            .mockReturnValueOnce(pending.promise)
            .mockResolvedValueOnce({ ...created, id: "second-created" });
        run.api.update.mockImplementation(async (id, changes) => ({
            ...created,
            id,
            title: changes.title ?? "",
        }));
        const firstTask = run.start();

        run.store.dispatch(startNewConversationAction());
        const secondDraft = run.store.getState().messages.currentConversation!;
        const secondMessage = newMessageAction(makeUserItem({ type: "text", text: "Second question" }));
        run.store.dispatch(secondMessage);
        await run.start(secondMessage).toPromise();
        const selected = run.store.getState().messages.currentConversation;

        pending.resolve(created);
        await firstTask.toPromise();

        const state = run.store.getState().messages;
        expect(state.currentConversation).toEqual(selected);
        expect(state.currentConversation).toMatchObject({
            id: "second-created",
            localId: secondDraft.localId,
        });
        expect(state.threadId).toBe("second-created");
        expect(state.conversations).toEqual(
            expect.arrayContaining([
                expect.objectContaining({ id: created.id, localId: draft.localId }),
                expect.objectContaining({ id: "second-created", localId: secondDraft.localId }),
            ]),
        );
        expect(state.conversations).toHaveLength(2);
        expect(run.messages().at(-1)?.complete).toBe(true);
        expect(
            conversationMessagesByIdSelector(run.store.getState(), secondDraft.localId).at(-1)?.complete,
        ).toBe(true);
        expect(run.api.getConversationThread.mock.calls).toEqual([["second-created"], [created.id]]);
    });

    it.each([
        { current: conversation, selectedAgentId: "other-agent", expected: conversation.agentId },
        {
            current: { ...conversation, agentId: undefined },
            selectedAgentId: "selected-agent",
            expected: "selected-agent",
        },
        { current: conversation, pendingAgentId: "next-agent", expected: "next-agent" },
        { current: draft, selectedAgentId: "selected-agent", expected: "selected-agent" },
        { current: { ...conversation, agentId: undefined }, expected: undefined },
    ])("captures the responding agent when evaluation starts: %j", async ({ expected, ...options }) => {
        const run = setup(options);
        await run.start().toPromise();

        expect(run.messages().at(-1)?.agentId).toBe(expected);
    });

    it("reuses persisted conversations without creating or renaming them", async () => {
        const run = setup();
        await run.start().toPromise();

        expect(run.api.create).not.toHaveBeenCalled();
        expect(run.api.update).not.toHaveBeenCalled();
        expect(run.api.switchAgent).not.toHaveBeenCalled();
        expect(run.api.getConversationThread).toHaveBeenCalledExactlyOnceWith(conversation.id);
        expect(run.getChatConversations).toHaveBeenCalledExactlyOnceWith();
        expect(run.actions.map((action) => action.type)).toEqual([
            evaluateMessageAction.type,
            evaluateMessageStreamingAction.type,
            evaluateMessageCompleteAction.type,
        ]);
    });

    it.each([
        { isPreview: false, selectedAgentId: "selected-agent", expected: { agentId: "selected-agent" } },
        { isPreview: false, selectedAgentId: undefined, expected: undefined },
        { isPreview: true, selectedAgentId: "selected-agent", expected: undefined },
    ])(
        "creates a draft with the existing agent/preview policy: %j",
        async ({ isPreview, selectedAgentId, expected }) => {
            const run = setup({ current: draft, isPreview, selectedAgentId });
            const pending = deferred<IChatConversation>();
            run.api.create.mockImplementationOnce(() => {
                run.trace.push("create");
                return pending.promise;
            });

            const task = run.start();
            expect(run.store.getState().messages.conversationsData[draft.localId].asyncProcess).toBe(
                "evaluating",
            );
            expect(run.messages().map((message) => message.role)).toEqual(["user", "assistant"]);
            expect(run.messages().at(-1)?.streaming).toBeUndefined();
            expect(run.api.update).not.toHaveBeenCalled();
            expect(run.query).not.toHaveBeenCalled();
            pending.resolve(created);
            await task.toPromise();

            expect(run.workspace).toHaveBeenCalledWith("workspace-1");
            expect(run.getChatConversations.mock.calls).toEqual([[{ isPreview }], []]);
            expect(run.api.create).toHaveBeenCalledExactlyOnceWith(expected);
            expect(run.api.create.mock.contexts[0]).toBe(run.api);
            expect(run.api.update).toHaveBeenCalledExactlyOnceWith(created.id, { title: "How are sales?" });
            expect(run.api.update.mock.contexts[0]).toBe(run.api);
            expect(run.api.getConversationThread).toHaveBeenCalledExactlyOnceWith(created.id);
            expect(run.store.getState().messages.currentConversation).toMatchObject({
                id: created.id,
                localId: draft.localId,
                title: "Server title",
                agentId: expected?.agentId,
            });
            expect(
                run.actions.filter(upsertConversationAction.match).at(-1)?.payload.conversation,
            ).toStrictEqual({
                ...created,
                localId: draft.localId,
                title: "Server title",
                agentId: expected?.agentId,
            });
            expect(run.trace).toEqual([
                evaluateMessageAction.type,
                "create",
                upsertConversationAction.type,
                "update",
                upsertConversationAction.type,
                "chatConversationChanged",
                "reasoning",
                "query",
                "stream",
                evaluateMessageStreamingAction.type,
                "reasoning",
                evaluateMessageCompleteAction.type,
            ]);
            expect(run.actions.filter(evaluateMessageCompleteAction.match)[0].payload).toMatchObject({
                conversationId: draft.localId,
                threadId: created.id,
                cancelled: false,
                responseCompleted: true,
            });
        },
    );

    it.each([
        { createdAgentId: "created-agent", updatedAgentId: "updated-agent", expected: "updated-agent" },
        { createdAgentId: "created-agent", updatedAgentId: undefined, expected: "created-agent" },
        { createdAgentId: undefined, updatedAgentId: undefined, expected: "selected-agent" },
    ])("preserves creation agent precedence: %j", async ({ createdAgentId, updatedAgentId, expected }) => {
        const run = setup({ current: draft, selectedAgentId: "selected-agent" });
        run.api.create.mockResolvedValueOnce({ ...created, agentId: createdAgentId });
        run.api.update.mockResolvedValueOnce({ ...created, agentId: updatedAgentId });

        await run.start().toPromise();

        expect(run.store.getState().messages.currentConversation?.agentId).toBe(expected);
    });

    it("does not generate a title for clarifying answers", async () => {
        const run = setup({
            current: draft,
            content: { type: "clarifyingAnswers", questionsItemId: "questions", answers: [] },
        });

        await run.start().toPromise();

        expect(run.api.update).toHaveBeenCalledExactlyOnceWith(created.id, { title: undefined });
        expect(run.query).toHaveBeenCalledExactlyOnceWith({
            type: "clarifyingAnswers",
            questionsItemId: "questions",
            answers: [],
        });
    });

    it.each(["create", "update"] as const)(
        "keeps %s failures on the local conversation without starting a stream",
        async (stage) => {
            const run = setup({ current: draft });
            run.api[stage].mockRejectedValueOnce(new Error("Preparation failed"));

            await run.start().toPromise();

            expect(run.actions.map((action) => action.type)).toEqual([
                evaluateMessageAction.type,
                ...(stage === "update" ? [upsertConversationAction.type] : []),
                evaluateMessageErrorAction.type,
                evaluateMessageCompleteAction.type,
            ]);
            expect(run.messages().at(-1)?.content).toMatchObject({
                type: "error",
                message: "Error: Preparation failed",
            });
            expect(run.store.getState().messages.currentConversation?.id).toBe(
                stage === "update" ? created.id : "",
            );
            expect(run.store.getState().messages.currentConversation?.inProgress).toBe(false);
            expect(run.messages().at(-1)).toMatchObject({ complete: true, streaming: false });
            expect(run.query).not.toHaveBeenCalled();
            expect(run.dispatchEvent).not.toHaveBeenCalled();
        },
    );

    it.each(["create", "update"] as const)("finalizes an expired session during draft %s", async (stage) => {
        const run = setup({ current: draft });
        run.api[stage].mockRejectedValueOnce(new NotAuthenticated("No session or session expired"));

        await run.start().toPromise();

        expect(run.messages().at(-1)).toMatchObject({
            content: { type: "error", code: 401, reason: "NOT_AUTHENTICATED" },
            complete: true,
            streaming: false,
        });
        expect(run.store.getState().messages.currentConversation?.inProgress).toBe(false);
        expect(run.store.getState().messages.conversationsData[draft.localId].asyncProcess).toBeUndefined();
        expect(run.stream).not.toHaveBeenCalled();
        expect(run.actions.filter(evaluateMessageCompleteAction.match)).toHaveLength(1);
    });

    it("finishes every prompt consistently after session expiry and allows recovery", async () => {
        const run = setup();
        for (let attempt = 0; attempt < 3; attempt++) {
            run.stream.mockImplementationOnce(
                () =>
                    new ReadableStream<IChatConversationItem>({
                        start(controller) {
                            controller.error(new NotAuthenticated("No session or session expired"));
                        },
                    }),
            );
            const action = newMessageAction(makeUserItem({ type: "text", text: `Question ${attempt}` }));
            run.store.dispatch(action);
            await run.start(action).toPromise();

            expect(run.messages().at(-1)).toMatchObject({
                content: { type: "error", code: 401, reason: "NOT_AUTHENTICATED" },
                complete: true,
                streaming: false,
            });
            expect(run.store.getState().messages.currentConversation?.inProgress).toBe(false);
            expect(
                run.store.getState().messages.conversationsData[conversation.localId].asyncProcess,
            ).toBeUndefined();
        }

        await run.start().toPromise();
        expect(run.messages().at(-1)).toMatchObject({
            content: { type: "text", text: "Sales are growing." },
            complete: true,
            streaming: false,
        });
    });

    it("does not commit creation or start a stream after cancellation", async () => {
        const run = setup({ current: draft });
        const pending = deferred<IChatConversation>();
        run.api.create.mockReturnValueOnce(pending.promise);
        const task = run.start();

        task.cancel();
        await task.toPromise();
        pending.resolve(created);
        await Promise.resolve();

        expect(run.actions.map((action) => action.type)).toEqual([
            evaluateMessageAction.type,
            evaluateMessageCompleteAction.type,
        ]);
        expect(run.messages().at(-1)).toMatchObject({ complete: true, streaming: false, cancelled: true });
        expect(run.api.update).not.toHaveBeenCalled();
        expect(run.query).not.toHaveBeenCalled();
        expect(run.store.getState().messages.currentConversation?.id).toBe("");
    });
});

describe("onUserMessage deferred agent switching", () => {
    it.each([
        { navigateAway: false, pinned: false },
        { navigateAway: false, pinned: true },
        { navigateAway: true, pinned: false },
        { navigateAway: true, pinned: true },
    ])("preserves current metadata when an agent switch completes: %j", async ({ navigateAway, pinned }) => {
        const run = setup({ current: { ...conversation, pinned: !pinned }, pendingAgentId: "next-agent" });
        const pending = deferred<IChatConversation>();
        run.api.switchAgent.mockReturnValueOnce(pending.promise);
        const task = run.start();
        expect(run.api.switchAgent).toHaveBeenCalledOnce();

        run.store.dispatch(renameConversationSuccessAction({ conversation, title: "Renamed conversation" }));
        run.store.dispatch(pinConversationSuccessAction({ conversation, pinned }));
        if (navigateAway) {
            run.store.dispatch(startNewConversationAction());
            run.store.dispatch(setSelectedAgentAction({ agentId: "other-agent" }));
        }
        const selected = run.store.getState().messages;
        const switched = {
            ...conversation,
            id: "switched-conversation",
            agentId: "next-agent",
            pinned: !pinned,
            updatedAt: "2026-01-02T00:00:00Z",
        };

        pending.resolve(switched);
        await task.toPromise();

        const state = run.store.getState().messages;
        const expected = {
            ...conversation,
            id: switched.id,
            agentId: switched.agentId,
            title: "Renamed conversation",
            pinned,
            updatedAt: selected.conversations?.find((item) => item.localId === conversation.localId)
                ?.updatedAt,
            inProgress: false,
        };
        expect(state.conversations?.find((item) => item.localId === conversation.localId)).toEqual(expected);
        expect(state.currentConversation).toEqual(navigateAway ? selected.currentConversation : expected);
        expect(state.threadId).toBe(navigateAway ? selected.threadId : switched.id);
        expect(state.selectedAgentId).toBe(navigateAway ? "other-agent" : switched.agentId);
        expect(run.api.switchAgent).toHaveBeenCalledExactlyOnceWith(conversation.id, "next-agent");
        expect(run.api.getConversationThread).toHaveBeenCalledExactlyOnceWith(switched.id);
        expect(run.messages().at(-1)?.complete).toBe(true);
    });

    it.each(["existing", "new"])(
        "does not select the switched conversation after navigating elsewhere (%s)",
        async (navigation) => {
            const run = setup({ pendingAgentId: "next-agent" });
            const pending = deferred<IChatConversation>();
            run.api.switchAgent.mockReturnValueOnce(pending.promise);
            const task = run.start();

            if (navigation === "existing") {
                run.store.dispatch(
                    setCurrentConversationAction({
                        conversation: {
                            ...conversation,
                            id: "other-server",
                            localId: "other-local",
                            agentId: "other-agent",
                        },
                    }),
                );
            } else {
                run.store.dispatch(startNewConversationAction());
                run.store.dispatch(setSelectedAgentAction({ agentId: "other-agent" }));
            }
            const selected = run.store.getState().messages;

            pending.resolve({ ...conversation, agentId: "next-agent" });
            await task.toPromise();

            const state = run.store.getState().messages;
            expect(state.currentConversation).toEqual(selected.currentConversation);
            expect(state.threadId).toBe(selected.threadId);
            expect(state.loaded).toBe(selected.loaded);
            expect(state.selectedAgentId).toBe("other-agent");
            expect(state.conversations?.find((item) => item.localId === conversation.localId)?.agentId).toBe(
                "next-agent",
            );
            expect(run.api.getConversationThread).toHaveBeenCalledExactlyOnceWith(conversation.id);
            expect(run.messages().at(-1)?.complete).toBe(true);
        },
    );

    it("blocks input and applies the switch before querying, preserving the runtime conversation ID", async () => {
        const run = setup({ pendingAgentId: "next-agent" });
        const pending = deferred<IChatConversation>();
        run.api.switchAgent.mockImplementationOnce(() => {
            run.trace.push("switch");
            return pending.promise;
        });

        const task = run.start();
        expect(run.messages().map((message) => message.role)).toEqual(["system", "user", "assistant"]);
        expect(run.store.getState().messages.conversationsData[conversation.localId].asyncProcess).toBe(
            "evaluating",
        );
        expect(run.query).not.toHaveBeenCalled();
        expect(run.api.switchAgent).toHaveBeenCalledExactlyOnceWith(conversation.id, "next-agent");
        expect(run.api.switchAgent.mock.contexts[0]).toBe(run.api);
        pending.resolve({ ...conversation, agentId: "next-agent" });
        await task.toPromise();

        expect(run.getChatConversations.mock.calls).toEqual([[{ isPreview: false }], []]);
        expect(run.actions.filter(applyPendingAgentSwitchAction.match)[0].payload).toEqual({
            conversationLocalId: conversation.localId,
            beforeItemLocalId: run.action.payload.localId,
        });
        expect(run.trace).toEqual([
            evaluateMessageAction.type,
            "reasoning",
            applyPendingAgentSwitchAction.type,
            "switch",
            upsertConversationAction.type,
            "query",
            "stream",
            evaluateMessageStreamingAction.type,
            "reasoning",
            evaluateMessageCompleteAction.type,
        ]);
        expect(run.store.getState().messages.currentConversation).toMatchObject({
            id: conversation.id,
            localId: conversation.localId,
            agentId: "next-agent",
        });
    });

    it("rolls back a rejected switch and errors the placeholder without querying", async () => {
        const error = new Error("Switch failed");
        const logged = vi.spyOn(console, "error").mockImplementation(() => {});
        const run = setup({ pendingAgentId: "next-agent" });
        run.api.switchAgent.mockRejectedValueOnce(error);

        await run.start().toPromise();

        expect(logged).toHaveBeenCalledExactlyOnceWith(
            "Failed to switch agent before sending message",
            error,
        );
        expect(run.actions.map((action) => action.type)).toEqual([
            evaluateMessageAction.type,
            applyPendingAgentSwitchAction.type,
            revertAgentSwitchAction.type,
            evaluateMessageErrorAction.type,
            evaluateMessageCompleteAction.type,
        ]);
        expect(run.actions.filter(revertAgentSwitchAction.match)[0].payload).toEqual({
            previousAgentId: "previous-agent",
            failedAgentId: "next-agent",
            conversationLocalId: conversation.localId,
        });
        expect(run.messages().map((message) => message.role)).toEqual(["user", "assistant"]);
        expect(run.messages().at(-1)).toMatchObject({
            content: { type: "error", message: "Error: Switch failed" },
            complete: true,
            streaming: false,
        });
        expect(run.actions.filter(evaluateMessageCompleteAction.match)[0].payload).toMatchObject({
            cancelled: false,
        });
        expect(run.actions.filter(evaluateMessageCompleteAction.match)[0].payload).not.toHaveProperty(
            "responseCompleted",
        );
        expect(run.query).not.toHaveBeenCalled();
        expect(run.store.getState().messages.currentConversation?.agentId).toBe("previous-agent");
        expect(
            run.store.getState().messages.conversationsData[conversation.localId].asyncProcess,
        ).toBeUndefined();
    });

    it("skips a pending switch defensively in preview mode", async () => {
        const run = setup({ pendingAgentId: "next-agent", isPreview: true });

        await run.start().toPromise();

        expect(run.api.switchAgent).not.toHaveBeenCalled();
        expect(run.actions.some(applyPendingAgentSwitchAction.match)).toBe(false);
        expect(
            run.store.getState().messages.conversationsData[conversation.localId].pendingAgentSwitch,
        ).toEqual({
            previousAgentId: "previous-agent",
            agentId: "next-agent",
        });
        expect(run.stream).toHaveBeenCalledOnce();
    });

    it("finalizes cancellation during a switch without rollback or a late query", async () => {
        const run = setup({ pendingAgentId: "next-agent" });
        const pending = deferred<IChatConversation>();
        run.api.switchAgent.mockReturnValueOnce(pending.promise);
        const task = run.start();

        task.cancel();
        await task.toPromise();
        pending.resolve({ ...conversation, agentId: "next-agent" });
        await Promise.resolve();

        expect(run.actions.map((action) => action.type)).toEqual([
            evaluateMessageAction.type,
            applyPendingAgentSwitchAction.type,
            evaluateMessageCompleteAction.type,
        ]);
        expect(run.actions.filter(evaluateMessageCompleteAction.match)[0].payload).toMatchObject({
            conversationId: conversation.localId,
            threadId: conversation.id,
            cancelled: true,
        });
        expect(run.actions.filter(evaluateMessageCompleteAction.match)[0].payload).not.toHaveProperty(
            "responseCompleted",
        );
        expect(run.query).not.toHaveBeenCalled();
        expect(run.messages().at(-1)).toMatchObject({ complete: true, streaming: false, cancelled: true });
    });
});
