// (C) 2026 GoodData Corporation

import {
    type GenAiApiExplorerConversation,
    type GenAiApiExplorerMetric,
    GenAiApi_GetOrganizationConversationSummary,
    GenAiApi_ListOrganizationConversations,
} from "@gooddata/api-client-tiger/endpoints/genAI";
import type {
    IOrganizationConversation,
    IOrganizationConversationsFilter,
    IOrganizationConversationsListOptions,
    IOrganizationConversationsMetric,
    IOrganizationConversationsPage,
    IOrganizationConversationsService,
    IOrganizationConversationsSummary,
} from "@gooddata/sdk-backend-spi";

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
        tokens: conversation.tokens,
        tags: conversation.tags,
        lastUpdatedAt: conversation.lastUpdatedAt,
    };
}

function convertMetric(metric: GenAiApiExplorerMetric): IOrganizationConversationsMetric {
    return {
        value: metric.value,
        previous: metric.previous ?? undefined,
    };
}

/**
 * Organization-level AI conversations, for organization admins.
 *
 * @internal
 */
export class OrganizationConversationsService implements IOrganizationConversationsService {
    constructor(private readonly authCall: TigerAuthenticatedCallGuard) {}

    async list(options: IOrganizationConversationsListOptions = {}): Promise<IOrganizationConversationsPage> {
        const response = await this.authCall((client) =>
            GenAiApi_ListOrganizationConversations(client.axios, client.basePath, {
                updatedFrom: options.updatedFrom,
                updatedTo: options.updatedTo,
                sort: options.sort,
                pageSize: options.pageSize,
                cursor: options.cursor,
            }),
        );
        const { items, next, total, explorerEnabled, retentionDays } = response.data;

        return {
            items: items.map(convertConversation),
            next: next ?? undefined,
            total,
            explorerEnabled,
            retentionDays,
        };
    }

    async getSummary(
        filter: IOrganizationConversationsFilter = {},
    ): Promise<IOrganizationConversationsSummary> {
        const response = await this.authCall((client) =>
            GenAiApi_GetOrganizationConversationSummary(client.axios, client.basePath, {
                updatedFrom: filter.updatedFrom,
                updatedTo: filter.updatedTo,
            }),
        );
        const { activeConversations, activeUsers, newUsers } = response.data;

        return {
            activeConversations: convertMetric(activeConversations),
            activeUsers: convertMetric(activeUsers),
            newUsers: convertMetric(newUsers),
        };
    }
}
