// (C) 2026 GoodData Corporation

import { configureStore } from "@reduxjs/toolkit";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { Provider } from "react-redux";
import { describe, expect, it } from "vitest";

import { getFocusableElements } from "@gooddata/sdk-ui-kit";

import { IntlWrapper } from "../../localization/IntlWrapper.js";
import { chatWindowSliceReducer } from "../../store/chatWindow/chatWindowSlice.js";
import { conversationMessagesSelector, refocusSelector } from "../../store/messages/messagesSelectors.js";
import {
    messagesSliceReducer,
    setAgentsAction,
    startNewConversationAction,
} from "../../store/messages/messagesSlice.js";

import { DefaultLandingQuestion } from "./LandingQuestion.js";

function createStore(agents = [{ id: "agent", title: "Agent" }]) {
    const store = configureStore({
        reducer: { messages: messagesSliceReducer, chatWindow: chatWindowSliceReducer },
    });
    store.dispatch(setAgentsAction({ agents }));
    // the landing screen is shown for a new, empty conversation
    store.dispatch(startNewConversationAction());
    return store;
}

function renderQuestion(store: ReturnType<typeof createStore>) {
    return render(
        <Provider store={store}>
            <IntlWrapper>
                <DefaultLandingQuestion question="What is new?" answer="Plenty." />
            </IntlWrapper>
        </Provider>,
    );
}

describe("DefaultLandingQuestion", () => {
    it("sends the question and asks the chat input to take focus", () => {
        const store = createStore();
        renderQuestion(store);

        const refocusBefore = refocusSelector(store.getState());

        fireEvent.click(screen.getByRole("button", { name: "What is new?" }));

        expect(conversationMessagesSelector(store.getState())).toHaveLength(2);
        // the landing screen with this button unmounts, so focus must move to the input
        expect(refocusSelector(store.getState())).toBe(refocusBefore + 1);
    });

    it("takes a single Tab stop and explains itself on focus while no agent is available", async () => {
        const store = createStore([]);
        const { container } = renderQuestion(store);
        const button = screen.getByRole("button", { name: "What is new?" });

        const tabStops = getFocusableElements(container).focusableElements.filter(
            (element) => element.tabIndex >= 0,
        );
        expect(tabStops).toEqual([button]);
        expect(button).toHaveAttribute("aria-disabled", "true");

        button.focus();
        expect(await screen.findByRole("tooltip")).toHaveTextContent("Disabled — no agents available.");

        fireEvent.click(button);
        expect(conversationMessagesSelector(store.getState())).toHaveLength(0);
    });

    it("keeps the focused button and drops its tooltip when agents become available", async () => {
        const store = createStore([]);
        renderQuestion(store);
        const button = screen.getByRole("button", { name: "What is new?" });
        button.focus();
        expect(await screen.findByRole("tooltip")).toBeInTheDocument();

        act(() => {
            store.dispatch(setAgentsAction({ agents: [{ id: "agent", title: "Agent" }] }));
        });

        expect(screen.getByRole("button", { name: "What is new?" })).toBe(button);
        expect(button).toHaveFocus();
        expect(button).not.toHaveAttribute("aria-disabled", "true");
        expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
    });
});
