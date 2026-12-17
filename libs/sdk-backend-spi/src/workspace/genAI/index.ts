// (C) 2023-2026 GoodData Corporation

import type {
    AgentCustomSkill,
    DateAttributeGranularity,
    FilterContextItem,
    GenAIChatEffort,
    GenAIChatInteractionUserFeedback,
    GenAIObjectType,
    IAllowedRelationshipType,
    IAttribute,
    IAutomationAlert,
    IAutomationRecipient,
    IAutomationSchedule,
    IDashboard,
    IFilter,
    IGenAIUserContext,
    IGenAiClarifyingAnswer,
    IGenAiClarifyingQuestion,
    IInsight,
    IMeasure,
    IMemoryItemDefinition,
    IMemoryItemMetadataObject,
    IPublisherDocumentDefinitionV2,
    ISemanticQualityIssuesCalculation,
    ISemanticQualityReport,
    ISemanticSearchRelationship,
    ISemanticSearchResult,
    ISemanticSearchResultItem,
    IUser,
    Identifier,
    MemoryItemStrategy,
    ObjRef,
    ObjectOrigin,
    ObjectType,
} from "@gooddata/sdk-model";

import type { IFilterBaseOptions } from "../../common/filtering.js";
import type { IPagedResource } from "../../common/paging.js";

import type { IMetadataTranslationService } from "./metadataTranslation.js";

/**
 * LLM provider active for a workspace.
 * @internal
 */
export interface IGenAIActiveLlmProvider {
    /**
     * Provider id.
     */
    id: string;
    /**
     * Provider title.
     */
    title: string;
    /**
     * Provider type, e.g. `GOODDATA_AI` for the GoodData.AI native provider.
     * Undefined when the backend does not report it.
     */
    type?: string;
}

/**
 * GenAI-powered features.
 * @beta
 */
export interface IGenAIService {
    /**
     * Get a knowledge documents service for listing and managing knowledge documents.
     * @internal
     */
    getKnowledgeDocuments(): IKnowledgeDocumentsService;
    /**
     * Get a semantic search query builder.
     */
    getSemanticSearchQuery(): ISemanticSearchQuery;

    /**
     * Get a chatbot conversations builder.
     *
     * @param options - Optional scoping for the returned service.
     *   When `isPreview` is `true`, list and create operations target the
     *   caller's preview agent for the current workspace (backend agent id:
     *   `{userId}-{workspaceId}-preview`). The preview agent must already
     *   exist and be enabled — otherwise `create()` will fail.
     * @internal
     */
    getChatConversations(options?: { isPreview?: boolean }): IChatConversations;

    /**
     * Get a memory service for listing and managing memory items.
     * @internal
     */
    getMemoryItems(): IMemoryItemsService;

    /**
     * Get Analytics Catalog related APIs.
     * @internal
     */
    getAnalyticsCatalog(): IAnalyticsCatalogService;

    /**
     * Get semantic quality related APIs.
     * @internal
     */
    getSemanticQuality(): ISemanticQualityService;

    /**
     * Get the AI translation of the workspace metadata.
     * @internal
     */
    getMetadataTranslation(): IMetadataTranslationService;

    /**
     * Get check if LLM is configured.
     */
    getLlmConfigured(): Promise<boolean>;

    /**
     * Get the LLM provider active for the workspace, or undefined when none is configured.
     * @internal
     */
    getActiveLlmProvider(): Promise<IGenAIActiveLlmProvider | undefined>;

    /**
     * Generate an AI summary of a dashboard for the given visualizations and filter context.
     * @beta
     */
    summarizeDashboard(
        request: IDashboardSummaryRequest,
        options?: { signal?: AbortSignal },
    ): Promise<IDashboardSummary>;

    /**
     * Generate an AI summary of an explicit set of visualizations that need not belong to any one
     * dashboard. The result has the shape of a dashboard summary, without a tab.
     * @beta
     */
    summarizeVisualizations(
        request: IVisualizationsSummaryRequest,
        options?: { signal?: AbortSignal },
    ): Promise<IDashboardSummary>;

    /**
     * Generate an AI takeaway of a set of visualizations: what their data means, written by an AI Hub
     * agent to fit a text box of a given size.
     * @beta
     */
    generateTakeaway(request: ITakeawayRequest, options?: { signal?: AbortSignal }): Promise<ITakeawayResult>;
}

/**
 * Request payload for an AI takeaway of a set of visualizations.
 * @beta
 */
export interface ITakeawayRequest {
    /**
     * The visualizations the takeaway is based on, at least one, each under filters of its own. Every
     * one must load, or the request fails.
     */
    visualizations: IVisualizationSummaryPlacement[];
    /**
     * Filters merged over each visualization's own, below the filters of its placement. An empty list
     * adds none.
     */
    filters: IFilter[];
    /**
     * What the takeaway should say. Omit to leave it to the agent.
     */
    instructions?: ITakeawayInstructions;
    /**
     * Most characters the takeaway may take, spaces included: 50 to 10000. The text is cut at the last
     * sentence that fits. Omit for no limit.
     */
    maxCharacters?: number;
    /**
     * The AI Hub agent that writes the takeaway. Omit for the user's default agent.
     */
    agentId?: string;
}

/**
 * Instructions an AI takeaway is written with, each at most 2000 characters.
 * @beta
 */
export interface ITakeawayInstructions {
    /**
     * What the whole document is for.
     */
    document?: string;
    /**
     * What this takeaway must say. Wins over `document` and `formatHint` where they disagree.
     */
    slot?: string;
    /**
     * The preferred shape of the text. Yields to `document` and `slot`.
     */
    formatHint?: string;
}

/**
 * Part of an agent's context that may fail to load while it writes a takeaway or a summary.
 * @beta
 */
export type GenAIAgentContextPart = "memory" | "knowledge";

/**
 * Alias of {@link GenAIAgentContextPart}.
 * @beta
 */
export type TakeawayContextPart = GenAIAgentContextPart;

/**
 * Response payload for an AI takeaway.
 * @beta
 */
export interface ITakeawayResult {
    /**
     * The takeaway text, or null when `noData` is true.
     */
    takeaway: string | null;
    /**
     * True when no visualization has data for the filters. No text is written then.
     */
    noData: boolean;
    /**
     * When the takeaway was generated, as an ISO 8601 timestamp.
     */
    generatedAt: string;
    /**
     * The AI Hub agent the takeaway was written as.
     */
    agentId: string;
    /**
     * Context that did not fully load. The takeaway is written from what did load.
     */
    contextOmitted: GenAIAgentContextPart[];
}

