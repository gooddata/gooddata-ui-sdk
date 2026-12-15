// (C) 2026 GoodData Corporation

import { type AxiosResponse } from "axios";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { type AiConversationItemResponse } from "@gooddata/api-client-tiger";
import {
    type GenAiApiExplorerConversationDetail,
    type GenAiApiExplorerConversationPage,
    type GenAiApiExplorerSummary,
    GenAiApi_GetOrganizationConversation,
    GenAiApi_GetOrganizationConversationSummary,
    GenAiApi_ListOrganizationConversationItems,
    GenAiApi_ListOrganizationConversations,
} from "@gooddata/api-client-tiger/endpoints/genAI";

import type { TigerAuthenticatedCallGuard } from "../../../types/index.js";

import { OrganizationConversationsService } from "./ConversationsService.js";

vi.mock("@gooddata/api-client-tiger/endpoints/genAI", () => ({
    GenAiApi_GetOrganizationConversation: vi.fn(),
    GenAiApi_GetOrganizationConversationSummary: vi.fn(),
    GenAiApi_ListOrganizationConversationItems: vi.fn(),
    GenAiApi_ListOrganizationConversations: vi.fn(),
}));

const BASE_PATH = "https://example.gooddata.com";

const authCall = vi.fn((callback) =>
    callback({ axios: {}, basePath: BASE_PATH }),
) as unknown as TigerAuthenticatedCallGuard;

function pageResponse(page: GenAiApiExplorerConversationPage) {
    return { data: page } as AxiosResponse<GenAiApiExplorerConversationPage>;
}

function summaryResponse(summary: GenAiApiExplorerSummary) {
    return { data: summary } as AxiosResponse<GenAiApiExplorerSummary>;
}

