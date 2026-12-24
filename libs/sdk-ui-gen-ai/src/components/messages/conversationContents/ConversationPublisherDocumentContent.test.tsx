// (C) 2026 GoodData Corporation

import { configureStore } from "@reduxjs/toolkit";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { IntlProvider } from "react-intl";
import { Provider } from "react-redux";
import { afterEach, describe, expect, it, vi } from "vitest";

import type {
    IChatConversationPublisherDocumentContentV2,
    IUserWorkspaceSettings,
} from "@gooddata/sdk-backend-spi";
import {
    type IPublisherDocumentDefinitionV2,
    type IPublisherDocumentPageV2,
    idRef,
} from "@gooddata/sdk-model";
import { WorkspaceProvider } from "@gooddata/sdk-ui";

import { DEFAULT_MESSAGES } from "../../../localization/translations.js";
import type { IChatConversationLocalItem } from "../../../model.js";
import {
    chatWindowSliceName,
    chatWindowSliceReducer,
    setAmbientUserContextAction,
    setIsPreviewAction,
    setSettingsAction,
    setUserContextAction,
} from "../../../store/chatWindow/chatWindowSlice.js";
import {
    messagesSliceName,
    messagesSliceReducer,
    setCurrentConversationAction,
} from "../../../store/messages/messagesSlice.js";
import { createEmptyConversation } from "../../../store/utils.js";
import { ConfigProvider, type LinkHandlerEvent } from "../../ConfigContext.js";

import { ConversationPublisherDocumentContent } from "./ConversationPublisherDocumentContent.js";

const MESSAGE: IChatConversationLocalItem = {
    id: "item-1",
    type: "item",
    role: "assistant",
    createdAt: new Date(2026, 8, 30, 12, 0).getTime(),
    content: { type: "multipart", parts: [] },
    localId: "local-1",
    responseId: "response-1",
};

const settings = ({
    isPublisherAppEnabled,
    isContextSetupEnabled,
}: {
    isPublisherAppEnabled: boolean;
    isContextSetupEnabled: boolean;
}): IUserWorkspaceSettings => ({
    userId: "user-1",
    workspace: "ws-1",
    locale: "en-US",
    separators: { thousand: ",", decimal: "." },
    enableBusinessBriefingReportsApp: isPublisherAppEnabled,
    enableAiContextSetup: isContextSetupEnabled,
});

const PAGE_V2: IPublisherDocumentPageV2 = { id: "p1", layout: { type: "column", children: [] } };

const DOCUMENT_V2: IPublisherDocumentDefinitionV2 = {
    type: "document",
    version: "2",
    title: "Northwind H1",
    period: { type: "absolute", granularity: "GDC.time.date", from: "2026-01-01", to: "2026-06-30" },
    content: {
        sections: [
            { id: "s1", pages: [PAGE_V2, { ...PAGE_V2, id: "p2", visible: false }] },
            { id: "s2", pages: [{ ...PAGE_V2, id: "p3" }] },
        ],
    },
};

function documentV2Context(id: string | null) {
    return {
        ref: id === null ? undefined : idRef(id, "document"),
        title: "Open",
        definition: DOCUMENT_V2,
    };
}

