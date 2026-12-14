// (C) 2024-2026 GoodData Corporation

import { type EventSourceMessage, EventSourceParserStream } from "eventsource-parser/stream";
import { v4 as uuidv4 } from "uuid";

import {
    type AiConversationItemResponse,
    type AiInteractionStepResponse,
    type AiSendMessageItem,
    type AiSendMessageRequest,
    type AiUserContextDashboardReferences,
    type AiUserContextPublisherDocument,
    type AiUserContextWidgetDescriptor,
    type AiUserContextWidgetDescriptorWidgetTypeEnum,
    type AiVisualizationFilter,
} from "@gooddata/api-client-tiger";
import {
    GenAiApi_DeleteConversation,
    GenAiApi_GetConversation,
    GenAiApi_GetConversationItems,
    GenAiApi_GetConversationResponses,
    GenAiApi_GetConversations,
    GenAiApi_PatchConversation,
    GenAiApi_PatchDashboard,
    GenAiApi_PatchPublisherDocument,
    GenAiApi_PatchVisualization,
    GenAiApi_PostCancelConversation,
    GenAiApi_PostConversationFeedback,
    GenAiApi_PostConversations,
    GenAiApi_PostGenerateConversationTitle,
    GenAiApi_PostMessages,
    GenAiApi_SwitchAgent,
} from "@gooddata/api-client-tiger/endpoints/genAI";
import { ServerPaging } from "@gooddata/sdk-backend-base";
import {
    type GenAIPublisherDocumentFormat,
    type IChatConversation,
    type IChatConversationCreateOptions,
    type IChatConversationError,
    type IChatConversationInteractionStep,
    type IChatConversationItem,
    type IChatConversationItemsQuery,
    type IChatConversationItemsQueryResult,
    type IChatConversationResavePublisherDocumentOptions,
    type IChatConversationThread,
    type IChatConversationThreadQuery,
    type IChatConversations,
    type UserQuestionItem,
} from "@gooddata/sdk-backend-spi";
import {
    type AacDashboard,
    type AacDashboardFilters,
    type EntityData,
    type FromEntities,
    declarativeDashboardToYaml,
    declarativeVisualisationToYaml,
    parseGranularity,
    publisherDocumentDefinitionToYamlV2,
} from "@gooddata/sdk-code-convertors";
import {
    type GenAIChatEffort,
    type GenAIChatInteractionUserFeedback,
    type GenAIObjectType,
    type GenAIUserContextFilter,
    type IAllowedRelationshipType,
    type IDashboardDefinition,
    type IDataSetMetadataObject,
    type IFilterContext,
    type IFilterContextDefinition,
    type IGenAIDashboardContext,
    type IGenAIDashboardContextReferences,
    type IGenAIDashboardLiveFilters,
    type IGenAIPublisherDocumentContextV2,
    type IGenAIUserContext,
    type IGenAIWidgetDescriptor,
    type IPublisherDocumentDefinitionV2,
    type ITempFilterContext,
    isIdentifierRef,
    isTempFilterContext,
    objRefToString,
} from "@gooddata/sdk-model";
import { _isEqual } from "@gooddata/util";

import { type FormattingLocale } from "../../../convertors/fromBackend/dateFormatting/defaultDateFormatter.js";
import type { DateNormalizer } from "../../../convertors/fromBackend/dateFormatting/types.js";
import {
    convertChatConversationErrorFromBackend,
    convertChatConversationFromBackend,
    convertChatConversationInteractionStepFromBackend,
    convertChatConversationItemFromBackend,
    convertChatConversationItemsFromBackend,
} from "../../../convertors/fromBackend/genAIConvertor.js";
import {
    convertAnalyticalDashboard,
    convertFilterContextToBackend,
} from "../../../convertors/toBackend/AnalyticalDashboardConverter.js";
import { convertInsight } from "../../../convertors/toBackend/InsightConverter.js";
import type { TigerAuthenticatedCallGuard } from "../../../types/index.js";

/**
 * Chat conversations service.
 * @beta
 */
export class ChatConversationsService implements IChatConversations {
    constructor(
        private readonly authCall: TigerAuthenticatedCallGuard,
        private readonly workspaceId: string,
        private readonly dateNormalizer: DateNormalizer,
        private readonly options: { isPreview?: boolean } = {},
    ) {}

    getConversationItemsQuery(): IChatConversationItemsQuery {
        return new ConversationItemsQuery(this.authCall, this.workspaceId, this.options.isPreview);
    }