/**
 * Request payload for AI summarization of an explicit set of visualizations.
 * @beta
 */
export interface IVisualizationsSummaryRequest {
    /**
     * The visualizations to summarize, at least one: an identifier, or a placement carrying filters
     * of its own. Each item is summarized separately, so one visualization may appear more than once.
     */
    visualizations: Array<string | IVisualizationSummaryPlacement>;
    /**
     * Filters merged over each visualization's own. With no dashboard there is no saved filter
     * context to fall back on, so an empty list means no filters are added.
     */
    filters: IFilter[];
    /**
     * Hint describing the desired output format of the generated summary.
     * Use it as an additional prompt.
     */
    formatHint?: string;
}

/**
 * A visualization summarized under filters of its own.
 * @beta
 */
export interface IVisualizationSummaryPlacement {
    /**
     * Identifier of the visualization.
     */
    visualizationId: string;
    /**
     * Filters for this placement only, merged over the visualization's own and the request's.
     */
    filters: IFilter[];
}

/**
 * Request payload for AI dashboard summarization.
 * @beta
 */
export interface IDashboardSummaryRequest {
    dashboardId: string;
    /**
     * Visualizations to include in the summary. `null` means include all visualizations on the dashboard.
     * Omit to let the backend decide.
     */
    visualizations?: string[] | null;
    /**
     * Visualizations to leave out of the summary, applied after `visualizations` and `tabId` select what
     * to summarize. Each one the summary would otherwise cover comes back among the excluded
     * visualizations with the code `EXCLUDED_BY_CALLER`.
     */
    excludeVisualizations?: string[];
    /**
     * Dashboard filters to summarize under, replacing the dashboard's saved filters.
     *
     * - Omit or `null`: apply the saved filters.
     * - `[]`: apply no filters.
     *
     * Each visualization applies these filters the way its widget applies dashboard filters,
     * so a filter the widget ignores is skipped. Copy `localIdentifier` from the dashboard's filter.
     * A date filter without `dataSet` is the common date filter; send at most one.
     */
    filterContext?: FilterContextItem[] | null;
    /**
     * Identifier of the dashboard tab to summarize. Omit to summarize the whole dashboard.
     */
    tabId?: string | null;
    /**
     * Hint describing the desired output format of the generated summary.
     * Use it as an additional prompt.
     */
    formatHint?: string | null;
    /**
     * Identifier of the agent that writes the summary. Omit to summarize without an agent.
     */
    agentId?: string;
}

/**
 * A visualization included in the AI dashboard summary.
 * @beta
 */
export interface IDashboardSummaryIncludedVisualization {
    visualizationId: string;
    title?: string | null;
}

/**
 * Why a visualization was left out of an AI summary. More values can be added, so treat an unknown one
 * as `EXECUTION_FAILED`.
 *
 * - `NOT_FOUND`: the visualization does not exist or is not available to AI.
 * - `REJECTED`: its execution was refused, for example for an invalid filter.
 * - `TIMED_OUT`: its execution did not finish in time.
 * - `EXECUTION_FAILED`: its execution failed.
 * - `EXCLUDED_BY_CALLER`: the request listed it in `excludeVisualizations`.
 *
 * @beta
 */
export type DashboardSummaryExclusionCode =
    | "NOT_FOUND"
    | "REJECTED"
    | "TIMED_OUT"
    | "EXECUTION_FAILED"
    | "EXCLUDED_BY_CALLER"
    | (string & {});

/**
 * A visualization excluded from the AI dashboard summary, along with the reason.
 * @beta
 */
export interface IDashboardSummaryExcludedVisualization {
    visualizationId: string;
    code: DashboardSummaryExclusionCode;
    /**
     * Why the visualization was left out, in English. Read `code` to branch on it.
     */
    reason: string;
    title?: string | null;
}

/**
 * Response payload for AI dashboard summarization.
 * @beta
 */
export interface IDashboardSummary {
    summary: string;
    filterContext: FilterContextItem[];
    visualizationsIncluded: IDashboardSummaryIncludedVisualization[];
    visualizationsExcluded: IDashboardSummaryExcludedVisualization[];
    generatedAt: string;
    /**
     * Identifier of the dashboard tab the summary was generated for, when a tab was requested.
     */
    tabId?: string;
    /**
     * True when no included visualization has data for the filters. No summary is written then, so branch
     * on this flag, not on the `summary` text.
     */
    noData: boolean;
    /**
     * Identifier of the agent that wrote the summary. Absent when no agent was used.
     */
    agentId?: string;
    /**
     * Agent context that did not fully load. The summary is written from what did load.
     * Empty without an agent.
     */
    contextOmitted: GenAIAgentContextPart[];
}

/**
 * Semantic search query.
 * @public
 */
export interface ISemanticSearchQuery {
    /**
     * Define a search term for the search.
     */
    withQuestion(question: string): ISemanticSearchQuery;

    /**
     * Define a limit for the number of results returned by the search.
     */
    withLimit(limit: number): ISemanticSearchQuery;

    /**
     * Define a list of object types to search for.
     */
    withObjectTypes(types: GenAIObjectType[]): ISemanticSearchQuery;

    /**
     * Define whether the search should be deep or not.
     */
    withDeepSearch(deepSearch: boolean): ISemanticSearchQuery;

    /**
     * Filter relationships and results based on allowed relationship type combinations.
     * When specified, only relationships matching the allowed types are returned.
     */
    withAllowedRelationshipTypes(types: IAllowedRelationshipType[]): ISemanticSearchQuery;

    /**
     * The list of tags the returned objects must have.
     */
    withIncludeTags(tags: string[]): ISemanticSearchQuery;

    /**
     * The list of tags the returned objects must not have.
     */
    withExcludeTags(tags: string[]): ISemanticSearchQuery;

    /**
     * Execute the search.
     */
    query(options?: { signal?: AbortSignal }): Promise<ISemanticSearchResult>;
}

/**
 * Semantic search result payload.
 * @public
 * @deprecated Use `ISemanticSearchResult` from \@gooddata/sdk-model instead.
 */
