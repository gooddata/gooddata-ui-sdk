// (C) 2026 GoodData Corporation

import { useEffect, useRef } from "react";

import { type EditorView } from "@codemirror/view";
import { configureStore } from "@reduxjs/toolkit";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { IntlProvider } from "react-intl";
import { Provider } from "react-redux";
import { describe, expect, it, vi } from "vitest";

import { makeAssistantItem } from "../model.js";
import {
    chatWindowSliceName,
    chatWindowSliceReducer,
    getInitialChatWindowState,
    setInputValueAction,
} from "../store/chatWindow/chatWindowSlice.js";
import { conversationMessagesSelector } from "../store/messages/messagesSelectors.js";
import {
    evaluateMessageAction,
    evaluateMessageCompleteAction,
    loadConversationSuccessAction,
    loadConversationsSuccessAction,
    loadThreadAction,
    messagesSliceName,
    messagesSliceReducer,
    setAgentsAction,
    stopResponseAction,
} from "../store/messages/messagesSlice.js";

import { CustomizationProvider } from "./CustomizationProvider.js";
import { type IGenAIAssistantSlots } from "./customized/types.js";
import { Input } from "./Input.js";

vi.mock("@gooddata/sdk-ui-kit", async (importOriginal) => ({
    ...(await importOriginal<typeof import("@gooddata/sdk-ui-kit")>()),
    DefaultSyntaxHighlightingInput: function DefaultSyntaxHighlightingInput({
        value,
        onChange,
        onKeyDown,
        onApi,
    }: {
        value: string;
        onChange: (value: string) => void;
        onKeyDown: (event: KeyboardEvent) => boolean;
        onApi: (api: EditorView) => void;
    }) {
        const ref = useRef<HTMLTextAreaElement>(null);
        useEffect(() => {
            onApi({ focus: () => ref.current?.focus(), contentDOM: ref.current } as unknown as EditorView);
        }, [onApi]);
        return (
            <textarea
                ref={ref}
                aria-label="Message"
                value={value}
                onChange={(event) => onChange(event.target.value)}
                onKeyDown={(event) => onKeyDown(event.nativeEvent)}
            />
        );
    },
}));

vi.mock("./GenAIChatContextIndicator.js", () => ({ GenAIChatContextIndicator: () => null }));
vi.mock("./GenAiChatContextChooser.js", () => ({ GenAiChatContextChooser: () => null }));

const conversation = {
    id: "conversation-1",
    localId: "conversation-1",
    title: "Conversation",
    createdAt: new Date(1).toISOString(),
    updatedAt: new Date(1).toISOString(),
    agentId: "agent-1",
};

function makeStore(isPreview = true) {
    const store = configureStore({
        reducer: {
            [chatWindowSliceName]: chatWindowSliceReducer,
            [messagesSliceName]: messagesSliceReducer,
        },
        preloadedState: {
            [chatWindowSliceName]: getInitialChatWindowState({ isPreview }),
        },
        // the dev checks print a warning when one takes longer than warnAfter (32ms by default), and
        // a warning fails the CI build; on a busy runner dispatches here can take ~50ms
        middleware: (getDefaultMiddleware) =>
            getDefaultMiddleware({
                immutableCheck: { warnAfter: 250 },
                serializableCheck: { warnAfter: 250 },
            }),
    });
    store.dispatch(loadConversationsSuccessAction({ conversations: [conversation] }));
    store.dispatch(
        loadConversationSuccessAction({ currentConversation: conversation, conversationItems: [] }),
    );
    store.dispatch(setAgentsAction({ agents: [{ id: "agent-1", title: "Agent" }] }));
    return store;
}

function renderInput(store: ReturnType<typeof makeStore>, slots?: IGenAIAssistantSlots) {
    return render(
        <Provider store={store}>
            <IntlProvider
                locale="en"
                messages={{ "gd.gen-ai.button.send": "Send", "gd.gen-ai.button.stop": "Stop response" }}
                onError={() => {}}
            >
                <CustomizationProvider slots={slots}>
                    <Input />
                </CustomizationProvider>
            </IntlProvider>
        </Provider>,
    );
}