    async create(options?: IChatConversationCreateOptions): Promise<IChatConversation> {
        return await this.authCall(async (client) => {
            const response = await GenAiApi_PostConversations(client.axios, client.basePath, {
                workspaceId: this.workspaceId,
                ...(this.options.isPreview === undefined ? {} : { isPreview: this.options.isPreview }),
                ...(options?.agentId ? { aiCreateConversationRequest: { agentId: options.agentId } } : {}),
            });
            return convertChatConversationFromBackend(response.data);
        });
    }

    async update(
        conversationId: string,
        update: Partial<Pick<IChatConversation, "title" | "pinned">>,
    ): Promise<IChatConversation> {
        return await this.authCall(async (client) => {
            const response = await GenAiApi_PatchConversation(client.axios, client.basePath, {
                conversationId,
                workspaceId: this.workspaceId,
                aiConversationUpdateRequest: update,
            });
            return convertChatConversationFromBackend(response.data);
        });
    }

    async switchAgent(conversationId: string, agentId: string): Promise<IChatConversation> {
        return await this.authCall(async (client) => {
            const response = await GenAiApi_SwitchAgent(client.axios, client.basePath, {
                conversationId,
                workspaceId: this.workspaceId,
                aiSwitchAgentRequest: { agentId },
            });
            return convertChatConversationFromBackend(response.data);
        });
    }

    async cancel(conversationId: string): Promise<void> {
        return await this.authCall(async (client) => {
            await GenAiApi_PostCancelConversation(client.axios, client.basePath, {
                conversationId,
                workspaceId: this.workspaceId,
            });
        });
    }

    async delete(conversationId: string): Promise<void> {
        await this.authCall((client) => {
            return GenAiApi_DeleteConversation(client.axios, client.basePath, {
                workspaceId: this.workspaceId,
                conversationId,
            });
        });
    }

    async generateTitle(conversationId: string): Promise<IChatConversation> {
        return await this.authCall(async (client) => {
            const response = await GenAiApi_PostGenerateConversationTitle(client.axios, client.basePath, {
                workspaceId: this.workspaceId,
                conversationId,
            });
            return convertChatConversationFromBackend(response.data);
        });
    }

    async getConversation(conversationId: string): Promise<IChatConversation> {
        return await this.authCall(async (client) => {
            const response = await GenAiApi_GetConversation(client.axios, client.basePath, {
                workspaceId: this.workspaceId,
                conversationId,
            });
            return convertChatConversationFromBackend(response.data);
        });
    }

    getConversationThread(conversationId: string): IChatConversationThread {
        return new ConversationThread(
            this,
            this.authCall,
            this.workspaceId,
            this.dateNormalizer,
            conversationId,
        );
    }
}

/**
 * Conversation items query implementation.
 * @beta
 */
export class ConversationItemsQuery implements IChatConversationItemsQuery {
    private size = 50;
    private page = 0;

    constructor(
        private readonly authCall: TigerAuthenticatedCallGuard,
        private readonly workspaceId: string,
        private readonly isPreview?: boolean | undefined,
    ) {}

    withSize(size: number): IChatConversationItemsQuery {
        this.size = size;
        return this;
    }

    withPage(page: number): IChatConversationItemsQuery {
        this.page = page;
        return this;
    }

    query(): Promise<IChatConversationItemsQueryResult> {
        return ServerPaging.for(
            async ({ offset, limit }) => {
                const response = await this.authCall((client) => {
                    return GenAiApi_GetConversations(client.axios, client.basePath, {
                        workspaceId: this.workspaceId,
                        ...(this.isPreview === undefined ? {} : { isPreview: this.isPreview }),
                        size: limit,
                        page: offset / limit,
                    });
                });

                const data = response.data;
                const items = data.data.map(convertChatConversationFromBackend);
                return { items, totalCount: data.meta.page.total };
            },
            this.size,
            this.page * this.size,
        );
    }
}

/**
 * Conversation thread implementation.
 * @beta
 */
export class ConversationThread implements IChatConversationThread {
    constructor(
        private readonly service: ChatConversationsService,
        private readonly authCall: TigerAuthenticatedCallGuard,
        private readonly workspaceId: string,
        private readonly dateNormalizer: DateNormalizer,
        private conversationId: string | undefined,
    ) {}

    /**
     * Loads history of the conversation.
     */
    async loadHistory(options?: { signal?: AbortSignal }): Promise<IChatConversationItem[]> {
        const conversationId = this.conversationId;
        if (!conversationId) {
            throw new Error("Conversation ID is not set");
        }

        const items = await this.authCall((client) => {
            return GenAiApi_GetConversationItems(
                client.axios,
                client.basePath,
                {
                    workspaceId: this.workspaceId,
                    conversationId,
                },
                options,
            );
        });
        const responses = await this.authCall((client) => {
            return GenAiApi_GetConversationResponses(
                client.axios,
                client.basePath,
                {
                    workspaceId: this.workspaceId,
                    conversationId,
                },
                options,
            );
        });

        const data = items.data as { items: AiConversationItemResponse[] };
        return convertChatConversationItemsFromBackend(
            data.items,
            responses?.data.responses,
            this.dateNormalizer,
        );
    }