// oxlint-disable-next-line no-barrel-files/no-barrel-files
export type { ISemanticSearchResult };

/**
 * Memory service.
 * @internal
 */
export interface IMemoryItemsService {
    /**
     * Get a memory items query builder.
     */
    getMemoryItemsQuery(): IMemoryItemsQuery;

    /**
     * Create a new memory item.
     */
    create(item: IMemoryItemDefinition): Promise<IMemoryItemMetadataObject>;

    /**
     * Update an existing memory item.
     */
    update(id: string, item: IMemoryItemDefinition): Promise<IMemoryItemMetadataObject>;

    /**
     * Patch an existing memory item.
     */
    patch(id: string, item: Partial<IMemoryItemDefinition>): Promise<IMemoryItemMetadataObject>;

    /**
     * Delete a memory item.
     */
    delete(id: string): Promise<void>;

    /**
     * Get memory created by users.
     */
    getCreatedByUsers(): Promise<IMemoryCreatedByUsers>;
}

/**
 * GenAI Analytics Catalog service.
 * @internal
 */
export interface IAnalyticsCatalogService {
    /**
     * Generates AI description for an Analytics Catalog object.
     */
    generateDescription(
        request: IAnalyticsCatalogGenerateDescriptionRequest,
    ): Promise<IAnalyticsCatalogGenerateDescriptionResponse>;

    /**
     * Generates AI title for an Analytics Catalog object.
     */
    generateTitle(
        request: IAnalyticsCatalogGenerateTitleRequest,
    ): Promise<IAnalyticsCatalogGenerateTitleResponse>;

    /**
     * Returns list of available tags in the workspace Analytics Catalog.
     */
    getTags(): Promise<IAnalyticsCatalogTags>;

    /**
     * Returns information about users who created objects in the workspace Analytics Catalog.
     */
    getCreatedBy(): Promise<IAnalyticsCatalogCreatedBy>;
}

/**
 * Supported object types for AI-generated Analytics Catalog description.
 * @internal
 */
export type AnalyticsCatalogGenerateDescriptionObjectType = Extract<
    ObjectType,
    "insight" | "analyticalDashboard" | "measure" | "fact" | "attribute" | "document"
>;

/**
 * Supported object types for AI-generated Analytics Catalog title.
 * @internal
 */
export type AnalyticsCatalogGenerateTitleObjectType = AnalyticsCatalogGenerateDescriptionObjectType;

/**
 * Request payload for AI-generated Analytics Catalog description.
 * @internal
 */
export interface IAnalyticsCatalogGenerateDescriptionRequest {
    objectType: AnalyticsCatalogGenerateDescriptionObjectType;
    objectId: string;
}

/**
 * Response payload for AI-generated Analytics Catalog description.
 * @internal
 */
export interface IAnalyticsCatalogGenerateDescriptionResponse {
    description?: string;
    note?: string;
}

/**
 * Request payload for AI-generated Analytics Catalog title.
 * @internal
 */
export interface IAnalyticsCatalogGenerateTitleRequest {
    objectType: AnalyticsCatalogGenerateTitleObjectType;
    objectId: string;
}

/**
 * Response payload for AI-generated Analytics Catalog title.
 * @internal
 */
export interface IAnalyticsCatalogGenerateTitleResponse {
    title?: string;
    note?: string;
}

/**
 * Analytics Catalog tags response.
 * @internal
 */
export interface IAnalyticsCatalogTags {
    tags: string[];
}

/**
 * Analytics Catalog creators response.
 * @internal
 */
export interface IAnalyticsCatalogCreatedBy {
    reasoning: string;
    users: IUser[];
}

/**
 * Semantic quality service.
 * @internal
 */
export interface ISemanticQualityService {
    /**
     * Returns a report of quality issues detected in the workspace metadata.
     */
    getQualityReport(options?: { signal?: AbortSignal }): Promise<ISemanticQualityReport>;

    /**
     * Triggers asynchronous calculation of metadata quality issues.
     */
    triggerQualityIssuesCalculation(): Promise<ISemanticQualityIssuesCalculation>;
}

/**
 * Memory items filter options.
 * @public
 */
export interface IMemoryItemsFilterOptions extends IFilterBaseOptions {
    strategy?: MemoryItemStrategy[];
    excludeStrategy?: MemoryItemStrategy[];
    isDisabled?: boolean;
}

/**
 * Memory created by users response.
 * @internal
 */
export interface IMemoryCreatedByUsers {
    reasoning: string;
    users: IUser[];
}

/**
 * Service to query memory items.
 *
 * @public
 */
export interface IMemoryItemsQuery {
    /**
     * Sets number of memory items to return per page.
     * Default size: 50
     *
     * @param size - desired max number of memory items per page must be a positive number
     * @returns memory items query
     */
    withSize(size: number): IMemoryItemsQuery;

    /**
     * Sets starting page for the query. Backend WILL return no data if the page is greater than
     * total number of pages.
     * Default page: 0
     *
     * @param page - zero indexed, must be non-negative
     * @returns memory items query
     */
    withPage(page: number): IMemoryItemsQuery;

    /**
     * Sets filter for the query.
     *
     * @param filter - filter to apply
     * @returns memory items query
     */
    withFilter(filter: IMemoryItemsFilterOptions): IMemoryItemsQuery;

    /**
     * Sets sorting for the query.
     *
     * @param sort - Sorting criteria in the format: property,(asc|desc). Default sort order is ascending. Multiple sort criteria are supported.
     * @returns memory items query
     */
    withSorting(sort: string[]): IMemoryItemsQuery;

    /**
     * Sets include for the query.
     *
     * @param include - include to apply
     * @returns memory items query
     */
    withInclude(include: string[]): IMemoryItemsQuery;

    /**
     * Sets origin for the query.
     *
     * @param origin - origin to apply. This is an open string union to allow platform-specific origin values in addition to the built-in literals.
     * @returns memory items query
     */
    withOrigin(origin: ObjectOrigin | (string & {})): IMemoryItemsQuery;

    /**
     * Starts the query.
     *
     * @returns promise of first page of the results
     */
    query(): Promise<IMemoryItemsQueryResult>;
}

/**
 * Memory items query result.
 * @internal
 */
export type IMemoryItemsQueryResult = IPagedResource<IMemoryItemMetadataObject>;

