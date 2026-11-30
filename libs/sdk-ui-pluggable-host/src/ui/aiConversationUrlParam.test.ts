// (C) 2026 GoodData Corporation

import { renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { AI_CONVERSATION_URL_PARAM } from "@gooddata/sdk-pluggable-application-model";

import {
    canOpenChatFromUrl,
    readAiConversationParam,
    removeAiConversationParam,
    useOpenChatFromUrl,
} from "./aiConversationUrlParam.js";

function setUrl(url: string) {
    window.history.replaceState({ idx: 3 }, "", url);
}

afterEach(() => {
    setUrl("/");
});

describe("canOpenChatFromUrl", () => {
    const page = { embeddingMode: "none", isExportMode: false } as const;

    it("allows a workspace page that shows the chat", () => {
        expect(canOpenChatFromUrl(true, page, false)).toBe(true);
    });

    it.each([
        ["the chat is not shown", false, page, false],
        ["the page is an export", true, { ...page, isExportMode: true }, false],
        ["the page is embedded in an iframe", true, { ...page, embeddingMode: "iframe" as const }, false],
        ["the application reports embedded presentation", true, page, true],
    ])("refuses when %s", (_, showChat, ctx, isAppEmbedded) => {
        expect(canOpenChatFromUrl(showChat, ctx, isAppEmbedded)).toBe(false);
    });
});

describe("readAiConversationParam", () => {
    it("reads the conversation id from the search part", () => {
        expect(readAiConversationParam(`?a=1&${AI_CONVERSATION_URL_PARAM}=conv-1`)).toBe("conv-1");
    });

    it.each(["", "?a=1", `?${AI_CONVERSATION_URL_PARAM}=`])("returns undefined for %j", (search) => {
        expect(readAiConversationParam(search)).toBeUndefined();
    });
});

describe("removeAiConversationParam", () => {
    it("removes only the parameter and keeps the other search params, the hash and the history state", () => {
        setUrl(`/workspace/ws1/analyze/?a=1&${AI_CONVERSATION_URL_PARAM}=conv-1#/insight-1/edit`);

        removeAiConversationParam();

        expect(window.location.pathname).toBe("/workspace/ws1/analyze/");
        expect(window.location.search).toBe("?a=1");
        expect(window.location.hash).toBe("#/insight-1/edit");
        expect(window.history.state).toEqual({ idx: 3 });
    });
});

describe("useOpenChatFromUrl", () => {
    // The hook acts once per page load (module scope), so each test that lets it act has a file of its own:
    // aiConversationUrlParam.{opens,waitsUntilEnabled,oncePerPageLoad}.isolated.test.ts.
    it("does nothing without the parameter", () => {
        setUrl("/workspace/ws1/dashboards/?a=1");
        const openConversation = vi.fn();

        renderHook(() => useOpenChatFromUrl(true, openConversation));

        expect(openConversation).not.toHaveBeenCalled();
        expect(window.location.search).toBe("?a=1");
    });
});
