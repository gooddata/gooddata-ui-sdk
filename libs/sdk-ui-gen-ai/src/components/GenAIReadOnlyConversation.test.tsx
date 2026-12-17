// (C) 2026 GoodData Corporation

import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { recordedBackend } from "@gooddata/sdk-backend-mockingbird";
import { type IChatConversationItem } from "@gooddata/sdk-backend-spi";
import { idRef } from "@gooddata/sdk-model";

import { type IGenAIConversationLoader } from "../store/sideEffects/conversationReadOnly.js";

import { GenAIReadOnlyConversation } from "./GenAIReadOnlyConversation.js";

const QUESTION: IChatConversationItem = {
    type: "item",
    id: "question",
    responseId: "response-1",
    createdAt: 1,
    role: "user",
    content: { type: "text", text: "What were the sales last quarter?" },
};

const ANSWER: IChatConversationItem = {
    type: "item",
    id: "answer",
    responseId: "response-1",
    createdAt: 2,
    role: "assistant",
    content: { type: "text", text: "Sales were $24.3 M." },
};

const DASHBOARD_ANSWER: IChatConversationItem = {
    type: "item",
    id: "dashboard-answer",
    responseId: "response-1",
    createdAt: 2,
    role: "assistant",
    content: {
        type: "multipart",
        parts: [
            {
                type: "dashboard",
                insights: [],
                dashboard: {
                    type: "IDashboard",
                    ref: idRef("budget-dashboard"),
                    uri: "/dashboard/budget-dashboard",
                    identifier: "budget-dashboard",
                    title: "Budget dashboard",
                    description: "",
                    created: "2026-01-01",
                    updated: "2026-01-01",
                    tags: [],
                    shareStatus: "private",
                },
            },
        ],
    },
};

const UNANSWERED_CLARIFYING_QUESTION: IChatConversationItem = {
    type: "item",
    id: "clarifying-question",
    responseId: "response-2",
    createdAt: 3,
    role: "assistant",
    content: {
        type: "multipart",
        parts: [
            {
                type: "clarifyingQuestions",
                questions: [
                    {
                        text: "Which region?",
                        control: { options: [{ text: "Europe" }, { text: "America" }] },
                    },
                ],
            },
        ],
    },
};

function renderConversation(loader: IGenAIConversationLoader) {
    render(
        <GenAIReadOnlyConversation
            backend={recordedBackend({})}
            workspace="workspace"
            loader={loader}
            locale="en-US"
        />,
    );
}

describe("GenAIReadOnlyConversation", () => {
    // The recorded backend has no LLM provider, agents or catalog, so loading them logs errors.
    beforeEach(() => {
        vi.spyOn(console, "error").mockImplementation(() => {});
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    it("renders the loaded items without the prompt", async () => {
        renderConversation({ loadItems: async () => [QUESTION, ANSWER] });

        expect(await screen.findByText("Sales were $24.3 M.")).toBeInTheDocument();
        expect(screen.getByText("What were the sales last quarter?")).toBeInTheDocument();
        expect(screen.queryByRole("textbox")).toBeNull();
        expect(screen.queryByRole("button", { name: "Mark this message as not helpful" })).toBeNull();
    });

    it("leaves out a clarifying question the user did not answer", async () => {
        renderConversation({ loadItems: async () => [QUESTION, ANSWER, UNANSWERED_CLARIFYING_QUESTION] });

        expect(await screen.findByText("Sales were $24.3 M.")).toBeInTheDocument();
        expect(screen.queryByText("Which region?")).toBeNull();
    });

    it("cannot open a dashboard and says why", async () => {
        renderConversation({ loadItems: async () => [QUESTION, DASHBOARD_ANSWER] });

        const open = await screen.findByRole("button", { name: "Open" });
        expect(open).toHaveAttribute("aria-disabled", "true");

        fireEvent.mouseEnter(open.parentElement!);

        expect(await screen.findByRole("tooltip")).toHaveTextContent(
            "Opening isn't supported in the conversation explorer.",
        );
    });

    it("does not greet the reader of an empty conversation", async () => {
        renderConversation({ loadItems: async () => [] });

        // The messages get the empty modifier once the conversation has loaded with nothing in it.
        await waitFor(() =>
            expect(document.querySelector(".gd-gen-ai-chat__messages--empty")).not.toBeNull(),
        );
        expect(screen.queryByText("How can I help you?")).toBeNull();
    });

    it("shows the error without offering to restart the chat", async () => {
        renderConversation({ loadItems: () => Promise.reject(new Error("Conversation not found.")) });

        expect(await screen.findByText("Something went wrong")).toBeInTheDocument();
        expect(screen.queryByRole("button", { name: "Restart chatbot" })).toBeNull();
    });
});