// ---------------------------------------------------------------------------
// Knowledge Documents
// ---------------------------------------------------------------------------

/**
 * Metadata for a single knowledge document stored in the knowledge base.
 * @internal
 */
export interface IKnowledgeDocumentMetadata {
    id: string;
    filename: string;
    workspaceId?: string | null;
    title?: string | null;
    numChunks?: number;
    createdAt?: string;
    updatedAt?: string;
    createdBy?: string;
    updatedBy?: string;
    scopes: string[];
    isDisabled?: boolean | null;
}

/**
 * Request payload for creating a knowledge document.
 *
 * Note: Uses the browser `File` API. This interface is only intended
 * for browser-based consumers.
 *
 * @internal
 */
export interface ICreateKnowledgeDocumentRequest {
    file: File;
}

/**
 * Request payload for upserting a knowledge document.
 * Creates the document if it does not exist, updates it otherwise.
 *
 * Note: Uses the browser `File` API. This interface is only intended
 * for browser-based consumers.
 *
 * @internal
 */
export interface IUpsertKnowledgeDocumentRequest {
    file: File;
}

/**
 * Response returned when a knowledge document is deleted.
 * @internal
 */
export interface IDeleteKnowledgeDocumentResponse {
    success: boolean;
    message: string;
}

/**
 * Request payload for patching a knowledge document.
 * Only provided fields will be updated.
 * @internal
 */
export interface IPatchKnowledgeDocumentRequest {
    isDisabled?: boolean;
    title?: string;
    scopes?: string[];
}

/**
 * A single result chunk returned from a knowledge base semantic search.
 * @internal
 */
export interface IKnowledgeSearchResult {
    id: string;
    filename: string;
    content: string;
    score: number;
    chunkIndex: number;
    totalChunks: number;
    pageNumbers: number[];
    workspaceId?: string | null;
    title?: string | null;
    scopes: string[];
}

/**
 * Statistics about a knowledge base search operation.
 * @internal
 */
export interface IKnowledgeSearchStatistics {
    totalResults: number;
    averageSimilarityScore: number;
}

/**
 * Response from a knowledge base semantic search.
 * @internal
 */
export interface ISearchKnowledgeResponse {
    results: IKnowledgeSearchResult[];
    statistics: IKnowledgeSearchStatistics;
}

/**
 * Options for a knowledge base semantic search.
 * @internal
 */
export interface ISearchKnowledgeOptions {
    limit?: number;
    minScore?: number;
    scopes?: string[];
}

/**
 * Options for listing knowledge documents with cursor-based pagination.
 * @internal
 */
export interface IListKnowledgeDocumentsOptions {
    pageSize?: number;
    pageToken?: string;
    scopes?: string[];
    /**
     * Filter documents by title/filename substring match.
     */
    query?: string;
    /**
     * Filter documents by their enabled/disabled state.
     */
    state?: "enabled" | "disabled";
}

/**
 * A single page of knowledge documents returned by the list operation.
 * @internal
 */
export interface IKnowledgeDocumentsPage {
    documents: IKnowledgeDocumentMetadata[];
    nextPageToken?: string | null;
    totalCount?: number | null;
}

/**
 * Service for listing and managing knowledge documents in the workspace knowledge base.
 * @internal
 */
export interface IKnowledgeDocumentsService {
    /**
     * List knowledge documents with optional cursor-based pagination.
     */
    list(options?: IListKnowledgeDocumentsOptions): Promise<IKnowledgeDocumentsPage>;

    /**
     * Get metadata for a single knowledge document by its ID.
     */
    get(documentId: string): Promise<IKnowledgeDocumentMetadata>;

    /**
     * Upload a new knowledge document via multipart/form-data.
     * Throws on failure (e.g. HTTP 409 if a document with the same filename already exists).
     */
    create(request: ICreateKnowledgeDocumentRequest): Promise<void>;

    /**
     * Upload or replace a knowledge document via multipart/form-data.
     * Creates the document if it does not exist, updates it otherwise.
     */
    upsert(request: IUpsertKnowledgeDocumentRequest): Promise<void>;

    /**
     * Delete a knowledge document and all its chunks.
     */
    delete(documentId: string): Promise<IDeleteKnowledgeDocumentResponse>;

    /**
     * Patch metadata of an existing knowledge document.
     * Only provided fields will be updated.
     */
    patch(documentId: string, request: IPatchKnowledgeDocumentRequest): Promise<IKnowledgeDocumentMetadata>;

    /**
     * Search the knowledge base using semantic similarity.
     */
    search(query: string, options?: ISearchKnowledgeOptions): Promise<ISearchKnowledgeResponse>;
}

//new conversations

/**
 * GenAI Chat Conversations.
 * @internal
 */
export interface IChatConversations {
    /**
     * Get conversations items query.
     */
    getConversationItemsQuery(): IChatConversationItemsQuery;

    /**
     * Create a new conversation.
     */
    create(options?: IChatConversationCreateOptions): Promise<IChatConversation>;

    /**
     * Updates the specified chat conversation with the provided updates.
     */
    update(
        conversationId: string,
        update: Partial<Pick<IChatConversation, "title" | "pinned">>,
    ): Promise<IChatConversation>;

    /**
     * Switches the agent used by the specified chat conversation.
     */
    switchAgent(conversationId: string, agentId: string): Promise<IChatConversation>;

    /**
     * Request cancellation of active assistant work in the backend conversation.
     *
     * @param conversationId - Backend-returned conversation ID, not a local conversation or response ID.
     * @returns A promise that resolves when the cancellation hook completes, without confirming backend cancellation.
     */
    cancel(conversationId: string): Promise<void>;

    /**
     * Delete a conversation.
     */
    delete(conversationId: string): Promise<void>;

    /**
     * Generate title for a conversation.
     */
    generateTitle(conversationId: string): Promise<IChatConversation>;

    /**
     * Get conversation by id.
     */
    getConversation(conversationId: string): Promise<IChatConversation>;

    /**
     * Get conversation thread by id.
     */
    getConversationThread(conversationId: string): IChatConversationThread;
}

/**
 * Options for creating a chat conversation.
 *
 * @internal
 */
export type IChatConversationCreateOptions = {
    /**
     * Agent id to use for the conversation.
     */
    agentId?: string;
};

/**
 * Service to query conversations items.
 *
 * @public
 */
