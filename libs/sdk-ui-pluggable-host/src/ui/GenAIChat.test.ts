// (C) 2026 GoodData Corporation

import { describe, expect, expectTypeOf, it } from "vitest";

import {
    AiAssistantChatEventName,
    type KnownAiAssistantChatEventName,
    aiAssistantContextChanged,
    isAiAssistantContextChangedEvent,
} from "@gooddata/sdk-pluggable-application-model";
import {
    type ChatClarificationQuestionsEvent,
    type ChatConversationChangedEvent,
    type ChatCopyToClipboardEvent,
    type ChatReasoningEvent,
    type ChatUserAnswersEvent,
} from "@gooddata/sdk-ui-gen-ai";

import { type GenAIChatEvent, toHostGenAIChatEvent } from "./GenAIChat.js";

describe("AI assistant height presentation contract", () => {
    it.each([undefined, 1, 420.5])("accepts optional finite positive height %s", (maxHeight) => {
        expect(isAiAssistantContextChangedEvent(aiAssistantContextChanged({ maxHeight }))).toBe(true);
    });

    it.each([0, -1, NaN, Infinity, -Infinity, "420", null])("rejects invalid height %s", (maxHeight) => {
        expect(
            isAiAssistantContextChangedEvent({
                ...aiAssistantContextChanged(),
                payload: { maxHeight },
            }),
        ).toBe(false);
    });
});

describe("toHostGenAIChatEvent", () => {
    it("produces every event name the contract knows, so no module decodes an event that never comes", () => {
        expectTypeOf<KnownAiAssistantChatEventName>().toExtend<GenAIChatEvent["name"]>();
    });

    it("forwards clarification answers once without changing their payload", () => {
        const event: ChatUserAnswersEvent = {
            type: "chatUserAnswers",
            conversationId: "local",
            threadId: "server",
            interactionId: "question-item",
            answers: [
                {
                    questionIndex: 0,
                    questionText: "Choose",
                    answer: { type: "singleChoice", optionIndex: 1, optionText: "Yes" },
                },
            ],
        };
        const forwarded = toHostGenAIChatEvent({ name: "user-answers", payload: event });
        expect(forwarded).toEqual({ name: "chat.user-answers", payload: event });
        expect(forwarded.payload).toBe(event);
    });
    it.each(["Choosing visualizations", undefined])("forwards reasoning title %s unchanged", (title) => {
        const event: ChatReasoningEvent = { type: "chatReasoning", threadId: "thread-1", title };
        const forwarded = toHostGenAIChatEvent({ name: "reasoning", payload: event });

        expect(forwarded).toEqual({ name: "chat.reasoning", payload: event });
        expect(forwarded.payload).toBe(event);
    });

    it("forwards conversation changes for reasoning cleanup", () => {
        const event: ChatConversationChangedEvent = {
            type: "chatConversationChanged",
            conversation: {
                id: "thread-1",
                localId: "conversation-1",
                title: "Dashboard",
                createdAt: "2026-01-01T00:00:00Z",
                updatedAt: "2026-01-01T00:00:00Z",
            },
        };

        expect(toHostGenAIChatEvent({ name: "conversation-changed", payload: event })).toEqual({
            name: "chat.conversation-changed",
            payload: event,
        });
    });

    it("forwards clarification question lifecycle events to the active application", () => {
        const event: ChatClarificationQuestionsEvent = {
            type: "chatClarificationQuestions",
            interactionId: "interaction-1",
            questions: [],
        };

        expect(toHostGenAIChatEvent({ name: "clarification-questions", payload: event })).toEqual({
            name: "chat.clarification-questions",
            payload: event,
        });
    });

    it("forwards an event the host itself does nothing with, under its contract name", () => {
        const event: ChatCopyToClipboardEvent = { type: "chatCopyToClipboard", content: "link" };

        expect(toHostGenAIChatEvent({ name: "copy-to-clipboard", payload: event })).toEqual({
            name: AiAssistantChatEventName.COPY_TO_CLIPBOARD,
            payload: event,
        });
    });
});
