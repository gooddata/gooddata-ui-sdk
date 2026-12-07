// (C) 2023-2026 GoodData Corporation

import {
    type IExecutionFactory,
    type IGeoService,
    type IOrganizationExportTemplatesService,
    type ISecuritySettingsService,
    type IUserSettingsService,
    type IWorkspaceAnalyticsAsCodeService,
    type IWorkspaceAttributesService,
    type IWorkspaceAutomationService,
    type IWorkspaceCatalogFactory,
    type IWorkspaceComputedAttributesService,
    type IWorkspaceDashboardsService,
    type IWorkspaceDatasetsService,
    type IWorkspaceExportTemplatesService,
    type IWorkspaceFactsService,
    type IWorkspaceInsightsService,
    type IWorkspaceMeasuresService,
    type IWorkspaceObjectPermissionsService,
    type IWorkspacePublisherService,
    type IWorkspacePublisherServiceV2,
    type IWorkspaceSettingsService,
} from "@gooddata/sdk-backend-spi";

/**
 * @alpha
 */
export type ExecutionDecoratorFactory = (executionFactory: IExecutionFactory) => IExecutionFactory;

/**
 * @alpha
 */
export type CatalogDecoratorFactory = (catalog: IWorkspaceCatalogFactory) => IWorkspaceCatalogFactory;

/**
 * @alpha
 */
export type SecuritySettingsDecoratorFactory = (
    securitySettings: ISecuritySettingsService,
) => ISecuritySettingsService;

/**
 * @alpha
 */
export type UserSettingsDecoratorFactory = (settings: IUserSettingsService) => IUserSettingsService;

/**
 * @alpha
 */
export type WorkspaceSettingsDecoratorFactory = (
    settings: IWorkspaceSettingsService,
    workspace: string,
) => IWorkspaceSettingsService;

/**
 * @alpha
 */
export type ComputedAttributesDecoratorFactory = (
    computedAttributes: IWorkspaceComputedAttributesService,
    workspace: string,
) => IWorkspaceComputedAttributesService;

/**
 * @alpha
 */
export type AttributesDecoratorFactory = (
    attributes: IWorkspaceAttributesService,
    workspace: string,
) => IWorkspaceAttributesService;

/**
 * @alpha
 */
export type AutomationsDecoratorFactory = (
    automations: IWorkspaceAutomationService,
    workspace: string,
) => IWorkspaceAutomationService;

/**
 * @alpha
 */
export type MeasuresDecoratorFactory = (
    measures: IWorkspaceMeasuresService,
    workspace: string,
) => IWorkspaceMeasuresService;

/**
 * @alpha
 */
export type DatasetsDecoratorFactory = (
    datasets: IWorkspaceDatasetsService,
    workspace: string,
) => IWorkspaceDatasetsService;

/**
 * @alpha
 */
export type DashboardsDecoratorFactory = (
    dashboards: IWorkspaceDashboardsService,
    workspace: string,
) => IWorkspaceDashboardsService;

/**
 * @alpha
 */
export type InsightsDecoratorFactory = (
    insights: IWorkspaceInsightsService,
    workspace: string,
) => IWorkspaceInsightsService;

/**
 * @alpha
 */
export type FactsDecoratorFactory = (
    facts: IWorkspaceFactsService,
    workspace: string,
) => IWorkspaceFactsService;

/**
 * @alpha
 */
export type GeoDecoratorFactory = (geo: IGeoService) => IGeoService;

/**
 * @alpha
 */
export type OrganizationExportTemplatesDecoratorFactory = (
    exportTemplates: IOrganizationExportTemplatesService,
    organizationId: string,
) => IOrganizationExportTemplatesService;

/**
 * @alpha
 */
export type WorkspaceExportTemplatesDecoratorFactory = (
    exportTemplates: IWorkspaceExportTemplatesService,
    workspace: string,
) => IWorkspaceExportTemplatesService;

/**
 * @alpha
 */
export type WorkspacePublisherDecoratorFactory = (
    publisher: IWorkspacePublisherService,
    workspace: string,
) => IWorkspacePublisherService;

/**
 * @alpha
 */
export type WorkspacePublisherV2DecoratorFactory = (
    publisher: IWorkspacePublisherServiceV2,
    workspace: string,
) => IWorkspacePublisherServiceV2;

/**
 * @alpha
 */
export type ObjectPermissionsDecoratorFactory = (
    objectPermissions: IWorkspaceObjectPermissionsService,
    workspace: string,
) => IWorkspaceObjectPermissionsService;

/**
 * @alpha
 */
export type AnalyticsAsCodeDecoratorFactory = (
    analyticsAsCode: IWorkspaceAnalyticsAsCodeService,
    workspace: string,
) => IWorkspaceAnalyticsAsCodeService;

/**
 * Provides factory functions for the different decorators (currently only supports execution
 * decorator). Input to each factory function is the original implementation from the wrapped backend, output
 * is whatever decorateur sees fit.
 *
 * @alpha
 */
export type DecoratorFactories = {
    execution?: ExecutionDecoratorFactory;
    catalog?: CatalogDecoratorFactory;
    securitySettings?: SecuritySettingsDecoratorFactory;
    workspaceSettings?: WorkspaceSettingsDecoratorFactory;
    userSettings?: UserSettingsDecoratorFactory;
    attributes?: AttributesDecoratorFactory;
    computedAttributes?: ComputedAttributesDecoratorFactory;
    automations?: AutomationsDecoratorFactory;
    insights?: InsightsDecoratorFactory;
    measures?: MeasuresDecoratorFactory;
    datasets?: DatasetsDecoratorFactory;
    dashboards?: DashboardsDecoratorFactory;
    facts?: FactsDecoratorFactory;
    geo?: GeoDecoratorFactory;
    organizationExportTemplates?: OrganizationExportTemplatesDecoratorFactory;
    workspaceExportTemplates?: WorkspaceExportTemplatesDecoratorFactory;
    workspacePublisher?: WorkspacePublisherDecoratorFactory;
    workspacePublisherV2?: WorkspacePublisherV2DecoratorFactory;
    objectPermissions?: ObjectPermissionsDecoratorFactory;
    analyticsAsCode?: AnalyticsAsCodeDecoratorFactory;
};
