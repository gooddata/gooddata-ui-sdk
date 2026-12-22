// (C) 2019-2026 GoodData Corporation

// oxlint-disable no-barrel-files/no-barrel-files

/**
 * This package provides definitions of the Service Provider Interface (SPI) for the Analytical Backend.
 *
 * @remarks
 * The interface defines functionality to be implemented for a particular backend to be used in GoodData.UI.
 * The Analytical Backend SPI for GoodData Cloud and GoodData.CN (joint codename `tiger` in `@gooddata/sdk-backend-tiger`) is almost fully implemented.
 *
 * @packageDocumentation
 */
export {
    type IAnalyticalBackend,
    type IAnalyticalBackendConfig,
    type AnalyticalBackendFactory,
    type IAuthenticationContext,
    type IAuthenticatedPrincipal,
    type IAuthenticationProvider,
    type NotAuthenticatedHandler,
    type IRequestCorrelationMetadata,
    prepareExecution,
} from "./backend/index.js";

export type { IBackendCapabilities } from "./backend/capabilities.js";

export type { IUserSettings, IWorkspaceSettings, IUserWorkspaceSettings } from "./common/settings.js";
export type { UnavailableReferenceReason } from "./workspace/dashboards/unavailableReference.js";

export type { IUserService } from "./user/index.js";
export type { IUserSettingsService } from "./user/settings/index.js";
export type { IUserApiTokensService } from "./user/apiTokens/index.js";

export type {
    IPreparedExecutionOptions,
    IExecutionContext,
    IExecutionFactory,
    IPreparedExecution,
    IExecutionResult,
    IDataView,
    IForecastView,
    ExplainConfig,
    IExplainResult,
    IExplainProvider,
    ExplainType,
    IForecastResult,
    IForecastConfig,
    IAnomalyDetectionConfig,
    IAnomalyDetectionResult,
    IClusteringConfig,
    IClusteringResult,
    ICollectionItemsConfig,
    ICollectionItemsResult,
    IExecutionResultMetadata,
    IExecutionResultDataSourceMessage,
    IOutliersView,
    IOutliersConfig,
    IOutliersResult,
    IExecutionResultBinaryStreamConfig,
    ExecutionResultBinaryStreamFormat,
    IExportConfig,
    IExportResult,
    IExportPdfConfig,
    IExportAdditionalExecution,
} from "./workspace/execution/index.js";

export type { IWorkspaceSettingsService } from "./workspace/settings/index.js";
export type {
    IWorkspaceParametersService,
    IParametersQuery,
    IParametersQueryResult,
} from "./workspace/parameters/index.js";

export type { CancelableOptions, ICancelable } from "./cancelation/index.js";

export type {
    IGetInsightOptions,
    IGetVisualizationClassesOptions,
    IWorkspaceInsightsService,
    InsightOrdering,
    IInsightsQueryOptions,
    IInsightsQuery,
    IInsightsQueryResult,
    IInsightReferences,
    IInsightReferencing,
    InsightReferenceTypes,
    SupportedInsightReferenceTypes,
} from "./workspace/insights/index.js";

export type {
    ExportDefinitionOrdering,
    IExportDefinitionsQuery,
    IExportDefinitionsQueryOptions,
    IExportDefinitionsQueryResult,
    IGetExportDefinitionOptions,
    IWorkspaceExportDefinitionsService,
    ExportDefinitionQuerySortDirection,
    ExportDefinitionQuerySortProperty,
    ExportDefinitionQuerySort,
} from "./workspace/exportDefinitions/index.js";

export type { IWorkspaceExportTemplatesService } from "./workspace/exportTemplates/index.js";
export type {
    IPublisherDocumentExportPdfOptions,
    IWorkspacePublisherServiceV2,
    IPublisherDocumentMetaV2,
    IPublisherDocumentSummaryV2,
    IPublisherDocumentsOptionsV2,
    IPublisherDocumentsQueryV2,
    IPublisherDocumentsQueryResultV2,
    PublisherDocumentListItemV2,
} from "./workspace/publisher/index.js";

export {
    type IElementsQueryFactory,
    type IElementsQueryResult,
    type IElementsQuery,
    type IElementsQueryOptions,
    type IElementsQueryAttributeFilter,
    type IElementsQueryOptionsElementsByUri,
    type IElementsQueryOptionsElementsByValue,
    type IElementsQueryOptionsElementsByPrimaryDisplayFormValue,
    type ElementsQueryOptionsElementsSpecification,
    type IFilterElementsQuery,
    type FilterWithResolvableElements,
    isElementsQueryOptionsElementsByValue,
    isElementsQueryOptionsElementsByPrimaryDisplayFormValue,
    isValueBasedElementsQueryOptionsElements,
} from "./workspace/attributes/elements/index.js";