export interface IChatConversationItemsQuery {
    /**
     * Sets number of memory items to return per page.
     * Default size: 50
     *
     * @param size - desired max number of memory items per page must be a positive number
     * @returns memory items query
     */
    withSize(size: number): IChatConversationItemsQuery;

    /**
     * Sets starting page for the query. Backend WILL return no data if the page is greater than
     * total number of pages.
     * Default page: 0
     *
     * @param page - zero indexed, must be non-negative
     * @returns memory items query
     */
    withPage(page: number): IChatConversationItemsQuery;

    /**
     * Starts the query.
     *
     * @returns promise of first page of the results
     */
    query(): Promise<IChatConversationItemsQueryResult>;
}

/**
 * Conversations items query result.
 * @internal
 */
export type IChatConversationItemsQueryResult = IPagedResource<IChatConversation>;

/**
 * GenAI Chat Conversation.
 * @internal
 */
export type IChatConversation = {
    /**
     * Conversation id
     */
    id: string;
    /**
     * Conversation creation date
     */
    createdAt: string;
    /**
     * Conversation last update date
     */
    updatedAt: string;
    /**
     * Conversation title
     */
    title?: string;
    /**
     * Conversation pinned status
     */
    pinned?: boolean;
    /**
     * Agent id used by this conversation.
     */
    agentId?: string;
};

/**
 * GenAI Chat Conversation error.
 * @internal
 */
export type IChatConversationError = {
    type: "error";
    code: number;
    message: string;
    traceId?: string;
    reason?:
        | (string & {})
        | "METADATA_SYNC_IN_PROGRESS"
        | "METADATA_SYNC_REQUEST_ERROR"
        | "MODEL_NOT_COMPATIBLE";
};

/**
 * Is chat conversation error
 * @internal
 */
export function isChatConversationError(
    item: Partial<IChatConversationItem | IChatConversationError>,
): item is IChatConversationError {
    return typeof item === "object" && item !== null && "type" in item && item.type === "error";
}

/**
 * GenAI Chat Conversation item
 * @internal
 */
export type IChatConversationItem = {
    id: string;
    type: "item";
    responseId: string;
    replyTo?: string;
    createdAt: number;
    role: "user" | "assistant" | "tool" | "system";
    content: IChatConversationContent;
    feedback?: IChatConversationFeedback;
    /**
     * Id of the interaction step this item belongs to.
     */
    stepId?: string;
    /**
     * Details of the item's action.
     */
    detail?: IChatConversationItemDetail;
    /**
     * Id of the agent selected for the turn, when provided by the backend, not a routed subagent.
     * On system items representing an agent-switch event, identifies the destination agent instead.
     */
    agentId?: string;
    /**
     * Id of the agent the conversation was switched from, when known.
     */
    oldAgentId?: string;
    /**
     * Effort the message was sent with. Only set on user items that carried one.
     */
    reasoningEffort?: GenAIChatEffort;
};

/**
 * Is chat conversation item
 * @internal
 */
export function isChatConversationItem(item: unknown): item is IChatConversationItem {
    return typeof item === "object" && item !== null && "type" in item && item.type === "item";
}

/**
 * Category of an interaction step.
 * @internal
 */
export type GenAIInteractionStepCategory =
    | "applyMemory"
    | "skillRouting"
    | "knowledgeSearch"
    | "catalogSearch"
    | "metricQuery"
    | "composeAnswer";

/**
 * Token usage of an interaction step.
 * @internal
 */
export type IChatConversationInteractionStepTokens = {
    input?: number;
    output?: number;
    total?: number;
};

/**
 * A single interaction step of a conversation turn. Conversation items link to it via `stepId`.
 * @internal
 */
export type IChatConversationInteractionStep = {
    /** Discriminator for the message stream. */
    type: "interaction_step";
    stepId: string;
    conversationId: string;
    responseId: string;
    /** Zero-based step order within the turn. */
    stepIndex: number;
    /** Duration of the step. */
    durationMs: number;
    tokens: IChatConversationInteractionStepTokens;
    /** Step start timestamp. */
    createdAt: number;
    /** Backend trace id of the response this step belongs to, for support/debugging. */
    traceId?: string;
};

/**
 * Is chat conversation interaction step
 * @internal
 */
export function isChatConversationInteractionStep(item: unknown): item is IChatConversationInteractionStep {
    return typeof item === "object" && item !== null && "type" in item && item.type === "interaction_step";
}

/**
 * Best-matching catalog object of a single object type.
 * @internal
 */
export type IChatConversationCatalogSearchMatch = {
    objectType: string;
    title: string;
    score: number;
};

/**
 * Catalog search results of a single object type.
 * @internal
 */
export type IChatConversationSearchedGroup = {
    objectType: string;
    titles: string[];
};

/**
 * Details of a `catalogSearch` action.
 * @internal
 */
export type IChatConversationCatalogSearchDetail = {
    category: "catalogSearch";
    /** Keywords the search looked for. */
    query: string[];
    /** Catalog types the search asked for. */
    requestedTypes: string[];
    /** Titles the search returned, grouped by object type. */
    found: IChatConversationSearchedGroup[];
    /** Best-matching object per type. Empty when the search does not rank results. */
    used: IChatConversationCatalogSearchMatch[];
};

/**
 * Type of the output the turn produced.
 * @internal
 */
export type GenAIAnswerOutput =
    | "text"
    | "visualization"
    | "dashboard"
    | "report"
    | "keyDriverAnalysis"
    | "whatIf"
    | "searchResults"
    | "clarifyingQuestions"
    | "alertProposal";

/**
 * Details of a `composeAnswer` action.
 * @internal
 */
export type IChatConversationComposeAnswerDetail = {
    category: "composeAnswer";
    /** Model that generated the answer. */
    modelId?: string;
    /** Number of follow-up actions the answer offered. */
    suggestedActions?: number;
    /** Type of the output the turn produced. */
    output?: GenAIAnswerOutput;
};

/**
 * A knowledge document reached by an action.
 * @internal
 */
export type IChatConversationKnowledgeSearchDocument = {
    /** Document title, or its filename when it has none. */
    title: string;
    /** Relevance score of the document. */
    score?: number;
};

/**
 * Details of a `knowledgeSearch` action.
 * @internal
 */