function renderCard({
    saved,
    baseDocumentId,
    part,
    isPublisherAppEnabled = true,
    isPreview = false,
    isContextSetupEnabled = true,
    conversationId = "conv-1",
    conversationLocalId = "local-conversation-1",
    message = MESSAGE,
    allowNativeLinks,
    openDocumentV2Id,
    pinnedDocumentV2Id,
    linkHandler = vi.fn(),
    canManage = false,
    canCreateDocument = true,
    readOnly,
}: {
    saved?: string | null;
    baseDocumentId?: string | null;
    part?: IChatConversationPublisherDocumentContentV2;
    isPublisherAppEnabled?: boolean;
    isPreview?: boolean;
    isContextSetupEnabled?: boolean;
    conversationId?: string | null;
    conversationLocalId?: string;
    message?: IChatConversationLocalItem;
    allowNativeLinks?: boolean;
    /** The document open in the editor; `null` is one that was never saved. */
    openDocumentV2Id?: string | null;
    /** A document the user pinned as the chat's context. */
    pinnedDocumentV2Id?: string;
    linkHandler?: (event: LinkHandlerEvent) => string | undefined;
    canManage?: boolean;
    canCreateDocument?: boolean;
    readOnly?: boolean;
} = {}) {
    const store = configureStore({
        reducer: {
            [chatWindowSliceName]: chatWindowSliceReducer,
            [messagesSliceName]: messagesSliceReducer,
        },
        // The checks time the large document state and warn on slow CI runners; these tests do not need them.
        middleware: (getDefaultMiddleware) =>
            getDefaultMiddleware({ serializableCheck: false, immutableCheck: false }),
    });
    store.dispatch(
        setSettingsAction({ settings: settings({ isPublisherAppEnabled, isContextSetupEnabled }) }),
    );
    store.dispatch(setIsPreviewAction({ isPreview }));
    if (openDocumentV2Id !== undefined) {
        store.dispatch(
            setAmbientUserContextAction({
                userContext: { view: { publisherDocumentV2: documentV2Context(openDocumentV2Id) } },
            }),
        );
    }
    if (pinnedDocumentV2Id !== undefined) {
        store.dispatch(
            setUserContextAction({
                userContext: { view: { publisherDocumentV2: documentV2Context(pinnedDocumentV2Id) } },
            }),
        );
    }
    if (conversationId !== null) {
        store.dispatch(
            setCurrentConversationAction({
                conversation: {
                    ...createEmptyConversation(),
                    id: conversationId,
                    localId: conversationLocalId,
                },
            }),
        );
    }

    const shownPart: IChatConversationPublisherDocumentContentV2 = part ?? {
        type: "publisherDocumentV2",
        publisherDocument: DOCUMENT_V2,
        saved,
        baseDocumentId,
    };

    const view = render(
        <Provider store={store}>
            <IntlProvider locale="en-US" messages={DEFAULT_MESSAGES["en-US"]}>
                <WorkspaceProvider workspace="ws-1">
                    <ConfigProvider
                        linkHandler={linkHandler}
                        allowNativeLinks={allowNativeLinks}
                        canManage={canManage}
                        canCreateDocument={canCreateDocument}
                        readOnly={readOnly}
                    >
                        <ConversationPublisherDocumentContent message={message} part={shownPart} />
                    </ConfigProvider>
                </WorkspaceProvider>
            </IntlProvider>
        </Provider>,
    );
    return { view, linkHandler };
}

const openButton = () => screen.getByRole("button", { name: "Open draft: Northwind H1" });

const expectDisabled = (linkHandler: ReturnType<typeof renderCard>["linkHandler"]) => {
    expect(openButton()).toHaveAttribute("aria-disabled", "true");
    fireEvent.click(openButton());
    expect(linkHandler).not.toHaveBeenCalled();
};

const originalLocation = Object.getOwnPropertyDescriptor(window, "location");

afterEach(() => {
    cleanup();
    if (originalLocation) {
        Object.defineProperty(window, "location", originalLocation);
    }
});

