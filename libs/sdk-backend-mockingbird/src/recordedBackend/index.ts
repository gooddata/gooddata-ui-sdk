// (C) 2019-2026 GoodData Corporation

import {
    DummyChatConversations,
    DummySemanticSearchQueryBuilder,
    InMemoryPaging,
} from "@gooddata/sdk-backend-base";
import {
    type IAnalyticalBackend,
    type IAnalyticalWorkspace,
    type IAttributeHierarchiesService,
    type IAuthenticatedPrincipal,
    type IAuthenticationProvider,
    type IBackendCapabilities,
    type IChatConversations,
    type IDataFiltersService,
    type IDataSourcesService,
    type IDateFilterConfigsQuery,
    type IDateFilterConfigsQueryResult,
    type IEntitlements,
    type IExecutionFactory,
    type IGenAIService,
    type IGeoService,
    type ILlmProvidersQuery,
    type ILlmProvidersQueryResult,
    type IOrganization,
    type IOrganizationLlmProvidersService,
    type IOrganizationLocalizationService,
    type IOrganizationNotificationChannelService,
    type IOrganizationNotificationService,
    type IOrganizationPermissionService,
    type IOrganizationSettingsService,
    type IOrganizationStylingService,
    type IOrganizationUserService,
    type IOrganizations,
    type IPublisherDocumentsQueryResultV2,
    type IPublisherDocumentsQueryV2,
    type IReferencesService,
    type ISecuritySettingsService,
    type IUserService,
    type IUserSettingsService,
    type IUserWorkspaceSettings,
    type IWorkspaceAccessControlService,
    type IWorkspaceAgentsService,
    type IWorkspaceAnalyticsAsCodeService,
    type IWorkspaceAttributesService,
    type IWorkspaceAutomationService,
    type IWorkspaceCatalogCollectionsService,
    type IWorkspaceCatalogFactory,
    type IWorkspaceComputedAttributesService,
    type IWorkspaceCustomApplicationSettingsService,
    type IWorkspaceDashboardsService,
    type IWorkspaceDatasetsService,
    type IWorkspaceDescriptor,
    type IWorkspaceExportDefinitionsService,
    type IWorkspaceExportTemplatesService,
    type IWorkspaceFactsService,
    type IWorkspaceInsightsService,
    type IWorkspaceKeyDriverAnalysisService,
    type IWorkspaceLocalizationService,
    type IWorkspaceLogicalModelService,
    type IWorkspaceMeasuresService,
    type IWorkspaceObjectPermissionsService,
    type IWorkspaceParametersService,
    type IWorkspacePermissionsService,
    type IWorkspacePublisherService,
    type IWorkspacePublisherServiceV2,
    type IWorkspaceSettings,
    type IWorkspaceSettingsService,
    type IWorkspaceStylingService,
    type IWorkspaceUserGroupsQuery,
    type IWorkspaceUsersQuery,
    type IWorkspacesQueryFactory,
    NotSupported,
    type QueryMethod,
    UnexpectedResponseError,
    type ValidationContext,
} from "@gooddata/sdk-backend-spi";
import {
    DefaultPublisherPageTemplatesV1,
    type IColorPalette,
    type IColorPaletteDefinition,
    type IColorPaletteMetadataObject,
    type ICspDirective,
    type IDateFormatOverrideSetting,
    type IIpAllowlistDefinition,
    type ILlmProvider,
    type IMetricFormatOverrideSetting,
    type INotificationChannelMetadataObject,
    type IOrganizationDescriptor,
    type ISeparators,
    type ITheme,
    type IThemeDefinition,
    type IThemeMetadataObject,
    type IUser,
    type IWorkspacePermissions,
    type ObjRef,
    areObjRefsEqual,
    idRef,
    isIdentifierRef,
} from "@gooddata/sdk-model";

import { createMockGeoService } from "../geoService.js";

import { RecordedAttributeHierarchiesService } from "./attributeHierarchies.js";
import { RecordedAttributes } from "./attributes.js";
import { RecordedCatalogFactory } from "./catalog.js";
import { RecordedDashboards } from "./dashboards.js";
import { RecordedExecutionFactory } from "./execution.js";
import { RecordedFacts } from "./facts.js";
import { RecordedInsights } from "./insights.js";
import { RecordedMeasures } from "./measures.js";
import { RecordedParameters } from "./parameters.js";
import { type RecordedBackendConfig, type RecordingIndex } from "./types.js";
import {
    RecordedWorkspaceUsersQuery,
    recordedAccessControlFactory,
    recordedUserGroupsQuery,
} from "./userManagement.js";

const defaultConfig: RecordedBackendConfig = {
    hostname: "test",
};

const USER_ID = "recordedUser";
const locale = "en-US";
const separators: ISeparators = {
    thousand: ",",
    decimal: ".",
};

/**
 * @internal
 */
export const defaultRecordedBackendCapabilities: IBackendCapabilities = {
    canCalculateGrandTotals: true,
    canCalculateSubTotals: true,
    canCalculateTotals: true,
    canCalculateNativeTotals: true,
    supportsCsvUploader: true,
    supportsWidgetEntity: true,
    supportsOwners: true,
    allowsInconsistentRelations: false,
    supportsHierarchicalWorkspaces: false,
    supportsCustomColorPalettes: true,
    supportsElementsQueryParentFiltering: true,
    supportsElementUris: true,
    supportsEveryoneUserGroupForAccessControl: true,
};

/**
 * Creates new backend that will be providing recorded results to the caller. The recorded results are provided
 * to the backend in the form of RecordingIndex. This contains categorized recordings for the different service
 * calls.
 *
 * Note that:
 * - the 'tools/mock-handling' program can be used to create recordings AND the recording index.
 * - typically you want to use this recordedBackend with the recordings from the reference workspace; there
 *   is already tooling and infrastructure around populating that project
 *
 * @param index - recording index
 * @param config - backend config, for now just for compatibility sakes with the analytical backend config
 * @param capabilities - backend capabilities to use
 * @internal
 */