const CustomSendButton: NonNullable<IGenAIAssistantSlots["SendButton"]> = ({ defaultProps }) => (
    <button type="button" disabled={defaultProps.isDisabled} onClick={defaultProps.onClick}>
        {defaultProps.isInProgress ? "Generating" : "Custom send"}
    </button>
);

describe("user message submission", () => {
    it.each([
        ["default", "aria-disabled", "true"],
        ["custom", "disabled", ""],
    ])(
        "keeps the %s send button disabled until agents load",
        (buttonType, disabledAttribute, disabledValue) => {
            const store = makeStore(false);
            store.dispatch(setAgentsAction({ agents: undefined }));
            renderInput(store, buttonType === "custom" ? { SendButton: CustomSendButton } : undefined);

            const input = screen.getByRole("textbox");
            fireEvent.change(input, { target: { value: "Show revenue" } });
            const button = screen.getByRole("button", {
                name: buttonType === "custom" ? "Custom send" : "Send",
            });
            expect(button).toHaveAttribute(disabledAttribute, disabledValue);

            fireEvent.click(button);
            expect(conversationMessagesSelector(store.getState())).toHaveLength(0);
            expect(input).toHaveValue("Show revenue");

            act(() => store.dispatch(setAgentsAction({ agents: [{ id: "agent-1", title: "Agent" }] })));
            expect(button).not.toHaveAttribute(disabledAttribute, disabledValue);
            fireEvent.click(button);

            expect(conversationMessagesSelector(store.getState())).toEqual([
                expect.objectContaining({
                    role: "user",
                    content: expect.objectContaining({ text: "Show revenue" }),
                }),
            ]);
            expect(input).toHaveValue("");
        },
    );

    it.each(
        [".", "#", "+", "-", "(", ")", "[", "]", "\\", "\\#"].flatMap((character) =>
            ["button", "keyboard"].map((method) => ({ text: `test${character}`, method })),
        ),
    )("preserves $text when sent using the $method", ({ text, method }) => {
        const store = makeStore();
        renderInput(store);

        fireEvent.change(screen.getByRole("textbox"), { target: { value: text } });
        if (method === "button") {
            fireEvent.click(screen.getByRole("button", { name: "Send" }));
        } else {
            fireEvent.keyDown(screen.getByRole("textbox"), { key: "Enter" });
        }

        expect(conversationMessagesSelector(store.getState())).toEqual([
            expect.objectContaining({
                role: "user",
                content: { type: "text", text, objects: [] },
            }),
        ]);
        expect(screen.getByRole("textbox")).toHaveValue("");
    });
});