    /**
     * Resets the conversation. This creates a new conversation.
     */
    async reset(options?: IChatConversationCreateOptions): Promise<IChatConversation> {
        const conv = await this.service.create(options);
        this.conversationId = conv.id;
        return conv;
    }

    /**
     * Saves feedback for the conversation item.
     */
    async saveFeedback(
        responseId: string,
        feedback: GenAIChatInteractionUserFeedback,
        userTextFeedback?: string,
    ): Promise<void> {
        const conversationId = this.conversationId;
        if (!conversationId) {
            throw new Error("Conversation ID is not set");
        }

        await this.authCall((client) => {
            return GenAiApi_PostConversationFeedback(client.axios, client.basePath, {
                workspaceId: this.workspaceId,
                conversationId,
                aiConversationFeedbackRequest: {
                    responseId,
                    feedback:
                        feedback === "NONE"
                            ? null
                            : {
                                  type: feedback,
                                  text: userTextFeedback,
                              },
                },
            });
        });
    }

    /**
     * Saves visualization for the conversation item.
     */
    async resaveVisualisation(oldVisualizationId: string, newVisualizationId: string): Promise<void> {
        const conversationId = this.conversationId;
        if (!conversationId) {
            throw new Error("Conversation ID is not set");
        }

        await this.authCall((client) => {
            return GenAiApi_PatchVisualization(client.axios, client.basePath, {
                workspaceId: this.workspaceId,
                conversationId,
                visualizationId: oldVisualizationId,
                aiVisualizationIdUpdateRequest: {
                    id: newVisualizationId,
                },
            });
        });
    }

    /**
     * Records the saved dashboard that a dashboard drafted in the conversation became.
     */
    async resaveDashboard(dashboardId: string, newDashboardId: string): Promise<void> {
        const conversationId = this.conversationId;
        if (!conversationId) {
            throw new Error("Conversation ID is not set");
        }

        await this.authCall((client) => {
            return GenAiApi_PatchDashboard(client.axios, client.basePath, {
                workspaceId: this.workspaceId,
                conversationId,
                dashboardId,
                aiDashboardIdUpdateRequest: { id: newDashboardId },
            });
        });
    }

    /**
     * Records the saved document that a document drafted in the conversation became. A draft is taken to
     * be in "aac-v2" unless the options name another format. A draft in "aac-v1" is not recorded: the call
     * sends nothing and resolves. Its name identifies a draft of that format only, so it is never sent as
     * the name of an "aac-v2" document.
     */
    async resavePublisherDocument(
        documentRef: string,
        savedDocumentId: string,
        options?: IChatConversationResavePublisherDocumentOptions,
    ): Promise<void> {
        const conversationId = this.conversationId;
        if (!conversationId) {
            throw new Error("Conversation ID is not set");
        }

        if (options?.format === "aac-v1") {
            return;
        }

        await this.authCall((client) => {
            return GenAiApi_PatchPublisherDocument(client.axios, client.basePath, {
                workspaceId: this.workspaceId,
                conversationId,
                documentRef,
                aiPublisherDocumentIdUpdateRequest: { id: savedDocumentId },
            });
        });
    }

    /**
     * Queries the conversation thread.
     */
    query(userMessage: UserQuestionItem): IChatConversationThreadQuery {
        const conversationId = this.conversationId;
        if (!conversationId) {
            throw new Error("Conversation ID is not set");
        }

        return new ChatConversationThreadQuery(this.authCall, this.dateNormalizer, {
            workspaceId: this.workspaceId,
            userQuestion: userMessage,
            conversationId,
            documentFormat: "aac-v2",
        });
    }
}

/**
 * Chat thread query configuration.
 * @internal
 */
export type ChatConversationThreadQueryConfig = {
    workspaceId: string;
    conversationId: string;
    userQuestion: UserQuestionItem;
    limitSearch?: number;
    limitCreate?: number;
    includeTags?: string[];
    excludeTags?: string[];
    userContext?: IGenAIUserContext;
    objectTypes?: GenAIObjectType[];
    allowedRelationshipTypes?: IAllowedRelationshipType[];
    effort?: GenAIChatEffort;
    documentFormat: GenAIPublisherDocumentFormat;
};

/**
 * Chat conversation thread query implementation.
 * @internal
 */
