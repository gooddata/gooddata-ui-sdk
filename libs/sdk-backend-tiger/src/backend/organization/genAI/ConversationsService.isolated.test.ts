// (C) 2026 GoodData Corporation

import { type AxiosResponse } from "axios";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { type AiConversationItemResponse } from "@gooddata/api-client-tiger";
import {
    type GenAiApiExplorerConversationDetail,
    type GenAiApiExplorerConversationPage,
    type GenAiApiExplorerSummary,
    type GenAiApiExplorerTags,
    GenAiApi_AddOrganizationConversationTag,
    GenAiApi_GetOrganizationConversation,
    GenAiApi_GetOrganizationConversationSummary,
    GenAiApi_ListOrganizationConversationItems,
    GenAiApi_ListOrganizationConversations,
    GenAiApi_RemoveOrganizationConversationTag,
} from "@gooddata/api-client-tiger/endpoints/genAI";

import type { TigerAuthenticatedCallGuard } from "../../../types/index.js";

import { OrganizationConversationsService } from "./ConversationsService.js";

vi.mock("@gooddata/api-client-tiger/endpoints/genAI", () => ({
    GenAiApi_AddOrganizationConversationTag: vi.fn(),
    GenAiApi_GetOrganizationConversation: vi.fn(),
    GenAiApi_GetOrganizationConversationSummary: vi.fn(),
    GenAiApi_ListOrganizationConversationItems: vi.fn(),
    GenAiApi_ListOrganizationConversations: vi.fn(),
    GenAiApi_RemoveOrganizationConversationTag: vi.fn(),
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

    it("asks for the total with the first page", async () => {
        vi.mocked(GenAiApi_ListOrganizationConversations).mockResolvedValue(
            pageResponse({
                items: [],
                nextPageToken: null,
                total: 0,
                explorerEnabled: true,
                retentionDays: 365,
                hiddenWorkspaceIds: [],
            }),
        );

        await new OrganizationConversationsService(authCall).list({
            updatedFrom: "2026-11-01T00:00:00.000Z",
            updatedTo: "2026-12-01T00:00:00.000Z",
            sort: "-lastUpdatedAt",
            pageSize: 25,
        });

        expect(GenAiApi_ListOrganizationConversations).toHaveBeenCalledWith({}, BASE_PATH, {
            updatedFrom: "2026-11-01T00:00:00.000Z",
            updatedTo: "2026-12-01T00:00:00.000Z",
            sort: "-lastUpdatedAt",
            size: 25,
            pageToken: undefined,
            metaInclude: "page",
        });
    });

    it("loads a later page by its token without asking for the total", async () => {
        vi.mocked(GenAiApi_ListOrganizationConversations).mockResolvedValue(
            pageResponse({
                items: [],
                nextPageToken: "page-3",
                total: null,
                explorerEnabled: true,
                retentionDays: 365,
                hiddenWorkspaceIds: [],
            }),
        );

        const page = await new OrganizationConversationsService(authCall).list({
            sort: "-lastUpdatedAt",
            pageSize: 25,
            cursor: "page-2",
        });

        expect(GenAiApi_ListOrganizationConversations).toHaveBeenCalledWith({}, BASE_PATH, {
            updatedFrom: undefined,
            updatedTo: undefined,
            sort: "-lastUpdatedAt",
            size: 25,
            pageToken: "page-2",
        });
        expect(page.next).toBe("page-3");
        expect(page.total).toBeNull();
    });

    it("turns null names, tokens and the missing next page into undefined", async () => {
        vi.mocked(GenAiApi_ListOrganizationConversations).mockResolvedValue(
            pageResponse({
                items: [
                    {
                        id: "conversation-1",
                        name: null,
                        user: { id: "user-1", name: null },
                        messages: 3,
                        tokens: null,
                        tags: ["Wrong metric"],
                        lastUpdatedAt: "2026-12-10T08:00:00Z",
                    },
                ],
                nextPageToken: null,
                total: 15043,
                explorerEnabled: true,
                retentionDays: 90,
                hiddenWorkspaceIds: [],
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
                    tokens: undefined,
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
                periodFrom: "2026-12-01T00:00:00Z",
                periodTo: "2026-12-03T00:00:00Z",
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
            activeConversations: { value: 3, previous: 2, series: [] },
            activeUsers: { value: 2, previous: 1, series: [] },
            newUsers: { value: 1, previous: undefined, series: [] },
        });
    });

    it("keeps one value per day in the summary, oldest day first", async () => {
        const metric = (series: Array<{ date: string; value: number }>) => ({
            value: 5,
            previous: 4,
            series,
        });
        vi.mocked(GenAiApi_GetOrganizationConversationSummary).mockResolvedValue(
            summaryResponse({
                periodFrom: "2026-12-01T00:00:00Z",
                periodTo: "2026-12-03T00:00:00Z",
                activeConversations: metric([
                    { date: "2026-12-02", value: 3 },
                    { date: "2026-12-01", value: 2 },
                ]),
                activeUsers: metric([]),
                newUsers: metric([{ date: "2026-12-01", value: 0 }]),
            }),
        );

        const summary = await new OrganizationConversationsService(authCall).getSummary();

        expect(summary.activeConversations.series).toEqual([
            { date: "2026-12-01", value: 2 },
            { date: "2026-12-02", value: 3 },
        ]);
        expect(summary.newUsers.series).toEqual([{ date: "2026-12-01", value: 0 }]);
    });

    it("sends every filter to the list", async () => {
        vi.mocked(GenAiApi_ListOrganizationConversations).mockResolvedValue(
            pageResponse({
                items: [],
                nextPageToken: null,
                total: 0,
                explorerEnabled: true,
                retentionDays: 365,
                hiddenWorkspaceIds: [],
            }),
        );

        await new OrganizationConversationsService(authCall).list({
            workspaceIds: ["sales", "marketing"],
            agentIds: ["analyst"],
            userIds: ["petr.kaspar"],
            skills: ["dashboard_builder"],
            tags: ["needs review"],
            feedback: "negative",
            search: "revenue",
        });

        expect(GenAiApi_ListOrganizationConversations).toHaveBeenCalledWith({}, BASE_PATH, {
            workspaceId: ["sales", "marketing"],
            agentId: ["analyst"],
            userId: ["petr.kaspar"],
            skill: ["dashboard_builder"],
            tag: ["needs review"],
            feedback: "NEGATIVE",
            search: "revenue",
            metaInclude: "page",
        });
    });

    it("sends the same filters to the summary", async () => {
        const metric = { value: 0, previous: null, series: [] };
        vi.mocked(GenAiApi_GetOrganizationConversationSummary).mockResolvedValue(
            summaryResponse({
                activeConversations: metric,
                activeUsers: metric,
                newUsers: metric,
                periodFrom: "2026-12-01T00:00:00Z",
                periodTo: "2026-12-03T00:00:00Z",
            }),
        );

        await new OrganizationConversationsService(authCall).getSummary({
            workspaceIds: ["sales"],
            agentIds: ["analyst"],
            userIds: ["petr.kaspar"],
            skills: ["dashboard_builder"],
            tags: ["needs review"],
            feedback: "none",
            search: "revenue",
        });

        expect(GenAiApi_GetOrganizationConversationSummary).toHaveBeenCalledWith({}, BASE_PATH, {
            workspaceId: ["sales"],
            agentId: ["analyst"],
            userId: ["petr.kaspar"],
            skill: ["dashboard_builder"],
            tag: ["needs review"],
            feedback: "NONE",
            search: "revenue",
        });
    });

    it("reads a conversation and turns its nulls into undefined", async () => {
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
            agents: [],
            startedOn: undefined,
            startedAt: "2026-11-06T14:15:00Z",
            feedback: undefined,
        });
    });

    it("reads where a conversation started, its agents and its feedback", async () => {
        vi.mocked(GenAiApi_GetOrganizationConversation).mockResolvedValue({
            data: {
                id: "conversation-1",
                name: "Dashboard summary request",
                user: { id: "user-1", name: "Petr Kaspar" },
                workspace: { id: "demo", name: "Demo workspace" },
                messages: 10,
                tokens: null,
                tags: ["Wrong metric"],
                lastUpdatedAt: "2026-11-21T08:00:00Z",
                startedAt: "2026-11-06T14:15:00Z",
                agents: [
                    { id: "skippy", name: "Skippy" },
                    { id: "deleted-agent", name: null },
                ],
                feedback: "MIXED",
                mode: "USER",
                startedOn: { type: "dashboard", id: "sales", title: null },
            },
        } as AxiosResponse<GenAiApiExplorerConversationDetail>);

        const conversation = await new OrganizationConversationsService(authCall).get("conversation-1");

        expect(conversation).toMatchObject({
            agents: [
                { id: "skippy", name: "Skippy" },
                { id: "deleted-agent", name: undefined },
            ],
            startedOn: { type: "dashboard", id: "sales", title: undefined },
            feedback: "mixed",
        });
    });

    it("adds a tag and returns the conversation's tags after the change", async () => {
        vi.mocked(GenAiApi_AddOrganizationConversationTag).mockResolvedValue({
            data: { tags: ["Follow up", "Wrong metric"] },
        } as AxiosResponse<GenAiApiExplorerTags>);

        const tags = await new OrganizationConversationsService(authCall).addTag(
            "conversation-1",
            "Wrong metric",
        );

        expect(GenAiApi_AddOrganizationConversationTag).toHaveBeenCalledWith({}, BASE_PATH, {
            conversationId: "conversation-1",
            aiAddTagRequest: { tag: "Wrong metric" },
        });
        expect(tags).toEqual(["Follow up", "Wrong metric"]);
    });

    it("removes a tag", async () => {
        vi.mocked(GenAiApi_RemoveOrganizationConversationTag).mockResolvedValue({} as AxiosResponse<void>);

        await new OrganizationConversationsService(authCall).removeTag("conversation-1", "Wrong metric");

        expect(GenAiApi_RemoveOrganizationConversationTag).toHaveBeenCalledWith({}, BASE_PATH, {
            conversationId: "conversation-1",
            tag: "Wrong metric",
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
