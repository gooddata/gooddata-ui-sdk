// (C) 2026 GoodData Corporation

// oxlint-disable no-barrel-files/no-barrel-files

/**
 * Model contracts for pluggable application integration.
 *
 * @packageDocumentation
 */

export { DefaultApplicationId } from "./defaultPlatformApplications.js";

export { LIB_VERSION, LIB_DESCRIPTION, LIB_NAME } from "./__version.js";

export {
    type EmbeddingMode,
    type IApiTokenAuthCredentials,
    type IAuthCredentials,
    type IContextDeferredAuthCredentials,
    type IEffectiveSettings,
    type IJwtAuthCredentials,
    type IOrganization,
    type IOrganizationPermissions,
    type IPlatformContext,
    type IPlatformContextV1,
    type IPluggableApplicationNavigation,
    PantherTier,
    isPlatformContextV1,
    isWorkspaceScopedSettings,
} from "./platformContext.js";
export { type ILocale } from "@gooddata/sdk-model";

export {
    type IAppHeaderOptions,
    type IAppInstance,
    type KnownPluggableAppEventTypeName,
    type IDocumentTitleChangedEvent,
    type IOpenAiAssistantRequestedEvent,
    type ICloseAiAssistantRequestedEvent,
    type IOpenPricingDialogRequestedEvent,
    type IAiAssistantContextChangedEvent,
    type IHostNavigationRequest,
    type IPluggableApp,
    type AiAssistantPresentation,
    type IPluggableApplicationMountHandle,
    type IPluggableApplicationMountOptions,
    type IPluggableAppEvent,
    type IPluggableAppLogRecord,
    type IPluggableAppTelemetryCallbacks,
    type IPluggableAppTelemetryEventData,
    type IReloadPlatformContextRequestedEvent,
    type ITelemetryEventOptions,
    documentTitleChanged,
    isDocumentTitleChangedEvent,
    isOpenAiAssistantRequestedEvent,
    isCloseAiAssistantRequestedEvent,
    isOpenPricingDialogRequestedEvent,
    isAiAssistantContextChangedEvent,
    type IAiAssistantPublisherDocumentDefinitionV2,
    isAiAssistantPublisherDocumentDefinitionV2,
    isReloadPlatformContextRequestedEvent,
    openAiAssistantRequested,
    AI_CONVERSATION_URL_PARAM,
    closeAiAssistantRequested,
    openPricingDialogRequested,
    aiAssistantContextChanged,
    AiAssistantChatEventName,
    type KnownAiAssistantChatEventName,
    type IAiAssistantChatEvent,
    type IAiAssistantPublisherDocumentDefinition,
    isAiAssistantPublisherDocumentDefinition,
    type IAiAssistantDefinitionReceivedPayload,
    type IAiAssistantDefinitionReceivedChatEvent,
    isAiAssistantDefinitionReceivedChatEvent,
    AiAssistantAppEventName,
    type KnownAiAssistantAppEventName,
    type IAiAssistantAppEvent,
    type IAiAssistantPublisherDocumentSavedAppEvent,
    isAiAssistantPublisherDocumentSavedAppEvent,
    type IAiAssistantDashboardSavedAppEvent,
    isAiAssistantDashboardSavedAppEvent,
    type IAiAssistantEventSentEvent,
    aiAssistantEventSent,
    isAiAssistantEventSentEvent,
    aiAssistantPublisherDocumentSaved,
    aiAssistantDashboardSaved,
    type PluggableApplicationMount,
    PluggableAppEventType,
    type PluggableAppEventTypeName,
    reloadPlatformContextRequested,
    type TelemetryChannel,
} from "./mount.js";

export {
    type ITelemetryPropertySlot,
    type TelemetryPropertyScope,
    TELEMETRY_PROPERTIES,
} from "./telemetry/telemetryProperties.js";

export {
    type HeadlessModuleMount,
    type IHeadlessModule,
    type IHeadlessModuleMountHandle,
    type IHeadlessModuleMountOptions,
    type ITelemetryIdentity,
    type ITelemetryProvider,
    type ITelemetryProviderEventData,
    type TelemetryIdentityMode,
} from "./headless.js";

export {
    type IActiveApplicationInfo,
    type IModuleChannelHandlerContext,
    type IModuleMessage,
    type IModuleMessageSender,
    type IModuleMessaging,
    type IModuleMessagingError,
    type IModuleRequestOptions,
    type ModuleChannelHandler,
    type ModuleMessagingErrorCode,
    type ModulePostResult,
    createModuleMessagingError,
    isConventionalModuleChannelName,
    isModuleMessage,
    isModuleMessagingError,
} from "./moduleMessaging.js";

export {
    type IHostUiModule,
    type IHostUiMountHandle,
    type IHostUiMountOptions,
    type IHostUiNotification,
    type INewDeploymentAvailableHostUiNotification,
    type HostUiMount,
} from "./hostUi.js";