export function recordedBackend(
    index: RecordingIndex,
    config: RecordedBackendConfig = defaultConfig,
    capabilities = defaultRecordedBackendCapabilities,
): IAnalyticalBackend {
    const geoService = createMockGeoService(config.geoStyleSpecification);

    const backend: IAnalyticalBackend = {
        capabilities,
        config,
        onHostname(hostname: string): IAnalyticalBackend {
            return recordedBackend(index, { ...config, hostname });
        },
        withTelemetry(_component: string, _props: object): IAnalyticalBackend {
            return backend;
        },
        withCorrelation(_correlationMetadata: Record<string, string>): IAnalyticalBackend {
            return backend;
        },
        withAuthentication(_: IAuthenticationProvider): IAnalyticalBackend {
            return this;
        },
        organization(organizationId: string): IOrganization {
            return recordedOrganization(organizationId, config);
        },
        organizations(): IOrganizations {
            return recordedOrganizations(config);
        },
        currentUser(): IUserService {
            return recordedUserService(config);
        },
        workspace(id: string): IAnalyticalWorkspace {
            return recordedWorkspace(id, index, config);
        },
        workspaces(): IWorkspacesQueryFactory {
            throw new NotSupported("not supported");
        },
        authenticate(): Promise<IAuthenticatedPrincipal> {
            return Promise.resolve({ userId: USER_ID });
        },
        deauthenticate(): Promise<void> {
            return Promise.resolve();
        },
        isAuthenticated(): Promise<IAuthenticatedPrincipal | null> {
            return Promise.resolve({ userId: USER_ID });
        },
        entitlements(): IEntitlements {
            return recordedEntitlements();
        },
        dataSources(): IDataSourcesService {
            return recordedDataSourcesService();
        },
        geo(): IGeoService {
            return geoService;
        },
    };

    return backend;
}

