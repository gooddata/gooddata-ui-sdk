// (C) 2026 GoodData Corporation

import { type ReactNode } from "react";

import { renderHook } from "@testing-library/react";
import { Provider } from "react-redux";
import { describe, expect, it } from "vitest";

import {
    type IChatConversationLocalItem,
    makeAssistantItem,
    makeErrorContent,
    makeUserItem,
} from "../model.js";
import { chatWindowSliceReducer } from "../store/chatWindow/chatWindowSlice.js";
import { messagesSliceReducer } from "../store/messages/messagesSlice.js";
import { type RootState } from "../store/types.js";

import { useGenAiConversationStatus } from "./useGenAiConversationStatus.js";

const CONVERSATION_ID = "conversation-1";

function renderStatus(
    items: IChatConversationLocalItem[],
    asyncProcess?: "evaluating" | "loading" | "clearing",
) {
    const messages = messagesSliceReducer(undefined, { type: "test/init" });
    const state: RootState = {
        chatWindow: chatWindowSliceReducer(undefined, { type: "test/init" }),
        messages: {
            ...messages,
            currentConversation: {
                id: CONVERSATION_ID,
                localId: CONVERSATION_ID,
                title: "Conversation",
                createdAt: new Date(1).toISOString(),
                updatedAt: new Date(1).toISOString(),
            },
            conversationsData: {
                [CONVERSATION_ID]: {
                    order: items.map((item) => item.localId),
                    items: Object.fromEntries(items.map((item) => [item.localId, item])),
                    asyncProcess,
                },
            },
        },
    };
    const store = { getState: () => state, subscribe: () => () => {}, dispatch: () => {} };
    const wrapper = ({ children }: { children: ReactNode }) => (
        <Provider store={store as any}>{children}</Provider>
    );

    return renderHook(() => useGenAiConversationStatus(), { wrapper }).result.current;
}

const question = (text: string) => makeUserItem({ type: "text", text });
const answer = (cancelled = false): IChatConversationLocalItem => ({
    ...makeAssistantItem({ type: "text", text: "Answer" }, undefined, true),
    cancelled,
});

describe("useGenAiConversationStatus", () => {
    it("is idle without a question", () => {
        expect(renderStatus([])).toEqual({ lastQuestion: undefined, status: "idle" });
    });

    it("is answering while the conversation evaluates", () => {
        expect(renderStatus([question("Why?")], "evaluating")).toEqual({
            lastQuestion: "Why?",
            status: "answering",
        });
    });

    it("is ready when the last answer is complete", () => {
        expect(renderStatus([question("Why?"), answer()])).toEqual({
            lastQuestion: "Why?",
            status: "ready",
        });
    });

    it("is stopped when the last answer was cancelled", () => {
        expect(renderStatus([question("Why?"), answer(true)])).toEqual({
            lastQuestion: "Why?",
            status: "stopped",
        });
    });

    it("is loading while the conversation clears", () => {
        expect(renderStatus([question("Why?"), answer()], "clearing")).toEqual({
            lastQuestion: "Why?",
            status: "loading",
        });
    });

    it("is error when the last answer failed", () => {
        const failed: IChatConversationLocalItem = {
            ...makeAssistantItem(undefined, undefined, true),
            content: makeErrorContent("Failed"),
        };

        expect(renderStatus([question("Why?"), failed])).toEqual({
            lastQuestion: "Why?",
            status: "error",
        });
    });

    it("is pending when the last question has no answer", () => {
        expect(renderStatus([question("Why?")])).toEqual({
            lastQuestion: "Why?",
            status: "pending",
        });
    });

    it("is pending when the answer is not complete and the assistant does not respond", () => {
        const partial = makeAssistantItem({ type: "text", text: "Ans" }, undefined, false);

        expect(renderStatus([question("Why?"), partial])).toEqual({
            lastQuestion: "Why?",
            status: "pending",
        });
    });

    it("keeps the text question as the last question after a clarifying answer", () => {
        const clarifying = makeUserItem({ type: "clarifyingAnswers", answers: [] } as never);

        expect(renderStatus([question("Why?"), answer(), clarifying, answer()])).toEqual({
            lastQuestion: "Why?",
            status: "ready",
        });
    });

    it("reports the last question and ignores a cancelled answer to an earlier one", () => {
        expect(renderStatus([question("First?"), answer(true), question("Second?"), answer()])).toEqual({
            lastQuestion: "Second?",
            status: "ready",
        });
    });
});