export {
    type AnalyticsCatalogGenerateTitleObjectType,
    type IAnalyticsCatalogGenerateTitleRequest,
    type IAnalyticsCatalogGenerateTitleResponse,
    type IKnowledgeDocumentsService,
    type IKnowledgeDocumentMetadata,
    type ICreateKnowledgeDocumentRequest,
    type IUpsertKnowledgeDocumentRequest,
    type IDeleteKnowledgeDocumentResponse,
    type IPatchKnowledgeDocumentRequest,
    type IKnowledgeSearchResult,
    type IKnowledgeSearchStatistics,
    type ISearchKnowledgeResponse,
    type ISearchKnowledgeOptions,
    type IListKnowledgeDocumentsOptions,
    type IKnowledgeDocumentsPage,
    type AnalyticsCatalogGenerateDescriptionObjectType,
    type IAnalyticsCatalogGenerateDescriptionRequest,
    type IAnalyticsCatalogGenerateDescriptionResponse,
    type IGenAIService,
    type IGenAIActiveLlmProvider,
    type IDashboardSummaryRequest,
    type IVisualizationsSummaryRequest,
    type IVisualizationSummaryPlacement,
    type IDashboardSummary,
    type IDashboardSummaryIncludedVisualization,
    type IDashboardSummaryExcludedVisualization,
    type ITakeawayRequest,
    type ITakeawayInstructions,
    type ITakeawayResult,
    type TakeawayContextPart,
    type GenAIAgentContextPart,
    type DashboardSummaryExclusionCode,
    type IAnalyticsCatalogService,
    type IAnalyticsCatalogTags,
    type IAnalyticsCatalogCreatedBy,
    type ISemanticSearchQuery,
    type ISemanticSearchResult,
    type ISemanticQualityService,
    type IMemoryItemsService,
    type IMemoryCreatedByUsers,
    type IMemoryItemsQuery,
    type IMemoryItemsFilterOptions,
    type IMemoryItemsQueryResult,
    type IChatConversationError,
    type IChatConversationThread,
    type IChatConversationThreadQuery,
    type IChatConversation,
    type IChatConversationCreateOptions,
    type IChatConversationItem,
    type IChatConversationItemsQuery,
    type IChatConversationItemsQueryResult,
    type GenAIInteractionStepCategory,
    type IChatConversationInteractionStep,
    type IChatConversationInteractionStepTokens,
    type IChatConversationItemDetail,
    type GenAIAppliedMemoryStrategy,
    type IChatConversationAppliedMemoryItem,
    type IChatConversationApplyMemoryDetail,
    type IChatConversationCatalogSearchDetail,
    type IChatConversationCatalogSearchMatch,
    type IChatConversationSearchedGroup,
    type IChatConversationComposeAnswerDetail,
    type IChatConversationKnowledgeSearchDetail,
    type IChatConversationKnowledgeSearchDocument,
    type IChatConversationMetricQueryDetail,
    type IChatConversationSkillRoutingDetail,
    type GenAIAnswerOutput,
    type IChatConversationFeedback,
    type IChatConversations,
    type IChatConversationContent,
    type IChatConversationMultipartContent,
    type IChatConversationKeyDriverAnalysisContent,
    type IChatConversationWhatIfContent,
    type IChatConversationReasoningContent,
    type IChatConversationMultipartPart,
    type IChatConversationToolCallContent,
    type IChatConversationTextContent,
    type IChatConversationClarifyingAnswersContent,
    type IChatConversationClarifyingQuestionsContent,
    type IChatConversationToolResultContent,
    type IChatConversationVisualisationContent,
    type IChatConversationAlertProposalContent,
    type IChatConversationSearchContent,
    type IChatConversationDashboardContent,
    type IChatConversationPublisherDocumentContentV2,
    type IChatConversationReferences,
    type IChatKdaDefinition,
    type IChatWhatIfDefinition,
    type IChatWhatIfAdjustment,
    type IChatWhatIfScenario,
    type IChatSuggestion,
    type IChatSuggestions,
    type IAlertProposal,
    type UserTextQuestionItem,
    type UserClarificationQuestionsItem,
    type UserQuestionItem,
    type IChatConversationSkillActivatedContent,
    isChatConversationError,
    isChatConversationItem,
    isChatConversationCatalogSearchDetail,
    isChatConversationInteractionStep,
    isChatConversationTextContent,
    isChatConversationReferences,
    isChatConversationReasoningContent,
    isChatConversationMultipartContent,
    isChatConversationToolCallContent,
    isChatConversationSkillActivatedContent,
    isChatConversationToolResultContent,
    isChatConversationVisualisationContent,
    isChatConversationKeyDriverAnalysisContent,
    isChatConversationWhatIfContent,
    isChatConversationSearchContent,
    isChatConversationAlertProposalContent,
    isChatConversationDashboardContent,
    isChatConversationPublisherDocumentContentV2,
    isChatConversationClarifyingQuestionsContent,
} from "./workspace/genAI/index.js";
export type {
    IMetadataTranslationJob,
    IMetadataTranslationObjectProgress,
    IMetadataTranslationProgress,
    IMetadataTranslationRequest,
    IMetadataTranslationReview,
    IMetadataTranslationService,
    IMetadataTranslationText,
    MetadataTranslationFailure,
    MetadataTranslationJobStatus,
    MetadataTranslationTextStatus,
} from "./workspace/genAI/metadataTranslation.js";

