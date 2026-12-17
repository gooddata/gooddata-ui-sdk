// (C) 2026 GoodData Corporation

import { configureStore } from "@reduxjs/toolkit";
import { fireEvent, render, screen } from "@testing-library/react";
import { IntlProvider } from "react-intl";
import { Provider } from "react-redux";
import { describe, expect, it, vi } from "vitest";

import { makeAssistantItem } from "../model.js";
import { chatWindowSliceReducer, setSettingsAction } from "../store/chatWindow/chatWindowSlice.js";
import {
    evaluateMessageAction,
    loadConversationSuccessAction,
    messagesSliceReducer,
    startNewConversationAction,
} from "../store/messages/messagesSlice.js";

import { GenAIChatHeader } from "./GenAIChatHeader.js";

function renderHeader(evaluating: boolean) {
    const store = configureStore({
        reducer: { messages: messagesSliceReducer, chatWindow: chatWindowSliceReducer },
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
    store.dispatch(
        loadConversationSuccessAction({
            currentConversation: { localId: "local-id", id: "backend-id", createdAt: "", updatedAt: "" },
            conversationItems: [],
        }),
    );
    if (evaluating) {
        store.dispatch(evaluateMessageAction({ message: makeAssistantItem(), conversationId: "local-id" }));
    }
    const dispatch = vi.spyOn(store, "dispatch");
    render(
        <Provider store={store}>
            <IntlProvider
                locale="en"
                messages={{ "gd.gen-ai.header.new-conversation-tooltip": "New conversation" }}
                onError={() => {}}
            >
                <GenAIChatHeader onClose={() => {}} />
            </IntlProvider>
        </Provider>,
    );
    return { store, dispatch };
}

describe("New conversation", () => {
    it("remains available during evaluation without stopping the outgoing response", () => {
        const { store, dispatch } = renderHeader(true);
        const outgoing = store.getState().messages.conversationsData["local-id"];

        expect(screen.getByRole("button", { name: "New conversation" })).not.toHaveAttribute(
            "aria-disabled",
            "true",
        );
        fireEvent.click(screen.getByRole("button", { name: "New conversation" }));

        expect(dispatch).toHaveBeenCalledExactlyOnceWith(startNewConversationAction());
        expect(store.getState().messages.currentConversation).toEqual({
            id: "",
            localId: expect.any(String),
            title: "",
            createdAt: expect.any(String),
            updatedAt: expect.any(String),
        });
        expect(store.getState().messages.currentConversation?.localId).not.toBe("local-id");
        expect(store.getState().messages.conversationsData["local-id"]).toEqual(outgoing);
        expect(outgoing.asyncProcess).toBe("evaluating");
        expect(screen.getByRole("button", { name: "New conversation" })).toHaveAttribute(
            "aria-disabled",
            "true",
        );
    });

    it("remains disabled for an empty conversation", () => {
        const { dispatch } = renderHeader(false);

        expect(screen.getByRole("button", { name: "New conversation" })).toHaveAttribute(
            "aria-disabled",
            "true",
        );
        fireEvent.click(screen.getByRole("button", { name: "New conversation" }));

        expect(dispatch).not.toHaveBeenCalled();
    });
});
