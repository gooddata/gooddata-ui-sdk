// (C) 2026 GoodData Corporation

import { configureStore } from "@reduxjs/toolkit";
import { render, screen } from "@testing-library/react";
import { IntlProvider } from "react-intl";
import { Provider } from "react-redux";
import { describe, expect, it } from "vitest";

import { type IGenAiClarifyingAnswer } from "@gooddata/sdk-model";

import { DEFAULT_MESSAGES } from "../../../localization/translations.js";
import { makeAssistantItem, makeUserItem } from "../../../model.js";
import { chatWindowSliceName, chatWindowSliceReducer } from "../../../store/chatWindow/chatWindowSlice.js";
import { messagesSliceName, messagesSliceReducer } from "../../../store/messages/messagesSlice.js";
import { ConfigProvider } from "../../ConfigContext.js";

import { ConversationClarifyingAnswersContent } from "./ConversationClarifyingAnswersContent.js";

describe("ConversationClarifyingAnswersContent", () => {
    it.each([false, true])("renders answered references as plain names (Markdown: %s)", (useMarkdown) => {
        const questions = [
            { text: "Which metric?", control: { options: [{ text: "{metric/revenue}" }] } },
            { text: "Which period?", control: { options: [{ text: "This year" }] } },
        ];
        const questionsMessage = makeAssistantItem({
            type: "multipart",
            parts: [{ type: "clarifyingQuestions", questions }],
        });
        const answers: IGenAiClarifyingAnswer[] = [
            {
                questionIndex: 0,
                questionText: questions[0].text,
                answer: {
                    type: "singleChoice",
                    optionIndex: 0,
                    optionText: "**Selected:** [{metric/revenue}](gooddata://metric?ws=workspace&id=revenue)",
                },
            },
        ];
        const message = makeUserItem({
            type: "clarifyingAnswers",
            questionsItemId: questionsMessage.id,
            answers,
        });
        const store = configureStore({
            reducer: {
                [chatWindowSliceName]: chatWindowSliceReducer,
                [messagesSliceName]: messagesSliceReducer,
            },
        });
        const { container } = render(
            <Provider store={store}>
                <IntlProvider locale="en-US" messages={DEFAULT_MESSAGES["en-US"]}>
                    <ConfigProvider canManage allowNativeLinks>
                        <ConversationClarifyingAnswersContent
                            message={message}
                            groups={[{ type: "assistant", messages: [questionsMessage] }]}
                            objects={[{ id: "revenue", type: "metric", title: "Revenue" }]}
                            answers={answers}
                            useMarkdown={useMarkdown}
                        />
                    </ConfigProvider>
                </IntlProvider>
            </Provider>,
        );

        const [answer, skipped] = screen.getAllByTestId("gen-ai-clarifying-answer");
        expect(answer).toHaveAccessibleName("Which metric?");
        expect(answer.textContent).toBe(
            useMarkdown
                ? "Selected: Revenue"
                : "**Selected:** [Revenue](gooddata://metric?ws=workspace&id=revenue)",
        );
        expect(skipped).toHaveAccessibleName("Which period?");
        expect(skipped).not.toBeEmptyDOMElement();
        expect(
            container.querySelector(
                ".gd-gen-ai-chat__message__object, .gd-gen-ai-chat__message-icon, .gd-ui-kit-tooltip__anchor, .sr-only, [tabindex]",
            ),
        ).toBeNull();
        expect(screen.queryByText("Selected:")?.tagName).toBe(useMarkdown ? "STRONG" : undefined);
        expect(
            screen
                .queryAllByRole("link")
                .map((link) => ({ name: link.textContent, href: link.getAttribute("href") })),
        ).toEqual(
            useMarkdown ? [{ name: "Revenue", href: "/workspace/workspace/metrics/metric/revenue" }] : [],
        );
    });
});