describe("SendButton slot", () => {
    it.each([true, false])(
        "replaces the default button and sends the current input (preview: %s)",
        (isPreview) => {
            const store = makeStore(isPreview);
            renderInput(store, { SendButton: CustomSendButton });

            expect(screen.queryByTestId("send_message")).not.toBeInTheDocument();
            expect(screen.getByRole("button", { name: "Custom send" })).toBeDisabled();

            fireEvent.change(screen.getByRole("textbox"), { target: { value: "Show revenue" } });
            fireEvent.click(screen.getByRole("button", { name: "Custom send" }));

            expect(conversationMessagesSelector(store.getState())).toEqual([
                expect.objectContaining({
                    role: "user",
                    content: expect.objectContaining({ text: "Show revenue" }),
                }),
            ]);
            expect(screen.getByRole("textbox")).toHaveValue("");
        },
    );

    it("replaces the send slot during generation and restores it on completion", () => {
        const store = makeStore();
        renderInput(store, { SendButton: CustomSendButton });
        fireEvent.change(screen.getByRole("textbox"), { target: { value: "Next question" } });

        act(() => store.dispatch(loadThreadAction()));
        expect(screen.getByRole("button", { name: "Custom send" })).toBeDisabled();

        const message = makeAssistantItem();
        act(() => store.dispatch(evaluateMessageAction({ message, conversationId: conversation.localId })));
        expect(screen.queryByRole("button", { name: "Generating" })).not.toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Stop response" })).not.toHaveAttribute(
            "aria-disabled",
            "true",
        );

        act(() =>
            store.dispatch(
                evaluateMessageCompleteAction({
                    assistantMessageId: message.localId,
                    conversationId: conversation.localId,
                }),
            ),
        );
        expect(screen.getByRole("button", { name: "Custom send" })).toBeEnabled();
    });

    it("replaces a custom send button even when it ignores the disabled state", () => {
        const store = makeStore();
        store.dispatch(setInputValueAction({ value: "Question" }));
        store.dispatch(
            evaluateMessageAction({ message: makeAssistantItem(), conversationId: conversation.localId }),
        );
        const messagesBefore = conversationMessagesSelector(store.getState());
        renderInput(store, {
            SendButton: ({ defaultProps }) => <button onClick={defaultProps.onClick}>Send anyway</button>,
        });

        expect(screen.queryByRole("button", { name: "Send anyway" })).not.toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Stop response" })).not.toHaveAttribute(
            "aria-disabled",
            "true",
        );
        expect(conversationMessagesSelector(store.getState())).toEqual(messagesBefore);
    });

    it.each(["", "   ", "loading agents"])(
        "guards the callback even if a custom button ignores the disabled state: %j",
        (state) => {
            const store = makeStore(state !== "loading agents");
            store.dispatch(setInputValueAction({ value: state === "   " ? state : state ? "Question" : "" }));
            if (state === "loading agents") {
                store.dispatch(setAgentsAction({ agents: undefined }));
            }
            const messagesBefore = conversationMessagesSelector(store.getState());
            renderInput(store, {
                SendButton: ({ defaultProps }) => <button onClick={defaultProps.onClick}>Send anyway</button>,
            });

            fireEvent.click(screen.getByRole("button", { name: "Send anyway" }));

            expect(conversationMessagesSelector(store.getState())).toEqual(messagesBefore);
        },
    );

    it("keeps the no-agent message instead of rendering a send button", () => {
        const store = makeStore(false);
        store.dispatch(setAgentsAction({ agents: [] }));
        renderInput(store, { SendButton: CustomSendButton });

        expect(screen.getByTestId("no_agent_available")).toBeInTheDocument();
        expect(screen.queryByRole("button", { name: "Custom send" })).not.toBeInTheDocument();
    });

    it("allows a slot to reuse the default component", () => {
        renderInput(makeStore(), {
            SendButton: ({ Default, defaultProps }) => <Default {...defaultProps} />,
        });

        expect(screen.getByRole("button", { name: "Send" })).toHaveAttribute("aria-disabled", "true");
        expect(screen.getByTestId("send_message")).toBeInTheDocument();
    });

    it("preserves default sending and replaces the button during response generation", () => {
        const store = makeStore();
        renderInput(store);
        const button = screen.getByRole("button", { name: "Send" });
        expect(button).toHaveAttribute("aria-disabled", "true");

        fireEvent.change(screen.getByRole("textbox"), { target: { value: "Show revenue" } });
        expect(button).not.toHaveAttribute("aria-disabled", "true");
        fireEvent.click(button);
        expect(conversationMessagesSelector(store.getState())).toHaveLength(1);

        act(() =>
            store.dispatch(
                evaluateMessageAction({ message: makeAssistantItem(), conversationId: conversation.localId }),
            ),
        );
        fireEvent.change(screen.getByRole("textbox"), { target: { value: "Next question" } });
        expect(button).not.toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Stop response" })).not.toHaveAttribute(
            "aria-disabled",
            "true",
        );
        fireEvent.keyDown(screen.getByRole("textbox"), { key: "Enter" });
        expect(conversationMessagesSelector(store.getState())).toHaveLength(2);
    });

    it("keeps Enter submission when the button is customized", () => {
        const store = makeStore();
        renderInput(store, { SendButton: CustomSendButton });
        fireEvent.change(screen.getByRole("textbox"), { target: { value: "Show revenue" } });
        fireEvent.keyDown(screen.getByRole("textbox"), { key: "Enter" });

        expect(conversationMessagesSelector(store.getState())).toHaveLength(1);
        expect(screen.getByRole("textbox")).toHaveValue("");
    });
});