function recordedWorkspace(
    workspace: string,
    recordings: RecordingIndex = {},
    implConfig: RecordedBackendConfig,
): IAnalyticalWorkspace {
    const insightsService = new RecordedInsights(recordings, implConfig.useRefType ?? "uri");

    return {
        workspace,
        async getDescriptor(): Promise<IWorkspaceDescriptor> {
            return Promise.resolve(recordedDescriptor(this.workspace, implConfig));
        },
        updateDescriptor(): Promise<IWorkspaceDescriptor> {
            throw new NotSupported("not supported");
        },
        getParentWorkspace(): Promise<IAnalyticalWorkspace | undefined> {
            throw new NotSupported("not supported");
        },
        keyDriverAnalysis(): IWorkspaceKeyDriverAnalysisService {
            throw new NotSupported("not supported");
        },
        execution(): IExecutionFactory {
            return new RecordedExecutionFactory(recordings, workspace, implConfig.useRefType ?? "uri");
        },
        attributes(): IWorkspaceAttributesService {
            return new RecordedAttributes(recordings, implConfig);
        },
        measures(): IWorkspaceMeasuresService {
            return new RecordedMeasures();
        },
        parameters(): IWorkspaceParametersService {
            return new RecordedParameters();
        },
        computedAttributes(): IWorkspaceComputedAttributesService {
            throw new NotSupported("not supported");
        },
        facts(): IWorkspaceFactsService {
            return new RecordedFacts();
        },
        insights(): IWorkspaceInsightsService {
            return insightsService;
        },
        dashboards(): IWorkspaceDashboardsService {
            return new RecordedDashboards(
                this.workspace,
                insightsService,
                recordings,
                implConfig.filterViews ?? [],
            );
        },
        settings(): IWorkspaceSettingsService {
            return {
                async getSettings(): Promise<IWorkspaceSettings> {
                    return Promise.resolve({
                        workspace,
                        ...implConfig.globalSettings,
                    });
                },
                async getSettingsForCurrentUser(): Promise<IUserWorkspaceSettings> {
                    return Promise.resolve({
                        userId: USER_ID,
                        workspace,
                        locale,
                        separators,
                        ...implConfig.globalSettings,
                    });
                },
                async setAlertDefault(): Promise<void> {
                    return Promise.resolve();
                },
                async setLocale(): Promise<void> {
                    return Promise.resolve();
                },
                async setMetadataLocale(): Promise<void> {
                    return Promise.resolve();
                },
                async setFormatLocale(): Promise<void> {
                    return Promise.resolve();
                },
                async deleteFormatLocale(): Promise<void> {
                    return Promise.resolve();
                },
                async setSeparators(): Promise<void> {
                    return Promise.resolve();
                },
                async setActiveLlmEndpoint(): Promise<void> {
                    return Promise.resolve();
                },
                async setActiveLlmProvider(): Promise<void> {
                    return Promise.resolve();
                },
                async setTimezone(): Promise<void> {
                    return Promise.resolve();
                },
                async setEnableTimezoneChange(): Promise<void> {
                    return Promise.resolve();
                },
                async setDateFormat(): Promise<void> {
                    return Promise.resolve();
                },
                async setWeekStart(): Promise<void> {
                    return Promise.resolve();
                },
                async setFiscalCalendar(): Promise<void> {
                    return Promise.resolve();
                },
                async setDashboardFiltersApplyMode(): Promise<void> {
                    return Promise.resolve();
                },
                async deleteDashboardFiltersApplyMode(): Promise<void> {
                    return Promise.resolve();
                },
                async setDefaultExportTemplate(): Promise<void> {
                    return Promise.resolve();
                },
                async deleteDefaultExportTemplate(): Promise<void> {
                    return Promise.resolve();
                },
                async setEnableAiOnData(): Promise<void> {
                    return Promise.resolve();
                },
                async setAiRateLimit(): Promise<void> {
                    return Promise.resolve();
                },
                async deleteAiRateLimit(): Promise<void> {
                    return Promise.resolve();
                },
                async getAiRateLimit(): Promise<undefined> {
                    return Promise.resolve(undefined);
                },
                async setConversationRetentionDays(): Promise<void> {
                    return Promise.resolve();
                },
                async deleteConversationRetentionDays(): Promise<void> {
                    return Promise.resolve();
                },
                async getConversationRetentionDays(): Promise<undefined> {
                    return Promise.resolve(undefined);
                },
                async getEnableDrillToUrlByDefault(): Promise<boolean | undefined> {
                    return Promise.resolve(undefined);
                },
                async setEnableDrillToUrlByDefault(): Promise<void> {
                    return Promise.resolve();
                },
                async setEnablePartialDataResults(): Promise<void> {
                    return Promise.resolve();
                },
                async setEnableNullJoins(): Promise<void> {
                    return Promise.resolve();
                },
                async setEnableQueryTags(): Promise<void> {
                    return Promise.resolve();
                },
                async deleteEnableDrillToUrlByDefault(): Promise<void> {
                    return Promise.resolve();
                },
                async setColorPalette(): Promise<void> {
                    return Promise.resolve();
                },
                async setTheme(): Promise<void> {
                    return Promise.resolve();
                },
                async deleteColorPalette(): Promise<void> {
                    return Promise.resolve();
                },
                async deleteTheme(): Promise<void> {
                    return Promise.resolve();
                },
                async setMetricFormatOverride(_override: IMetricFormatOverrideSetting): Promise<void> {
                    return Promise.resolve();
                },
                async deleteMetricFormatOverride(): Promise<void> {
                    return Promise.resolve();
                },
                async setDateFormatOverride(_override: IDateFormatOverrideSetting): Promise<void> {
                    return Promise.resolve();
                },
                async deleteDateFormatOverride(): Promise<void> {
                    return Promise.resolve();
                },
                async getDateFormatOverride(): Promise<IDateFormatOverrideSetting | undefined> {
                    return Promise.resolve(undefined);
                },
                async getFormatLocale(): Promise<string | undefined> {
                    return Promise.resolve(undefined);
                },
                async setActiveCalendars(): Promise<void> {
                    return Promise.resolve();
                },
                async getExportCsvCustomDelimiter(): Promise<string | undefined> {
                    return Promise.resolve(undefined);
                },
                async setExportCsvCustomDelimiter(): Promise<void> {
                    return Promise.resolve();
                },
                async deleteExportCsvCustomDelimiter(): Promise<void> {
                    return Promise.resolve();
                },
            };
        },
        styling(): IWorkspaceStylingService {
            // Preserve the input identity so create→update round-trips keep a stable id/ref.
            const resolveTheme = (theme: IThemeDefinition): Promise<IThemeMetadataObject> => {
                const id =
                    theme.ref && isIdentifierRef(theme.ref)
                        ? theme.ref.identifier
                        : (theme.id ?? "workspace_theme_id");
                return Promise.resolve({
                    type: "theme",
                    id,
                    title: theme.title ?? "Workspace Theme 1",
                    description: "",
                    production: true,
                    deprecated: false,
                    unlisted: false,
                    ref: idRef(id, "workspaceTheme"),
                    uri: `${id}_uri`,
                    theme: theme.theme,
                });
            };

            const resolveColorPalette = (
                colorPalette: IColorPaletteDefinition,
            ): Promise<IColorPaletteMetadataObject> => {
                const id =
                    colorPalette.ref && isIdentifierRef(colorPalette.ref)
                        ? colorPalette.ref.identifier
                        : (colorPalette.id ?? "workspace_color_palette_id");
                return Promise.resolve({
                    type: "colorPalette",
                    id,
                    title: colorPalette.title ?? "Workspace Color Palette 1",
                    description: "",
                    production: true,
                    deprecated: false,
                    unlisted: false,
                    ref: idRef(id, "workspaceColorPalette"),
                    uri: `${id}_uri`,
                    colorPalette: colorPalette.colorPalette,
                });
            };

            return {
                async getColorPalette(): Promise<IColorPalette> {
                    return Promise.resolve(implConfig.globalPalette ?? []);
                },
                async getTheme(): Promise<ITheme> {
                    return Promise.resolve(implConfig.theme ?? {});
                },
                async getActiveTheme(): Promise<ObjRef | undefined> {
                    return Promise.resolve(undefined);
                },
                async setActiveTheme(): Promise<void> {
                    return Promise.resolve(undefined);
                },
                async getActiveColorPalette(): Promise<ObjRef | undefined> {
                    return Promise.resolve(undefined);
                },
                async setActiveColorPalette(): Promise<void> {
                    return Promise.resolve(undefined);
                },
                clearActiveColorPalette(): Promise<void> {
                    return Promise.resolve(undefined);
                },
                clearActiveTheme(): Promise<void> {
                    return Promise.resolve(undefined);
                },
                getThemes(): Promise<IThemeMetadataObject[]> {
                    return Promise.resolve([]);
                },
                getAvailableThemes(): Promise<IThemeMetadataObject[]> {
                    return Promise.resolve([]);
                },
                createTheme: resolveTheme,
                updateTheme: resolveTheme,
                deleteTheme(): Promise<void> {
                    return Promise.resolve(undefined);
                },
                getColorPalettes(): Promise<IColorPaletteMetadataObject[]> {
                    return Promise.resolve([]);
                },
                getAvailableColorPalettes(): Promise<IColorPaletteMetadataObject[]> {
                    return Promise.resolve([]);
                },
                getColorPaletteByRef(): Promise<IColorPalette | undefined> {
                    return Promise.resolve(undefined);
                },
                createColorPalette: resolveColorPalette,
                updateColorPalette: resolveColorPalette,
                deleteColorPalette(): Promise<void> {
                    return Promise.resolve(undefined);
                },
            };
        },
        dateFilterConfigs(): IDateFilterConfigsQuery {
            return recordedDateFilterConfig(implConfig);
        },
        catalog(): IWorkspaceCatalogFactory {
            return new RecordedCatalogFactory(workspace, recordings, implConfig);
        },
        datasets(): IWorkspaceDatasetsService {
            throw new NotSupported("not supported");
        },
        permissions(): IWorkspacePermissionsService {
            return recordedPermissionsFactory();
        },
        users(): IWorkspaceUsersQuery {
            return new RecordedWorkspaceUsersQuery(implConfig);
        },
        userGroups(): IWorkspaceUserGroupsQuery {
            return recordedUserGroupsQuery(implConfig);
        },
        accessControl(): IWorkspaceAccessControlService {
            return recordedAccessControlFactory(implConfig);
        },
        objectPermissions(): IWorkspaceObjectPermissionsService {
            throw new NotSupported("not supported");
        },
        attributeHierarchies(): IAttributeHierarchiesService {
            return new RecordedAttributeHierarchiesService(implConfig);
        },
        agents(): IWorkspaceAgentsService {
            throw new NotSupported("not supported");
        },
        exportDefinitions(): IWorkspaceExportDefinitionsService {
            throw new NotSupported("not supported");
        },
        dataFilters(): IDataFiltersService {
            throw new NotSupported("not supported");
        },
        logicalModel(): IWorkspaceLogicalModelService {
            throw new NotSupported("not supported");
        },
        customApplicationSettings(): IWorkspaceCustomApplicationSettingsService {
            throw new NotSupported("not supported");
        },
        analyticsAsCode(): IWorkspaceAnalyticsAsCodeService {
            throw new NotSupported("not supported");
        },
        automations(): IWorkspaceAutomationService {
            throw new NotSupported("not supported");
        },
        genAI(): IGenAIService {
            return {
                getChatConversations(_options?: { isPreview?: boolean }): IChatConversations {
                    return new DummyChatConversations();
                },
                getSemanticSearchQuery: () => {
                    return new DummySemanticSearchQueryBuilder(workspace);
                },
                getLlmConfigured(): Promise<boolean> {
                    throw new NotSupported("not supported");
                },
                getActiveLlmProvider() {
                    throw new NotSupported("not supported");
                },
                getMemoryItems: () => {
                    throw new NotSupported("not supported");
                },
                getAnalyticsCatalog() {
                    throw new NotSupported("not supported");
                },
                getSemanticQuality() {
                    throw new NotSupported("not supported");
                },
                getKnowledgeDocuments() {
                    throw new NotSupported("not supported");
                },
                summarizeDashboard() {
                    throw new NotSupported("not supported");
                },
                summarizeVisualizations() {
                    throw new NotSupported("not supported");
                },
                generateTakeaway() {
                    throw new NotSupported("not supported");
                },
            };
        },
        references(): IReferencesService {
            return {
                getReferences() {
                    return Promise.resolve({
                        nodes: [],
                        edges: [],
                    });
                },
                getAllReferences() {
                    return Promise.resolve({
                        nodes: [],
                        edges: [],
                    });
                },
            };
        },
        exportTemplates(): IWorkspaceExportTemplatesService {
            return {
                getExportTemplates: () => Promise.resolve([]),
                getExportTemplate: (ref) => Promise.resolve({ ref, name: "" }),
                createExportTemplate: (template) =>
                    Promise.resolve({ ref: idRef("recordedExportTemplate"), ...template }),
                patchExportTemplate: (ref, template) => Promise.resolve({ ref, name: "", ...template }),
                deleteExportTemplate: () => Promise.resolve(),
            };
        },
        publisher(): IWorkspacePublisherService {
            return {
                getPageTemplates: () => Promise.resolve([...DefaultPublisherPageTemplatesV1]),
                getPageTemplate: (ref) => {
                    const page = DefaultPublisherPageTemplatesV1.find((candidate) =>
                        areObjRefsEqual(candidate.ref, ref),
                    );
                    if (!page) {
                        throw new UnexpectedResponseError("Report page not found", 404, {});
                    }
                    return Promise.resolve(page);
                },
                createPageTemplate: (page) => Promise.resolve({ ...page, ref: idRef("recordedReportPage") }),
                updatePageTemplate: (page) => {
                    if (
                        DefaultPublisherPageTemplatesV1.some((candidate) =>
                            areObjRefsEqual(candidate.ref, page.ref),
                        )
                    ) {
                        throw new NotSupported("Default page templates cannot be updated.");
                    }
                    return Promise.resolve(page);
                },
                deletePageTemplate: (ref) => {
                    if (
                        DefaultPublisherPageTemplatesV1.some((candidate) =>
                            areObjRefsEqual(candidate.ref, ref),
                        )
                    ) {
                        throw new NotSupported("Default page templates cannot be deleted.");
                    }
                    return Promise.resolve();
                },
                getDocumentTemplates: () => Promise.resolve([]),
                getDocumentTemplate: () => {
                    throw new UnexpectedResponseError("Report template not found", 404, {});
                },
                createDocumentTemplate: (template) =>
                    Promise.resolve({ ...template, ref: idRef("recordedReportTemplate") }),
                updateDocumentTemplate: (template) => Promise.resolve(template),
                deleteDocumentTemplate: () => Promise.resolve(),
                getDocuments: () => Promise.resolve([]),
                hasDocuments: () => Promise.resolve(false),
                getDocument: () => {
                    throw new UnexpectedResponseError("Report not found", 404, {});
                },
                createDocument: (publisherDocument) =>
                    Promise.resolve({ ...publisherDocument, ref: idRef("recordedReport") }),
                updateDocument: (publisherDocument) => Promise.resolve(publisherDocument),
                deleteDocument: () => Promise.resolve(),
                exportDocumentToPdf: () =>
                    Promise.resolve({
                        uri: "/example/export.pdf",
                        objectUrl: "blob:/01345454545454",
                        fileName: "export.pdf",
                    }),
            };
        },
        publisherV2(): IWorkspacePublisherServiceV2 {
            return {
                getPageTemplates: () => Promise.resolve([]),
                getPageTemplate: () =>
                    Promise.reject(new UnexpectedResponseError("Page template not found", 404, {})),
                createPageTemplate: (template) =>
                    Promise.resolve({ ...template, ref: idRef("recordedPageTemplate", "pageTemplate") }),
                updatePageTemplate: (template) => Promise.resolve(template),
                deletePageTemplate: () => Promise.resolve(),
                getDocumentTemplates: () => Promise.resolve([]),
                getDocumentTemplate: () =>
                    Promise.reject(new UnexpectedResponseError("Document template not found", 404, {})),
                createDocumentTemplate: (template) =>
                    Promise.resolve({
                        ...template,
                        ref: idRef("recordedDocumentTemplate", "documentTemplate"),
                    }),
                updateDocumentTemplate: (template) => Promise.resolve(template),
                deleteDocumentTemplate: () => Promise.resolve(),
                getDocuments: () => Promise.resolve([]),
                getDocumentsQuery: () => new RecordedPublisherDocumentsQuery(),
                getDocument: () => Promise.reject(new UnexpectedResponseError("Document not found", 404, {})),
                createDocument: (publisherDocument) =>
                    Promise.resolve({ ...publisherDocument, ref: idRef("recordedDocument", "document") }),
                updateDocument: (publisherDocument) => Promise.resolve(publisherDocument),
                updateDocumentMeta: () =>
                    Promise.reject(new UnexpectedResponseError("Document not found", 404, {})),
                deleteDocument: () => Promise.resolve(),
                exportDocumentToPdf: () =>
                    Promise.resolve({
                        uri: "/example/export.pdf",
                        objectUrl: "blob:/01345454545454",
                        fileName: "export.pdf",
                    }),
            };
        },
        localization(): IWorkspaceLocalizationService {
            return recordedLocalizationService();
        },
        catalogCollections(): IWorkspaceCatalogCollectionsService {
            return { resolveCollection: () => Promise.resolve({ availableCollections: [] }) };
        },
        delete(): Promise<void> {
            return Promise.resolve();
        },
    };
}