describe("ConversationPublisherDocumentContent", () => {
    it("only ever offers to open, even a change to the document that is open", () => {
        renderCard({ baseDocumentId: "d1", openDocumentV2Id: "d1" });

        expect(openButton()).toBeTruthy();
        expect(screen.queryByRole("button", { name: "Apply" })).toBeNull();
    });

    it("names its Open button after the visible label and the document", () => {
        renderCard({});

        expect(openButton()).toHaveTextContent(/^Open$/);
    });

    it("names the document, its period and how many visible pages its sections hold", () => {
        renderCard();

        expect(screen.getByText("Northwind H1")).toBeTruthy();
        expect(screen.getByText(/^Jan 1\s*–\s*Jun 30, 2026 · 2 pages$/)).toBeTruthy();
    });

    it("shows only the page count for a period counted from today", () => {
        renderCard({
            part: {
                type: "publisherDocumentV2",
                publisherDocument: {
                    ...DOCUMENT_V2,
                    period: { type: "relative", granularity: "GDC.time.month", from: -6, to: -1 },
                    content: { pages: [PAGE_V2] },
                },
            },
        });

        expect(screen.getByText("1 page")).toBeTruthy();
    });

    it("opens an unsaved document as a draft that names its conversation and message", () => {
        const { linkHandler } = renderCard();

        fireEvent.click(openButton());

        expect(linkHandler).toHaveBeenCalledWith(
            expect.objectContaining({
                type: "report",
                id: "item-1",
                workspaceId: "ws-1",
                newTab: false,
                action: "open",
                itemUrl: "/workspace/ws-1/reports/new?conversation=conv-1&item=item-1",
            }),
        );
    });

    it("keeps local and backend IDs separate in delegated links", () => {
        const { linkHandler } = renderCard({
            conversationId: "backend-conversation",
            conversationLocalId: "local-conversation",
        });

        fireEvent.click(openButton());

        expect(linkHandler).toHaveBeenCalledWith(
            expect.objectContaining({
                conversationId: "local-conversation",
                threadId: "backend-conversation",
                itemUrl: "/workspace/ws-1/reports/new?conversation=backend-conversation&item=item-1",
            }),
        );
    });

    it("opens a saved document on the document route, with the chat's version", () => {
        const { linkHandler } = renderCard({ saved: "d/1" });

        fireEvent.click(openButton());

        expect(linkHandler).toHaveBeenCalledWith(
            expect.objectContaining({
                type: "report",
                id: "d/1",
                itemUrl: "/workspace/ws-1/reports/document/d%2F1?conversation=conv-1&item=item-1",
            }),
        );
    });

    it("opens a saved document on the document route while the conversation is not saved", () => {
        const { linkHandler } = renderCard({ saved: "d/1", conversationId: "" });

        fireEvent.click(openButton());

        expect(linkHandler).toHaveBeenCalledWith(
            expect.objectContaining({ itemUrl: "/workspace/ws-1/reports/document/d%2F1" }),
        );
    });

    it("says the document is unavailable when the part carries none", () => {
        renderCard({ part: { type: "publisherDocumentV2", publisherDocument: null } });

        expect(screen.getByText("The document is unavailable.")).toBeTruthy();
    });

    it("offers to open the saved document with the draft when that document is not the one open", () => {
        const { linkHandler } = renderCard({ baseDocumentId: "d1", openDocumentV2Id: "other" });

        expect(screen.queryByRole("button", { name: "Apply" })).toBeNull();
        fireEvent.click(openButton());

        expect(linkHandler).toHaveBeenCalledWith(
            expect.objectContaining({
                type: "report",
                id: "item-1",
                itemUrl: "/workspace/ws-1/reports/document/d1?conversation=conv-1&item=item-1",
            }),
        );
    });

    it("offers to open the saved document with the draft when no document is open", () => {
        const { linkHandler } = renderCard({ baseDocumentId: "d1" });

        fireEvent.click(openButton());

        expect(linkHandler).toHaveBeenCalledWith(
            expect.objectContaining({
                itemUrl: "/workspace/ws-1/reports/document/d1?conversation=conv-1&item=item-1",
            }),
        );
    });

    it("opens the changes when they modify the document that is open", () => {
        const { linkHandler } = renderCard({ baseDocumentId: "d1", openDocumentV2Id: "d1" });

        fireEvent.click(openButton());

        expect(linkHandler).toHaveBeenCalledWith(
            expect.objectContaining({
                itemUrl: "/workspace/ws-1/reports/document/d1?conversation=conv-1&item=item-1",
            }),
        );
    });

    it("offers to open the document when the app's open document is not known", () => {
        renderCard({ baseDocumentId: "d1", openDocumentV2Id: "d1", isContextSetupEnabled: false });

        expect(openButton()).toBeTruthy();
    });

    it("offers to open a new document even while another document is open", () => {
        renderCard({ openDocumentV2Id: "d1" });

        expect(openButton()).toBeTruthy();
    });

    it("opens the chat's version of a document that was saved, while that document is open", () => {
        const { linkHandler } = renderCard({ baseDocumentId: "d1", saved: "d1", openDocumentV2Id: "d1" });

        fireEvent.click(openButton());

        expect(linkHandler).toHaveBeenCalledWith(
            expect.objectContaining({
                itemUrl: "/workspace/ws-1/reports/document/d1?conversation=conv-1&item=item-1",
            }),
        );
    });

    it("offers to open a saved document that is not the open one", () => {
        renderCard({ saved: "d1", openDocumentV2Id: "other" });

        expect(openButton()).toBeTruthy();
    });

    it("opens a new version of the unsaved document open in the editor", () => {
        const { linkHandler } = renderCard({ openDocumentV2Id: null });

        fireEvent.click(openButton());

        expect(linkHandler).toHaveBeenCalledWith(
            expect.objectContaining({
                itemUrl: "/workspace/ws-1/reports/new?conversation=conv-1&item=item-1",
            }),
        );
    });

    it("offers to open a new version of the open unsaved document once that version was saved", () => {
        renderCard({ saved: "d9", openDocumentV2Id: null });

        expect(openButton()).toBeTruthy();
    });

    it("offers to open a rework of a saved document while an unsaved document is open", () => {
        renderCard({ baseDocumentId: "d5", openDocumentV2Id: null });

        expect(openButton()).toBeTruthy();
    });

    it("cannot open changes before the conversation is saved", () => {
        const { linkHandler } = renderCard({
            baseDocumentId: "d1",
            openDocumentV2Id: "d1",
            conversationId: "",
        });

        expectDisabled(linkHandler);
    });

    it("asks for a new tab when the modifier key is held", () => {
        const { linkHandler } = renderCard();

        fireEvent.click(openButton(), { metaKey: true });

        expect(linkHandler).toHaveBeenCalledWith(expect.objectContaining({ newTab: true }));
    });

    it("uses native links with the backend conversation ID", () => {
        const location = { href: "" };
        Object.defineProperty(window, "location", { configurable: true, value: location });
        const { linkHandler } = renderCard({ allowNativeLinks: true });

        fireEvent.click(openButton());

        expect(location.href).toBe("/workspace/ws-1/reports/new?conversation=conv-1&item=item-1");
        expect(linkHandler).not.toHaveBeenCalled();
    });

    it.each([
        ["there is no conversation", { conversationId: null }],
        ["the conversation is not saved yet", { conversationId: "" }],
        ["the message has no id yet", { message: { ...MESSAGE, id: "" } }],
    ])("cannot open a draft while %s", (_description, options) => {
        const { linkHandler } = renderCard(options);

        expectDisabled(linkHandler);
    });

    it("opens a draft for a user who may create documents without managing the workspace", () => {
        const { linkHandler } = renderCard({ canManage: false, canCreateDocument: true });

        fireEvent.click(openButton());

        expect(linkHandler).toHaveBeenCalledWith(
            expect.objectContaining({
                itemUrl: "/workspace/ws-1/reports/new?conversation=conv-1&item=item-1",
            }),
        );
    });

    it("cannot open a document without the create-document permission, even with workspace manage", () => {
        const { linkHandler } = renderCard({ canManage: true, canCreateDocument: false });

        expectDisabled(linkHandler);
    });

    describe("without the create-document permission", () => {
        const withoutCreate = { canCreateDocument: false };

        it("opens a draft written from the document open in the editor, with its conversation and message", () => {
            const { linkHandler } = renderCard({
                ...withoutCreate,
                baseDocumentId: "d1",
                openDocumentV2Id: "d1",
            });

            fireEvent.click(openButton());

            expect(linkHandler).toHaveBeenCalledWith(
                expect.objectContaining({
                    type: "report",
                    id: "item-1",
                    action: "open",
                    itemUrl: "/workspace/ws-1/reports/document/d1?conversation=conv-1&item=item-1",
                    conversationId: "local-conversation-1",
                    threadId: "conv-1",
                }),
            );
        });

        it("opens a draft saved into the document open in the editor", () => {
            const { linkHandler } = renderCard({
                ...withoutCreate,
                baseDocumentId: "d0",
                saved: "d1",
                openDocumentV2Id: "d1",
            });

            fireEvent.click(openButton());

            expect(linkHandler).toHaveBeenCalledWith(
                expect.objectContaining({
                    id: "d1",
                    itemUrl: "/workspace/ws-1/reports/document/d1?conversation=conv-1&item=item-1",
                }),
            );
        });

        it.each([
            ["another document is open", { openDocumentV2Id: "other" }],
            ["no document is open", {}],
            [
                "the chat does not receive the open document",
                { openDocumentV2Id: "d1", isContextSetupEnabled: false },
            ],
            ["the document is only pinned as the chat's context", { pinnedDocumentV2Id: "d1" }],
            [
                "the document is only pinned while another one is open",
                { pinnedDocumentV2Id: "d1", openDocumentV2Id: "other" },
            ],
        ])("cannot open a draft of a document when %s", (_description, options) => {
            const { linkHandler } = renderCard({ ...withoutCreate, baseDocumentId: "d1", ...options });

            expectDisabled(linkHandler);
        });

        it.each([
            ["a saved document", "d1"],
            ["a document that was never saved", null],
        ])("cannot open a new draft while %s is open", (_description, openDocumentV2Id) => {
            const { linkHandler } = renderCard({ ...withoutCreate, openDocumentV2Id });

            expectDisabled(linkHandler);
        });
    });

    it.each([false, true])(
        "cannot open a draft of the open document from an agent preview (create-document permission: %s)",
        async (canCreateDocument) => {
            const { linkHandler } = renderCard({
                canCreateDocument,
                baseDocumentId: "d1",
                openDocumentV2Id: "d1",
                isPreview: true,
            });

            expectDisabled(linkHandler);
            fireEvent.mouseEnter(openButton().parentElement!);
            expect(await screen.findByRole("tooltip")).toHaveTextContent(
                "Documents can't be opened from the agent preview.",
            );
        },
    );

    it("shows nothing when the publisher app is off, since there is nowhere to open the document", () => {
        const { view } = renderCard({ isPublisherAppEnabled: false });

        expect(view.container.textContent).toBe("");
    });

    it("shows the document in an agent preview, but cannot open it there", async () => {
        const { linkHandler } = renderCard({ isPreview: true });

        expect(screen.getByText("Northwind H1")).toBeTruthy();
        expectDisabled(linkHandler);

        fireEvent.mouseEnter(openButton().parentElement!);
        expect(await screen.findByRole("tooltip")).toHaveTextContent(
            "Documents can't be opened from the agent preview.",
        );
    });

    describe("in a read conversation", () => {
        it.each([
            ["a new document", {}],
            ["a saved document", { saved: "d1" }],
            ["a change to a saved document", { baseDocumentId: "d1" }],
        ])("shows %s, but cannot open it", (_description, options) => {
            const { linkHandler } = renderCard({ ...options, readOnly: true });

            expect(screen.getByText("Northwind H1")).toBeTruthy();
            expectDisabled(linkHandler);
        });

        it("cannot open the document with native links either", () => {
            const location = { href: "" };
            Object.defineProperty(window, "location", { configurable: true, value: location });
            renderCard({ allowNativeLinks: true, readOnly: true });

            fireEvent.click(openButton());

            expect(location.href).toBe("");
        });

        it("says why the document cannot open, on hover", async () => {
            renderCard({ readOnly: true });

            fireEvent.mouseEnter(openButton().parentElement!);

            expect(await screen.findByRole("tooltip")).toHaveTextContent(
                "Opening isn't supported in the conversation explorer.",
            );
        });

        it("says why the document cannot open, on keyboard focus", async () => {
            renderCard({ readOnly: true });

            act(() => openButton().focus());

            expect(await screen.findByRole("tooltip")).toHaveTextContent(
                "Opening isn't supported in the conversation explorer.",
            );
        });
    });
});