export class ChatConversationThreadQuery implements IChatConversationThreadQuery {
    constructor(
        private readonly authCall: TigerAuthenticatedCallGuard,
        private readonly dateNormalizer: DateNormalizer,
        private readonly requestParameters: ChatConversationThreadQueryConfig,
    ) {}

    withSearchLimit(searchLimit: number): IChatConversationThreadQuery {
        return new ChatConversationThreadQuery(this.authCall, this.dateNormalizer, {
            ...this.requestParameters,
            limitSearch: searchLimit,
        });
    }
    withCreateLimit(createLimit: number): IChatConversationThreadQuery {
        return new ChatConversationThreadQuery(this.authCall, this.dateNormalizer, {
            ...this.requestParameters,
            limitCreate: createLimit,
        });
    }
    withUserContext(userContext: IGenAIUserContext): IChatConversationThreadQuery {
        return new ChatConversationThreadQuery(this.authCall, this.dateNormalizer, {
            ...this.requestParameters,
            userContext,
        });
    }
    withObjectTypes(objectTypes?: GenAIObjectType[]): IChatConversationThreadQuery {
        return new ChatConversationThreadQuery(this.authCall, this.dateNormalizer, {
            ...this.requestParameters,
            objectTypes,
        });
    }
    withExcludeTags(excludeTags?: string[]): IChatConversationThreadQuery {
        return new ChatConversationThreadQuery(this.authCall, this.dateNormalizer, {
            ...this.requestParameters,
            excludeTags,
        });
    }
    withIncludeTags(includeTags?: string[]): IChatConversationThreadQuery {
        return new ChatConversationThreadQuery(this.authCall, this.dateNormalizer, {
            ...this.requestParameters,
            includeTags,
        });
    }
    withAllowedRelationshipTypes(
        relationshipTypes?: IAllowedRelationshipType[],
    ): IChatConversationThreadQuery {
        return new ChatConversationThreadQuery(this.authCall, this.dateNormalizer, {
            ...this.requestParameters,
            allowedRelationshipTypes: relationshipTypes,
        });
    }
    withEffort(effort?: GenAIChatEffort): IChatConversationThreadQuery {
        return new ChatConversationThreadQuery(this.authCall, this.dateNormalizer, {
            ...this.requestParameters,
            effort,
        });
    }
    withPublisherDocumentFormat(documentFormat: GenAIPublisherDocumentFormat): IChatConversationThreadQuery {
        return new ChatConversationThreadQuery(this.authCall, this.dateNormalizer, {
            ...this.requestParameters,
            documentFormat,
        });
    }
    stream(
        history: IChatConversationItem[],
    ): ReadableStream<IChatConversationItem | IChatConversationError | IChatConversationInteractionStep> {
        // We are using Axios <1.7, which does not support streaming,
        // as it can't use fetch API instead of XHR.
        // This method can be simplified once we upgrade to Axios >=1.7.
        const { authCall, requestParameters } = this;

        // Convert user question to AI message content
        const item: AiSendMessageItem["content"] = mapUserRequest(requestParameters.userQuestion);

        let lastLoaded = 0;
        let responseTraceId: string | undefined;
        const abortController = new AbortController();
        let ended = false;
        // Generate a stream of string from server, as XHR delivers data in chunks.
        const textStream = new ReadableStream<string>({
            start(controller) {
                authCall((client) => {
                    return GenAiApi_PostMessages(
                        client.axios,
                        client.basePath,
                        {
                            workspaceId: requestParameters.workspaceId,
                            conversationId: requestParameters.conversationId,
                            aiSendMessageRequest: {
                                item: {
                                    role: "user",
                                    content: item,
                                },
                                options: {
                                    search: {
                                        objectTypes: requestParameters.objectTypes,
                                        searchLimit: requestParameters.limitSearch,
                                        allowedRelationshipTypes: requestParameters.allowedRelationshipTypes,
                                        excludeTags: requestParameters.excludeTags,
                                        includeTags: requestParameters.includeTags,
                                    },
                                    reasoningEffort: requestParameters.effort,
                                    documentFormat: requestParameters.documentFormat,
                                },
                                userContext: convertUserContext(
                                    requestParameters.userContext,
                                    requestParameters.documentFormat,
                                ),
                            },
                        },
                        {
                            signal: abortController.signal,
                            headers: {
                                Accept: "text/event-stream",
                            },
                            onDownloadProgress: (evt) => {
                                if (ended) {
                                    return;
                                }
                                const request = evt.event?.target as XMLHttpRequest | undefined;
                                if (!request) {
                                    return;
                                }

                                responseTraceId =
                                    responseTraceId ??
                                    request.getResponseHeader("x-gdc-trace-id") ??
                                    undefined;

                                const data = request.responseText.slice(lastLoaded);
                                lastLoaded += data.length;
                                controller.enqueue(data);
                            },
                        },
                    );
                })
                    .then((response) => {
                        if (ended) {
                            return;
                        }
                        ended = true;
                        responseTraceId = responseTraceId ?? response.headers?.["x-gdc-trace-id"];
                        controller.close();
                    })
                    .catch((error) => {
                        if (ended) {
                            return;
                        }
                        ended = true;
                        // error() already ends the stream; calling close() after it throws.
                        controller.error(error);
                    });
            },
            cancel() {
                ended = true;
                abortController.abort();
            },
        });

        // Convert the text stream to a stream of server sent events using eventsource-parser lib.
        // and then to a stream of IGenAIChatEvaluation.
        return textStream
            .pipeThrough(new EventSourceParserStream())
            .pipeThrough(new ServerSentEventsDataParser())
            .pipeThrough(
                new ServerSentEventsDataConverter(this.dateNormalizer, history, () => responseTraceId),
            );
    }
}

