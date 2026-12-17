// (C) 2024-2026 GoodData Corporation

import {
    type ITigerFilterContextItem,
    SmartFunctionsAi_ResolveLlmProviders,
} from "@gooddata/api-client-tiger";
import {
    type GenAiApiGenerateTakeawayRequest,
    type GenAiApiGenerateTakeawayResponse,
    type GenAiApiSummarizeDashboardResponse,
    type GenAiApiSummarizeRequest,
    type GenAiApiSummarizeResponse,
    type GenAiApiSummarizeVisualizationsRequest,
    GenAiApi_GenerateTakeaway,
    GenAiApi_SummarizeDashboard,
    GenAiApi_SummarizeVisualizations,
} from "@gooddata/api-client-tiger/endpoints/genAI";
import type {
    IAnalyticsCatalogService,
    IChatConversations,
    IDashboardSummary,
    IDashboardSummaryRequest,
    IGenAIActiveLlmProvider,
    IGenAIService,
    IKnowledgeDocumentsService,
    IMemoryItemsService,
    IMetadataTranslationService,
    ISemanticQualityService,
    ISemanticSearchQuery,
    ITakeawayRequest,
    ITakeawayResult,
    IVisualizationsSummaryRequest,
} from "@gooddata/sdk-backend-spi";
import { type IFilter } from "@gooddata/sdk-model";

import { type DateNormalizer } from "../../../convertors/fromBackend/dateFormatting/types.js";
import {
    convertSdkFiltersToTiger,
    convertTigerToSdkFilters,
} from "../../../convertors/shared/storedFilterConverter.js";
import { convertFilter } from "../../../convertors/toBackend/afm/FilterConverter.js";
import { type TigerAuthenticatedCallGuard } from "../../../types/index.js";

import { AnalyticsCatalogService } from "./AnalyticsCatalogService.js";
import { ChatConversationsService } from "./ChatConversations.js";
import { KnowledgeDocumentsService } from "./KnowledgeDocumentsService.js";
import { MemoryItemsService } from "./MemoryItemsService.js";
import { MetadataTranslationService } from "./MetadataTranslationService.js";
import { SemanticQualityService } from "./SemanticQualityService.js";
import { SemanticSearchQuery } from "./SemanticSearchQuery.js";

export class GenAIService implements IGenAIService {
    constructor(
        private readonly authCall: TigerAuthenticatedCallGuard,
        private readonly workspaceId: string,
        private readonly dateNormalizer: DateNormalizer,
    ) {}

    getChatConversations(options?: { isPreview?: boolean }): IChatConversations {
        return new ChatConversationsService(this.authCall, this.workspaceId, this.dateNormalizer, options);
    }

    getMetadataTranslation(): IMetadataTranslationService {
        return new MetadataTranslationService(this.authCall, this.workspaceId);
    }

    getSemanticSearchQuery(): ISemanticSearchQuery {
        return new SemanticSearchQuery(this.authCall, this.workspaceId);
    }

    async getLlmConfigured(): Promise<boolean> {
        return Boolean(await this.getActiveLlmProvider());
    }

    async getActiveLlmProvider(): Promise<IGenAIActiveLlmProvider | undefined> {
        const result = await this.authCall((client) =>
            SmartFunctionsAi_ResolveLlmProviders(client.axios, client.basePath, {
                workspaceId: this.workspaceId,
            }),
        );
        const provider = result.data.data;
        if (!provider) {
            return undefined;
        }
        return { id: provider.id, title: provider.title, type: provider.type };
    }

    getKnowledgeDocuments(): IKnowledgeDocumentsService {
        return new KnowledgeDocumentsService(this.authCall, this.workspaceId);
    }

    getMemoryItems(): IMemoryItemsService {
        return new MemoryItemsService(this.authCall, this.workspaceId);
    }

    getAnalyticsCatalog(): IAnalyticsCatalogService {
        return new AnalyticsCatalogService(this.authCall, this.workspaceId);
    }

    getSemanticQuality(): ISemanticQualityService {
        return new SemanticQualityService(this.authCall, this.workspaceId);
    }

    async summarizeDashboard(
        request: IDashboardSummaryRequest,
        options?: { signal?: AbortSignal },
    ): Promise<IDashboardSummary> {
        // Only forward optional parameters the caller actually provided, so the backend applies
        // its own defaults for the rest instead of receiving explicit `undefined`s.
        const aiSummarizeRequest: GenAiApiSummarizeRequest = {
            dashboardId: request.dashboardId,
        };
        if (request.visualizations !== undefined) {
            aiSummarizeRequest.visualizations = request.visualizations;
        }
        if (request.filterContext !== undefined) {
            aiSummarizeRequest.filterContext =
                request.filterContext === null
                    ? null
                    : (convertSdkFiltersToTiger(
                          request.filterContext,
                      ) as GenAiApiSummarizeRequest["filterContext"]);
        }
        if (request.tabId !== undefined) {
            aiSummarizeRequest.tabId = request.tabId;
        }
        if (request.formatHint !== undefined) {
            aiSummarizeRequest.formatHint = request.formatHint;
        }
        if (request.excludeVisualizations !== undefined) {
            aiSummarizeRequest.excludeVisualizations = request.excludeVisualizations;
        }
        if (request.agentId !== undefined) {
            aiSummarizeRequest.agentId = request.agentId;
        }

        const response = await this.authCall((client) =>
            GenAiApi_SummarizeDashboard(
                client.axios,
                client.basePath,
                {
                    workspaceId: this.workspaceId,
                    aiSummarizeRequest,
                },
                { signal: options?.signal },
            ),
        );

        return convertDashboardSummaryResponse(response.data);
    }

