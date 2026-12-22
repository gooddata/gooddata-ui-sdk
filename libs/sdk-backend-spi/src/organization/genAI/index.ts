// (C) 2026 GoodData Corporation

import {
    type IChatConversationItem,
    type IKnowledgeDocumentsService,
    type IMemoryItemsService,
} from "../../workspace/genAI/index.js";

/**
 * AI observability metric type.
 *
 * @alpha
 */
export type IOrganizationAIObservabilityMetricType = "AI_WORKSPACES" | "AI_USERS" | "AI_QUERIES";

/**
 * AI observability metric for the caller's organization.
 *
 * @alpha
 */
export interface IOrganizationAIObservabilityMetric {
    /**
     * Metric type.
     */
    type: IOrganizationAIObservabilityMetricType;

    /**
     * Metric value for the current calendar month.
     */
    currentValue: number;

    /**
     * Metric value for the previous calendar month.
     */
    previousValue: number;
}

/**
 * AI observability overview for the caller's organization.
 *
 * @alpha
 */
export interface IOrganizationAIObservabilityOverview {
    metrics: IOrganizationAIObservabilityMetric[];
}

/**
 * Service for querying AI observability metrics.
 *
 * @alpha
 */
export interface IOrganizationAIObservabilityService {
    /**
     * Returns AI observability overview for the caller's organization.
     */
    getOverview(): Promise<IOrganizationAIObservabilityOverview>;
}

/**
 * Sort order of the organization's AI conversations. A leading `-` sorts in descending order.
 *
 * @alpha
 */
export type OrganizationConversationsSort =
    | "lastUpdatedAt"
    | "-lastUpdatedAt"
    | "name"
    | "-name"
    | "messages"
    | "-messages"
    | "tokens"
    | "-tokens";

/**
 * Feedback the user gave on a conversation's answers: positive or negative on any answer, or none on every answer.
 *
 * @alpha
 */
export type OrganizationConversationsFeedback = "positive" | "negative" | "none";

/**
 * Filter of the organization's AI conversations, shared by the list and its summary.
 *
 * @remarks
 * The conditions combine: a conversation matches when it meets all of them. Within one list, such as
 * `workspaceIds`, it matches any of the values. An omitted or empty list does not narrow the conversations.
 *
 * @alpha
 */
export interface IOrganizationConversationsFilter {
    /**
     * Start of the period, as an ISO 8601 date-time. The backend uses 30 days before `updatedTo` when omitted.
     */
    updatedFrom?: string;

    /**
     * End of the period, as an ISO 8601 date-time. The backend uses the current time when omitted.
     */
    updatedTo?: string;

    /**
     * Workspaces the conversations belong to.
     */
    workspaceIds?: string[];

    /**
     * Agents that answered at least one question of the conversation.
     */
    agentIds?: string[];

    /**
     * Users who own the conversations.
     */
    userIds?: string[];

    /**
     * Names of skills at least one answer of the conversation used.
     */
    skills?: string[];

    /**
     * Tags organization admins added to the conversations.
     */
    tags?: string[];

    /**
     * Feedback the user gave on the conversation's answers.
     */
    feedback?: OrganizationConversationsFeedback;

    /**
     * Words that must all appear in the conversation's name or in one of its questions or answers.
     */
    search?: string;
}

/**
 * Options for listing the organization's AI conversations.
 *
 * @alpha
 */
export interface IOrganizationConversationsListOptions extends IOrganizationConversationsFilter {
    sort?: OrganizationConversationsSort;

    /**
     * Number of conversations on one page.
     */
    pageSize?: number;

    /**
     * Cursor of the page to load, as returned in {@link IOrganizationConversationsPage.next}.
     */
    cursor?: string;
}

/**
 * An AI conversation of a user in the organization.
 *
 * @alpha
 */
export interface IOrganizationConversation {
    id: string;

    /**
     * Conversation title; undefined when the conversation has none yet.
     */
    name?: string;

    /**
     * User who owns the conversation. The name is undefined when it is not known.
     */
    user: {
        id: string;
        name?: string;
    };

    /**
     * Number of questions the user asked.
     */
    messages: number;

    /**
     * Tokens spent on the conversation's answers; undefined when none of its answers recorded them.
     */
    tokens?: number;

    /**
     * Tags organization admins added.
     */
    tags: string[];

    /**
     * Time of the last message, as an ISO 8601 date-time.
     */
    lastUpdatedAt: string;
}

/**
 * An AI conversation of a user in the organization, as its detail page shows it.
 *
 * @alpha
 */
export interface IOrganizationConversationDetail extends IOrganizationConversation {
    /**
     * Workspace the conversation belongs to. The name is undefined when it is not known.
     */
    workspace: {
        id: string;
        name?: string;
    };

    /**
     * Every agent asked in the conversation, in the order they were first asked. A name is undefined when it is
     * not known.
     */
    agents: Array<{
        id: string;
        name?: string;
    }>;

