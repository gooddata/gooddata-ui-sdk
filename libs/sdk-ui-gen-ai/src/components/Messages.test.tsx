// (C) 2026 GoodData Corporation

import { configureStore } from "@reduxjs/toolkit";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { IntlProvider } from "react-intl";
import { Provider } from "react-redux";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { type IUserWorkspaceSettings } from "@gooddata/sdk-backend-spi";
import { GOODSTRAP_SCROLLED_EVENT } from "@gooddata/sdk-ui-kit";

import { en_US } from "../localization/bundles/en-US.localization-bundle.js";
import {
    type IChatConversationLocal,
    type IChatConversationLocalItem,
    makeAssistantItem,
    makeUserItem,
} from "../model.js";
import {
    chatWindowSliceName,
    chatWindowSliceReducer,
    getInitialChatWindowState,
    setSettingsAction,
} from "../store/chatWindow/chatWindowSlice.js";
import { conversationSelector } from "../store/messages/messagesSelectors.js";
import {
    activateConversationAction,
    evaluateMessageAction,
    evaluateMessageStreamingAction,
    loadConversationSuccessAction,
    loadConversationsSuccessAction,
    loadThreadErrorAction,
    messagesSliceName,
    messagesSliceReducer,
    newMessageAction,
    setCurrentConversationAction,
    setMessagesAction,
    startNewConversationAction,
    upsertConversationAction,
} from "../store/messages/messagesSlice.js";
import { queueActivateConversationMiddleware } from "../store/queues/queue.activateConversationAction.js";

import { type CustomizationContext, customizationContext } from "./CustomizationContext.js";
import { Messages } from "./Messages.js";
import { AssistantItemComponent } from "./messages/AssistantItem.js";
import { ConversationTextContent } from "./messages/conversationContents/ConversationTextContent.js";
import { UserItemComponent } from "./messages/UserItem.js";

const components = {
    LandingScreenComponent: () => <div data-testid="landing-screen" />,
    UserMessageComponent: () => null,
    AssistantMessageComponent: () => null,
} as unknown as CustomizationContext["components"];

const makeConversation = (id: string): IChatConversationLocal => ({
    id,
    localId: id,
    title: id,
    createdAt: new Date(1).toISOString(),
    updatedAt: new Date(1).toISOString(),
    agentId: "gold",
});

const makeStore = () =>
    configureStore({
        reducer: {
            [chatWindowSliceName]: chatWindowSliceReducer,
            [messagesSliceName]: messagesSliceReducer,
        },
        preloadedState: {
            [chatWindowSliceName]: getInitialChatWindowState(),
        },
        middleware: (getDefaultMiddleware) =>
            getDefaultMiddleware({
                serializableCheck: {
                    ignoredActionPaths: ["payload.error"],
                },
            }).prepend(queueActivateConversationMiddleware),
    });

const renderMessages = (store: ReturnType<typeof makeStore>) =>
    render(
        <Provider store={store}>
            <IntlProvider locale="en" messages={{}} onError={() => {}}>
                <customizationContext.Provider value={{ slots: {}, components }}>
                    <Messages />
                </customizationContext.Provider>
            </IntlProvider>
        </Provider>,
    );

