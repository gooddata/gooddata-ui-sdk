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
    it("opens the conversation and removes the parameter", () => {
        setUrl(`/workspace/ws1/dashboards/?${AI_CONVERSATION_URL_PARAM}=conv-1#/dashboard/d1`);
        const openConversation = vi.fn();

        renderHook(() => useOpenChatFromUrl(true, openConversation));

        expect(openConversation).toHaveBeenCalledExactlyOnceWith("conv-1");
        expect(window.location.search).toBe("");
        expect(window.location.hash).toBe("#/dashboard/d1");
    });
});
