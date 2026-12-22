// (C) 2026 GoodData Corporation

import {
    type GenAiApiExplorerConversation,
    type GenAiApiExplorerConversationDetail,
    type GenAiApiExplorerMetric,
    type GenAiApiListOrganizationConversationsRequest,
    GenAiApi_AddOrganizationConversationTag,
    GenAiApi_GetOrganizationConversation,
    GenAiApi_GetOrganizationConversationSummary,
    GenAiApi_ListOrganizationConversationItems,
    GenAiApi_ListOrganizationConversations,
    GenAiApi_RemoveOrganizationConversationTag,
} from "@gooddata/api-client-tiger/endpoints/genAI";
import {
    type IChatConversationItem,
    type IOrganizationConversation,
    type IOrganizationConversationDetail,
    type IOrganizationConversationsFilter,
    type IOrganizationConversationsListOptions,
    type IOrganizationConversationsMetric,
    type IOrganizationConversationsPage,
    type IOrganizationConversationsService,
    type IOrganizationConversationsSummary,
    type OrganizationConversationsFeedback,
    isChatConversationError,
} from "@gooddata/sdk-backend-spi";

import { createDateValueNormalizer } from "../../../convertors/fromBackend/dateFormatting/dateValueNormalizer.js";
import { convertChatConversationItemsFromBackend } from "../../../convertors/fromBackend/genAIConvertor.js";
import { type TigerAuthenticatedCallGuard } from "../../../types/index.js";

function convertConversation(conversation: GenAiApiExplorerConversation): IOrganizationConversation {
    return {
        id: conversation.id,
        name: conversation.name ?? undefined,
        user: {
            id: conversation.user.id,
            name: conversation.user.name ?? undefined,
        },
        messages: conversation.messages,
        tokens: conversation.tokens ?? undefined,
        tags: conversation.tags,
        lastUpdatedAt: conversation.lastUpdatedAt,
    };
}

const DETAIL_FEEDBACK: Record<
    NonNullable<GenAiApiExplorerConversationDetail["feedback"]>,
    NonNullable<IOrganizationConversationDetail["feedback"]>
> = {
    POSITIVE: "positive",
    NEGATIVE: "negative",
    MIXED: "mixed",
};

function convertConversationDetail(
    conversation: GenAiApiExplorerConversationDetail,
): IOrganizationConversationDetail {
    return {
        ...convertConversation(conversation),
        workspace: {
            id: conversation.workspace.id,
            name: conversation.workspace.name ?? undefined,
        },
        agents: conversation.agents.map((agent) => ({ id: agent.id, name: agent.name ?? undefined })),
        startedOn: conversation.startedOn
            ? {
                  type: conversation.startedOn.type,
                  id: conversation.startedOn.id,
                  title: conversation.startedOn.title ?? undefined,
              }
            : undefined,
        startedAt: conversation.startedAt,
        feedback: conversation.feedback ? DETAIL_FEEDBACK[conversation.feedback] : undefined,
    };
}

const FEEDBACK: Record<
    OrganizationConversationsFeedback,
    NonNullable<GenAiApiListOrganizationConversationsRequest["feedback"]>
> = {
    positive: "POSITIVE",
    negative: "NEGATIVE",
    none: "NONE",
};

function convertFilter(filter: IOrganizationConversationsFilter) {
    return {
        updatedFrom: filter.updatedFrom,
        updatedTo: filter.updatedTo,
        workspaceId: filter.workspaceIds,
        agentId: filter.agentIds,
        userId: filter.userIds,
        skill: filter.skills,
        tag: filter.tags,
        feedback: filter.feedback === undefined ? undefined : FEEDBACK[filter.feedback],
        search: filter.search,
    };
}

function convertMetric(metric: GenAiApiExplorerMetric): IOrganizationConversationsMetric {
    return {
        value: metric.value,
        previous: metric.previous ?? undefined,
        series: metric.series
            .map(({ date, value }) => ({ date, value }))
            .sort((a, b) => a.date.localeCompare(b.date)),
    };
}

/**
 * Organization-level AI conversations, for organization admins.
 *
 * @internal
 */
export class OrganizationConversationsService implements IOrganizationConversationsService {
    // No caller customizes the backend's date normalizer, so the organization services aren't given it.
    private readonly dateNormalizer = createDateValueNormalizer();

    constructor(private readonly authCall: TigerAuthenticatedCallGuard) {}

    async list(options: IOrganizationConversationsListOptions = {}): Promise<IOrganizationConversationsPage> {
        const response = await this.authCall((client) =>
            GenAiApi_ListOrganizationConversations(client.axios, client.basePath, {
                ...convertFilter(options),
                sort: options.sort,
                size: options.pageSize,
                pageToken: options.cursor,
                // Counting the total costs a query, so only the first page asks for it.
                ...(options.cursor === undefined && { metaInclude: "page" }),
            }),
        );
        const { items, nextPageToken, total, explorerEnabled, retentionDays } = response.data;

        return {
            items: items.map(convertConversation),
            next: nextPageToken ?? undefined,
            total,
            explorerEnabled,
            retentionDays,
        };
    }

    async getSummary(
        filter: IOrganizationConversationsFilter = {},
    ): Promise<IOrganizationConversationsSummary> {
        const response = await this.authCall((client) =>
            GenAiApi_GetOrganizationConversationSummary(client.axios, client.basePath, convertFilter(filter)),
        );
        const { activeConversations, activeUsers, newUsers } = response.data;

        return {
            activeConversations: convertMetric(activeConversations),
            activeUsers: convertMetric(activeUsers),
            newUsers: convertMetric(newUsers),
        };
    }

    async get(id: string, options: { signal?: AbortSignal } = {}): Promise<IOrganizationConversationDetail> {
        const response = await this.authCall((client) =>
            GenAiApi_GetOrganizationConversation(
                client.axios,
                client.basePath,
                { conversationId: id },
                { signal: options.signal },
            ),
        );

        return convertConversationDetail(response.data);
    }

    async getItems(id: string, options: { signal?: AbortSignal } = {}): Promise<IChatConversationItem[]> {
        const response = await this.authCall((client) =>
            GenAiApi_ListOrganizationConversationItems(
                client.axios,
                client.basePath,
                { conversationId: id },
                { signal: options.signal },
            ),
        );

        // Responses carry only the user's feedback, which a reader of someone else's conversation isn't shown.
        const items = convertChatConversationItemsFromBackend(
            response.data.items,
            undefined,
            this.dateNormalizer,
        );
        // The converter turns an item it cannot read into an error entry, and the chat view shows none of the
        // items when one of them is an error entry.
        return items.filter((item) => !isChatConversationError(item));
    }

    async addTag(id: string, tag: string): Promise<string[]> {
        const response = await this.authCall((client) =>
            GenAiApi_AddOrganizationConversationTag(client.axios, client.basePath, {
                conversationId: id,
                aiAddTagRequest: { tag },
            }),
        );

        return response.data.tags;
    }

    async removeTag(id: string, tag: string): Promise<void> {
        await this.authCall((client) =>
            GenAiApi_RemoveOrganizationConversationTag(client.axios, client.basePath, {
                conversationId: id,
                tag,
            }),
        );
    }
}