    /**
     * Dashboard or document open when the conversation started; undefined when it started elsewhere. The title
     * is the one the object had then, and undefined when it is not known.
     */
    startedOn?: {
        type: "dashboard" | "document";
        id: string;
        title?: string;
    };

    /**
     * Time the conversation started, as an ISO 8601 date-time.
     */
    startedAt: string;

    /**
     * Feedback the user gave on the conversation's answers: mixed when some answers got positive and some
     * negative feedback, undefined when no answer got any.
     */
    feedback?: "positive" | "negative" | "mixed";
}

/**
 * One page of the organization's AI conversations.
 *
 * @alpha
 */
export interface IOrganizationConversationsPage {
    items: IOrganizationConversation[];

    /**
     * Cursor of the next page; undefined on the last page.
     */
    next?: string;

    /**
     * Number of conversations that match the options, across all pages. It is counted for the first page
     * only, so it is null on the pages loaded with a cursor.
     */
    total: number | null;

    /**
     * False while the organization's conversation explorer is off; `items` is empty then.
     */
    explorerEnabled: boolean;

    /**
     * How many days the organization keeps conversations.
     */
    retentionDays: number;
}

/**
 * A number in the summary of the organization's AI conversations.
 *
 * @alpha
 */
export interface IOrganizationConversationsMetric {
    /**
     * Value over the filtered period.
     */
    value: number;

    /**
     * Value over the period of the same length right before it; undefined when retention no longer holds it.
     */
    previous?: number;

    /**
     * One value per day of the filtered period, oldest first.
     */
    series: IOrganizationConversationsSeriesPoint[];
}

/**
 * The value of a summary number on one day.
 *
 * @alpha
 */
export interface IOrganizationConversationsSeriesPoint {
    /**
     * The day, as YYYY-MM-DD.
     */
    date: string;

    /**
     * Value on that day.
     */
    value: number;
}

/**
 * Summary of the organization's AI conversations in the filtered period.
 *
 * @alpha
 */
export interface IOrganizationConversationsSummary {
    /**
     * Conversations with a message in the period.
     */
    activeConversations: IOrganizationConversationsMetric;

    /**
     * Users who sent a message in the period.
     */
    activeUsers: IOrganizationConversationsMetric;

    /**
     * Users whose first kept conversation started in the period.
     */
    newUsers: IOrganizationConversationsMetric;
}

/**
 * Service for reading the AI conversations of all users in the organization, for organization admins.
 *
 * @alpha
 */
export interface IOrganizationConversationsService {
    /**
     * Returns one page of conversations. Evaluation runs are left out.
     *
     * @param options - period, sort order and paging
     * @returns promise of the page
     */
    list(options?: IOrganizationConversationsListOptions): Promise<IOrganizationConversationsPage>;

    /**
     * Returns the summary of the conversations that match the filter, compared with the previous period.
     *
     * @param filter - period
     * @returns promise of the summary
     */
    getSummary(filter?: IOrganizationConversationsFilter): Promise<IOrganizationConversationsSummary>;

    /**
     * Returns a conversation of any user in the organization.
     *
     * @param id - conversation ID
     * @param options - signal that cancels the request
     * @returns promise of the conversation
     */
    get(id: string, options?: { signal?: AbortSignal }): Promise<IOrganizationConversationDetail>;

    /**
     * Returns the items of a conversation of any user in the organization, in the order they were created.
     * Items that cannot be read are left out.
     *
     * @param id - conversation ID
     * @param options - signal that cancels the request
     * @returns promise of the items
     */
    getItems(id: string, options?: { signal?: AbortSignal }): Promise<IChatConversationItem[]>;

    /**
     * Adds a tag to a conversation of any user in the organization. Tags are seen only by organization admins.
     *
     * @param id - conversation ID
     * @param tag - tag to add; the backend drops leading and trailing spaces
     * @returns promise of the conversation's tags after the change
     */
    addTag(id: string, tag: string): Promise<string[]>;

    /**
     * Removes a tag from a conversation of any user in the organization.
     *
     * @param id - conversation ID
     * @param tag - tag to remove
     * @returns promise resolved once the tag is removed
     */
    removeTag(id: string, tag: string): Promise<void>;
}

/**
 * Service to query and manage organization-level generative-AI resources.
 *
 * @alpha
 */
export interface IOrganizationGenAIService {
    /**
     * Returns a service for listing and managing organization-level knowledge documents.
     */
    getKnowledgeDocuments(): IKnowledgeDocumentsService;

    /**
     * Returns a service for listing and managing organization-level AI memory items.
     */
    getMemoryItems(): IMemoryItemsService;

    /**
     * Returns a service for querying organization-level AI observability metrics.
     */
    getObservability(): IOrganizationAIObservabilityService;

    /**
     * Returns a service for reading the AI conversations of all users in the organization.
     */
    getConversations(): IOrganizationConversationsService;
}