    async summarizeVisualizations(
        request: IVisualizationsSummaryRequest,
        options?: { signal?: AbortSignal },
    ): Promise<IDashboardSummary> {
        const aiSummarizeVisualizationsRequest: GenAiApiSummarizeVisualizationsRequest = {
            visualizations: request.visualizations.map((visualization) =>
                typeof visualization === "string"
                    ? visualization
                    : {
                          visualizationId: visualization.visualizationId,
                          filters: convertSummaryFilters(visualization.filters),
                      },
            ),
            filterContext: convertSummaryFilters(request.filters),
        };
        if (request.formatHint !== undefined) {
            aiSummarizeVisualizationsRequest.formatHint = request.formatHint;
        }

        const response = await this.authCall((client) =>
            GenAiApi_SummarizeVisualizations(
                client.axios,
                client.basePath,
                {
                    workspaceId: this.workspaceId,
                    aiSummarizeVisualizationsRequest,
                },
                { signal: options?.signal },
            ),
        );

        return convertVisualizationsSummaryResponse(response.data);
    }

    async generateTakeaway(
        request: ITakeawayRequest,
        options?: { signal?: AbortSignal },
    ): Promise<ITakeawayResult> {
        const aiTakeawayRequest: GenAiApiGenerateTakeawayRequest = {
            data: {
                visualizations: request.visualizations.map((placement) => ({
                    visualizationId: placement.visualizationId,
                    filters: convertSummaryFilters(placement.filters),
                })),
                filterContext: convertSummaryFilters(request.filters),
            },
        };
        if (request.instructions !== undefined) {
            aiTakeawayRequest.instructions = request.instructions;
        }
        if (request.maxCharacters !== undefined) {
            aiTakeawayRequest.maxCharacters = request.maxCharacters;
        }
        if (request.agentId !== undefined) {
            aiTakeawayRequest.agentId = request.agentId;
        }

        const response = await this.authCall((client) =>
            GenAiApi_GenerateTakeaway(
                client.axios,
                client.basePath,
                {
                    workspaceId: this.workspaceId,
                    aiTakeawayRequest,
                },
                { signal: options?.signal },
            ),
        );

        return convertTakeawayResponse(response.data);
    }
}

// Cast bridges the AFM filter definitions to the generated union type of the AI API.
function convertSummaryFilters(filters: IFilter[]) {
    return filters
        .map((filter) => convertFilter(filter))
        .filter(Boolean) as GenAiApiSummarizeVisualizationsRequest["filterContext"];
}

function convertDashboardSummaryResponse(data: GenAiApiSummarizeDashboardResponse): IDashboardSummary {
    return {
        ...convertSummaryBase(data),
        filterContext: convertTigerToSdkFilters(data.filterContext as unknown as ITigerFilterContextItem[]),
        contextOmitted: data.contextOmitted,
        agentId: data.agentId ?? undefined,
    };
}

function convertVisualizationsSummaryResponse(data: GenAiApiSummarizeResponse): IDashboardSummary {
    return {
        ...convertSummaryBase(data),
        filterContext: data.filterContext as unknown as IDashboardSummary["filterContext"],
        contextOmitted: [],
    };
}

function convertSummaryBase(data: GenAiApiSummarizeResponse | GenAiApiSummarizeDashboardResponse) {
    return {
        summary: data.summary,
        visualizationsIncluded: data.visualizationsIncluded.map((v) => ({
            visualizationId: v.visualizationId,
            title: v.title,
        })),
        visualizationsExcluded: data.visualizationsExcluded.map((v) => ({
            visualizationId: v.visualizationId,
            code: v.code,
            reason: v.reason,
            title: v.title,
        })),
        generatedAt: data.generatedAt,
        tabId: data.tabId ?? undefined,
        noData: data.noData,
    };
}

function convertTakeawayResponse(data: GenAiApiGenerateTakeawayResponse): ITakeawayResult {
    return {
        takeaway: data.takeaway,
        noData: data.noData,
        generatedAt: data.generatedAt,
        agentId: data.agentId,
        contextOmitted: data.contextOmitted,
    };
}