export type IChatConversationKnowledgeSearchDetail = {
    category: "knowledgeSearch";
    /** What the action searched for. */
    query?: string;
    /** Documents the action reached, best-scoring first. */
    documents: IChatConversationKnowledgeSearchDocument[];
    /** Title of the highest-scoring document. */
    bestMatch?: string;
};

/**
 * Details of a `skillRouting` action.
 * @internal
 */
export type IChatConversationSkillRoutingDetail = {
    category: "skillRouting";
    /** Titles of the skills the model could choose from. */
    available: string[];
    /** Titles of the skills the action activated. */
    activated: string[];
};

/**
 * How a memory item got into the turn's prompt: `always` is injected unconditionally, `auto` by
 * relevance.
 * @internal
 */
export type GenAIAppliedMemoryStrategy = "always" | "auto";

/**
 * One memory item the turn injected.
 * @internal
 */
export type IChatConversationAppliedMemoryItem = {
    title: string;
    strategy: GenAIAppliedMemoryStrategy;
    /** Relevance of the item, when it was selected by relevance. Absent for `always` items. */
    score?: number;
};

/**
 * Details of an `applyMemory` action.
 * @internal
 */
export type IChatConversationApplyMemoryDetail = {
    category: "applyMemory";
    /** Memory items injected into the turn's prompt, in retrieval order. */
    items: IChatConversationAppliedMemoryItem[];
    /** Duration of the memory retrieval. */
    durationMs?: number;
};

/**
 * Details of a `metricQuery` action: what the query asked the data for, or how much came back.
 *
 * A single query surfaces as two of these — one for the request, one for the execution that ran
 * it — paired by `ref`, so the fields of either half are absent on the other.
 * @internal
 */
export type IChatConversationMetricQueryDetail = {
    category: "metricQuery";
    /**
     * Internal handle pairing the query that built a visualization with the execution that ran
     * it. Never displayed. Absent on a query that was rejected, which has no partner.
     */
    ref?: string;
    /** References of the metrics the query measured, as the query wrote them. */
    metrics: string[];
    /** References of the attributes and date dimensions the query grouped by. */
    groupedBy: string[];
    /** References of what the query filtered on. The conditions themselves are not carried. */
    filteredBy: string[];
    /** Title the query gave its visualization. */
    visualization?: string;
    /** Rows the execution returned. */
    resultRows?: number;
    /** Columns the execution returned. */
    resultColumns?: number;
};

/**
 * Details of a conversation item's action, discriminated by `category`.
 * @internal
 */
export type IChatConversationItemDetail =
    | IChatConversationApplyMemoryDetail
    | IChatConversationCatalogSearchDetail
    | IChatConversationComposeAnswerDetail
    | IChatConversationKnowledgeSearchDetail
    | IChatConversationMetricQueryDetail
    | IChatConversationSkillRoutingDetail;

/**
 * Is chat conversation catalog search detail
 * @internal
 */
export function isChatConversationCatalogSearchDetail(
    detail: unknown,
): detail is IChatConversationCatalogSearchDetail {
    return (
        typeof detail === "object" &&
        detail !== null &&
        "category" in detail &&
        detail.category === "catalogSearch"
    );
}

/**
 * GenAI Chat Conversation content
 * @internal
 */
export type IChatConversationContent =
    | IChatConversationTextContent
    | IChatConversationClarifyingAnswersContent
    | IChatConversationReasoningContent
    | IChatConversationMultipartContent
    | IChatConversationSkillActivatedContent
    | IChatConversationToolCallContent
    | IChatConversationReferences
    | IChatConversationToolResultContent;

/**
 * GenAI Chat Conversation multipart content
 * @internal
 */
export type IChatConversationMultipartPart =
    | IChatConversationTextContent
    | IChatConversationVisualisationContent
    | IChatConversationAlertProposalContent
    | IChatConversationKeyDriverAnalysisContent
    | IChatConversationClarifyingQuestionsContent
    | IChatConversationWhatIfContent
    | IChatConversationSearchContent
    | IChatConversationDashboardContent
    | IChatConversationPublisherDocumentContentV2;

/**
 * GenAI Chat Conversation text content
 * @internal
 */
export type IChatConversationTextContent = {
    type: "text";
    text: string;
};

/**
 * Is chat conversation text content
 * @internal
 */
export function isChatConversationTextContent(
    content: IChatConversationContent,
): content is IChatConversationTextContent {
    return content.type === "text";
}

/**
 * GenAI Chat Conversation references
 * @internal
 */
export type IChatConversationReferences = {
    type: "references";
    references: {
        type: ObjectType;
        id: string;
        title?: string;
    }[];
};

/**
 * Is chat conversation references
 * @internal
 */
export function isChatConversationReferences(
    content: IChatConversationContent,
): content is IChatConversationReferences {
    return content.type === "references";
}

/**
 * GenAI Chat Conversation clarifying question content
 * @internal
 */
export type IChatConversationClarifyingQuestionsContent = {
    type: "clarifyingQuestions";
    questions: IGenAiClarifyingQuestion[];
};

/**
 * GenAI Chat Conversation clarifying answers content
 * @internal
 */
export type IChatConversationClarifyingAnswersContent = {
    type: "clarifyingAnswers";
    questionsItemId: string;
    answers: IGenAiClarifyingAnswer[];
};

/**
 * Is chat conversation clarifying questions content
 * @internal
 */
export function isChatConversationClarifyingQuestionsContent(
    content: IChatConversationMultipartPart,
): content is IChatConversationClarifyingQuestionsContent {
    return content.type === "clarifyingQuestions";
}

/**
 * GenAI Chat Conversation reasoning content
 * @internal
 */
export type IChatConversationReasoningContent = {
    type: "reasoning";
    summary: string;
};

/**
 * Is chat conversation reasoning content
 * @internal
 */
export function isChatConversationReasoningContent(
    content: IChatConversationContent,
): content is IChatConversationReasoningContent {
    return content.type === "reasoning";
}

/**
 * GenAI Chat Conversation multipart content
 * @internal
 */
export type IChatConversationMultipartContent = {
    type: "multipart";
    parts: IChatConversationMultipartPart[];
    suggestions?: IChatSuggestions;
};

/**
 * Is chat conversation multipart content
 * @internal
 */
export function isChatConversationMultipartContent(
    content: IChatConversationContent,
): content is IChatConversationMultipartContent {
    return content.type === "multipart";
}

