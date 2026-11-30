// (C) 2026 GoodData Corporation

import { configureStore } from "@reduxjs/toolkit";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { Provider } from "react-redux";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { IntlWrapper } from "../localization/IntlWrapper.js";
import { type IChatConversationLocal } from "../model.js";
import { chatWindowSliceReducer, setHistoryAction } from "../store/chatWindow/chatWindowSlice.js";
import {
    loadConversationSuccessAction,
    loadConversationsSuccessAction,
    messagesSliceReducer,
} from "../store/messages/messagesSlice.js";

import { CustomizationProvider } from "./CustomizationProvider.js";
import { GenAIChatConversations } from "./GenAIChatConversations.js";

const conversations: IChatConversationLocal[] = Array.from({ length: 30 }, (_, index) => ({
    id: `c${index}`,
    localId: `c${index}`,
    title: `Conversation ${index}`,
    createdAt: "2026-01-01T00:00:00Z",
    updatedAt: "2026-01-01T00:00:00Z",
}));

function renderConversations({ isHistory = true, loaded = true, pinned = false } = {}) {
    const store = configureStore({
        reducer: { messages: messagesSliceReducer, chatWindow: chatWindowSliceReducer },
    });
    const history = conversations.map((conversation) => ({ ...conversation, pinned }));
    store.dispatch(setHistoryAction({ isHistory }));
    store.dispatch(loadConversationSuccessAction({ currentConversation: history[0] }));
    if (loaded) {
        store.dispatch(loadConversationsSuccessAction({ conversations: history }));
    }

    const result = render(
        <Provider store={store}>
            <IntlWrapper>
                <CustomizationProvider>
                    <GenAIChatConversations wrapper={<div />} onSelect={vi.fn()} />
                </CustomizationProvider>
            </IntlWrapper>
        </Provider>,
    );

    return { ...result, store, history };
}

describe("GenAIChatConversations scrolling", () => {
    const scrollSelectedIntoView = vi.fn();

    beforeEach(() => {
        scrollSelectedIntoView.mockClear();
        vi.spyOn(HTMLElement.prototype, "scrollIntoView").mockImplementation(function (this: HTMLElement) {
            if (this.dataset["conversationId"]) {
                scrollSelectedIntoView(this.dataset["conversationId"]);
            }
        });
    });

    it.each([false, true])(
        "does not scroll to the selection when a row menu opens or closes (pinned: %s)",
        async (pinned) => {
            const { container } = renderConversations({ pinned });
            expect(scrollSelectedIntoView).toHaveBeenCalledExactlyOnceWith("c0");
            scrollSelectedIntoView.mockClear();

            const list = container.querySelector<HTMLElement>(
                ".gd-gen-ai-chat__window__conversations__list",
            )!;
            list.scrollTop = 900;
            const row = container.querySelector<HTMLElement>('[data-conversation-id="c20"]')!;
            fireEvent.click(within(row).getByRole("button"));

            const rename = await screen.findByText("Rename");
            expect(screen.getByText(pinned ? "Unpin" : "Pin")).toBeInTheDocument();
            expect(screen.getByText("Delete")).toBeInTheDocument();
            expect(scrollSelectedIntoView).not.toHaveBeenCalled();
            expect(list.scrollTop).toBe(900);

            fireEvent.keyDown(rename.closest('[role="menu"]')!, { key: "Escape" });
            expect(screen.queryByText("Rename")).not.toBeInTheDocument();
            expect(scrollSelectedIntoView).not.toHaveBeenCalled();
            expect(list.scrollTop).toBe(900);
        },
    );

    it("scrolls to the selected conversation when history is opened again", () => {
        const { store } = renderConversations();
        scrollSelectedIntoView.mockClear();

        act(() => store.dispatch(setHistoryAction({ isHistory: false })));
        expect(scrollSelectedIntoView).not.toHaveBeenCalled();
        act(() => store.dispatch(setHistoryAction({ isHistory: true })));
        expect(scrollSelectedIntoView).toHaveBeenCalledExactlyOnceWith("c0");
    });

    it("scrolls to a newly selected conversation", () => {
        const { store, history } = renderConversations();
        scrollSelectedIntoView.mockClear();

        act(() => store.dispatch(loadConversationSuccessAction({ currentConversation: history[20] })));
        expect(scrollSelectedIntoView).toHaveBeenCalledExactlyOnceWith("c20");
    });

    it("waits for conversations to load before scrolling to the selection", () => {
        const { store, history } = renderConversations({ loaded: false });
        expect(scrollSelectedIntoView).not.toHaveBeenCalled();

        act(() => store.dispatch(loadConversationsSuccessAction({ conversations: history })));
        expect(scrollSelectedIntoView).toHaveBeenCalledExactlyOnceWith("c0");
    });
});