function mapUserRequest(item: UserQuestionItem): AiSendMessageItem["content"] {
    if (typeof item === "string") {
        return {
            type: "text",
            text: item,
        };
    }
    switch (item.type) {
        case "text":
            return {
                type: "text",
                text: item.text,
            };
        case "clarifyingAnswers":
            return {
                type: "clarifyingAnswers",
                answers: item.answers,
                questionsItemId: item.questionsItemId,
            };
        default:
            throw new Error(`Unknown user request type: ${JSON.stringify(item)}`);
    }
}

/**
 * A transform stream from SSE to IGenAIChatEvaluation
 * @internal
 */
class ServerSentEventsDataParser extends TransformStream<
    EventSourceMessage,
    { type: "item" | "error" | "response_started" | "response_ended" | "interaction_step"; data: object }
> {
    constructor() {
        super({
            transform(event, controller) {
                if (
                    event.event === "item" ||
                    event.event === "error" ||
                    event.event === "response_started" ||
                    event.event === "response_ended" ||
                    event.event === "interaction_step"
                ) {
                    controller.enqueue({
                        type: event.event,
                        data: JSON.parse(event.data),
                    });
                }
            },
        });
    }
}

/**
 * A transform stream from SSE to IGenAIChatEvaluation
 * @internal
 */
class ServerSentEventsDataConverter extends TransformStream<
    { type: "item" | "error" | "response_started" | "response_ended" | "interaction_step"; data: object },
    IChatConversationItem | IChatConversationError | IChatConversationInteractionStep
> {
    constructor(
        dateNormalizer: DateNormalizer,
        history: IChatConversationItem[],
        traceIdProvider: () => string | undefined,
        locale?: FormattingLocale,
        timezone?: string,
    ) {
        const current: (IChatConversationItem | IChatConversationError)[] = [];
        super({
            transform(event, controller) {
                if (event.type === "error") {
                    controller.enqueue(
                        convertChatConversationErrorFromBackend(event.data, traceIdProvider()),
                    );
                } else if (event.type === "item" && "item" in event.data) {
                    const item = convertChatConversationItemFromBackend(
                        event.data.item as AiConversationItemResponse,
                        undefined,
                        [...history, ...current],
                        dateNormalizer,
                        locale,
                        timezone,
                    );
                    // Item is dropped (undefined) when its content type is unrecognized by
                    // this frontend version - do not enqueue anything for it.
                    if (item) {
                        current.push(item);
                        controller.enqueue(item);
                    }
                } else if (event.type === "interaction_step" && "step" in event.data) {
                    controller.enqueue(
                        convertChatConversationInteractionStepFromBackend(
                            event.data.step as AiInteractionStepResponse,
                            traceIdProvider(),
                        ),
                    );
                }
            },
        });
    }
}

/**
 * Convert SDK model user context (with ObjRef) to the API user context (with plain string IDs).
 */
function convertUserContext(
    userContext: IGenAIUserContext | undefined,
    documentFormat: GenAIPublisherDocumentFormat,
): AiSendMessageRequest["userContext"] {
    if (!userContext) {
        return undefined;
    }

    const view = {
        ...(userContext.view?.dashboard
            ? { dashboard: convertDashboardView(userContext.view.dashboard) }
            : {}),
        ...convertPublisherDocumentViewOfFormat(userContext, documentFormat),
    };

    return {
        ...convertActiveObject(userContext),
        ...(Object.keys(view).length > 0 ? { view } : {}),
        ...convertReferencedObjects(userContext),
    } as AiSendMessageRequest["userContext"];
}