function recordedEntitlements(): IEntitlements {
    return {
        resolveEntitlements: () => {
            return Promise.resolve([]);
        },
    };
}

class RecordedLlmProvidersQuery implements ILlmProvidersQuery {
    public withSize(_size: number): ILlmProvidersQuery {
        return this;
    }

    public withPage(_page: number): ILlmProvidersQuery {
        return this;
    }

    public withSorting(_sort: string[]): ILlmProvidersQuery {
        return this;
    }

    public query(): Promise<ILlmProvidersQueryResult> {
        return Promise.resolve(new InMemoryPaging([]));
    }

    public queryAll(): Promise<ILlmProvider[]> {
        return Promise.resolve([]);
    }
}

class RecordedPublisherDocumentsQuery implements IPublisherDocumentsQueryV2 {
    public withSize(_size: number): IPublisherDocumentsQueryV2 {
        return this;
    }

    public withPage(_page: number): IPublisherDocumentsQueryV2 {
        return this;
    }

    public withFilter(_filter: unknown): IPublisherDocumentsQueryV2 {
        return this;
    }

    public withSorting(_sort: string[]): IPublisherDocumentsQueryV2 {
        return this;
    }

    public withOrigin(_origin: string): IPublisherDocumentsQueryV2 {
        return this;
    }

