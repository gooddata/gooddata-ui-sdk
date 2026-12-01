// (C) 2026 GoodData Corporation

import { renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { AI_CONVERSATION_URL_PARAM } from "@gooddata/sdk-pluggable-application-model";

import { useOpenChatFromUrl } from "./aiConversationUrlParam.js";

function setUrl(url: string) {
    window.history.replaceState({ idx: 3 }, "", url);
}

afterEach(() => {
    setUrl("/");
});

describe("useOpenChatFromUrl", () => {
    it("acts at most once per page load", () => {
        setUrl(`/workspace/ws1/dashboards/?${AI_CONVERSATION_URL_PARAM}=conv-1`);
        const openConversation = vi.fn();
        renderHook(() => useOpenChatFromUrl(true, openConversation));

        setUrl(`/workspace/ws1/dashboards/?${AI_CONVERSATION_URL_PARAM}=conv-2`);
        renderHook(() => useOpenChatFromUrl(true, openConversation));

        expect(openConversation).toHaveBeenCalledExactlyOnceWith("conv-1");
    });
});