export type {
    IOrganizationAIObservabilityMetric,
    IOrganizationAIObservabilityMetricType,
    IOrganizationAIObservabilityOverview,
    IOrganizationAIObservabilityService,
    IOrganizationConversation,
    IOrganizationConversationDetail,
    IOrganizationConversationsFilter,
    IOrganizationConversationsListOptions,
    IOrganizationConversationsMetric,
    IOrganizationConversationsPage,
    IOrganizationConversationsSeriesPoint,
    IOrganizationConversationsService,
    IOrganizationConversationsSummary,
    OrganizationConversationsFeedback,
    OrganizationConversationsSort,
    IOrganizationGenAIService,
} from "./organization/genAI/index.js";

export type {
    IReferencesResult,
    IReferencesOption,
    IReferencesService,
} from "./workspace/references/index.js";

export type { IWorkspaceStylingService } from "./workspace/styling/index.js";
export {
    type AuthenticationFlow,
    type IDataTooLargeResponseBody,
    type IDataTooLargeResponseBodyLimitBreak,
    type IDataTooLargeResponseBodyStructuredDetail,
    type ErrorConverter,
    type NotAuthenticatedReason,
    AnalyticalBackendError,
    NoDataError,
    DataTooLargeError,
    TimeoutError,
    ProtectedDataError,
    UnexpectedResponseError,
    UnexpectedError,
    NotSupported,
    NotImplemented,
    NotAuthenticated,
    LimitReached,
    PermissionEscalationRefused,
    ContractExpired,
    AbortError,
    PreviousPeriodOpenRangeError,
    isAnalyticalBackendError,
    isNoDataError,
    isDataTooLargeError,
    isTimeoutError,
    isProtectedDataError,
    isUnexpectedResponseError,
    isUnexpectedError,
    isNotSupported,
    isNotImplemented,
    isNotAuthenticated,
    isLimitReached,
    isPermissionEscalationRefused,
    isContractExpired,
    isPreviousPeriodOpenRangeError,
    AnalyticalBackendErrorTypes,
    isAbortError,
    PublisherContentNotSupportedError,
    type IPublisherContentNotSupportedDetails,
    isPublisherContentNotSupportedError,
    assertPublisherEntitySupportedV2,
} from "./errors/index.js";

export type { IPagedResource } from "./common/paging.js";
export type { IUpdateMetadataObjectMetaPayload } from "./common/metadata.js";
export type { IFilterBaseOptions } from "./common/filtering.js";
export type { QueryMethod } from "./common/query.js";

export type {
    IAnalyticalWorkspace,
    IWorkspacesQuery,
    IWorkspacesQueryFactory,
    IWorkspaceDefinition,
    IWorkspaceDataSourceOverride,
    IWorkspacesQueryResult,
    IWorkspacesQueryFilter,
    IWorkspacesQueryOptions,
    IWorkspaceDescriptor,
    IWorkspaceDescriptorUpdate,
} from "./workspace/index.js";

export type { IAttributeHierarchiesService } from "./workspace/attributeHierarchies/index.js";

export type { IWorkspaceAgentsService } from "./workspace/agents/index.js";

export type { IWorkspacePermissionsService } from "./workspace/permissions/index.js";

export type {
    IWorkspaceAttributesService,
    IAttributeWithReferences,
    IAttributesQuery,
    IAttributesQueryFilterOptions,
    IAttributesQueryResult,
    IConnectedAttributesOptions,
} from "./workspace/attributes/index.js";