    public withMethod(_method: QueryMethod): IPublisherDocumentsQueryV2 {
        return this;
    }

    public query(): Promise<IPublisherDocumentsQueryResultV2> {
        return Promise.resolve(new InMemoryPaging([]));
    }
}

function recordedOrganization(organizationId: string, implConfig: RecordedBackendConfig): IOrganization {
    const scopeFactory =
        implConfig.securitySettingsOrganizationScope === undefined
            ? (organizationId: string) => `/gdc/domains/${organizationId}`
            : implConfig.securitySettingsOrganizationScope;
    return {
        organizationId,
        getDescriptor(): Promise<IOrganizationDescriptor> {
            return Promise.resolve({
                id: organizationId,
                title: "mock organization",
            });
        },
        updateDescriptor(): Promise<IOrganizationDescriptor> {
            return Promise.resolve({
                id: organizationId,
                title: "mock organization",
            });
        },
        securitySettings(): ISecuritySettingsService {
            return {
                scope: scopeFactory(organizationId),
                isUrlValid(url: string, context: ValidationContext): Promise<boolean> {
                    if (implConfig.securitySettingsUrlValidator !== undefined) {
                        return Promise.resolve(implConfig.securitySettingsUrlValidator(url, context));
                    }
                    return Promise.resolve(true);
                },
                isDashboardPluginUrlValid(url: string, workspace: string): Promise<boolean> {
                    if (implConfig.securitySettingsPluginUrlValidator !== undefined) {
                        return Promise.resolve(implConfig.securitySettingsPluginUrlValidator(url, workspace));
                    }
                    return Promise.resolve(true);
                },
            };
        },
        styling(): IOrganizationStylingService {
            const resolveTheme = (theme: IThemeDefinition): Promise<IThemeMetadataObject> => {
                return Promise.resolve({
                    type: "theme",
                    id: "theme_id",
                    title: "Theme 1",
                    description: "",
                    production: true,
                    deprecated: false,
                    unlisted: false,
                    ref: idRef("theme_id"),
                    uri: "theme_uri",
                    theme: theme.theme,
                });
            };

            const resolveColorPalette = (
                colorPalette: IColorPaletteDefinition,
            ): Promise<IColorPaletteMetadataObject> =>
                Promise.resolve({
                    type: "colorPalette",
                    id: "color_palette_id",
                    title: "Color Palette 1",
                    description: "",
                    production: true,
                    deprecated: false,
                    unlisted: false,
                    ref: idRef("color_palette_id"),
                    uri: "color_palette_uri",
                    colorPalette: colorPalette.colorPalette,
                });

            return {
                getTheme: () => Promise.resolve(implConfig.theme ?? {}),
                getThemes: () => Promise.resolve([]),
                getActiveTheme: () => Promise.resolve(undefined),
                setActiveTheme: () => Promise.resolve(),
                clearActiveTheme: () => Promise.resolve(),
                createTheme: resolveTheme,
                updateTheme: resolveTheme,
                deleteTheme: () => Promise.resolve(),
                getColorPalettes: () => Promise.resolve([]),
                getActiveColorPalette: () => Promise.resolve(undefined),
                setActiveColorPalette: () => Promise.resolve(),
                clearActiveColorPalette: () => Promise.resolve(),
                createColorPalette: resolveColorPalette,
                updateColorPalette: resolveColorPalette,
                deleteColorPalette: () => Promise.resolve(),
            };
        },
        settings(): IOrganizationSettingsService {
            return {
                setWhiteLabeling: () => Promise.resolve(),
                setLocale: () => Promise.resolve(),
                setMetadataLocale: () => Promise.resolve(),
                setFormatLocale: () => Promise.resolve(),
                deleteFormatLocale: () => Promise.resolve(),
                setSeparators: () => Promise.resolve(),
                setActiveLlmEndpoint: () => Promise.resolve(),
                setActiveLlmProvider: () => Promise.resolve(),
                deleteActiveLlmEndpoint: () => Promise.resolve(),
                deleteActiveLlmProvider: () => Promise.resolve(),
                setTimezone: () => Promise.resolve(),
                setEnableTimezoneChange: () => Promise.resolve(),
                setDateFormat: () => Promise.resolve(),
                setWeekStart: () => Promise.resolve(),
                setFiscalCalendar: () => Promise.resolve(),
                getSettings: () => Promise.resolve({}),
                setTheme: () => Promise.resolve(),
                setColorPalette: () => Promise.resolve(),
                setOpenAiConfig: () => Promise.resolve(),
                setDashboardFiltersApplyMode: () => Promise.resolve(),
                setDefaultExportTemplate: () => Promise.resolve(),
                deleteDefaultExportTemplate: () => Promise.resolve(),
                setEnableAiOnData: () => Promise.resolve(),
                setAiRateLimit: () => Promise.resolve(),
                deleteAiRateLimit: () => Promise.resolve(),
                getAiRateLimit: () => Promise.resolve(undefined),
                setConversationRetentionDays: () => Promise.resolve(),
                setConversationExplorer: () => Promise.resolve(),
                getMetadataLocale: () => Promise.resolve(undefined),
                getDataLocale: () => Promise.resolve(undefined),
                getEmbeddingOrigins: () => Promise.resolve({}),
                setEmbeddingOrigins: () => Promise.resolve(),
                setEnableDrillToUrlByDefault: () => Promise.resolve(),
                setEnablePartialDataResults: () => Promise.resolve(),
                setEnableNullJoins: () => Promise.resolve(),
                setEnableQueryTags: () => Promise.resolve(),
                setAlertDefault: () => Promise.resolve(),
                deleteTheme: () => Promise.resolve(),
                deleteColorPalette: () => Promise.resolve(),
                setAttachmentSizeLimit: () => Promise.resolve(),
                setMaxZoomLevel: () => Promise.resolve(),
                setMetricFormatOverride: () => Promise.resolve(),
                setDateFormatOverride: () => Promise.resolve(),
                deleteDateFormatOverride: () => Promise.resolve(),
                getDateFormatOverride: () => Promise.resolve(undefined),
                setActiveCalendars: () => Promise.resolve(),
                setExportCsvCustomDelimiter: () => Promise.resolve(),
                deleteExportCsvCustomDelimiter: () => Promise.resolve(),
                setGeoIconSheet: () => Promise.resolve(),
                deleteGeoIconSheet: () => Promise.resolve(),
            };
        },
        notificationChannels(): IOrganizationNotificationChannelService {
            return {
                testNotificationChannel: () =>
                    Promise.resolve({
                        successful: true,
                    }),
                getNotificationChannel: () => Promise.resolve({} as INotificationChannelMetadataObject),
                createNotificationChannel: () => Promise.resolve({} as INotificationChannelMetadataObject),
                updateNotificationChannel: () => Promise.resolve({} as INotificationChannelMetadataObject),
                deleteNotificationChannel: () => Promise.resolve(),
                getNotificationChannelsQuery: () => {
                    throw new NotSupported("not supported");
                },
            };
        },
        notifications(): IOrganizationNotificationService {
            return {
                markNotificationAsRead: () => Promise.reject(new NotSupported("not supported")),
                markAllNotificationsAsRead: () => Promise.reject(new NotSupported("not supported")),
                getNotificationsQuery: () => {
                    throw new NotSupported("not supported");
                },
            };
        },
        permissions(): IOrganizationPermissionService {
            return {
                getOrganizationPermissionForUser: () => Promise.resolve([]),
                getOrganizationPermissionForUserGroup: () => Promise.resolve([]),
                updateOrganizationPermissions: () => Promise.resolve(),
                getPermissionsForUser: () =>
                    Promise.resolve({ workspacePermissions: [], dataSourcePermissions: [] }),
                getPermissionsForUserGroup: () =>
                    Promise.resolve({ workspacePermissions: [], dataSourcePermissions: [] }),
                assignPermissions: () => Promise.resolve(),
                revokePermissions: () => Promise.resolve(),
            };
        },
        users(): IOrganizationUserService {
            return {
                createUser: () => {
                    throw new NotSupported("not supported");
                },
                getUsersQuery: () => {
                    throw new NotSupported("not supported");
                },
                getUserGroupsQuery: () => {
                    throw new NotSupported("not supported");
                },
                addUsersToUserGroups: () => Promise.resolve(),
                createUserGroup: () => Promise.resolve(),
                deleteUsers: () => Promise.resolve(),
                deleteUserGroups: () => Promise.resolve(),
                getUser: () => Promise.resolve(undefined),
                getUserGroup: () => Promise.resolve(undefined),
                getUserGroups: () => Promise.resolve([]),
                getUserGroupsOfUser: () => Promise.resolve([]),
                getUsersOfUserGroup: () => Promise.resolve([]),
                getUsers: () => Promise.resolve([]),
                getUsersSummary: () => Promise.resolve([]),
                getUsersByEmail: () => Promise.resolve([]),
                getUserLocalizationSettings: () => Promise.resolve({}),
                setUserLocalizationSetting: () => Promise.resolve(),
                removeUsersFromUserGroups: () => Promise.resolve(),
                updateUser: () => Promise.resolve(),
                updateUserGroup: () => Promise.resolve(),
                inviteUser: () => Promise.resolve(),
            };
        },
        automations: () => {
            return {
                getAutomationsQuery: () => {
                    throw new NotSupported("not supported");
                },
                deleteAutomation: () => Promise.resolve(),
                deleteAutomations: () => Promise.resolve(),
                pauseAutomation: () => Promise.resolve(),
                resumeAutomation: () => Promise.resolve(),
                pauseAutomations: () => Promise.resolve(),
                resumeAutomations: () => Promise.resolve(),
                triggerAutomation: () => Promise.resolve(),
                unsubscribeAutomation: () => Promise.resolve(),
                unsubscribeAutomations: () => Promise.resolve(),
            };
        },

        llmProviders(): IOrganizationLlmProvidersService {
            const dummyProvider: ILlmProvider = {
                id: "dummyLlmProvider",
                name: "Dummy Llm Provider",
                providerConfig: {
                    type: "openAI",
                    apiKey: "dummyApiKey",
                },
                models: [],
            };

            return {
                getCount: () => Promise.resolve(0),
                getProvidersQuery: () => new RecordedLlmProvidersQuery(),
                deleteLlmProvider: () => Promise.resolve(),
                getLlmProvider: () => Promise.resolve(dummyProvider),
                createLlmProvider: () => Promise.resolve(dummyProvider),
                updateLlmProvider: () => Promise.resolve(dummyProvider),
                patchLlmProvider: () => Promise.resolve(dummyProvider),
                testLlmProvider: () =>
                    Promise.resolve({
                        success: true,
                    }),
                listLlmProviderModels: () =>
                    Promise.resolve({
                        success: true,
                    }),
            };
        },

        agents: () => {
            return {
                getAvailableSkills: () => Promise.resolve([]),
                getAgentsQuery: () => {
                    throw new NotSupported("not supported");
                },
                getAgent: () => Promise.resolve(undefined),
                createAgent: () => {
                    throw new NotSupported("not supported");
                },
                updateAgent: () => {
                    throw new NotSupported("not supported");
                },
                patchAgent: () => {
                    throw new NotSupported("not supported");
                },
                deleteAgent: () => Promise.resolve(),
            };
        },
        genAI() {
            return {
                getKnowledgeDocuments: () => {
                    throw new NotSupported("not supported");
                },
                getMemoryItems: () => {
                    throw new NotSupported("not supported");
                },
                getObservability: () => {
                    throw new NotSupported("not supported");
                },
                getConversations: () => {
                    throw new NotSupported("not supported");
                },
            };
        },
        exportTemplates() {
            return {
                getExportTemplates: () => Promise.resolve([]),
                getExportTemplate: (ref: ObjRef) => Promise.resolve({ ref, name: "" }),
                createExportTemplate: (template) =>
                    Promise.resolve({ ref: idRef("recordedExportTemplate"), ...template }),
                patchExportTemplate: (ref: ObjRef, template) =>
                    Promise.resolve({ ref, name: "", ...template }),
                deleteExportTemplate: () => Promise.resolve(),
            };
        },
        ipAllowlists() {
            const echo = (definition: IIpAllowlistDefinition) => ({
                id: definition.id,
                allowedSources: definition.allowedSources,
                userIds: definition.userIds,
                userGroupIds: definition.userGroupIds,
                users: definition.userIds.map((id) => ({ id })),
                userGroups: definition.userGroupIds.map((id) => ({ id })),
            });
            return {
                getAll: () => Promise.resolve([]),
                create: (definition) => Promise.resolve(echo(definition)),
                update: (definition) => Promise.resolve(echo(definition)),
                delete: () => Promise.resolve(),
            };
        },
        cspDirectives() {
            return {
                getAll: () => Promise.resolve([]),
                get: (id: string) => Promise.resolve({ id, sources: [] }),
                create: (directive: ICspDirective) => Promise.resolve(directive),
                update: (directive: ICspDirective) => Promise.resolve(directive),
                delete: () => Promise.resolve(),
            };
        },
        getPlatformUsage() {
            return Promise.resolve([]);
        },
        localization() {
            return recordedLocalizationService();
        },
    };
}