describe("Messages", () => {
    it("keeps the loading skeleton visible while a queued conversation loads", () => {
        const store = makeStore();
        const conversation = makeConversation("conversation-1");
        const { container } = renderMessages(store);

        act(() => {
            store.dispatch(activateConversationAction({ conversationId: conversation.id }));
            store.dispatch(loadConversationsSuccessAction({ conversations: [conversation] }));
        });

        expect(container.querySelector(".react-loading-skeleton")).not.toBeNull();
        expect(screen.queryByTestId("landing-screen")).toBeNull();

        act(() => {
            store.dispatch(
                loadConversationSuccessAction({
                    currentConversation: conversation,
                    conversationItems: [],
                }),
            );
        });

        expect(container.querySelector(".react-loading-skeleton")).toBeNull();
        expect(screen.getByTestId("landing-screen")).toBeInTheDocument();
    });

    it("shows the landing screen for a deliberately new empty conversation", () => {
        const store = makeStore();
        store.dispatch(loadConversationsSuccessAction({ conversations: [] }));
        store.dispatch(startNewConversationAction());

        renderMessages(store);

        expect(screen.getByTestId("landing-screen")).toBeInTheDocument();
    });

    it("does not show the loading skeleton when activating a cached conversation", () => {
        const store = makeStore();
        const conversation = makeConversation("conversation-1");
        store.dispatch(loadConversationsSuccessAction({ conversations: [conversation] }));
        store.dispatch(
            loadConversationSuccessAction({
                currentConversation: conversation,
                conversationItems: [makeUserItem({ type: "text", text: "Existing message" })],
            }),
        );
        store.dispatch(startNewConversationAction());
        store.dispatch(activateConversationAction({ conversationId: conversation.id }));

        const { container } = renderMessages(store);

        expect(container.querySelector(".react-loading-skeleton")).toBeNull();
        expect(screen.queryByTestId("landing-screen")).toBeNull();
    });

    it.each(["before metadata loads", "after conversation activation"])(
        "stops loading after a thread fetch failure %s",
        (failureStage) => {
            const store = makeStore();
            const conversation = makeConversation("conversation-1");
            const { container } = renderMessages(store);

            if (failureStage === "after conversation activation") {
                act(() => {
                    store.dispatch(loadConversationsSuccessAction({ conversations: [conversation] }));
                    store.dispatch(activateConversationAction({ conversationId: conversation.id }));
                });
            }

            expect(container.querySelector(".react-loading-skeleton")).not.toBeNull();

            act(() => {
                store.dispatch(loadThreadErrorAction({ error: new Error("Failed to load conversation") }));
            });

            expect(store.getState().messages.loaded).toBe(true);
            expect(store.getState().messages.conversationsLoaded).toBe(true);
            expect(container.querySelector(".react-loading-skeleton")).toBeNull();
        },
    );

    it("keeps the existing messages' DOM nodes in the log when a new message is added", () => {
        const store = makeStore();
        const conversation = makeConversation("conversation-1");
        store.dispatch(loadConversationsSuccessAction({ conversations: [conversation] }));
        store.dispatch(
            loadConversationSuccessAction({
                currentConversation: conversation,
                conversationItems: [
                    makeUserItem({ type: "text", text: "How many orders have we delivered?" }),
                    makeAssistantItem({ type: "text", text: "I couldn't find a **measure**." }, "a1", true),
                ],
            }),
        );
        const messageComponents = {
            ...components,
            UserMessageComponent: UserItemComponent,
            AssistantMessageComponent: AssistantItemComponent,
            MessageTextContentComponent: ConversationTextContent,
            FeedbackComponent: () => null,
        } as unknown as CustomizationContext["components"];

        const { container } = render(
            <Provider store={store}>
                <IntlProvider locale="en" messages={{}} onError={() => {}}>
                    <customizationContext.Provider value={{ slots: {}, components: messageComponents }}>
                        <Messages />
                    </customizationContext.Provider>
                </IntlProvider>
            </Provider>,
        );
        const log = screen.getByRole("log");
        // The answer announcement is rendered only for the last message, so it is expected to go away.
        const nodesBefore = Array.from(log.querySelectorAll("*")).filter(
            (node) => !node.matches("[aria-live]:not([aria-live='off'])"),
        );
        expect(log).toHaveTextContent("How many orders have we delivered?");
        expect(log).toHaveTextContent("I couldn't find a measure.");

        act(() => {
            store.dispatch(
                evaluateMessageAction({
                    conversationId: conversation.localId,
                    message: makeUserItem({ type: "text", text: "What products are shown?" }),
                }),
            );
        });

        const answer = makeAssistantItem();
        act(() => {
            store.dispatch(evaluateMessageAction({ conversationId: conversation.localId, message: answer }));
        });
        act(() => {
            store.dispatch(
                evaluateMessageStreamingAction({
                    conversationId: conversation.localId,
                    assistantMessageId: answer.localId,
                    content: { type: "reasoning", summary: "**Evaluating dashboard context**" },
                }),
            );
        });

        expect(screen.getByRole("log")).toBe(log);
        expect(log).toHaveTextContent("What products are shown?");
        // The user's own new message is added to the log without being announced.
        expect(screen.getByText("What products are shown?").closest("[aria-live]")).toHaveAttribute(
            "aria-live",
            "off",
        );
        const nodesAfter = Array.from(log.querySelectorAll("*"));
        nodesBefore.forEach((node) => {
            expect(node.isConnected).toBe(true);
            expect(nodesAfter).toContain(node);
        });
        expect(container.querySelectorAll(".gd-gen-ai-chat__messages__conversation")).toHaveLength(3);
    });

    it("keeps the first message of a new conversation as an addition to the existing log", () => {
        const store = makeStore();
        store.dispatch(loadConversationsSuccessAction({ conversations: [] }));
        store.dispatch(startNewConversationAction());
        renderMessages(store);
        const log = screen.getByRole("log");
        const conversation = store.getState().messages.currentConversation!;

        act(() => {
            store.dispatch(
                evaluateMessageAction({
                    conversationId: conversation.localId,
                    message: makeUserItem({ type: "text", text: "First question" }),
                }),
            );
        });

        expect(screen.getByRole("log")).toBe(log);
    });

    it.each(["loaded", "re-synced"])(
        "creates the log together with a %s history, so the history is not announced as new",
        (loadType) => {
            const store = makeStore();
            const conversation = makeConversation("conversation-1");
            const history = () => [
                makeUserItem({ type: "text", text: "How many orders have we delivered?" }),
                makeAssistantItem({ type: "text", text: "I couldn't find a measure." }, "a1", true),
            ];
            store.dispatch(loadConversationsSuccessAction({ conversations: [conversation] }));
            if (loadType === "re-synced") {
                store.dispatch(
                    loadConversationSuccessAction({
                        currentConversation: conversation,
                        conversationItems: history(),
                    }),
                );
            } else {
                store.dispatch(activateConversationAction({ conversationId: conversation.id }));
            }
            renderMessages(store);
            const log = screen.getByRole("log");

            act(() => {
                if (loadType === "re-synced") {
                    // Re-sync on chat open replaces the cached items with freshly created ones.
                    store.dispatch(setMessagesAction({ items: history() }));
                } else {
                    store.dispatch(
                        loadConversationSuccessAction({
                            currentConversation: conversation,
                            conversationItems: history(),
                        }),
                    );
                }
            });

            expect(log.isConnected).toBe(false);
            expect(screen.getByRole("log", { name: "gd.gen-ai.messages.label" })).not.toBe(log);
        },
    );

    it("tells open popups that the chat scrolled", () => {
        const store = configureStore({
            reducer: {
                [chatWindowSliceName]: chatWindowSliceReducer,
                [messagesSliceName]: messagesSliceReducer,
            },
            preloadedState: {
                [chatWindowSliceName]: getInitialChatWindowState(),
            },
        });
        store.dispatch(loadConversationsSuccessAction({ conversations: [] }));
        const { container } = render(
            <Provider store={store}>
                <IntlProvider locale="en" messages={{}} onError={() => {}}>
                    <customizationContext.Provider value={{ slots: {}, components }}>
                        <Messages />
                    </customizationContext.Provider>
                </IntlProvider>
            </Provider>,
        );
        const scroller = container.querySelector(".gd-gen-ai-chat__messages")!;
        const onScrolled = vi.fn();
        window.addEventListener(GOODSTRAP_SCROLLED_EVENT, onScrolled);

        fireEvent.scroll(scroller);

        window.removeEventListener(GOODSTRAP_SCROLLED_EVENT, onScrolled);
        expect(onScrolled).toHaveBeenCalledWith(expect.objectContaining({ target: scroller }));
    });
});

