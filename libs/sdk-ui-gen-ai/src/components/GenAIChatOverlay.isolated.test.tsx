// (C) 2026 GoodData Corporation

import { type PropsWithChildren } from "react";

import { configureStore } from "@reduxjs/toolkit";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { IntlProvider } from "react-intl";
import { Provider } from "react-redux";
import { afterEach, describe, expect, it, vi } from "vitest";

import { AppHeader } from "@gooddata/sdk-ui-kit";

import { en_US } from "../localization/bundles/en-US.localization-bundle.js";
import {
    chatWindowSliceReducer,
    setFullscreenAction,
    setSettingsAction,
} from "../store/chatWindow/chatWindowSlice.js";
import {
    loadConversationSuccessAction,
    loadConversationsSuccessAction,
    messagesSliceReducer,
} from "../store/messages/messagesSlice.js";

import { CustomizationProvider } from "./CustomizationProvider.js";
import { GenAIChatOverlay } from "./GenAIChatOverlay.js";

const wrapperState = vi.hoisted(() => ({ renderInput: true }));

// The real input focuses itself (useInputAutofocus) unless it declines to (e.g. a pending clarifying
// question); the stub never does, so only the Dialog's own focus handling is observed here.
vi.mock("./GenAIChatWrapper.js", async () => {
    const { REPLY_BOX_ID } = await import("./constants.js");
    const { GenAIChatAgentDropdown } = await import("./GenAIChatAgentDropdown.js");
    return {
        GenAIChatWrapper: () =>
            wrapperState.renderInput ? (
                <>
                    <div id={REPLY_BOX_ID}>
                        <div
                            role="textbox"
                            tabIndex={0}
                            aria-label="Ask your question. Type @ for suggestions."
                        />
                    </div>
                    <GenAIChatAgentDropdown
                        agents={[{ id: "analyst", title: "Analyst" }]}
                        selectedAgentId="analyst"
                        onSelectAgent={vi.fn()}
                    />
                </>
            ) : null,
    };
});

const messages = {
    ...Object.fromEntries(Object.entries(en_US).map(([id, message]) => [id, message.text])),
    "gs.header.accessibility.label": "Application header",
    "gs.header.ai": "AI Assistant",
    "gs.header.menu.accessibility.label": "Application menu",
    "gs.header.account.title": "Account",
};

function renderOverlay(props: Partial<Parameters<typeof GenAIChatOverlay>[0]> = {}, withHeader = false) {
    const headerItems: [] = [];
    const store = configureStore({
        reducer: { chatWindow: chatWindowSliceReducer, messages: messagesSliceReducer },
    });
    store.dispatch(
        setSettingsAction({
            settings: {
                userId: "user-1",
                workspace: "workspace-1",
                locale: "en-US",
                separators: { thousand: ",", decimal: "." },
                enableAiAgenticMultiConversations: true,
            },
        }),
    );
    function Wrapper({ children }: PropsWithChildren) {
        return (
            <Provider store={store}>
                <IntlProvider locale="en" messages={messages}>
                    <CustomizationProvider>{children}</CustomizationProvider>
                </IntlProvider>
            </Provider>
        );
    }

    function Content({ isOpen = true }: { isOpen?: boolean }) {
        return (
            <>
                {withHeader ? (
                    <AppHeader
                        workspacePicker={null}
                        userName="Test user"
                        showChatItem
                        isChatOpen={isOpen}
                        onChatItemClick={vi.fn()}
                        menuItemsGroups={headerItems}
                        helpMenuItems={headerItems}
                        accountMenuItems={headerItems}
                    />
                ) : null}
                {isOpen ? <GenAIChatOverlay onClose={onClose} {...props} /> : null}
            </>
        );
    }
    const onClose = vi.fn(() => result.rerender(<Content isOpen={false} />));
    const result = render(<Content />, { wrapper: Wrapper });
    return { ...result, onClose, store };
}

afterEach(() => {
    cleanup();
    wrapperState.renderInput = true;
});