// The request carries the open document only in "aac-v2": a message in another format is sent without one.
function convertPublisherDocumentViewOfFormat(
    { view }: IGenAIUserContext,
    documentFormat: GenAIPublisherDocumentFormat,
): { document?: AiUserContextPublisherDocument } {
    return documentFormat === "aac-v2" && view?.publisherDocumentV2
        ? { document: convertPublisherDocumentViewV2(view.publisherDocumentV2) }
        : {};
}

// The generated API client does not know `saveAsNewReason` yet: the regeneration of the client that brings
// it removes this widening.
type AiUserContextPublisherDocumentWithReason = AiUserContextPublisherDocument & {
    saveAsNewReason?: string;
};

function convertPublisherDocumentViewV2({
    ref,
    title,
    definition,
    saveAsNewReason,
}: IGenAIPublisherDocumentContextV2): AiUserContextPublisherDocumentWithReason {
    return {
        id: ref ? objRefToString(ref) : null,
        ...(title ? { title } : {}),
        ...(definition ? convertPublisherDocumentDefinitionV2({ ...definition, ref }) : {}),
        ...(saveAsNewReason ? { saveAsNewReason } : {}),
    };
}

function convertPublisherDocumentDefinitionV2(
    definition: IPublisherDocumentDefinitionV2,
): Pick<AiUserContextPublisherDocument, "definition"> {
    try {
        return { definition: publisherDocumentDefinitionToYamlV2(definition).json };
    } catch (error) {
        console.warn("Document cannot be written as code, sending the AI assistant only its id: ", error);
        return {};
    }
}

function convertDashboard(dash: IDashboardDefinition) {
    // Clone the dashboard object and convert its filter context
    const dashboard = structuredClone({
        ...dash,
        ...convertFilter(dash),
        ...(dash.tabs
            ? {
                  tabs: dash.tabs.map((tab) => {
                      return {
                          ...tab,
                          ...convertFilter(tab),
                      };
                  }),
              }
            : {}),
    }) as IDashboardDefinition;

    // Filter out temporary filter contexts and convert the remaining ones
    const filterContexts: (IFilterContext | IFilterContextDefinition)[] =
        (dashboard.tabs
            ?.map((tab) => tab.filterContext)
            .filter((t) => Boolean(t && !isTempFilterContext(t))) as IFilterContext[]) ?? [];

    // Add also the dashboard's filter context if it's not temporary
    if (dashboard.filterContext && !isTempFilterContext(dashboard.filterContext)) {
        filterContexts.unshift(dashboard.filterContext);
    }

    const dashboardDef = convertAnalyticalDashboard(
        dashboard,
        filterContexts[0]?.ref,
        true,
        true,
        true,
        true,
    );

    const dashboardContent = {
        id: dashboard.identifier ?? "",
        content: dashboardDef,
        title: dashboard.title,
        tags: dashboard.tags ?? [],
        description: dashboard.description,
    };
    const filterContextsContents = filterContexts
        .map((filterContext) => {
            if (!filterContext.ref) {
                return null;
            }
            return {
                id: isIdentifierRef(filterContext.ref) ? filterContext.ref.identifier : filterContext.ref.uri,
                title: filterContext.title,
                description: filterContext.description,
                content: convertFilterContextToBackend(filterContext),
            };
        })
        .filter((f) => !!f);

    const { json } = declarativeDashboardToYaml([], dashboardContent, filterContextsContents);

    return json;
}

function convertFilter<T>(
    item: T & { filterContext?: IFilterContext | ITempFilterContext | IFilterContextDefinition },
) {
    const identifier = uuidv4();
    return item.filterContext
        ? {
              filterContext: {
                  ...item.filterContext,
                  ...(item.filterContext.ref
                      ? {}
                      : {
                            identifier,
                            ref: item.filterContext.ref ?? { identifier, type: "filterContext" },
                        }),
              },
          }
        : {};
}

function convertActiveObject(userContext: IGenAIUserContext) {
    return userContext.activeObject
        ? {
              activeObject: {
                  id: objRefToString(userContext.activeObject.ref),
                  type: userContext.activeObject.type,
                  workspaceId: userContext.activeObject.workspaceId,
              },
          }
        : {};
}

function convertReferencedObjects(userContext: IGenAIUserContext) {
    return userContext.referencedObjects
        ? {
              referencedObjects: userContext.referencedObjects.map((group) => ({
                  ...(group.context
                      ? {
                            context: {
                                type: group.context.type,
                                id: objRefToString(group.context.ref),
                            },
                        }
                      : {}),
                  objects: group.objects.map((o) => ({
                      type: o.type,
                      id: objRefToString(o.ref),
                  })),
              })),
          }
        : {};
}