function recordedDataSourcesService(): IDataSourcesService {
    return {
        getDataSourceIdentifiers: () => Promise.resolve([]),
        getDataSources: () => Promise.resolve([]),
        hasDataSources: () => Promise.resolve(false),
        getDataSource: () => Promise.reject(new NotSupported("not supported")),
        createDataSource: ({ id, name, schema, type }) => Promise.resolve({ id, name, schema, type }),
        updateDataSource: (_id, { id, name, schema, type }) => Promise.resolve({ id, name, schema, type }),
        patchDataSource: () => Promise.reject(new NotSupported("not supported")),
        deleteDataSource: () => Promise.resolve(),
        testConnection: () => Promise.resolve({ successful: true }),
        getSchemata: () => Promise.resolve([]),
        registerUploadNotification: () => Promise.resolve(),
        getDataSourceIdentifier: (id) =>
            Promise.resolve({ id, name: "", schema: "", type: "POSTGRESQL", permissions: [] }),
        scan: () => Promise.resolve({ pdm: { tables: [] }, warnings: [] }),
        scanSql: () => Promise.resolve({ columns: [] }),
        generateLogicalModel: () => Promise.resolve({}),
        files: () => ({
            upload: () => Promise.resolve(""),
            analyzeCsv: () => Promise.resolve([]),
            importCsv: () => Promise.resolve([]),
            analyzeSav: () => Promise.resolve([]),
            importSav: () => Promise.resolve([]),
            getFiles: () => Promise.resolve([]),
            deleteFiles: () => Promise.resolve(),
            getCsvManifests: () => Promise.resolve([]),
        }),
    };
}