describe("GenAIChatOverlay", () => {
    function renderTrigger(id = "trigger") {
        const { getByRole } = render(<button id={id}>Open assistant</button>);
        const trigger = getByRole("button", { name: "Open assistant" });
        trigger.focus();
        return trigger;
    }

    it.each(["Escape", "Close"])("returns inline focus to its opener after %s", async (method) => {
        const trigger = renderTrigger();
        const { onClose } = renderOverlay({ displayMode: "inline", returnFocusTo: "trigger" });
        const input = screen.getByRole("textbox");
        input.focus();

        if (method === "Escape") {
            fireEvent.keyDown(input, { key: "Escape", code: "Escape" });
        } else {
            const close = screen.getByRole("button", { name: "Close assistant" });
            close.focus();
            fireEvent.click(close);
        }

        expect(onClose).toHaveBeenCalledOnce();
        await waitFor(() => expect(trigger).toHaveFocus());
    });

    it("prefers another entry point over the persistent trigger", async () => {
        const trigger = renderTrigger();
        const { unmount } = renderOverlay({ displayMode: "inline", returnFocusTo: "persistent-trigger" });
        screen.getByRole("textbox").focus();
        unmount();

        await waitFor(() => expect(trigger).toHaveFocus());
    });

    it("does not let the header's close fallback override another opener", async () => {
        const trigger = renderTrigger();
        renderOverlay({ displayMode: "inline" }, true);
        const close = screen.getByRole("button", { name: "Close assistant" });
        close.focus();
        fireEvent.click(close);

        await waitFor(() => expect(trigger).toHaveFocus());
    });

    it("uses the embedded trigger ref when the opener disappears", async () => {
        const { getByRole } = render(<button>Embedded trigger</button>);
        const fallback = getByRole("button", { name: "Embedded trigger" });
        const trigger = renderTrigger();
        const { unmount } = renderOverlay({ displayMode: "inline", returnFocusTo: { current: fallback } });
        screen.getByRole("textbox").focus();
        trigger.parentElement!.remove();
        unmount();

        await waitFor(() => expect(fallback).toHaveFocus());
    });

    it("uses the persistent header trigger when no usable opener remains", async () => {
        const trigger = renderTrigger();
        renderOverlay({ displayMode: "inline" }, true);
        trigger.parentElement!.remove();
        const close = screen.getByRole("button", { name: "Close assistant" });
        close.focus();
        fireEvent.click(close);

        const header = document.getElementById("gd-header-chat-button")!;
        await waitFor(() => expect(header).toHaveFocus());
        expect(header).toHaveAttribute("aria-expanded", "false");
    });

    it.each(["removed", "hidden", "disabled"])("uses the fallback when the opener is %s", async (state) => {
        render(<button id="fallback">Persistent trigger</button>);
        const trigger = renderTrigger();
        const { unmount } = renderOverlay({ displayMode: "inline", returnFocusTo: "fallback" });
        screen.getByRole("textbox").focus();
        if (state === "removed") {
            trigger.parentElement!.remove();
        } else if (state === "hidden") {
            trigger.style.display = "none";
        } else {
            trigger.setAttribute("disabled", "");
        }
        unmount();

        await waitFor(() => expect(screen.getByText("Persistent trigger")).toHaveFocus());
    });

    it("returns to the More actions trigger when its menu item has disappeared", async () => {
        render(<button id="more-actions">More actions</button>);
        const { unmount: closeMenu } = render(
            <div role="menu" aria-labelledby="more-actions">
                <button role="menuitem">Summarize this tab</button>
            </div>,
        );
        const item = screen.getByRole("menuitem");
        item.focus();
        const { unmount } = renderOverlay({ displayMode: "inline" });
        screen.getByRole("textbox").focus();
        closeMenu();
        unmount();

        await waitFor(() => expect(screen.getByText("More actions")).toHaveFocus());
    });

    it("does not close inline chat for Escape outside the panel", () => {
        const trigger = renderTrigger();
        const { onClose } = renderOverlay({ displayMode: "inline" });
        trigger.focus();
        fireEvent.keyDown(trigger, { key: "Escape", code: "Escape" });

        expect(onClose).not.toHaveBeenCalled();
        expect(screen.getByRole("textbox")).toBeInTheDocument();
    });

    it("does not move focus when closed programmatically while focus is outside", async () => {
        renderTrigger();
        const { unmount } = renderOverlay({ displayMode: "inline", returnFocusTo: "trigger" });
        render(<button>Dashboard</button>);
        const dashboard = screen.getByRole("button", { name: "Dashboard" });
        dashboard.focus();
        unmount();

        await waitFor(() => expect(dashboard).toHaveFocus());
    });

    it("does not close inline chat when Escape was already handled", () => {
        renderTrigger();
        const { onClose } = renderOverlay({ displayMode: "inline" });
        const input = screen.getByRole("textbox");
        input.focus();
        input.addEventListener("keydown", (event) => event.preventDefault());
        fireEvent.keyDown(input, { key: "Escape", code: "Escape" });

        expect(onClose).not.toHaveBeenCalled();
    });

    it("preserves closeOnEscape=false inside the inline panel", () => {
        const { onClose } = renderOverlay({ displayMode: "inline", closeOnEscape: false });
        const input = screen.getByRole("textbox");
        input.focus();
        fireEvent.keyDown(input, { key: "Escape", code: "Escape" });

        expect(onClose).not.toHaveBeenCalled();
    });

    it.each(["modal", "fullscreen"])("keeps %s focus return working", async (mode) => {
        const trigger = renderTrigger();
        const { store, onClose } = renderOverlay({ returnFocusTo: "trigger" });
        if (mode === "fullscreen") {
            act(() => store.dispatch(setFullscreenAction({ isFullscreen: true })));
        }
        const input = await screen.findByRole("textbox");
        await waitFor(() => expect(input).toHaveFocus());
        fireEvent.keyDown(input, { key: "Escape", code: "Escape" });

        expect(onClose).toHaveBeenCalledOnce();
        await waitFor(() => expect(trigger).toHaveFocus());
    });

    it("closes only the agent picker on Escape, then closes the panel on the next Escape", async () => {
        const trigger = renderTrigger();
        const { onClose } = renderOverlay({ displayMode: "inline" });
        const agent = screen.getByRole("button", { name: "Analyst, choose agent" });
        agent.focus();
        fireEvent.click(agent);
        const menu = await screen.findByRole("menu");
        await waitFor(() => expect(menu.contains(document.activeElement)).toBe(true));

        fireEvent.keyDown(document.activeElement!, { key: "Escape", code: "Escape" });

        await waitFor(() => expect(screen.queryByRole("menu")).not.toBeInTheDocument());
        expect(onClose).not.toHaveBeenCalled();
        await waitFor(() => expect(agent).toHaveFocus());
        fireEvent.keyDown(agent, { key: "Escape", code: "Escape" });
        expect(onClose).toHaveBeenCalledOnce();
        await waitFor(() => expect(trigger).toHaveFocus());
    });

    it("closes only Recent conversations on Escape", async () => {
        renderTrigger();
        const { onClose } = renderOverlay({ displayMode: "inline" });
        const history = screen.getByRole("button", { name: "Recent conversations" });
        history.focus();
        fireEvent.click(history);
        const closeHistory = await screen.findByRole("button", { name: "Close conversations" });
        await waitFor(() => expect(closeHistory).toHaveFocus());

        fireEvent.keyDown(closeHistory, { key: "Escape", code: "Escape" });

        await waitFor(() =>
            expect(screen.queryByRole("button", { name: "Close conversations" })).not.toBeInTheDocument(),
        );
        expect(onClose).not.toHaveBeenCalled();
        await waitFor(() => expect(history).toHaveFocus());
    });
    it("moves focus straight to the chat input on open, without stopping on the first focusable", async () => {
        renderOverlay();

        const recentConversations = await screen.findByRole("button", { name: "Recent conversations" });
        const onFocus = vi.fn();
        recentConversations.addEventListener("focus", onFocus);

        const input = screen.getByRole("textbox", { name: "Ask your question. Type @ for suggestions." });
        await waitFor(() => expect(document.activeElement).toBe(input));
        expect(onFocus).not.toHaveBeenCalled();
    });

    it("moves focus into the dialog when the chat input is not rendered", async () => {
        wrapperState.renderInput = false;
        renderOverlay();

        const recentConversations = await screen.findByRole("button", { name: "Recent conversations" });

        await waitFor(() => expect(document.activeElement).toBe(recentConversations));
    });

    it("exposes the inline side panel as a landmark named like the dialog that the trigger controls", () => {
        renderOverlay({ displayMode: "inline" });

        const panel = screen.getByRole("complementary", { name: "AI assistant conversation" });
        expect(panel).toHaveAttribute("id", "gd-header-chat-panel");
        expect(screen.queryByRole("dialog")).toBeNull();
    });

    it("keeps the modal presentation a named dialog", () => {
        renderOverlay({ displayMode: "modal" });

        // The accessible name is read from the attribute: happy-dom computes an empty name for this dialog.
        expect(screen.getByRole("dialog", { hidden: true })).toHaveAttribute(
            "aria-label",
            "AI assistant conversation",
        );
        expect(screen.queryByRole("complementary")).toBeNull();
    });

    it("turns the side panel into a modal dialog in fullscreen and back", () => {
        const { store } = renderOverlay({ displayMode: "inline" });

        act(() => store.dispatch(setFullscreenAction({ isFullscreen: true })));
        expect(screen.queryByRole("complementary")).toBeNull();
        const dialog = screen.getByRole("dialog", { hidden: true });
        expect(dialog).toHaveAttribute("aria-modal", "true");
        expect(dialog).toHaveAttribute("id", "gd-header-chat-panel");

        act(() => store.dispatch(setFullscreenAction({ isFullscreen: false })));
        expect(screen.getByRole("complementary", { name: "AI assistant conversation" })).toBeInTheDocument();
    });
});

