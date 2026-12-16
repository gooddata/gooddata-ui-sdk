// (C) 2026 GoodData Corporation

import { type ReactNode } from "react";

import { configureStore } from "@reduxjs/toolkit";
import { act, renderHook } from "@testing-library/react";
import { Provider } from "react-redux";
import { describe, expect, it, vi } from "vitest";

import { makeAssistantItem } from "../model.js";
import { chatWindowSliceReducer } from "../store/chatWindow/chatWindowSlice.js";
import {
    evaluateMessageAction,
    loadConversationSuccessAction,
    messagesSliceReducer,
    stopResponseAction,
} from "../store/messages/messagesSlice.js";

import { useGenAiStopResponse } from "./useGenAiStopResponse.js";

const conversation = {
    id: "backend-id",
    localId: "local-id",
    createdAt: "2026-01-01",
    updatedAt: "2026-01-01",
};

function renderStop(isAnswering: boolean) {
    const store = configureStore({
        reducer: { messages: messagesSliceReducer, chatWindow: chatWindowSliceReducer },
    });
    store.dispatch(
        loadConversationSuccessAction({ currentConversation: conversation, conversationItems: [] }),
    );
    if (isAnswering) {
        store.dispatch(
            evaluateMessageAction({ message: makeAssistantItem(), conversationId: conversation.localId }),
        );
    }
    const dispatch = vi.spyOn(store, "dispatch");
    const wrapper = ({ children }: { children: ReactNode }) => <Provider store={store}>{children}</Provider>;
    const stop = renderHook(() => useGenAiStopResponse(), { wrapper }).result.current;

    return { stop, dispatch };
}

describe("useGenAiStopResponse", () => {
    it("stops the running answer of the current conversation", () => {
        const { stop, dispatch } = renderStop(true);

        act(() => stop());

        expect(dispatch).toHaveBeenCalledExactlyOnceWith(
            stopResponseAction({ conversationLocalId: "local-id" }),
        );
    });

    it("does nothing when no answer runs", () => {
        const { stop, dispatch } = renderStop(false);

        act(() => stop());

        expect(dispatch).not.toHaveBeenCalled();
    });
});
