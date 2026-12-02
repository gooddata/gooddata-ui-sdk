// (C) 2026 GoodData Corporation

import { configureStore } from "@reduxjs/toolkit";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { Provider } from "react-redux";
import { describe, expect, it, vi } from "vitest";

import { makeAssistantItem } from "../../model.js";
import { chatWindowSliceReducer } from "../../store/chatWindow/chatWindowSlice.js";
import {
    evaluateMessageAction,
    loadConversationSuccessAction,
    messagesSliceReducer,
    startNewConversationAction,
    stopResponseAction,
} from "../../store/messages/messagesSlice.js";

import { useStopResponse } from "./useStopResponse.js";

const conversation = {
    id: "backend-id",
    localId: "local-id",
    createdAt: "2026-01-01",
    updatedAt: "2026-01-01",
};

function renderChat(evaluating = true) {
    const store = configureStore({
        reducer: { messages: messagesSliceReducer, chatWindow: chatWindowSliceReducer },
    });
    store.dispatch(
        loadConversationSuccessAction({ currentConversation: conversation, conversationItems: [] }),
    );
    if (evaluating) {
        store.dispatch(
            evaluateMessageAction({ message: makeAssistantItem(), conversationId: conversation.localId }),
        );
    }
    const dispatch = vi.spyOn(store, "dispatch");
    const onFocus = vi.fn();

    function Chat() {
        const { stopResponse } = useStopResponse(onFocus);
        return <button onClick={stopResponse}>Stop response</button>;
    }

    const result = render(
        <Provider store={store}>
            <Chat />
        </Provider>,
    );
    return { ...result, dispatch, store, onFocus };
}

describe("explicit Stop", () => {
    it("dispatches Stop with the local conversation ID and restores composer focus", () => {
        const { dispatch, onFocus } = renderChat();

        fireEvent.click(screen.getByRole("button", { name: "Stop response" }));

        expect(dispatch).toHaveBeenCalledExactlyOnceWith(
            stopResponseAction({ conversationLocalId: "local-id" }),
        );
        expect(onFocus).toHaveBeenCalledOnce();
    });

    it("does not stop on Escape, even with the Stop button focused", () => {
        const { dispatch, onFocus } = renderChat();
        const stop = screen.getByRole("button", { name: "Stop response" });
        stop.focus();

        expect(fireEvent.keyDown(stop, { key: "Escape" })).toBe(true);

        expect(dispatch).not.toHaveBeenCalled();
        expect(onFocus).not.toHaveBeenCalled();
    });

    it("does not stop on unmount", () => {
        const { dispatch, unmount } = renderChat();

        unmount();

        expect(dispatch).not.toHaveBeenCalled();
    });

    it("does not stop when starting a new conversation", () => {
        const { dispatch, store } = renderChat();

        act(() => {
            store.dispatch(startNewConversationAction());
        });

        expect(dispatch).toHaveBeenCalledExactlyOnceWith(startNewConversationAction());
        expect(store.getState().messages.conversationsData[conversation.localId].asyncProcess).toBe(
            "evaluating",
        );
    });

    it("ignores button activation when no evaluation is running", () => {
        const { dispatch, onFocus } = renderChat(false);

        fireEvent.click(screen.getByRole("button", { name: "Stop response" }));

        expect(dispatch).not.toHaveBeenCalled();
        expect(onFocus).not.toHaveBeenCalled();
    });
});