function recordedLocalizationService(): IOrganizationLocalizationService & IWorkspaceLocalizationService {
    return {
        getUsage: () =>
            Promise.resolve({
                defaults: { LOCALE: null, METADATA_LOCALE: null, DATA_LOCALE: null },
                values: [],
            }),
        getUsageWorkspaces: () => Promise.resolve({ workspaces: [], totalCount: 0 }),
        getUsageUsers: () => Promise.resolve({ users: [], totalCount: 0 }),
        getStatistics: () => Promise.resolve({ metadata: { locales: [] }, data: { locales: [] } }),
        getIssues: () => Promise.resolve({ issues: [] }),
        getStatisticsWithWorkspaceCoverage: () =>
            Promise.resolve({ metadata: { locales: [] }, data: { locales: [] }, workspaceCoverage: [] }),
        getStatisticsWorkspaces: () => Promise.resolve({ workspaces: [], totalCount: 0 }),
        getMissingTranslations: () => Promise.resolve([]),
    };
}

function recordedOrganizations(implConfig: RecordedBackendConfig): IOrganizations {
    return {
        getCurrentOrganization(): Promise<IOrganization> {
            return Promise.resolve(recordedOrganization("mock-organization", implConfig));
        },
    };
}

// returns the same settings as the global ones
function recordedUserService(implConfig: RecordedBackendConfig): IUserService {
    return {
        async getUser(): Promise<IUser> {
            return Promise.resolve(
                implConfig.userManagement?.user ?? {
                    login: USER_ID,
                    ref: idRef(USER_ID),
                    email: "",
                    fullName: "",
                    firstName: "",
                    lastName: "",
                },
            );
        },
        async getUserWithDetails(): Promise<IUser> {
            return Promise.resolve(
                implConfig.userManagement?.user ?? {
                    login: USER_ID,
                    ref: idRef(USER_ID),
                    email: "",
                    fullName: "",
                    firstName: "",
                    lastName: "",
                },
            );
        },
        apiTokens() {
            return {
                getAll: () => Promise.resolve([]),
                create: (id: string) => Promise.resolve({ id, bearerToken: "" }),
                delete: () => Promise.resolve(),
            };
        },
        settings(): IUserSettingsService {
            return {
                getSettings: async () =>
                    Promise.resolve({
                        userId: USER_ID,
                        locale,
                        separators,
                        ...implConfig.globalSettings,
                    }),
                setLocale: () => Promise.resolve(),
                deleteLocale: () => Promise.resolve(),
                setMetadataLocale: () => Promise.resolve(),
                setFormatLocale: () => Promise.resolve(),
                deleteFormatLocale: () => Promise.resolve(),
                setSeparators: () => Promise.resolve(),
                setTheme: () => Promise.resolve(),
                deleteTheme: () => Promise.resolve(),
                setColorPalette: () => Promise.resolve(),
                deleteColorPalette: () => Promise.resolve(),
                setDateFormatOverride: () => Promise.resolve(),
                deleteDateFormatOverride: () => Promise.resolve(),
                getDateFormatOverride: () => Promise.resolve(undefined),
            };
        },
    };
}

