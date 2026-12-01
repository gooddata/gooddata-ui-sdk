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
    it("waits until the chat is enabled and keeps the parameter meanwhile", () => {
        setUrl(`/workspace/ws1/dashboards/?${AI_CONVERSATION_URL_PARAM}=conv-1`);
        const openConversation = vi.fn();

        const { rerender } = renderHook(({ isEnabled }) => useOpenChatFromUrl(isEnabled, openConversation), {
            initialProps: { isEnabled: false },
        });
        expect(openConversation).not.toHaveBeenCalled();
        expect(window.location.search).toBe(`?${AI_CONVERSATION_URL_PARAM}=conv-1`);

        rerender({ isEnabled: true });

        expect(openConversation).toHaveBeenCalledExactlyOnceWith("conv-1");
    });
});