export type {
    IWorkspaceMeasuresService,
    IGetMeasureOptions,
    ISaveMeasureOptions,
    IMeasureReferencing,
    IMeasureKeyDrivers,
    IMeasureOverride,
    IMeasuresQueryResult,
    IMeasuresQuery,
} from "./workspace/measures/index.js";

export type { IWorkspaceFactsService, IFactsQuery, IFactsQueryResult } from "./workspace/facts/index.js";

export type {
    IWorkspaceComputedAttributesService,
    IGetComputedAttributeOptions,
    ISaveComputedAttributeOptions,
    IComputedAttributesQuery,
    IComputedAttributesQueryResult,
    IComputedAttributeReferencing,
} from "./workspace/computedAttributes/index.js";

export type {
    IWorkspaceDashboardsService,
    IGetDashboardOptions,
    IGetDashboardPluginOptions,
    IGetScheduledMailOptions,
    IWidgetAlertCount,
    SupportedDashboardReferenceTypes,
    IWidgetReferences,
    SupportedWidgetReferenceTypes,
    IDashboardReferences,
    IDashboardWithReferences,
    IUnavailableDashboardReference,
    IDashboardsQuery,
    IDashboardsQueryResult,
    IRawExportCustomOverride,
    IRawExportCustomOverrides,
    IDashboardExportPdfOptions,
    IDashboardExportRawOptions,
    IDashboardExportTimezoneOptions,
    IDashboardExportTabularOptions,
    IDashboardExportImageOptions,
    IDashboardExportPresentationOptions,
    FiltersByTab,
} from "./workspace/dashboards/index.js";
export {
    type IWidgetWithLayoutPath,
    type LayoutPath,
    isDashboardLayoutEmpty,
    layoutWidgets,
    layoutWidgetsWithPaths,
    walkLayout,
} from "./workspace/dashboards/utils.js";
export type {
    IWorkspaceUsersQuery,
    IWorkspaceUsersQueryOptions,
    IWorkspaceUsersQueryResult,
} from "./workspace/users/index.js";
export type {
    IDateFilterConfigsQuery,
    IDateFilterConfigsQueryResult,
} from "./workspace/dateFilterConfigs/index.js";

export {
    DefaultWorkspaceCatalogTypes,
    type IWorkspaceCatalogFactory,
    type IWorkspaceCatalogAvailableItemsFactory,
    type IWorkspaceCatalog,
    type IWorkspaceCatalogFactoryOptions,
    type IWorkspaceCatalogWithAvailableItems,
    type IWorkspaceCatalogWithAvailableItemsFactoryOptions,
    type IWorkspaceCatalogFactoryMethods,
    type IWorkspaceCatalogMethods,
} from "./workspace/ldm/catalog.js";

export type {
    IDatasetsQueryFilterOptions,
    IDatasetsQuery,
    IDatasetsQueryResult,
    IWorkspaceDatasetsService,
} from "./workspace/ldm/datasets.js";

export type {
    IMeasureExpressionToken,
    IObjectExpressionToken,
    IAttributeElementExpressionToken,
    ITextExpressionToken,
    ICommentExpressionToken,
    IBracketExpressionToken,
} from "./workspace/measures/measure.js";

export type { IOrganization, IOrganizations } from "./organization/index.js";
export type { IEntitlements } from "./entitlements/index.js";
export type { IDataSourcesService } from "./dataSources/index.js";
export type { IDataSourceFilesService } from "./dataSources/files.js";
export {
    GEO_ASSET_PATH,
    type GeoAssetResponseType,
    getGeoAssetPath,
    type IGeoAsset,
    type IGeoAssetOptions,
    type IGeoService,
    type IGeoStyleListItem,
    type IGeoStyleParams,
    type IGeoStyleSpecification,
    isGeoAssetUrl,
} from "./geo/index.js";
export type { ISecuritySettingsService, ValidationContext } from "./organization/securitySettings/index.js";
export type { IOrganizationStylingService } from "./organization/styling/index.js";
export type {
    IOrganizationSettingsService,
    IOrganizationEmbeddingOrigins,
} from "./organization/settings/index.js";
export type { IOrganizationExportTemplatesService } from "./organization/exportTemplates/index.js";

export type {
    IWorkspaceUserGroupsQuery,
    IWorkspaceUserGroupsQueryOptions,
    IWorkspaceUserGroupsQueryResult,
} from "./workspace/userGroups/index.js";

