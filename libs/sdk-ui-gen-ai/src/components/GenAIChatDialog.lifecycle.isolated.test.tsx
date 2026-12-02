// (C) 2026 GoodData Corporation

import { useState } from "react";

import { type Middleware, type UnknownAction, configureStore } from "@reduxjs/toolkit";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { defaultImport } from "default-import";
import { Provider } from "react-redux";
import createSagaMiddleware, { type Task } from "redux-saga";
import { afterEach, describe, expect, it, vi } from "vitest";

import { dummyBackend } from "@gooddata/sdk-backend-mockingbird";
import { type IChatConversationItem, type IChatConversationThreadQuery } from "@gooddata/sdk-backend-spi";

import { type IChatConversationLocal, makeUserItem } from "../model.js";
import {
    chatWindowSliceReducer,
    setOpenAction,
    setSettingsAction,
} from "../store/chatWindow/chatWindowSlice.js";
import { conversationMessagesByIdSelector } from "../store/messages/messagesSelectors.js";
import {
    cancelAsyncAction,
    loadConversationSuccessAction,
    loadConversationsSuccessAction,
    messagesSliceReducer,
    newMessageAction,
    stopResponseAction,
} from "../store/messages/messagesSlice.js";
import { watchConversationEvaluations } from "../store/sideEffects/watchConversationEvaluations.js";

import { GenAIChatDialog } from "./GenAIChatDialog.js";

vi.mock("./KeyDriverAnalysis.js", () => ({ KeyDriverAnalysis: () => null }));

const conversation: IChatConversationLocal = {
    id: "backend-id",
    localId: "local-id",
    title: "Original conversation",
    createdAt: "2026-01-01T00:00:00Z",
    updatedAt: "2026-01-01T00:00:00Z",
};
const other = { ...conversation, id: "other-backend", localId: "other-local", title: "Other conversation" };
const tasks: Task[] = [];

afterEach(async () => {
    cleanup();
    for (const task of tasks.splice(0)) {
        task.cancel();
        await task.toPromise();
    }
});

function setup(loading = false) {
    const controllers: ReadableStreamDefaultController<IChatConversationItem>[] = [];
    const cancelReader = vi.fn();
    const stream = vi.fn(
        () =>
            new ReadableStream<IChatConversationItem>({
                start(controller) {
                    controllers.push(controller);
                },
                cancel: cancelReader,
            }),
    );
    const query: IChatConversationThreadQuery = {
        withSearchLimit: () => query,
        withCreateLimit: () => query,
        withUserContext: () => query,
        withObjectTypes: () => query,
        withAllowedRelationshipTypes: () => query,
        withIncludeTags: () => query,
        withExcludeTags: () => query,
        withEffort: () => query,
        withPublisherDocumentFormat: () => query,
        stream,
    };
    const cancel = vi.fn(async () => {});
    const backend = dummyBackend();
    const workspace = backend.workspace("ws");
    vi.spyOn(workspace, "genAI").mockReturnValue({
        getChatConversations: () => ({ getConversationThread: () => ({ query: () => query }), cancel }),
    } as unknown as ReturnType<typeof workspace.genAI>);
    vi.spyOn(backend, "workspace").mockReturnValue(workspace);
    const saga = defaultImport(createSagaMiddleware)({
        context: {
            backend,
            workspace: "ws",
            isPreview: false,
            eventDispatcher: { dispatch: vi.fn() },
        },
    });
    const actions: UnknownAction[] = [];
    const recordActions: Middleware = () => (next) => (action) => {
        actions.push(action as UnknownAction);
        return next(action);
    };
    const store = configureStore({
        reducer: { messages: messagesSliceReducer, chatWindow: chatWindowSliceReducer },
        middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(recordActions, saga),
    });
    store.dispatch(
        setSettingsAction({
            settings: {
                userId: "user-1",
                workspace: "ws",
                locale: "en-US",
                separators: { thousand: ",", decimal: "." },
                enableAiAgenticMultiConversations: true,
            },
        }),
    );
    store.dispatch(setOpenAction({ isOpen: true }));
    if (!loading) {
        store.dispatch(loadConversationsSuccessAction({ conversations: [conversation, other] }));
    }
    store.dispatch(
        loadConversationSuccessAction({
            currentConversation: other,
            conversationItems: [makeUserItem({ type: "text", text: "Previous question" })],
        }),
    );
    store.dispatch(
        loadConversationSuccessAction({ currentConversation: conversation, conversationItems: [] }),
    );
    tasks.push(saga.run(watchConversationEvaluations));
    store.dispatch(newMessageAction(makeUserItem({ type: "text", text: "Original question" })));

    function Harness() {
        const [isOpen, setOpen] = useState(true);
        return (
            <Provider store={store}>
                <button onClick={() => setOpen(true)}>Reopen chat</button>
                <GenAIChatDialog
                    backend={backend}
                    workspace="ws"
                    isOpen={isOpen}
                    onOpen={() => setOpen(true)}
                    onClose={() => setOpen(false)}
                />
            </Provider>
        );
    }
    render(<Harness />);

    return {
        store,
        actions,
        controllers,
        cancel,
        cancelReader,
        stream,
        messages: () => conversationMessagesByIdSelector(store.getState(), conversation.localId),
        async chunk(text: string) {
            await act(async () => {
                controllers[0].enqueue({
                    type: "item",
                    id: "answer",
                    responseId: "response",
                    role: "assistant",
                    content: { type: "text", text },
                    createdAt: 1,
                });
            });
            await waitFor(() => expect(this.messages().at(-1)?.content).toEqual({ type: "text", text }));
        },
        async finish() {
            await act(async () => controllers[0].close());
            await waitFor(() => expect(this.messages().at(-1)?.complete).toBe(true));
        },
        expectNotCancelled() {
            expect(cancel).not.toHaveBeenCalled();
            expect(cancelReader).not.toHaveBeenCalled();
            expect(actions.filter(stopResponseAction.match)).toEqual([]);
        },
    };
}