describe("Messages announcements", () => {
    beforeEach(() => {
        vi.useFakeTimers();
    });
    afterEach(() => {
        vi.useRealTimers();
    });

    const waitForDraftAnnouncement = () =>
        act(() => {
            vi.advanceTimersByTime(1000);
        });

    const enMessages = Object.fromEntries(Object.entries(en_US).map(([id, message]) => [id, message.text]));

    const settings = (isDraftShown: boolean): IUserWorkspaceSettings => ({
        userId: "user-1",
        workspace: "ws-1",
        locale: "en-US",
        separators: { thousand: ",", decimal: "." },
        enableBusinessBriefingReportsApp: isDraftShown,
    });

    const draftAnswer = (title: string | null) =>
        makeAssistantItem(
            {
                type: "multipart",
                parts: [
                    {
                        type: "publisherDocumentV2",
                        publisherDocument:
                            title === null
                                ? null
                                : {
                                      type: "document",
                                      version: "2",
                                      title,
                                      period: {
                                          type: "absolute",
                                          granularity: "GDC.time.date",
                                          from: "2026-01-01",
                                          to: "2026-06-30",
                                      },
                                      content: { sections: [] },
                                  },
                    },
                ],
            },
            "a1",
            true,
        );

    function renderConversation(
        items: IChatConversationLocalItem[],
        { isDraftShown = true, hasSettings = true } = {},
    ) {
        const store = makeStore();
        if (hasSettings) {
            store.dispatch(setSettingsAction({ settings: settings(isDraftShown) }));
        }
        const conversation = makeConversation("conversation-1");
        store.dispatch(loadConversationsSuccessAction({ conversations: [conversation] }));
        store.dispatch(
            loadConversationSuccessAction({ currentConversation: conversation, conversationItems: items }),
        );
        const { container, unmount } = render(
            <Provider store={store}>
                <IntlProvider locale="en" messages={enMessages}>
                    <customizationContext.Provider value={{ slots: {}, components }}>
                        <Messages />
                    </customizationContext.Provider>
                </IntlProvider>
            </Provider>,
        );
        return {
            store,
            unmount,
            regions: () => container.querySelectorAll("[aria-live='polite']"),
            announced: () =>
                Array.from(container.querySelectorAll("[aria-live='polite']"))
                    .map((region) => region.textContent)
                    .join("|"),
            update: (next: IChatConversationLocalItem[]) =>
                act(() => {
                    store.dispatch(setMessagesAction({ items: next }));
                }),
        };
    }

    it("announces each reasoning step of an answer, then goes quiet", () => {
        const question = makeUserItem({ type: "text", text: "Draft a sales report" });
        const { announced, update } = renderConversation([question]);
        expect(announced()).toBe("");

        const firstStep = makeAssistantItem({ type: "reasoning", summary: "" });
        update([question, firstStep]);
        expect(announced()).toBe("Thinking");

        const firstStepTitled = {
            ...firstStep,
            content: { type: "reasoning" as const, summary: "# Finding the data\nSales" },
        };
        update([question, firstStepTitled]);
        expect(announced()).toBe("Finding the data");

        const secondStep = makeAssistantItem({
            type: "reasoning",
            summary: "# Building the pages\nTwo pages",
        });
        update([question, firstStepTitled, secondStep]);
        expect(announced()).toBe("Building the pages");

        update([
            question,
            { ...firstStepTitled, complete: true },
            { ...secondStep, complete: true },
            makeAssistantItem({ type: "text", text: "Here is the draft." }, "a1", true),
        ]);
        expect(announced()).toBe("");
    });

    it("says a draft is ready when it arrives, and again for the next draft", () => {
        const question = makeUserItem({ type: "text", text: "Draft a sales report" });
        const step = makeAssistantItem({ type: "reasoning", summary: "# Building the pages\nTwo pages" });
        const { announced, regions, update } = renderConversation([question]);

        update([question, step]);
        expect(announced()).toBe("Building the pages");

        const answer = [question, { ...step, complete: true }, draftAnswer("Northwind H1")];
        update(answer);
        waitForDraftAnnouncement();
        expect(announced()).toBe("Draft ready: Northwind H1");

        update([...answer]);
        waitForDraftAnnouncement();
        expect(announced()).toBe("Draft ready: Northwind H1");

        const nextQuestion = makeUserItem({ type: "text", text: "Make it shorter" });
        update([...answer, nextQuestion]);
        expect(announced()).toBe("");

        update([...answer, nextQuestion, draftAnswer("Northwind H1")]);
        waitForDraftAnnouncement();
        expect(announced()).toBe("Draft ready: Northwind H1");
        expect(regions()).toHaveLength(1);
    });

    it("says a draft is ready only once its answer is complete", () => {
        const question = makeUserItem({ type: "text", text: "Draft a sales report" });
        const { announced, update } = renderConversation([question]);
        const answer = draftAnswer("Northwind H1");

        update([question, { ...answer, complete: false }]);
        waitForDraftAnnouncement();
        expect(announced()).toBe("");

        update([question, answer]);
        waitForDraftAnnouncement();
        expect(announced()).toBe("Draft ready: Northwind H1");
    });

    it("does not announce drafts that were already in the conversation", () => {
        const question = makeUserItem({ type: "text", text: "Draft a sales report" });
        const { announced, update } = renderConversation([question, draftAnswer("Northwind H1")]);
        expect(announced()).toBe("");

        update([makeUserItem({ type: "text", text: "Draft a sales report" }), draftAnswer("Northwind H2")]);
        waitForDraftAnnouncement();
        expect(announced()).toBe("");
    });

    it("does not announce drafts in the conversation when the settings arrive after it", () => {
        const question = makeUserItem({ type: "text", text: "Draft a sales report" });
        const { announced, store } = renderConversation([question, draftAnswer("Northwind H1")], {
            hasSettings: false,
        });

        act(() => {
            store.dispatch(setSettingsAction({ settings: settings(true) }));
        });
        waitForDraftAnnouncement();

        expect(announced()).toBe("");
    });

    it("says a draft without a title is ready, and nothing for a draft that did not resolve", () => {
        const question = makeUserItem({ type: "text", text: "Draft a sales report" });
        const { announced, update } = renderConversation([question]);

        const unresolved = draftAnswer(null);
        update([question, unresolved]);
        waitForDraftAnnouncement();
        expect(announced()).toBe("");

        update([question, unresolved, draftAnswer("")]);
        waitForDraftAnnouncement();
        expect(announced()).toBe("Draft ready");
    });

    it("does not announce a draft the chat does not show", () => {
        const question = makeUserItem({ type: "text", text: "Draft a sales report" });
        const { announced, update } = renderConversation([question], { isDraftShown: false });

        update([question, draftAnswer("Northwind H1")]);
        waitForDraftAnnouncement();
        expect(announced()).toBe("");
    });

    it("keeps one live region from the first render, through loading and a reload of the messages", () => {
        const store = makeStore();
        const { container } = renderMessages(store);
        const region = container.querySelector("[aria-live='polite']");
        expect(region).toBeEmptyDOMElement();

        const conversation = makeConversation("conversation-1");
        act(() => {
            store.dispatch(loadConversationsSuccessAction({ conversations: [conversation] }));
            store.dispatch(
                loadConversationSuccessAction({
                    currentConversation: conversation,
                    conversationItems: [makeUserItem({ type: "text", text: "Draft a sales report" })],
                }),
            );
        });
        act(() => {
            store.dispatch(setMessagesAction({ items: [makeUserItem({ type: "text", text: "Hello" })] }));
        });

        expect(container.querySelectorAll("[aria-live='polite']")).toHaveLength(1);
        expect(container.querySelector("[aria-live='polite']")).toBe(region);
    });

    it("says a draft is ready a second after the answer, not with it", () => {
        const question = makeUserItem({ type: "text", text: "Draft a sales report" });
        const { announced, update } = renderConversation([question]);

        update([question, draftAnswer("Northwind H1")]);
        expect(announced()).toBe("");

        act(() => {
            vi.advanceTimersByTime(999);
        });
        expect(announced()).toBe("");

        act(() => {
            vi.advanceTimersByTime(1);
        });
        expect(announced()).toBe("Draft ready: Northwind H1");
    });

    it("drops a draft announcement that is still waiting when the user asks again", () => {
        const question = makeUserItem({ type: "text", text: "Draft a sales report" });
        const { announced, update } = renderConversation([question]);
        const answer = [question, draftAnswer("Northwind H1")];
        const nextQuestion = makeUserItem({ type: "text", text: "Make it shorter" });

        update(answer);
        update([...answer, nextQuestion]);
        update([...answer, nextQuestion, makeAssistantItem({ type: "reasoning", summary: "" })]);
        waitForDraftAnnouncement();

        expect(announced()).toBe("Thinking");
    });

    it("says only the latest of two drafts that arrive within the wait", () => {
        const question = makeUserItem({ type: "text", text: "Draft a sales report" });
        const { announced, update } = renderConversation([question]);
        const first = draftAnswer("Northwind H1");

        update([question, first]);
        act(() => {
            vi.advanceTimersByTime(500);
        });
        update([question, first, draftAnswer("Northwind H2")]);
        act(() => {
            vi.advanceTimersByTime(500);
        });
        expect(announced()).toBe("");

        act(() => {
            vi.advanceTimersByTime(500);
        });
        expect(announced()).toBe("Draft ready: Northwind H2");
    });

    it("leaves no timer behind when the chat closes before the draft is announced", () => {
        const question = makeUserItem({ type: "text", text: "Draft a sales report" });
        const { update, unmount } = renderConversation([question]);

        const timersBefore = vi.getTimerCount();
        update([question, draftAnswer("Northwind H1")]);
        expect(vi.getTimerCount()).toBe(timersBefore + 1);

        unmount();

        expect(vi.getTimerCount()).toBe(0);
    });

    it("waits a full second again when a draft with the same title replaces a waiting one", () => {
        const question = makeUserItem({ type: "text", text: "Draft a sales report" });
        const { announced, update } = renderConversation([question]);
        const first = draftAnswer("Northwind H1");

        update([question, first]);
        act(() => {
            vi.advanceTimersByTime(500);
        });
        update([question, first, draftAnswer("Northwind H1")]);
        act(() => {
            vi.advanceTimersByTime(999);
        });
        expect(announced()).toBe("");

        act(() => {
            vi.advanceTimersByTime(1);
        });
        expect(announced()).toBe("Draft ready: Northwind H1");
    });

    it("announces a draft again when the next one has the same title, without a question between them", () => {
        const question = makeUserItem({ type: "text", text: "Draft a sales report" });
        const { announced, update } = renderConversation([question]);
        const first = draftAnswer("Northwind H1");

        update([question, first]);
        waitForDraftAnnouncement();
        expect(announced()).toBe("Draft ready: Northwind H1");

        update([question, first, draftAnswer("Northwind H1")]);
        expect(announced()).toBe("");

        waitForDraftAnnouncement();
        expect(announced()).toBe("Draft ready: Northwind H1");
    });

    it("drops a waiting draft when the next question arrives together with the first step of its answer", () => {
        const question = makeUserItem({ type: "text", text: "Draft a sales report" });
        const { announced, update } = renderConversation([question]);
        const answer = [question, draftAnswer("Northwind H1")];

        update(answer);
        update([
            ...answer,
            makeUserItem({ type: "text", text: "Make it shorter" }),
            makeAssistantItem({ type: "reasoning", summary: "" }),
        ]);
        expect(announced()).toBe("Thinking");

        waitForDraftAnnouncement();
        expect(announced()).toBe("Thinking");
    });

    it("drops a waiting draft when the chat stops showing drafts", () => {
        const question = makeUserItem({ type: "text", text: "Draft a sales report" });
        const { announced, update, store } = renderConversation([question]);

        update([question, draftAnswer("Northwind H1")]);
        act(() => {
            store.dispatch(setSettingsAction({ settings: settings(false) }));
        });
        waitForDraftAnnouncement();

        expect(announced()).toBe("");
    });

    it("does not announce the draft of a conversation reopened after a new one was started", () => {
        const question = makeUserItem({ type: "text", text: "Draft a sales report" });
        const { announced, store } = renderConversation([question, draftAnswer("Northwind H1")]);

        act(() => {
            store.dispatch(startNewConversationAction());
        });
        act(() => {
            store.dispatch(
                setCurrentConversationAction({ conversation: makeConversation("conversation-1") }),
            );
        });
        waitForDraftAnnouncement();

        expect(announced()).toBe("");
    });

    it("keeps the log and announces the draft through the first answer of a new conversation", () => {
        const { announced, store, update } = renderConversation([]);
        act(() => {
            store.dispatch(startNewConversationAction());
        });
        const question = makeUserItem({ type: "text", text: "Draft a sales report" });
        const log = screen.getByRole("log");

        act(() => {
            store.dispatch(newMessageAction(question));
        });
        const started = conversationSelector(store.getState());
        act(() => {
            if (started) {
                store.dispatch(upsertConversationAction({ conversation: { ...started, id: "backend-1" } }));
            }
        });
        update([question, draftAnswer("Northwind H1")]);
        waitForDraftAnnouncement();

        expect(conversationSelector(store.getState())?.id).toBe("backend-1");
        expect(screen.getByRole("log")).toBe(log);
        expect(announced()).toBe("Draft ready: Northwind H1");
    });
});