describe("Stop response", () => {
    it.each(
        [true, false].flatMap((isPreview) =>
            ["", "   ", "Keep my draft"].map((draft) => ({ isPreview, draft })),
        ),
    )(
        "stops with an enabled accessible button and retains focus/draft (preview: $isPreview, draft: '$draft')",
        ({ isPreview, draft }) => {
            const store = makeStore(isPreview);
            store.dispatch(setInputValueAction({ value: draft }));
            const message = makeAssistantItem();
            store.dispatch(evaluateMessageAction({ message, conversationId: conversation.localId }));
            const dispatch = vi.spyOn(store, "dispatch");
            renderInput(store, { SendButton: CustomSendButton });

            const stop = screen.getByRole("button", { name: "Stop response" });
            expect(stop).not.toHaveAttribute("aria-disabled", "true");
            expect(stop).toHaveClass("gd-ui-kit-icon-button");
            expect(stop.tagName).toBe("BUTTON");
            expect(screen.queryByRole("button", { name: "Custom send" })).not.toBeInTheDocument();
            stop.focus();
            fireEvent.click(stop);

            expect(dispatch).toHaveBeenCalledExactlyOnceWith(
                stopResponseAction({ conversationLocalId: conversation.localId }),
            );
            expect(screen.getByRole("textbox")).toHaveValue(draft);
            expect(screen.getByRole("textbox")).toHaveFocus();

            act(() =>
                store.dispatch(
                    evaluateMessageCompleteAction({
                        assistantMessageId: message.localId,
                        conversationId: conversation.localId,
                        cancelled: true,
                    }),
                ),
            );
            expect(screen.queryByRole("button", { name: "Stop response" })).not.toBeInTheDocument();
            expect(screen.getByRole("button", { name: "Custom send" })).toBeInTheDocument();
            expect(screen.getByRole("textbox")).toHaveValue(draft);
            expect(screen.getByRole("textbox")).toHaveFocus();
        },
    );

    it.each([undefined, []])("keeps Stop available while agents are unavailable: %j", (agents) => {
        const store = makeStore(false);
        store.dispatch(setAgentsAction({ agents }));
        store.dispatch(
            evaluateMessageAction({ message: makeAssistantItem(), conversationId: conversation.localId }),
        );
        const dispatch = vi.spyOn(store, "dispatch");
        renderInput(store);

        fireEvent.click(screen.getByRole("button", { name: "Stop response" }));

        expect(dispatch).toHaveBeenCalledExactlyOnceWith(
            stopResponseAction({ conversationLocalId: conversation.localId }),
        );
    });

    it.each([true, false])("does not stop on Escape (preview: %s)", (isPreview) => {
        const store = makeStore(isPreview);
        store.dispatch(setInputValueAction({ value: "Next question" }));
        store.dispatch(
            evaluateMessageAction({ message: makeAssistantItem(), conversationId: conversation.localId }),
        );
        const dispatch = vi.spyOn(store, "dispatch");
        renderInput(store);

        const input = screen.getByRole("textbox");
        input.focus();
        expect(fireEvent.keyDown(input, { key: "Escape" })).toBe(true);

        expect(dispatch).not.toHaveBeenCalled();
        expect(screen.getByRole("button", { name: "Stop response" })).not.toHaveAttribute(
            "aria-disabled",
            "true",
        );
        expect(input).toHaveValue("Next question");
        expect(input).toHaveFocus();

        const stop = screen.getByRole("button", { name: "Stop response" });
        stop.focus();
        expect(fireEvent.keyDown(stop, { key: "Escape" })).toBe(true);
        expect(fireEvent.keyUp(stop, { key: "Escape" })).toBe(true);

        expect(dispatch).not.toHaveBeenCalled();
        expect(stop).toHaveFocus();
        expect(input).toHaveValue("Next question");
    });
});