/**
 * GenAI Chat Conversation tool call content
 * @internal
 */
export type IChatConversationToolCallContent = {
    type: "toolCall";
    id: string;
    callId: string;
    name: string;
    arguments: object;
};

/**
 * Is chat conversation tool call content
 * @internal
 */
export function isChatConversationToolCallContent(
    content: IChatConversationContent,
): content is IChatConversationToolCallContent {
    return content.type === "toolCall";
}

/**
 * GenAI Chat Conversation skill activated content
 * @internal
 */
export type IChatConversationSkillActivatedContent = {
    type: "skillsActivated";
    skills: {
        name: AgentCustomSkill;
        title: string;
    }[];
};

/**
 * Is chat conversation skill activated content
 * @internal
 */
export function isChatConversationSkillActivatedContent(
    content: IChatConversationContent,
): content is IChatConversationSkillActivatedContent {
    return content.type === "skillsActivated";
}

/**
 * GenAI Chat Conversation tool result content
 * @internal
 */
export type IChatConversationToolResultContent = {
    type: "toolResult";
    callId: string;
    result: string | object;
};

/**
 * Is chat conversation tool result content
 * @internal
 */
export function isChatConversationToolResultContent(
    content: IChatConversationContent,
): content is IChatConversationToolResultContent {
    return content.type === "toolResult";
}

/**
 * GenAI Chat Conversation tool result content
 * @internal
 */
export type IChatConversationVisualisationContent = {
    type: "visualization";
    visualization: IInsight | null;
    /**
     * Chart type the backend found but cannot preview in chat. Set only when visualization is null for that
     * reason; absent or null when the chart is missing for any other reason.
     */
    unsupportedChartType?: string | null;
};

/**
 * Is chat conversation visualization content
 * @internal
 */
export function isChatConversationVisualisationContent(
    content: IChatConversationMultipartPart,
): content is IChatConversationVisualisationContent {
    return content.type === "visualization";
}

/**
 * Represents a proposal for an alert
 * @internal
 */
export interface IAlertProposal {
    /**
     * Automation id.
     */
    id?: string;
    /**
     * Title of the alert.
     */
    title: string;
    /**
     * Description of the alert.
     */
    description: string;
    /**
     * Alerting configuration of the automation.
     */
    alert?: IAutomationAlert;
    /**
     * Schedule of the automation.
     */
    schedule?: IAutomationSchedule;
    /**
     * Target notificationChannel that automation will trigger.
     * String with webhook (notificationChannel) id.
     */
    notificationChannel?: string;
    /**
     * Title of the notification channel.
     */
    notificationChannelTitle?: string;
    /**
     * Dashboard that automation is related to.
     */
    dashboard?: {
        /**
         * Dashboard id.
         */
        id?: Identifier;
        /**
         * Dashboard title.
         */
        title?: string;
    };
    /**
     * Recipients of the automation.
     */
    recipients?: IAutomationRecipient[];
    /**
     * For mode of the automation.
     */
    forMode?: string;
    /**
     * For label of the automation.
     */
    forLabel?: string;
    /**
     * Call to action of the automation.
     */
    cta?: string;
}

/**
 * GenAI Chat Conversation proposal content
 * @internal
 */
export type IChatConversationAlertProposalContent = {
    type: "alertProposal";
    alertProposal?: IAlertProposal;
};

/**
 * Is chat conversation alert proposal content
 * @internal
 */
export function isChatConversationAlertProposalContent(
    content: IChatConversationMultipartPart,
): content is IChatConversationAlertProposalContent {
    return content.type === "alertProposal";
}

/**
 * GenAI Chat Conversation key driver analysis definition
 * @internal
 */
export interface IChatKdaDefinition {
    measure: IMeasure;
    analyzedPeriod: string;
    referencePeriod: string;
    dateAttribute: IAttribute;
    dateGranularity: DateAttributeGranularity;
    filters: Array<IFilter>;
}

/**
 * GenAI Chat Conversation key driver content
 * @internal
 */
export type IChatConversationKeyDriverAnalysisContent = {
    type: "kda";
    kda: IChatKdaDefinition;
};

/**
 * Is chat conversation key driver analysis content
 * @internal
 */
export function isChatConversationKeyDriverAnalysisContent(
    content: IChatConversationMultipartPart,
): content is IChatConversationKeyDriverAnalysisContent {
    return content.type === "kda";
}

/**
 * GenAI Chat Conversation what if definition
 * @internal
 */
export interface IChatWhatIfDefinition {
    /**
     * List of what-if scenarios.
     */
    scenarios: IChatWhatIfScenario[];
    /**
     * Whether to include the baseline (unmodified) visualization.
     */
    includeBaseline?: boolean;
}

/**
 * A single what-if scenario.
 * @internal
 */
export interface IChatWhatIfScenario {
    /**
     * Display label for the scenario.
     */
    label: string;
    /**
     * Metric adjustments for this scenario.
     */
    adjustments: IChatWhatIfAdjustment[];
}

/**
 * A metric adjustment within a what-if scenario.
 * @internal
 */
export interface IChatWhatIfAdjustment {
    /**
     * Reference to the metric updated object.
     */
    ref: ObjRef;
    /**
     * MAQL expression to use as the scenario override.
     */
    scenarioMaql: string;
}

/**
 * GenAI Chat Conversation what if content
 * @internal
 */
export type IChatConversationWhatIfContent = {
    type: "whatIf";
    whatIf: IChatWhatIfDefinition;
};

/**
 * Is chat conversation key driver analysis content
 * @internal
 */
export function isChatConversationWhatIfContent(
    content: IChatConversationMultipartPart,
): content is IChatConversationWhatIfContent {
    return content.type === "whatIf";
}

/**
 * GenAI Chat Conversation search content
 * @internal
 */
export type IChatConversationSearchContent = {
    type: "searchResults";
    searchResults: ISemanticSearchResultItem[];
    relationships: ISemanticSearchRelationship[];
    keywords: string[];
};

/**
 * Is chat conversation search content
 * @internal
 */
export function isChatConversationSearchContent(
    content: IChatConversationMultipartPart,
): content is IChatConversationSearchContent {
    return content.type === "searchResults";
}

/**
 * GenAI Chat Conversation dashboard content
 * @internal
 */