function convertDashboardView(dashboard: IGenAIDashboardContext) {
    const { definition, viewFilters } = convertDashboardDefinitionAndViewFilters(dashboard);
    const references = convertDashboardReferences(dashboard.references);
    return {
        ...(dashboard.isNew ? {} : { id: objRefToString(dashboard.ref) }),
        ...(dashboard.title ? { title: dashboard.title } : {}),
        ...(dashboard.activeTabId ? { activeTabId: dashboard.activeTabId } : {}),
        ...(dashboard.filters?.length
            ? {
                  filters: dashboard.filters.map(convertUserContextFilter),
              }
            : {}),
        widgets: dashboard.widgets.map(convertWidget),
        ...(definition ? { definition } : {}),
        ...(viewFilters.length ? { viewFilters } : {}),
        ...(references ? { references } : {}),
    };
}

function convertDashboardReferences(
    references: IGenAIDashboardContextReferences | undefined,
): AiUserContextDashboardReferences | undefined {
    if (!references) {
        return undefined;
    }

    const draftVisualizations = references.visualizations?.filter((insight) => insight.insight.isDraft);
    if (!draftVisualizations?.length) {
        return undefined;
    }

    const entities = buildDashboardReferenceEntities(references);
    const visualizations: object[] = [];
    for (const insight of draftVisualizations) {
        try {
            const { json } = declarativeVisualisationToYaml(entities, {
                id: objRefToString(insight.insight.ref),
                title: insight.insight.title,
                content: convertInsight(insight),
            });
            if (json) {
                visualizations.push(json);
            }
        } catch (error) {
            console.warn(
                "Failed to convert a draft dashboard visualization to AAC",
                insight.insight.identifier,
                error,
            );
        }
    }

    return visualizations.length > 0 ? { visualizations } : undefined;
}

function buildDashboardReferenceEntities(references: IGenAIDashboardContextReferences): FromEntities {
    const datasetFields = new Map<string, Record<string, unknown>>();
    for (const attribute of references.attributes ?? []) {
        if (!attribute.dataSet) {
            continue;
        }

        const datasetId = objRefToString(attribute.dataSet.ref);
        const fields = datasetFields.get(datasetId) ?? {};
        const labels = Object.fromEntries(
            attribute.displayForms.flatMap((displayForm) => {
                switch (displayForm.displayFormType) {
                    case "GDC.geo.pin_latitude":
                        return [[objRefToString(displayForm.ref), { value_type: "GEO_LATITUDE" }]];
                    case "GDC.geo.pin_longitude":
                        return [[objRefToString(displayForm.ref), { value_type: "GEO_LONGITUDE" }]];
                    default:
                        return [];
                }
            }),
        );
        fields[attribute.attribute.id] = { type: "attribute", labels };
        datasetFields.set(datasetId, fields);
    }

    const datasets = (references.datasets ?? []).map((dataset: IDataSetMetadataObject) => {
        const id = objRefToString(dataset.ref);
        return {
            id,
            type: "dataset" as const,
            path: "",
            data: {
                id,
                type: "dataset",
                fields: datasetFields.get(id) ?? {},
            } as EntityData,
        };
    });
    const dateDatasets = (references.dateDatasets ?? []).map((dateDataset) => {
        const id = objRefToString(dateDataset.dataSet.ref);
        const granularities = new Set(
            dateDataset.dateAttributes
                .map(({ granularity }) => parseGranularity(granularity))
                .filter((value): value is NonNullable<typeof value> => value !== null),
        );
        return {
            id,
            type: "date" as const,
            path: "",
            data: {
                id,
                type: "date",
                granularities: [...granularities],
            } as EntityData,
        };
    });

    return [...datasets, ...dateDatasets];
}

/**
 * The filter as the backend reads it. The title is display-only (it drives the context indicator) and the
 * backend filter models reject unknown fields, so it is left out.
 */
function convertUserContextFilter({
    title: _title,
    ...filter
}: GenAIUserContextFilter): AiVisualizationFilter {
    return filter;
}

function convertDashboardDefinitionAndViewFilters(dashboard: IGenAIDashboardContext): {
    definition: ReturnType<typeof convertDashboard> | undefined;
    viewFilters: ReturnType<typeof convertViewFilters>;
} {
    const saved = dashboard.definition as IDashboardDefinition | undefined;
    if (!saved) {
        return { definition: undefined, viewFilters: [] };
    }
    const definition = convertDashboard(saved);
    const viewFilters = dashboard.liveFilters
        ? convertViewFilters(definition, convertDashboard(withLiveFilters(saved, dashboard.liveFilters)))
        : [];
    return { definition, viewFilters };
}

