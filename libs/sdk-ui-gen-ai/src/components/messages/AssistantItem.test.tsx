// (C) 2026 GoodData Corporation

import { configureStore } from "@reduxjs/toolkit";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { IntlProvider } from "react-intl";
import { Provider } from "react-redux";
import { afterEach, describe, expect, it } from "vitest";

import { WorkspaceProvider } from "@gooddata/sdk-ui";

import { DEFAULT_MESSAGES } from "../../localization/translations.js";
import type { IChatConversationLocalItem } from "../../model.js";
import { chatWindowSliceName, chatWindowSliceReducer } from "../../store/chatWindow/chatWindowSlice.js";
import { messagesSliceName, messagesSliceReducer } from "../../store/messages/messagesSlice.js";
import { ConfigProvider } from "../ConfigContext.js";
import { CustomizationProvider } from "../CustomizationProvider.js";
import { groupMessages } from "../utils/groupUtility.js";

import { AssistantItemComponent } from "./AssistantItem.js";
import { ItemsGroup } from "./ItemsGroup.js";

const ANSWER: IChatConversationLocalItem = {
    id: "item-1",
    type: "item",
    role: "assistant",
    createdAt: 0,
    content: { type: "text", text: "Revenue was **$1.2M**." },
    localId: "local-1",
    responseId: "",
    complete: true,
};

function renderAnswer(message: IChatConversationLocalItem, { readOnly = false } = {}) {
    const groups = groupMessages([message]);
    const store = configureStore({
        reducer: {
            [chatWindowSliceName]: chatWindowSliceReducer,
            [messagesSliceName]: messagesSliceReducer,
        },
    });

    return render(
        <Provider store={store}>
            <IntlProvider locale="en-US" messages={DEFAULT_MESSAGES["en-US"]}>
                <WorkspaceProvider workspace="ws-1">
                    <ConfigProvider readOnly={readOnly}>
                        <CustomizationProvider>
                            <ItemsGroup group={groups[0]}>
                                <AssistantItemComponent message={message} groups={groups} isLast />
                            </ItemsGroup>
                        </CustomizationProvider>
                    </ConfigProvider>
                </WorkspaceProvider>
            </IntlProvider>
        </Provider>,
    );
}

afterEach(cleanup);

describe("AssistantItemComponent", () => {
    it.each([
        { state: "streaming", complete: false, streaming: true },
        { state: "completed", complete: true, streaming: false },
    ])("hides $state references messages", ({ complete, streaming }) => {
        const message: IChatConversationLocalItem = {
            ...ANSWER,
            content: {
                type: "references",
                references: [{ id: "metric-1", type: "measure", title: "Revenue" }],
            },
            complete,
            streaming,
        };

        renderAnswer(message);

        expect(screen.queryByTestId("gen-ai-conversation-assistant-message")).not.toBeInTheDocument();
    });

    it("shows Stopped only once for cancelled skills in an expanded reasoning group", () => {
        renderAnswer({ ...ANSWER, content: { type: "skillsActivated", skills: [] }, cancelled: true });

        expect(screen.getAllByRole("status")).toHaveLength(1);
        fireEvent.click(screen.getByRole("button", { name: "Reasoning" }));

        expect(screen.getByTestId("gen-ai-reasoning-group-content")).toBeInTheDocument();
        expect(screen.getAllByRole("status")).toHaveLength(1);
        expect(screen.getByRole("status")).toHaveTextContent("Stopped");
    });

    it.each(["", "Partial answer"])("labels an interrupted response as Stopped and retains '%s'", (text) => {
        renderAnswer({ ...ANSWER, content: { type: "text", text }, cancelled: true });

        expect(screen.getByRole("status")).toHaveTextContent("Stopped");
        const message = screen.getByTestId("gen-ai-conversation-assistant-message");
        expect(message).toHaveTextContent(text || /^Bot:Stopped$/);
        expect(message).toHaveAttribute("data-state", "cancelled");
    });
    it("leaves announcing the answer to the chat log, so it is not read twice", () => {
        const { container } = renderAnswer({ ...ANSWER, streaming: false });

        expect(container).toHaveTextContent("Revenue was $1.2M.");
        expect(container.querySelector("[aria-live]")).toBeNull();
    });

    it("keeps the chat input focused when the feedback button is pressed", () => {
        renderAnswer(ANSWER);

        const notPrevented = fireEvent.mouseDown(
            screen.getByRole("button", { name: "Mark this message as not helpful" }),
        );

        expect(notPrevented).toBe(false);
    });

    it("lets the feedback form take focus on mouse press", () => {
        renderAnswer(ANSWER);
        fireEvent.click(screen.getByRole("button", { name: "Mark this message as not helpful" }));

        const notPrevented = fireEvent.mouseDown(screen.getByRole("dialog"));

        expect(notPrevented).toBe(true);
    });

    it("asks for no feedback in a conversation that is only read", () => {
        renderAnswer(ANSWER, { readOnly: true });

        expect(screen.getByTestId("gen-ai-conversation-assistant-message")).toHaveTextContent(
            "Revenue was $1.2M.",
        );
        expect(screen.queryByRole("button", { name: "Mark this message as not helpful" })).toBeNull();
    });
});