export type { IWorkspaceAccessControlService } from "./workspace/accessControl/index.js";
export type {
    IAvailableAssigneesPage,
    IAvailableAssigneesQueryOptions,
    IObjectPermissionsObject,
    IWorkspaceObjectPermissionsService,
} from "./workspace/objectPermissions/index.js";

export type {
    IOrganizationUserService,
    IOrganizationUsersQuery,
    IOrganizationUsersQueryResult,
    IOrganizationUserGroupsQuery,
    IOrganizationUserGroupsQueryResult,
    IUserLocalizationSettings,
} from "./organization/users/index.js";
export type {
    IOrganizationPermissionService,
    IPermissionsAssignment,
} from "./organization/permissions/index.js";
export type { IOrganizationNotificationChannelService } from "./organization/notificationChannels/index.js";
export type { IOrganizationGeoCollectionsService } from "./organization/geoCollections/index.js";
export type { IOrganizationIpAllowlistService } from "./organization/ipAllowlists/index.js";
export type { IOrganizationCspDirectivesService } from "./organization/cspDirectives/index.js";
export type {
    LocalizationSettingType,
    LocalizationUsageSource,
    ILocalizationValueContent,
    ILocalizationDefault,
    ILocalizationUsageCount,
    ILocalizationSettingUsage,
    ILocalizationValueUsage,
    ILocalizationUsage,
    ILocalizationPageQuery,
    ILocalizationUsageListQuery,
    ILocalizationResolvedValue,
    ILocalizationUsageWorkspace,
    ILocalizationUsageWorkspacesPage,
    ILocalizationUsageUser,
    ILocalizationUsageUsersPage,
    ILocalizationTranslatedLocale,
    ILocalizationStatistics,
    ILocalizationStatisticsWithWorkspaceCoverage,
    ILocalizationWorkspaceCoverage,
    ILocalizationTranslationCoverage,
    ILocalizationStatisticsWorkspace,
    ILocalizationStatisticsWorkspacesPage,
    LocalizationTextKind,
    ILocalizationMissingText,
    ILocalizationMissingObject,
    LocalizationTranslatedSettingType,
    LocalizationTranslationState,
    LocalizationIssueType,
    ILocalizationIssue,
    ILocalizationIssues,
    IOrganizationLocalizationService,
    IWorkspaceLocalizationService,
} from "./localization/index.js";
export type {
    INotificationChannelsQuery,
    INotificationChannelsQueryResult,
    INotificationChannelIdentifiersQueryResult,
} from "./organization/notificationChannels/query.js";
export type { IDataFiltersService } from "./workspace/dataFilter/index.js";

export type {
    IWorkspaceLogicalModelService,
    IDateDataset,
    IDeclarativeLogicalModelOptions,
} from "./workspace/ldm/model.js";
export type { IWorkspaceCustomApplicationSettingsService } from "./workspace/customApplicationSettings/index.js";
export type { IWorkspaceCatalogCollectionsService } from "./workspace/catalogCollections/index.js";
export type {
    AnalyticsAsCodeDocument,
    IAnalyticsAsCodeDeployOptions,
    IWorkspaceAnalyticsAsCodeService,
} from "./workspace/analyticsAsCode/index.js";

export type {
    IWorkspaceAutomationService,
    IGetAutomationOptions,
    IGetAutomationsOptions,
    IAutomationsQuery,
    IAutomationsQueryResult,
    IAutomationRawExportExecution,
    AutomationRawExportExecutions,
} from "./workspace/automations/index.js";

export type {
    IOrganizationAutomationService,
    IOrganizationAutomationsQuery,
    IOrganizationAutomationsQueryResult,
} from "./organization/automations/index.js";

export type {
    IOrganizationAgentsService,
    IAgentsQuery,
    IAgentsQueryResult,
} from "./organization/agents/index.js";

export type {
    AutomationType,
    AutomationFilterType,
    IGetAutomationsQueryOptions,
} from "./common/automations.js";

export type {
    IWorkspaceKeyDriverAnalysisService,
    IChangeAnalysisResults,
    IKeyDriver,
    IChangeAnalysisPeriod,
    IChangeAnalysisOptions,
    IChangeAnalysisDefinition,
} from "./workspace/keyDriverAnalysis/index.js";

export type {
    IOrganizationLlmProvidersService,
    ILlmProvidersQuery,
    ILlmProvidersQueryResult,
} from "./organization/llmProviders/index.js";

export type { IOrganizationNotificationService } from "./organization/notifications/index.js";
export type { INotificationsQuery, INotificationsQueryResult } from "./organization/notifications/query.js";
