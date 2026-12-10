// (C) 2026 GoodData Corporation

import { beforeEach, describe, expect, it, vi } from "vitest";

import type { DateNormalizer } from "../../../convertors/fromBackend/dateFormatting/types.js";
import type { TigerAuthenticatedCallGuard } from "../../../types/index.js";

import { ChatConversationsService } from "./ChatConversations.js";

describe("ConversationThread.resavePublisherDocument", () => {
    const dateNormalizer: DateNormalizer = (value) => value ?? "";
    const request = vi.fn();
    const authCallWith = (basePath: string) =>
        vi.fn(async (callback) => callback({ axios: { request }, basePath })) as TigerAuthenticatedCallGuard;
    const threadOf = (conversationId: string, basePath = "") =>
        new ChatConversationsService(
            authCallWith(basePath),
            "workspace",
            dateNormalizer,
        ).getConversationThread(conversationId);

    beforeEach(() => {
        request.mockReset();
        request.mockResolvedValue({ status: 204 });
    });

    it.each([
        ["of no named format", undefined],
        ["named as v2", { format: "aac-v2" as const }],
    ])("records a saved document %s under the draft's name in the conversation", async (_, options) => {
        await threadOf("conversation").resavePublisherDocument("report_2", "saved-2", options);

        expect(request).toHaveBeenCalledTimes(1);
        expect(request.mock.calls[0][0]).toMatchObject({
            method: "PATCH",
            url: "/api/v1/ai/workspaces/workspace/chat/conversations/conversation/documents/report_2",
        });
        expect(JSON.parse(request.mock.calls[0][0].data)).toEqual({ id: "saved-2" });
    });

    it("sends nothing for a saved v1 draft, and still resolves", async () => {
        await expect(
            threadOf("conversation").resavePublisherDocument("report_1", "saved-1", { format: "aac-v1" }),
        ).resolves.toBeUndefined();

        expect(request).not.toHaveBeenCalled();
    });

    it("puts the client's base path in front of the path", async () => {
        await threadOf("conversation", "https://acme.test").resavePublisherDocument("report_1", "saved-1");

        expect(request.mock.calls[0][0].url).toBe(
            "https://acme.test/api/v1/ai/workspaces/workspace/chat/conversations/conversation/documents/report_1",
        );
    });

    it("keeps a name with unsafe characters in its own path segment", async () => {
        await threadOf("conversation").resavePublisherDocument("a/b?c#d", "saved-1");

        expect(request.mock.calls[0][0].url).toBe(
            "/api/v1/ai/workspaces/workspace/chat/conversations/conversation/documents/a%2Fb%3Fc%23d",
        );
    });

    it("passes on the failure of the call", async () => {
        request.mockRejectedValue(new Error("gone"));

        await expect(threadOf("conversation").resavePublisherDocument("report_1", "saved-1")).rejects.toThrow(
            "gone",
        );
    });

    it("refuses to record anything for a thread without a conversation", async () => {
        await expect(threadOf("").resavePublisherDocument("report_1", "saved-1")).rejects.toThrow(
            "Conversation ID is not set",
        );
        expect(request).not.toHaveBeenCalled();
    });
});