/**
 * The definition with the filters on the user's screen in place of its own. Outside edit mode the saved
 * definition differs from the one on screen in its filter context items and its parameters; this puts back
 * the filters, which are all `convertViewFilters` compares, and the convertor keys, configures and groups
 * them the same way.
 */
function withLiveFilters(
    definition: IDashboardDefinition,
    live: IGenAIDashboardLiveFilters,
): IDashboardDefinition {
    const liveTabs = live.tabs ?? {};
    return {
        ...definition,
        ...(definition.filterContext && live.filters
            ? { filterContext: { ...definition.filterContext, filters: live.filters } }
            : {}),
        ...(definition.tabs
            ? {
                  tabs: definition.tabs.map((tab) => {
                      const filters = liveTabs[tab.localIdentifier];
                      return tab.filterContext && filters
                          ? { ...tab, filterContext: { ...tab.filterContext, filters } }
                          : tab;
                  }),
              }
            : {}),
    };
}

type AacFilters = AacDashboardFilters;

/**
 * One entry per filter whose value on screen differs from the saved document, keyed like that document,
 * so the assistant can keep the saved filters and offer the ones the user is looking at.
 */
function convertViewFilters(saved: AacDashboard, live: AacDashboard) {
    const scopes = live.tabs?.length
        ? live.tabs.map((tab) => ({
              tabId: tab.id as string | undefined,
              live: tab.filters,
              saved: saved.tabs?.find((savedTab) => savedTab.id === tab.id)?.filters,
          }))
        : [{ tabId: undefined, live: live.filters, saved: saved.filters }];

    return scopes.flatMap(({ tabId, live, saved }) => {
        const savedFilters = flattenFilterGroups(saved);
        return Object.entries(withSavedCommonDateKey(savedFilters, flattenFilterGroups(live)))
            .filter(([key, filter]) => !_isEqual(savedFilters[key], filter))
            .map(([key, filter]) => ({ ...(tabId ? { tabId } : {}), key, filter }));
    });
}

/**
 * The screen's common date filter under the key the saved document gives it. All time removes that filter
 * from the screen, and the convertor then emits no common date or, with a date filter config, a default one
 * under a key of its own. Both mean All time against the saved date.
 */
function withSavedCommonDateKey(saved: AacFilters, live: AacFilters): AacFilters {
    const savedKey = Object.keys(saved).find((key) => isCommonDateFilter(saved[key]));
    const liveKey = Object.keys(live).find((key) => isCommonDateFilter(live[key]));
    if (savedKey === undefined || liveKey === savedKey) {
        return live;
    }
    const { title } = saved[savedKey] as { title?: string };
    const others = Object.fromEntries(Object.entries(live).filter(([key]) => key !== liveKey));
    const allTime = { type: "date_filter" as const, ...(title ? { title } : {}) };
    return { ...others, [savedKey]: liveKey === undefined ? allTime : live[liveKey] };
}

// A common date filter applies to every date dataset, so it names none.
function isCommonDateFilter(filter: unknown): boolean {
    const candidate = filter as { type?: unknown; date?: unknown } | null | undefined;
    return candidate?.type === "date_filter" && candidate.date === undefined;
}

function flattenFilterGroups(filters: AacFilters = {}): AacFilters {
    return Object.fromEntries(
        Object.entries(filters).flatMap(([key, filter]) =>
            isFilterGroup(filter) ? Object.entries(filter.filters ?? {}) : [[key, filter]],
        ),
    );
}

// The generated schema types give a filter group no `filters`.
function isFilterGroup(filter: AacFilters[string]): filter is AacFilters[string] & { filters?: AacFilters } {
    return filter.type === "filter_group";
}

function convertWidget(w: IGenAIWidgetDescriptor): AiUserContextWidgetDescriptor {
    return {
        title: w.title,
        widgetId: objRefToString(w.widgetRef),
        widgetType: w.widgetType as AiUserContextWidgetDescriptorWidgetTypeEnum,
        ...(w.insightRef
            ? {
                  visualizationId: objRefToString(w.insightRef),
                  activeVisualizationId: objRefToString(w.insightRef),
              }
            : {}),
        ...(w.visualizations
            ? {
                  visualizationIds: w.visualizations
                      ?.map(({ insightRef }) => (insightRef ? objRefToString(insightRef) : ""))
                      .filter(Boolean),
                  visualizations: w.visualizations?.map(convertWidget),
              }
            : {}),
        ...(w.resultId ? { resultId: w.resultId } : {}),
        ...(w.content === undefined ? {} : { content: w.content }),
        ...(w.filters?.length
            ? {
                  filters: w.filters.map(convertUserContextFilter),
              }
            : {}),
    } as AiUserContextWidgetDescriptor;
}