describe("background generation through dialog interactions", () => {
    it.each(["close button", "Escape", "close during thread loading"])(
        "continues after %s and reopening",
        async (activation) => {
            const run = setup(activation === "close during thread loading");
            const close = await screen.findByRole("button", { name: "Close assistant" });
            if (activation === "Escape") {
                close.focus();
                fireEvent.keyDown(close, { key: "Escape" });
            } else {
                fireEvent.click(close);
            }
            expect(screen.queryByRole("button", { name: "Close assistant" })).not.toBeInTheDocument();
            expect(run.store.getState().chatWindow.isOpen).toBe(false);
            expect(run.actions.some(cancelAsyncAction.match)).toBe(
                activation === "close during thread loading",
            );
            if (activation === "close during thread loading") {
                act(() =>
                    run.store.dispatch(
                        loadConversationsSuccessAction({ conversations: [conversation, other] }),
                    ),
                );
            }
            await run.chunk("Generated while closed");
            await run.finish();
            run.expectNotCancelled();
            expect(run.messages().at(-1)?.cancelled).toBe(false);

            fireEvent.click(screen.getByRole("button", { name: "Reopen chat" }));
            expect(await screen.findByText("Generated while closed")).toBeInTheDocument();
            expect(run.store.getState().chatWindow.isOpen).toBe(true);
            run.expectNotCancelled();
        },
    );

    it.each([false, true])(
        "keeps background output isolated after header navigation (new evaluation: %s)",
        async (evaluateOther) => {
            const run = setup();
            await run.chunk("Partial original answer");
            fireEvent.click(await screen.findByRole("button", { name: "New conversation" }));
            run.expectNotCancelled();
            expect(run.store.getState().messages.currentConversation?.localId).not.toBe(conversation.localId);

            fireEvent.click(screen.getByRole("button", { name: "Recent conversations" }));
            fireEvent.click(await screen.findByText("Other conversation"));
            expect(run.store.getState().messages.currentConversation?.localId).toBe(other.localId);
            if (evaluateOther) {
                act(() =>
                    run.store.dispatch(
                        newMessageAction(makeUserItem({ type: "text", text: "Other question" })),
                    ),
                );
            }
            expect(run.stream).toHaveBeenCalledTimes(evaluateOther ? 2 : 1);
            const selected = run.store.getState().messages.currentConversation;
            const data = run.store.getState().messages.conversationsData[other.localId];

            await run.chunk("Original background answer");
            expect(run.store.getState().messages.currentConversation).toEqual(selected);
            expect(run.store.getState().messages.conversationsData[other.localId]).toEqual(data);
            await run.finish();

            expect(run.store.getState().messages.currentConversation).toEqual(selected);
            expect(run.store.getState().messages.conversationsData[other.localId]).toEqual(data);
            expect(data?.asyncProcess).toBe(evaluateOther ? "evaluating" : undefined);
            expect(run.messages().at(-1)).toMatchObject({ complete: true, cancelled: false });
            expect(screen.queryByText("Original background answer")).not.toBeInTheDocument();
            run.expectNotCancelled();
        },
    );
});