export type IChatConversationDashboardContent = {
    type: "dashboard";
    insights: IInsight[] | null;
    dashboard?: IDashboard | null;
    saved?: string | null;
    //patch related
    base?: object | null;
    references?: object | null;
    patchError?: Error | null;
};

/**
 * Is chat conversation dashboard content
 * @internal
 */
export function isChatConversationDashboardContent(
    content: IChatConversationMultipartPart,
): content is IChatConversationDashboardContent {
    return content.type === "dashboard";
}

/**
 * GenAI Chat Conversation publisher document content of Publisher content v2
 * @internal
 */
export type IChatConversationPublisherDocumentContentV2 = {
    type: "publisherDocumentV2";
    /**
     * Snapshot of the whole document, not a change to apply to an earlier one. Null when the draft
     * does not resolve or does not validate.
     */
    publisherDocument: IPublisherDocumentDefinitionV2 | null;
    /**
     * Draft insights (`isDraft`) the document shows that the workspace does not hold yet. Saving the
     * document creates each under its own id first.
     */
    insights?: IInsight[];
    /**
     * Id of the document this version of the draft was saved as. Absent until it is saved.
     */
    saved?: string | null;
    /**
     * Name of the draft in the conversation, needed to record the document it is saved as.
     */
    ref?: string | null;
    /**
     * Id of the saved document the draft edits. Saving the draft updates that document. Absent when the
     * draft is a new document.
     */
    baseDocumentId?: string | null;
    /**
     * Name of the draft version this one reworks. Absent for a first draft.
     */
    refines?: string | null;
    /**
     * Whether this version was written from the document open in the editor, so the editor can apply it.
     */
    reworksOpenDocument?: boolean;
};

/**
 * Is chat conversation publisher document content of Publisher content v2
 * @internal
 */
export function isChatConversationPublisherDocumentContentV2(
    content: IChatConversationMultipartPart,
): content is IChatConversationPublisherDocumentContentV2 {
    return content.type === "publisherDocumentV2";
}

/**
 * Feedback for a chat conversation item.
 * @internal
 */
export type IChatConversationFeedback = {
    type: "feedback";
    feedback: GenAIChatInteractionUserFeedback;
    text?: string;
    createdAt: number;
    updatedAt: number;
    error?: string;
};

/**
 * Chat conversation user feedback.
 * @internal
 */
export type IChatSuggestion = {
    label: string;
    query: string;
};

/**
 * Represents AI-generated suggestions, which may include a follow-up question
 * and a list of actions with associated labels and queries.
 * @internal
 *
 */
export type IChatSuggestions = {
    followUpQuestion?: string;
    actions?: IChatSuggestion[];
};

/**
 * Represents a user question item, which can be either a text question or a clarification question.
 * @internal
 */
export type UserTextQuestionItem = {
    type: "text";
    text: string;
};

/**
 * Represents a user clarification question item, which includes the ID of the original question item
 * and a list of answers with associated option indices, option texts, and question indices.
 * @internal
 */
export type UserClarificationQuestionsItem = {
    type: "clarifyingAnswers";
    questionsItemId: string;
    answers: IGenAiClarifyingAnswer[];
};

/**
 * Represents a user question item, which can be either a text question or a clarification question.
 * @internal
 */
export type UserQuestionItem = UserTextQuestionItem | UserClarificationQuestionsItem | string;

/**
 * Chatbot conversations thread.
 * @internal
 */
export interface IChatConversationThread {
    /**
     * Load chat conversation history
     */
    loadHistory(options?: { signal?: AbortSignal }): Promise<IChatConversationItem[]>;
    /**
     * Reset the chat thread history. This creates a new conversation.
     *
     * @remarks
     * Without an explicit `agentId` the backend resolves its own initial agent, which
     * may differ from the one the agent picker displays.
     */
    reset(options?: IChatConversationCreateOptions): Promise<IChatConversation>;
    /**
     * Save user feedback for the interaction.
     */
    saveFeedback(
        responseId: string,
        feedback: GenAIChatInteractionUserFeedback,
        userTextFeedback?: string,
    ): Promise<void>;
    /**
     * Save user visualization for the interaction.
     */
    resaveVisualisation(oldVisualizationId: string, newVisualizationId: string): Promise<void>;
    /**
     * Save the user dashboard for the interaction.
     */
    resaveDashboard(dashboardId: string, newDashboardId: string): Promise<void>;
    /**
     * Records the saved document that a document drafted in the conversation became.
     *
     * @param documentRef - name of the draft in the conversation
     * @param savedDocumentId - id of the document it was saved as
     */
    resavePublisherDocument(documentRef: string, savedDocumentId: string): Promise<void>;
    /**
     * Add a user message to the chat thread.
     */
    query(userMessage: UserQuestionItem): IChatConversationThreadQuery;
}

/**
 * Chatbot conversation thread query builder.
 * @internal
 */
export interface IChatConversationThreadQuery {
    /**
     * Define the limit for the number of search results returned by the chat thread.
     */
    withSearchLimit(searchLimit: number): IChatConversationThreadQuery;
    /**
     * Define the limit for the number of created visualization returned by the chat thread.
     */
    withCreateLimit(createLimit: number): IChatConversationThreadQuery;
    /**
     * Define the user context for the chat thread.
     * For example, what dashboard the user is currently looking at.
     */
    withUserContext(userContext: IGenAIUserContext): IChatConversationThreadQuery;
    /**
     * Define the object types for the chat thread.
     */
    withObjectTypes(objectTypes?: GenAIObjectType[]): IChatConversationThreadQuery;
    /**
     * Define allowed relationships for search queries in search
     */
    withAllowedRelationshipTypes(
        relationshipTypes?: IAllowedRelationshipType[],
    ): IChatConversationThreadQuery;
    /**
     * Sets the include tags
     */
    withIncludeTags(includeTags?: string[]): IChatConversationThreadQuery;
    /**
     * Sets the exclude tags
     */
    withExcludeTags(excludeTags?: string[]): IChatConversationThreadQuery;
    /**
     * Define how much effort the LLM should spend reasoning about this message.
     */
    withEffort(effort?: GenAIChatEffort): IChatConversationThreadQuery;
    /**
     * Execute the chat thread and stream the results.
     */
    stream(
        history: IChatConversationItem[],
    ): ReadableStream<IChatConversationItem | IChatConversationError | IChatConversationInteractionStep>;
}