describe("GenAIChatOverlay Recent conversations focus", () => {
    const conversations = Array.from({ length: 3 }, (_, index) => ({
        id: `c${index}`,
        localId: `c${index}`,
        title: `Conversation ${index}`,
        createdAt: "2026-01-01T00:00:00Z",
        updatedAt: "2026-01-01T00:00:00Z",
    }));

    // A mouse click in Safari (and a programmatic click) opens the list without focusing the button.
    async function openHistory(displayMode: "inline") {
        const view = renderOverlay({ displayMode }, true);
        act(() => {
            view.store.dispatch(loadConversationSuccessAction({ currentConversation: conversations[0] }));
            view.store.dispatch(loadConversationsSuccessAction({ conversations }));
        });
        const history = screen.getByRole("button", { name: "Recent conversations" });
        // Focus is on the header's "AI Assistant" button, where the user last was.
        screen.getByRole("button", { name: "Close assistant" }).focus();
        fireEvent.click(history);
        const closeHistory = await screen.findByRole("button", { name: "Close conversations" });
        return { ...view, history, closeHistory };
    }

    it("returns focus to the Recent conversations button after Close", async () => {
        {
            const { history, closeHistory } = await openHistory("inline");

            fireEvent.click(closeHistory);

            await waitFor(() =>
                expect(screen.queryByRole("button", { name: "Close conversations" })).not.toBeInTheDocument(),
            );
            await waitFor(() => expect(history).toHaveFocus());
            expect(document.activeElement).not.toBe(document.body);
        }
    });

    it("closes only Recent conversations on Escape pressed in the list", async () => {
        const { history, onClose } = await openHistory("inline");
        const item = screen.getAllByRole("menuitem")[0];
        item.focus();

        fireEvent.keyDown(item, { key: "Escape", code: "Escape" });

        await waitFor(() =>
            expect(screen.queryByRole("button", { name: "Close conversations" })).not.toBeInTheDocument(),
        );
        expect(onClose).not.toHaveBeenCalled();
        await waitFor(() => expect(history).toHaveFocus());
        expect(document.activeElement).not.toBe(document.body);
    });

    it("moves focus to the message input after a conversation is selected with the keyboard", async () => {
        await openHistory("inline");
        const item = screen.getAllByRole("menuitem")[1];
        item.focus();

        fireEvent.keyDown(item, { key: "Enter", code: "Enter" });

        await waitFor(() =>
            expect(screen.queryByRole("button", { name: "Close conversations" })).not.toBeInTheDocument(),
        );
        await waitFor(() => expect(screen.getByRole("textbox")).toHaveFocus());
        expect(document.activeElement).not.toBe(document.body);
    });

    it("returns focus to the conversation's menu button when Escape closes its action menu", async () => {
        const { onClose } = await openHistory("inline");
        const menuButton = screen.getAllByRole("button", { name: "More options" })[0];
        menuButton.focus();
        fireEvent.click(menuButton);
        const rename = await screen.findByRole("menuitem", { name: "Rename" });
        rename.focus();

        fireEvent.keyDown(rename, { key: "Escape", code: "Escape" });

        await waitFor(() =>
            expect(screen.queryByRole("menuitem", { name: "Rename" })).not.toBeInTheDocument(),
        );
        expect(screen.getByRole("button", { name: "Close conversations" })).toBeInTheDocument();
        expect(onClose).not.toHaveBeenCalled();
        // the list re-renders its rows while closing the menu, so look the button up again
        await waitFor(() => expect(document.getElementById(menuButton.id)).toHaveFocus());
    });

    it("does not move focus to the conversation's menu button when Rename is selected", async () => {
        await openHistory("inline");
        const menuButton = screen.getAllByRole("button", { name: "More options" })[0];
        menuButton.focus();
        fireEvent.click(menuButton);
        const rename = await screen.findByRole("menuitem", { name: "Rename" });
        rename.focus();

        fireEvent.keyDown(rename, { key: "Enter", code: "Enter" });

        await waitFor(() =>
            expect(screen.queryByRole("menuitem", { name: "Rename" })).not.toBeInTheDocument(),
        );
        // let the two animation frames of the focus restore pass
        await act(async () => {
            await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        });
        expect(document.activeElement).not.toBe(document.getElementById(menuButton.id));
    });
});
