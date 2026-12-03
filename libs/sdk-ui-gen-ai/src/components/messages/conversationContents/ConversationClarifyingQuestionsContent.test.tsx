// (C) 2026 GoodData Corporation

import { type ReactNode } from "react";

import { configureStore } from "@reduxjs/toolkit";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { IntlProvider } from "react-intl";
import { Provider } from "react-redux";
import { describe, expect, it, vi } from "vitest";

import { type IGenAiClarifyingQuestion } from "@gooddata/sdk-model";
import { getFocusableElements } from "@gooddata/sdk-ui-kit";

import { DEFAULT_MESSAGES } from "../../../localization/translations.js";
import { type IChatConversationLocalItem } from "../../../model.js";
import {
    chatWindowSliceName,
    chatWindowSliceReducer,
    setInputValueAction,
} from "../../../store/chatWindow/chatWindowSlice.js";
import {
    filledFormAction,
    loadConversationSuccessAction,
    messagesSliceName,
    messagesSliceReducer,
    newMessageAction,
} from "../../../store/messages/messagesSlice.js";
import { createEmptyConversation } from "../../../store/utils.js";
import { ConfigProvider } from "../../ConfigContext.js";
import { REPLY_BOX_CLASS_NAME, REPLY_BOX_ID } from "../../constants.js";

import {
    ConversationClarifyingQuestionsContent,
    type ConversationClarifyingQuestionsContentProps,
} from "./ConversationClarifyingQuestionsContent.js";

const QUESTIONS: IGenAiClarifyingQuestion[] = [
    { text: "Which region?", control: { options: [{ text: "Europe" }, { text: "America" }] } },
    { text: "Which period?", control: { options: [{ text: "This year" }, { text: "Last year" }] } },
];

const MESSAGE: IChatConversationLocalItem = {
    id: "item-1",
    type: "item",
    role: "assistant",
    createdAt: 0,
    content: { type: "multipart", parts: [{ type: "clarifyingQuestions", questions: QUESTIONS }] },
    localId: "local-1",
    responseId: "response-1",
    streaming: true,
};

function renderQuestionnaire(
    overrides: Partial<ConversationClarifyingQuestionsContentProps> = {},
    allowNativeLinks = false,
    inputValue = "",
) {
    const store = configureStore({
        reducer: {
            [chatWindowSliceName]: chatWindowSliceReducer,
            [messagesSliceName]: messagesSliceReducer,
        },
    });
    const props = { questions: QUESTIONS, message: MESSAGE, isLast: true, ...overrides };
    store.dispatch(
        loadConversationSuccessAction({
            currentConversation: createEmptyConversation(),
            conversationItems: [props.message],
        }),
    );
    store.dispatch(setInputValueAction({ value: inputValue }));
    const dispatch = vi.spyOn(store, "dispatch");
    const wrapper = ({ children }: { children: ReactNode }) => (
        <Provider store={store}>
            <IntlProvider locale="en-US" messages={DEFAULT_MESSAGES["en-US"]}>
                <ConfigProvider allowNativeLinks={allowNativeLinks}>{children}</ConfigProvider>
            </IntlProvider>
        </Provider>
    );

    return {
        ...render(<ConversationClarifyingQuestionsContent {...props} />, { wrapper }),
        dispatch,
        props,
        store,
    };
}

function focusReplyBox(editor: "textarea" | "contenteditable" = "textarea") {
    render(
        <div id={REPLY_BOX_ID} className={REPLY_BOX_CLASS_NAME}>
            {editor === "textarea" ? (
                <textarea aria-label="Reply" />
            ) : (
                <div contentEditable role="textbox" aria-label="Reply" />
            )}
        </div>,
    );
    const input = screen.getByRole("textbox", { name: "Reply" });
    input.focus();
    return input;
}

async function nextFrame() {
    await act(async () => {
        await new Promise((resolve) => requestAnimationFrame(resolve));
    });
}

