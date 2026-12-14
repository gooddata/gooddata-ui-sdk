// (C) 2026 GoodData Corporation

import { type AxiosResponse } from "axios";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
    type GenAiApiExplorerConversationPage,
    type GenAiApiExplorerSummary,
    GenAiApi_GetOrganizationConversationSummary,
    GenAiApi_ListOrganizationConversations,
} from "@gooddata/api-client-tiger/endpoints/genAI";

import type { TigerAuthenticatedCallGuard } from "../../../types/index.js";

import { OrganizationConversationsService } from "./ConversationsService.js";

vi.mock("@gooddata/api-client-tiger/endpoints/genAI", () => ({
    GenAiApi_GetOrganizationConversationSummary: vi.fn(),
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
});
