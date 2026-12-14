// (C) 2026 GoodData Corporation

import { type UnknownAction, configureStore } from "@reduxjs/toolkit";
import { runSaga, stdChannel } from "redux-saga";
import { describe, expect, it, vi } from "vitest";

import { type IChatConversationItem } from "@gooddata/sdk-backend-spi";

import { chatWindowSliceReducer } from "../chatWindow/chatWindowSlice.js";
import {
    conversationMessagesSelector,
    globalErrorSelector,
    loadedSelector,
} from "../messages/messagesSelectors.js";
import { cancelAsyncAction, messagesSliceReducer } from "../messages/messagesSlice.js";

import { type IGenAIConversationLoader, onReadOnlyThreadLoad } from "./conversationReadOnly.js";

const ITEMS: IChatConversationItem[] = [
    {
        type: "item",
        id: "question",
        responseId: "response-1",
        createdAt: 1,
        role: "user",
        content: { type: "text", text: "What were the sales last quarter?" },
    },
    {
        type: "item",
        id: "answer",
        responseId: "response-1",
        createdAt: 2,
        role: "assistant",
        content: { type: "text", text: "Sales were $24.3 M." },
    },
];

function runLoad(loader: IGenAIConversationLoader) {
    const store = configureStore({
        reducer: { messages: messagesSliceReducer, chatWindow: chatWindowSliceReducer },
        // As in the chat's own store: a load error travels in the action.
        middleware: (getDefaultMiddleware) =>
            getDefaultMiddleware({ serializableCheck: { ignoredActionPaths: ["payload.error"] } }),
    });
    const channel = stdChannel();
    const task = runSaga(
        {
            channel,
            context: { conversationLoader: loader },
            dispatch: (action) => store.dispatch(action as UnknownAction),
            getState: store.getState,
        },
        onReadOnlyThreadLoad,
    );
    return { store, channel, done: task.toPromise() };
}

describe("onReadOnlyThreadLoad", () => {
    it("shows the loaded items as the conversation", async () => {
        const loader = { loadItems: vi.fn(async () => ITEMS) };

        const { store, done } = runLoad(loader);
        await done;

        expect(loader.loadItems).toHaveBeenCalledWith({ signal: expect.any(AbortSignal) });
        expect(loadedSelector(store.getState())).toBe(true);
        expect(conversationMessagesSelector(store.getState())).toEqual(
            ITEMS.map((item) => expect.objectContaining({ id: item.id, content: item.content })),
        );
    });

    it("shows the error when the conversation cannot be loaded", async () => {
        const { store, done } = runLoad({
            loadItems: () => Promise.reject(new Error("Conversation not found.")),
        });
        await done;

        expect(loadedSelector(store.getState())).toBe(true);
        expect(globalErrorSelector(store.getState())).toEqual(
            expect.objectContaining({ message: "Conversation not found." }),
        );
    });

    it("stops loading when the load is cancelled", async () => {
        let signal: AbortSignal | undefined;
        const { store, channel, done } = runLoad({
            loadItems: (options) => {
                signal = options.signal;
                return new Promise(() => {});
            },
        });

        channel.put(cancelAsyncAction());
        await done;

        expect(signal?.aborted).toBe(true);
        expect(conversationMessagesSelector(store.getState())).toEqual([]);
    });
});
