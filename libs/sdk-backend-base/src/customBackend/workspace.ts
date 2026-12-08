// (C) 2019-2026 GoodData Corporation

import {
    type IAnalyticalWorkspace,
    type IAttributeHierarchiesService,
    type IDataFiltersService,
    type IDateFilterConfigsQuery,
    type IExecutionFactory,
    type IGenAIService,
    type IReferencesService,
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
    type IWorkspaceSettingsService,
    type IWorkspaceStylingService,
    type IWorkspaceUserGroupsQuery,
    type IWorkspaceUsersQuery,
    NotSupported,
} from "@gooddata/sdk-backend-spi";

import { type CustomBackendConfig, type CustomBackendState } from "./config.js";
import { CustomExecutionFactory } from "./execution.js";

/**
 * @internal
 */
export class CustomWorkspace implements IAnalyticalWorkspace {
    constructor(
        public readonly workspace: string,
        private readonly config: CustomBackendConfig,
        private readonly state: CustomBackendState,
    ) {}

    public getDescriptor(): Promise<IWorkspaceDescriptor> {
        throw new NotSupported("getting workspace descriptor is not supported");
    }

    public updateDescriptor(): Promise<IWorkspaceDescriptor> {
        throw new NotSupported("updating workspace descriptor is not supported");
    }

    public getParentWorkspace(): Promise<IAnalyticalWorkspace | undefined> {
        throw new NotSupported("getting parent workspace is not supported");
    }

    public execution(): IExecutionFactory {
        return new CustomExecutionFactory(this.workspace, this.config, this.state);
    }

    //
    // Should implement
    //

    // used by attribute filters
    public attributes(): IWorkspaceAttributesService {
        throw new NotSupported("attributes service is not supported");
    }

    // used in InsightView - implement if custom backend should support persisted insights
    public settings(): IWorkspaceSettingsService {
        throw new NotSupported("settings not supported");
    }

    // used in InsightView - implement if custom backend should support persisted insights
    public styling(): IWorkspaceStylingService {
        throw new NotSupported("styling is not supported");
    }

    //
    // Services for 'advanced' use cases - used in AD and KD.
    //
    public permissions(): IWorkspacePermissionsService {
        throw new NotSupported("permissions are not supported");
    }

    public keyDriverAnalysis(): IWorkspaceKeyDriverAnalysisService {
        throw new NotSupported("kda is not supported");
    }

    public catalog(): IWorkspaceCatalogFactory {
        throw new NotSupported("catalog is not supported");
    }

    public measures(): IWorkspaceMeasuresService {
        throw new NotSupported("measures service is not supported");
    }

    public parameters(): IWorkspaceParametersService {
        throw new NotSupported("parameters service is not supported");
    }

    public computedAttributes(): IWorkspaceComputedAttributesService {
        throw new NotSupported("computed attributes service is not supported");
    }

    public facts(): IWorkspaceFactsService {
        throw new NotSupported("measures service is not supported");
    }

    public datasets(): IWorkspaceDatasetsService {
        throw new NotSupported("data sets service is not supported");
    }

    public insights(): IWorkspaceInsightsService {
        throw new NotSupported("insights are not supported");
    }

    public dashboards(): IWorkspaceDashboardsService {
        throw new NotSupported("dashboards are not supported");
    }

    public users(): IWorkspaceUsersQuery {
        throw new NotSupported("users are not supported");
    }

    public dateFilterConfigs(): IDateFilterConfigsQuery {
        throw new NotSupported("dateFilterConfigs are not supported");
    }

    public userGroups(): IWorkspaceUserGroupsQuery {
        throw new NotSupported("user groups are not supported");
    }

    public accessControl(): IWorkspaceAccessControlService {
        throw new NotSupported("access control is not supported");
    }

    public objectPermissions(): IWorkspaceObjectPermissionsService {
        throw new NotSupported("object-level permissions are not supported");
    }

    public attributeHierarchies(): IAttributeHierarchiesService {
        throw new NotSupported("attribute hierarchy is not supported");
    }

    public agents(): IWorkspaceAgentsService {
        throw new NotSupported("agents are not supported");
    }

    public exportDefinitions(): IWorkspaceExportDefinitionsService {
        throw new NotSupported("export definitions are not supported");
    }

    public dataFilters(): IDataFiltersService {
        throw new NotSupported("data filters are not supported");
    }

    public logicalModel(): IWorkspaceLogicalModelService {
        throw new NotSupported("logical model is not supported");
    }

    public customApplicationSettings(): IWorkspaceCustomApplicationSettingsService {
        throw new NotSupported("custom application settings are not supported");
    }

    public analyticsAsCode(): IWorkspaceAnalyticsAsCodeService {
        throw new NotSupported("analytics as code is not supported");
    }

    public automations(): IWorkspaceAutomationService {
        throw new NotSupported("automations are not supported");
    }

    public genAI(): IGenAIService {
        throw new NotSupported("genAI is not supported");
    }

    public references(): IReferencesService {
        throw new NotSupported("references are not supported");
    }

    public exportTemplates(): IWorkspaceExportTemplatesService {
        throw new NotSupported("export templates are not supported");
    }

    public publisher(): IWorkspacePublisherService {
        throw new NotSupported("reports are not supported");
    }

    public publisherV2(): IWorkspacePublisherServiceV2 {
        throw new NotSupported("publisher is not supported");
    }

    public localization(): IWorkspaceLocalizationService {
        throw new NotSupported("localization is not supported");
    }

    public catalogCollections(): IWorkspaceCatalogCollectionsService {
        throw new NotSupported("catalog collections are not supported");
    }

    public delete(): Promise<void> {
        throw new NotSupported("workspace deletion is not supported");
    }
}