describe("ConversationClarifyingQuestionsContent", () => {
    it("exposes the entire questionnaire card and keeps raw option text separate from its accessible name", () => {
        renderQuestionnaire({
            isLast: false,
            objects: [{ id: "revenue", type: "metric", title: "Revenue" }],
            questions: [{ text: "Which metric?", control: { options: [{ text: "{metric/revenue}" }] } }],
        });

        const card = screen.getByTestId("gen-ai-clarifying-questions");
        expect(within(card).getByTestId("gen-ai-clarifying-question")).toHaveTextContent("Which metric?");
        expect(within(card).getByTestId("gen-ai-clarifying-progress")).toHaveTextContent("1 of 1");
        expect(within(card).getByRole("button", { name: "Skip" })).toBeInTheDocument();
        const option = within(card).getByRole("option");
        expect(option).toHaveAttribute("data-option-text", "{metric/revenue}");
        expect(option).toHaveAccessibleName(/Revenue/);
        expect(option).not.toHaveAttribute("aria-label");
    });

    it("exposes a question-labelled listbox containing only options, with Skip outside", () => {
        const input = focusReplyBox();
        renderQuestionnaire({ message: { ...MESSAGE, complete: true, streaming: false } });

        const listbox = screen.getByRole("listbox", { name: "Which region?" });
        const options = within(listbox).getAllByRole("option");
        expect(options).toHaveLength(2);
        expect(options[0]).toHaveAccessibleName("Europe");
        expect(options[1]).toHaveAccessibleName("America");
        expect(within(listbox).getByRole("option", { selected: true })).toBe(options[0]);
        expect(listbox).toHaveAttribute("aria-activedescendant", options[0].id);
        expect(listbox).not.toContainElement(screen.getByRole("button", { name: "Skip" }));
        expect(listbox).toHaveAttribute("tabindex", "0");
        expect(input).toHaveFocus();
    });

    it("updates the active and selected option with arrow, Home and End keys", () => {
        renderQuestionnaire({ isLast: false });
        const listbox = screen.getByRole("listbox", { name: "Which region?" });
        listbox.focus();

        for (const [key, name] of [
            ["ArrowDown", "America"],
            ["ArrowUp", "Europe"],
            ["End", "America"],
            ["Home", "Europe"],
        ]) {
            fireEvent.keyDown(listbox, { key, code: key });
            const selected = within(listbox).getByRole("option", { name, selected: true });
            expect(listbox).toHaveAttribute("aria-activedescendant", selected.id);
            expect(within(listbox).getAllByRole("option", { selected: true })).toHaveLength(1);
            expect(listbox).toHaveFocus();
        }

        fireEvent.keyDown(listbox, { key: "Enter", code: "Enter" });
        expect(listbox).toHaveAccessibleName("Which period?");
        expect(listbox).toHaveAttribute(
            "aria-activedescendant",
            within(listbox).getByRole("option", { name: "This year", selected: true }).id,
        );
        expect(listbox).toHaveFocus();
    });

    it("keeps a pending autofocus attempt when the live message completes before the next frame", async () => {
        focusReplyBox();
        const { props, rerender } = renderQuestionnaire();

        rerender(
            <ConversationClarifyingQuestionsContent
                {...props}
                message={{ ...MESSAGE, complete: true, streaming: false }}
            />,
        );

        await nextFrame();
        expect(screen.getByRole("listbox")).toHaveFocus();
    });

    it("focuses a second live questionnaire even when it completes before the next frame", async () => {
        const input = focusReplyBox();
        const { props, rerender } = renderQuestionnaire();
        await nextFrame();
        input.focus();
        const secondMessage = { ...MESSAGE, id: "item-2", localId: "local-2" };
        rerender(
            <>
                <ConversationClarifyingQuestionsContent {...props} message={{ ...MESSAGE, filled: true }} />
                <ConversationClarifyingQuestionsContent {...props} key="second" message={secondMessage} />
            </>,
        );
        rerender(
            <>
                <ConversationClarifyingQuestionsContent {...props} message={{ ...MESSAGE, filled: true }} />
                <ConversationClarifyingQuestionsContent
                    {...props}
                    key="second"
                    message={{ ...secondMessage, complete: true, streaming: false }}
                />
            </>,
        );

        await nextFrame();
        expect(screen.getByRole("listbox")).toHaveFocus();
    });

    it.each(["A draft with spaces", " "])("does not interrupt an existing draft (%j)", async (draft) => {
        const input = focusReplyBox("contenteditable");
        const { store, dispatch } = renderQuestionnaire({}, false, draft);

        await nextFrame();
        expect(input).toHaveFocus();
        fireEvent.keyDown(input, { key: " ", code: "Space" });
        expect(store.getState().chatWindow.inputValue).toBe(draft);
        expect(dispatch).not.toHaveBeenCalledWith(expect.objectContaining({ type: newMessageAction.type }));
    });

    it("preserves typing and cancels autofocus even if the draft is later cleared", async () => {
        const input = focusReplyBox();
        const { store, dispatch } = renderQuestionnaire();
        act(() => {
            store.dispatch(setInputValueAction({ value: "A draft with spaces" }));
        });

        await nextFrame();
        expect(input).toHaveFocus();
        fireEvent.keyDown(input, { key: " ", code: "Space" });
        expect(dispatch).not.toHaveBeenCalledWith(expect.objectContaining({ type: filledFormAction.type }));

        act(() => {
            store.dispatch(setInputValueAction({ value: "" }));
        });
        await nextFrame();
        expect(input).toHaveFocus();
    });

    it.each(["answer", "skip"])("returns focus to the reply editor after the final %s", async (action) => {
        const input = focusReplyBox("contenteditable");
        render(<button disabled>Send</button>);
        renderQuestionnaire({ questions: [QUESTIONS[0]] });
        await nextFrame();

        if (action === "skip") {
            fireEvent.click(screen.getByRole("button", { name: "Skip" }));
        } else {
            fireEvent.keyDown(screen.getByRole("listbox"), {
                key: "Enter",
                code: "Enter",
            });
        }

        expect(input).toHaveFocus();
        await nextFrame();
        expect(input).toHaveFocus();
    });
    it.each([false, true])(
        "excludes option chips and links from the tab order (native links: %s)",
        async (allowNativeLinks) => {
            const options = [
                { text: "{metric/revenue}" },
                { text: "[Dashboard](gooddata://dashboard?ws=workspace&id=dashboard)" },
            ];
            renderQuestionnaire(
                {
                    useMarkdown: true,
                    objects: [{ id: "revenue", type: "metric", title: "Revenue" }],
                    questions: [
                        {
                            text: "Which source?",
                            control: { options },
                        },
                        { ...QUESTIONS[1], control: { options: [...options].reverse() } },
                    ],
                },
                allowNativeLinks,
            );
            const questionnaire = screen.getByRole("listbox");
            const skipButton = screen.getByRole("button", { name: "Skip" });
            await waitFor(() => expect(questionnaire).toHaveFocus());

            const contents = screen.getAllByTestId("gen-ai-clarifying-option-content");
            expect(contents[0]).toHaveTextContent("Revenue");
            expect(
                contents[0].querySelector(".gd-gen-ai-chat__message__object, .gd-gen-ai-chat__message-icon"),
            ).toBeNull();
            expect(screen.getByRole("option", { name: "Revenue" })).toBeInTheDocument();
            expect(contents[0]).not.toHaveAttribute("inert");
            expect(contents[1]).not.toHaveAttribute("inert");
            expect(
                screen.getByRole(allowNativeLinks ? "link" : "button", { name: "Dashboard" }),
            ).toHaveAttribute("tabindex", "-1");
            expect(getFocusableElements(questionnaire, true).focusableElements).toEqual([]);
            expect(getFocusableElements(questionnaire.parentElement, true).focusableElements).toEqual([
                questionnaire,
                skipButton,
            ]);

            fireEvent.keyDown(questionnaire, { key: "ArrowDown", code: "ArrowDown" });
            fireEvent.keyDown(questionnaire, { key: "Enter", code: "Enter" });

            expect(screen.getByTestId("gen-ai-clarifying-question")).toHaveTextContent("Which period?");
            expect(questionnaire).toHaveFocus();
            expect(getFocusableElements(questionnaire, true).focusableElements).toEqual([]);
            expect(getFocusableElements(questionnaire.parentElement, true).focusableElements).toEqual([
                questionnaire,
                skipButton,
            ]);
        },
    );

    it("excludes reference chips from the tab order when Markdown is disabled", () => {
        renderQuestionnaire({
            isLast: false,
            objects: [{ id: "revenue", type: "metric", title: "Revenue" }],
            questions: [{ text: "Which metric?", control: { options: [{ text: "{metric/revenue}" }] } }],
        });

        const content = screen.getByTestId("gen-ai-clarifying-option-content");
        expect(content).toHaveTextContent("Revenue");
        expect(
            content.querySelector(".gd-gen-ai-chat__message__object, .gd-gen-ai-chat__message-icon"),
        ).toBeNull();
        expect(screen.getByRole("option", { name: "Revenue" })).toBeInTheDocument();
        expect(getFocusableElements(content, true).focusableElements).toEqual([]);
    });

    it("takes focus from the reply box for live questions and accepts answers using the keyboard", async () => {
        focusReplyBox();
        const { dispatch } = renderQuestionnaire();
        const questionnaire = screen.getByRole("listbox");

        await waitFor(() => expect(questionnaire).toHaveFocus());

        fireEvent.keyDown(questionnaire, { key: "ArrowDown", code: "ArrowDown" });
        expect(questionnaire).toHaveAttribute(
            "aria-activedescendant",
            screen.getAllByTestId("gen-ai-clarifying-option")[1].id,
        );
        fireEvent.keyDown(questionnaire, { key: "Enter", code: "Enter" });

        expect(screen.getByTestId("gen-ai-clarifying-question")).toHaveTextContent("Which period?");
        expect(questionnaire).toHaveFocus();

        fireEvent.keyDown(questionnaire, { key: "Enter", code: "Enter" });

        expect(dispatch).toHaveBeenCalledWith(
            filledFormAction({
                assistantMessageId: MESSAGE.localId,
                responses: { "Which region?": "America", "Which period?": "This year" },
            }),
        );
        expect(dispatch).toHaveBeenCalledWith(
            expect.objectContaining({
                type: newMessageAction.type,
                payload: expect.objectContaining({
                    content: expect.objectContaining({
                        type: "clarifyingAnswers",
                        questionsItemId: MESSAGE.id,
                    }),
                }),
            }),
        );
    });

    it("takes focus from the contenteditable reply editor", async () => {
        focusReplyBox("contenteditable");
        renderQuestionnaire();

        await waitFor(() => expect(screen.getByRole("listbox")).toHaveFocus());
    });

    it("does not take focus from an unrelated text field", async () => {
        render(<textarea aria-label="Unrelated" />);
        const input = screen.getByRole("textbox", { name: "Unrelated" });
        input.focus();
        renderQuestionnaire();

        await nextFrame();

        expect(input).toHaveFocus();
    });

    it("returns focus to the questionnaire after skipping a question using the keyboard", async () => {
        renderQuestionnaire();
        await nextFrame();
        const skipButton = screen.getByRole("button", { name: "Skip" });
        skipButton.focus();

        fireEvent.keyDown(skipButton, { key: "ArrowDown", code: "ArrowDown" });
        expect(screen.getByRole("option", { name: "Europe", selected: true })).toBeInTheDocument();
        fireEvent.click(skipButton);

        expect(screen.getByTestId("gen-ai-clarifying-question")).toHaveTextContent("Which period?");
        expect(screen.getByRole("listbox")).toHaveFocus();
    });

    it("does not take focus from the reply box when questions are restored from history", async () => {
        const input = focusReplyBox();
        renderQuestionnaire({ message: { ...MESSAGE, complete: true, streaming: false } });

        await nextFrame();

        expect(input).toHaveFocus();
    });

    it.each([
        { name: "history", message: { ...MESSAGE, complete: true, streaming: false }, isLast: true },
        { name: "non-last message", message: MESSAGE, isLast: false },
        { name: "unspecified last message", message: MESSAGE, isLast: undefined },
        { name: "filled questionnaire", message: { ...MESSAGE, filled: true }, isLast: true },
    ])("does not move existing button focus for a $name", async ({ message, isLast }) => {
        render(<button>Existing control</button>);
        const button = screen.getByRole("button", { name: "Existing control" });
        button.focus();
        renderQuestionnaire({ message, isLast });

        await nextFrame();

        expect(button).toHaveFocus();
    });

    it("does not refocus after message updates or completion", async () => {
        const input = focusReplyBox();
        const { props, rerender } = renderQuestionnaire();
        await waitFor(() => expect(screen.getByRole("listbox")).toHaveFocus());
        await nextFrame();
        input.focus();

        rerender(<ConversationClarifyingQuestionsContent {...props} message={{ ...MESSAGE }} />);
        await nextFrame();
        expect(input).toHaveFocus();

        rerender(
            <ConversationClarifyingQuestionsContent
                {...props}
                message={{ ...MESSAGE, complete: true, streaming: false }}
            />,
        );
        await nextFrame();
        expect(input).toHaveFocus();
    });
});