// return true for all
function recordedPermissionsFactory(): IWorkspacePermissionsService {
    return {
        getPermissionsForCurrentUser: async (): Promise<IWorkspacePermissions> =>
            Promise.resolve({
                canAccessWorkbench: true,
                canCreateAnalyticalDashboard: true,
                canCreateReport: true,
                canAnalyzeWorkspace: true,
                canCreateVisualization: true,
                canCreateComputedAttribute: true,
                canCreateDocument: true,
                canManageVisualizations: true,
                canExecuteRaw: true,
                canExportReport: true,
                canExportTabular: true,
                canExportPdf: true,
                canInitData: true,
                canManageAnalyticalDashboard: true,
                canCreateMetric: true,
                canManageMetric: true,
                canManageProject: true,
                canManageReport: true,
                canUploadNonProductionCSV: true,
                canCreateScheduledMail: true,
                canListUsersInProject: true,
                canManageDomain: true,
                canInviteUserToProject: true,
                canRefreshData: true,
                canManageACL: true,
                canManageScheduledMail: true,
                canCreateFilterView: true,
                canCreateAutomation: true,
                canUseAiAssistant: true,
            }),
    };
}

function recordedDescriptor(workspaceId: string, implConfig: RecordedBackendConfig): IWorkspaceDescriptor {
    const { title, description, isDemo } = implConfig.workspaceDescriptor || {};

    return {
        id: workspaceId,
        title: title ?? "",
        description: description ?? "",
        isDemo: isDemo ?? false,
    };
}

function recordedDateFilterConfig(implConfig: RecordedBackendConfig): IDateFilterConfigsQuery {
    return {
        withLimit(_limit: number): IDateFilterConfigsQuery {
            return this;
        },
        withOffset(_offset: number): IDateFilterConfigsQuery {
            return this;
        },
        query(): Promise<IDateFilterConfigsQueryResult> {
            const { dateFilterConfig } = implConfig;

            return Promise.resolve(new InMemoryPaging(dateFilterConfig ? [dateFilterConfig] : []));
        },
        queryCustomDateFilterConfig(): Promise<IDateFilterConfigsQueryResult> {
            const { dateFilterConfig } = implConfig;

            return Promise.resolve(new InMemoryPaging(dateFilterConfig ? [dateFilterConfig] : []));
        },
    };
}