describe("OrganizationConversationsService", () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it("passes the period, sort and paging to the list endpoint", async () => {
        vi.mocked(GenAiApi_ListOrganizationConversations).mockResolvedValue(
            pageResponse({ items: [], next: null, total: 0, explorerEnabled: true, retentionDays: 365 }),
        );

        await new OrganizationConversationsService(authCall).list({
            updatedFrom: "2026-11-01T00:00:00.000Z",
            updatedTo: "2026-12-01T00:00:00.000Z",
            sort: "-lastUpdatedAt",
            pageSize: 25,
            cursor: "abc",
        });

        expect(GenAiApi_ListOrganizationConversations).toHaveBeenCalledWith({}, BASE_PATH, {
            updatedFrom: "2026-11-01T00:00:00.000Z",
            updatedTo: "2026-12-01T00:00:00.000Z",
            sort: "-lastUpdatedAt",
            pageSize: 25,
            cursor: "abc",
        });
    });

    it("turns null names and the missing next page into undefined", async () => {
        vi.mocked(GenAiApi_ListOrganizationConversations).mockResolvedValue(
            pageResponse({
                items: [
                    {
                        id: "conversation-1",
                        name: null,
                        user: { id: "user-1", name: null },
                        messages: 3,
                        tokens: 1200,
                        tags: ["Wrong metric"],
                        lastUpdatedAt: "2026-12-10T08:00:00Z",
                    },
                ],
                next: null,
                total: 15043,
                explorerEnabled: true,
                retentionDays: 90,
            }),
        );

        const page = await new OrganizationConversationsService(authCall).list();

        expect(page).toEqual({
            items: [
                {
                    id: "conversation-1",
                    name: undefined,
                    user: { id: "user-1", name: undefined },
                    messages: 3,
                    tokens: 1200,
                    tags: ["Wrong metric"],
                    lastUpdatedAt: "2026-12-10T08:00:00Z",
                },
            ],
            next: undefined,
            total: 15043,
            explorerEnabled: true,
            retentionDays: 90,
        });
    });

    it("passes the period to the summary endpoint and keeps the value and the previous period", async () => {
        const metric = (value: number, previous: number | null) => ({ value, previous, series: [] });
        vi.mocked(GenAiApi_GetOrganizationConversationSummary).mockResolvedValue(
            summaryResponse({
                activeConversations: metric(3, 2),
                activeUsers: metric(2, 1),
                newUsers: metric(1, null),
            }),
        );

        const summary = await new OrganizationConversationsService(authCall).getSummary({
            updatedFrom: "2026-11-01T00:00:00.000Z",
            updatedTo: "2026-12-01T00:00:00.000Z",
        });

        expect(GenAiApi_GetOrganizationConversationSummary).toHaveBeenCalledWith({}, BASE_PATH, {
            updatedFrom: "2026-11-01T00:00:00.000Z",
            updatedTo: "2026-12-01T00:00:00.000Z",
        });
        expect(summary).toEqual({
            activeConversations: { value: 3, previous: 2 },
            activeUsers: { value: 2, previous: 1 },
            newUsers: { value: 1, previous: undefined },
        });
    });

    it("reads a conversation with its workspace and turns null names into undefined", async () => {
        const detail: GenAiApiExplorerConversationDetail = {
            id: "conversation-1",
            name: null,
            user: { id: "user-1", name: "Petr Kaspar" },
            workspace: { id: "demo", name: null },
            messages: 10,
            tokens: 101902,
            tags: [],
            lastUpdatedAt: "2026-11-21T08:00:00Z",
            startedAt: "2026-11-06T14:15:00Z",
            agents: [],
            feedback: null,
            mode: "USER",
            startedOn: null,
        };
        vi.mocked(GenAiApi_GetOrganizationConversation).mockResolvedValue({
            data: detail,
        } as AxiosResponse<GenAiApiExplorerConversationDetail>);

        const { signal } = new AbortController();

        const conversation = await new OrganizationConversationsService(authCall).get("conversation-1", {
            signal,
        });

        expect(GenAiApi_GetOrganizationConversation).toHaveBeenCalledWith(
            {},
            BASE_PATH,
            { conversationId: "conversation-1" },
            { signal },
        );
        expect(conversation).toEqual({
            id: "conversation-1",
            name: undefined,
            user: { id: "user-1", name: "Petr Kaspar" },
            workspace: { id: "demo", name: undefined },
            messages: 10,
            tokens: 101902,
            tags: [],
            lastUpdatedAt: "2026-11-21T08:00:00Z",
        });
    });

    it("reads a conversation's items as chat items and passes the abort signal", async () => {
        vi.mocked(GenAiApi_ListOrganizationConversationItems).mockResolvedValue({
            data: {
                items: [
                    {
                        itemId: "question",
                        itemIndex: 0,
                        conversationId: "conversation-1",
                        responseId: "response-1",
                        role: "user",
                        createdAt: "2026-11-06T14:15:00Z",
                        content: { type: "text", text: "Summarize this dashboard" },
                    },
                ],
            },
        } as AxiosResponse<{ items: AiConversationItemResponse[] }>);
        const { signal } = new AbortController();

        const items = await new OrganizationConversationsService(authCall).getItems("conversation-1", {
            signal,
        });

        expect(GenAiApi_ListOrganizationConversationItems).toHaveBeenCalledWith(
            {},
            BASE_PATH,
            { conversationId: "conversation-1" },
            { signal },
        );
        expect(items).toEqual([
            expect.objectContaining({
                type: "item",
                id: "question",
                role: "user",
                responseId: "response-1",
                content: { type: "text", text: "Summarize this dashboard" },
            }),
        ]);
    });

    it("leaves out an item it cannot read and keeps the rest", async () => {
        const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
        const item = (itemId: string, content: unknown) =>
            ({
                itemId,
                itemIndex: 0,
                conversationId: "conversation-1",
                responseId: "response-1",
                role: "assistant",
                createdAt: "2026-11-06T14:15:00Z",
                content,
            }) as AiConversationItemResponse;
        vi.mocked(GenAiApi_ListOrganizationConversationItems).mockResolvedValue({
            data: {
                items: [
                    item("unreadable", { type: "multipart" }),
                    item("answer", { type: "text", text: "Revenue grew." }),
                ],
            },
        } as AxiosResponse<{ items: AiConversationItemResponse[] }>);

        const items = await new OrganizationConversationsService(authCall).getItems("conversation-1");

        expect(items.map((conversationItem) => conversationItem.id)).toEqual(["answer"]);
        expect(consoleError).toHaveBeenCalledWith(
            "Failed to convert conversation item",
            "unreadable",
            expect.any(Error),
        );
        consoleError.mockRestore();
    });
});
