// (C) 2019-2026 GoodData Corporation

import { type IPagedResource } from "../common/paging.js";
import { type IWorkspaceLocalizationService } from "../localization/index.js";

import { type IWorkspaceAccessControlService } from "./accessControl/index.js";
import { type IWorkspaceAgentsService } from "./agents/index.js";
import { type IWorkspaceAnalyticsAsCodeService } from "./analyticsAsCode/index.js";
import { type IAttributeHierarchiesService } from "./attributeHierarchies/index.js";
import { type IWorkspaceAttributesService } from "./attributes/index.js";
import { type IWorkspaceAutomationService } from "./automations/index.js";
import { type IWorkspaceCatalogCollectionsService } from "./catalogCollections/index.js";
import { type IWorkspaceComputedAttributesService } from "./computedAttributes/index.js";
import { type IWorkspaceCustomApplicationSettingsService } from "./customApplicationSettings/index.js";
import { type IWorkspaceDashboardsService } from "./dashboards/index.js";
import { type IDataFiltersService } from "./dataFilter/index.js";
import { type IDateFilterConfigsQuery } from "./dateFilterConfigs/index.js";
import { type IExecutionFactory } from "./execution/index.js";
import { type IWorkspaceExportDefinitionsService } from "./exportDefinitions/index.js";
import { type IWorkspaceExportTemplatesService } from "./exportTemplates/index.js";
import { type IWorkspaceFactsService } from "./facts/index.js";
import { type IGenAIService } from "./genAI/index.js";
import { type IWorkspaceInsightsService } from "./insights/index.js";
import { type IWorkspaceKeyDriverAnalysisService } from "./keyDriverAnalysis/index.js";
import { type IWorkspaceCatalogFactory } from "./ldm/catalog.js";
import { type IWorkspaceDatasetsService } from "./ldm/datasets.js";
import { type IWorkspaceLogicalModelService } from "./ldm/model.js";
import { type IWorkspaceMeasuresService } from "./measures/index.js";
import { type IWorkspaceObjectPermissionsService } from "./objectPermissions/index.js";
import { type IWorkspaceParametersService } from "./parameters/index.js";
import { type IWorkspacePermissionsService } from "./permissions/index.js";
import { type IWorkspacePublisherService, type IWorkspacePublisherServiceV2 } from "./publisher/index.js";
import { type IReferencesService } from "./references/index.js";
import { type IWorkspaceSettingsService } from "./settings/index.js";
import { type IWorkspaceStylingService } from "./styling/index.js";
import { type IWorkspaceUserGroupsQuery } from "./userGroups/index.js";
import { type IWorkspaceUsersQuery } from "./users/index.js";

/**
 * Represents an analytical workspace hosted on a backend.
 *
 * @remarks
 * It is an entry point to various services that can be used to inspect and modify the workspace
 * and run executions to obtain analytics for the workspace.
 *
 * @public
 */
export interface IAnalyticalWorkspace {
    readonly workspace: string;

    /**
     * Returns details about the analytical workspace.
     * Throws error in case the workspace does not exist.
     *
     * @param includeParentPrefixes - Optional parameter to include parent prefixes in the workspace descriptor.
     */
    getDescriptor(includeParentPrefixes?: boolean): Promise<IWorkspaceDescriptor>;

    /**
     * Updates the details of the workspace.
     * Throws error in case the workspace does not exist.
     *
     * @param descriptor - properties to update
     */
    updateDescriptor(descriptor: IWorkspaceDescriptorUpdate): Promise<IWorkspaceDescriptor>;

    /**
     * Returns parent analytical workspace when this workspace has a parent, undefined otherwise.
     */
    getParentWorkspace(): Promise<IAnalyticalWorkspace | undefined>;

    /**
     * Returns service that can be used to query and update workspace automations.
     *
     * @alpha
     */
    automations(): IWorkspaceAutomationService;

    /**
     * Returns factory that can be used to query workspace catalog items - attributes, measures, facts and date data sets.
     */
    catalog(): IWorkspaceCatalogFactory;

    /**
     * Returns service that can be used to query and update insights.
     */
    insights(): IWorkspaceInsightsService;

    /**
     * Returns service that can be used to query and update dashboards.
     */
    dashboards(): IWorkspaceDashboardsService;

    /**
     * Returns service that can be used to work with key drivers.
     */
    keyDriverAnalysis(): IWorkspaceKeyDriverAnalysisService;

    /**
     * Returns service that can be used to query date filter configs.
     */
    dateFilterConfigs(): IDateFilterConfigsQuery;

    /**
     * Returns service that can be used to query additional attributes and attribtue display forms data, and their elements.
     */
    attributes(): IWorkspaceAttributesService;

    /**
     * Returns service that can be used to query additional measures data.
     */
    measures(): IWorkspaceMeasuresService;

    /**
     * Returns service that can be used to query additional parameters data.
     */
    parameters(): IWorkspaceParametersService;

    /**
     * Returns service that can be used to query additional facts data.
     */
    facts(): IWorkspaceFactsService;

    /**
     * Returns service that can be used to manage and query computed attributes.
     */
    computedAttributes(): IWorkspaceComputedAttributesService;

    /**
     * Returns service that can be used to query data sets defined in this workspace.
     */
    datasets(): IWorkspaceDatasetsService;

    /**
     * Returns execution factory - which is an entry point to triggering executions and thus obtaining
     * analytics from the workspace.
     */
    execution(): IExecutionFactory;

    /**
     * Returns service that can be used to query workspace users.
     */
    users(): IWorkspaceUsersQuery;

    /**
     * Returns service that can be used to query workspace user groups.
     */
    userGroups(): IWorkspaceUserGroupsQuery;

    /**
     * Returns service that can be used to query workspace permissions.
     */
    permissions(): IWorkspacePermissionsService;

    /**
     * Returns service that can be used to obtain settings that are currently in effect for the workspace.
     */
    settings(): IWorkspaceSettingsService;

    /**
     * Returns service that can be used to obtain workspace styling settings. These settings specify for instance
     * what colors should be used in the charts.
     */
    styling(): IWorkspaceStylingService;

    /**
     * Returns service that can be used to manage access control records for the workspace.
     */
    accessControl(): IWorkspaceAccessControlService;

    /**
     * Returns service that manages per-object access for catalog attributes, facts and labels.
     * @alpha
     */
    objectPermissions(): IWorkspaceObjectPermissionsService;

    /**
     * Returns service that operates over attribute hierarchies
     * @alpha
     */
    attributeHierarchies(): IAttributeHierarchiesService;

    /**
     * Returns service that can be used to query AI agents available in this workspace.
     *
     * @alpha
     */
    agents(): IWorkspaceAgentsService;

    /**
     * Returns service that operates over export definitions
     * @alpha
     */
    exportDefinitions(): IWorkspaceExportDefinitionsService;

    /**
     * Returns service that operates over Data Filters.
     * @alpha
     */
    dataFilters(): IDataFiltersService;

    /**
     * Returns service that reads and changes the logical data model.
     * @alpha
     */
    logicalModel(): IWorkspaceLogicalModelService;

    /**
     * Returns service that manages the settings that applications store in the workspace.
     * @alpha
     */
    customApplicationSettings(): IWorkspaceCustomApplicationSettingsService;

    /**
     * Returns service that provisions the workspace from analytics-as-code documents.
     * @alpha
     */
    analyticsAsCode(): IWorkspaceAnalyticsAsCodeService;

    /**
     * Returns service that can be used to access GenAI services.
     * @beta
     */
    genAI(): IGenAIService;

    /**
     * Returns service that can be used to access references.
     */
    references(): IReferencesService;

    /**
     * Returns service that can be used to query workspace-level export templates for slide exports.
     *
     * @beta
     */
    exportTemplates(): IWorkspaceExportTemplatesService;

    /**
     * Returns service that can be used to manage page templates, document templates and documents.
     *
     * @alpha
     */
    publisher(): IWorkspacePublisherService;

    /**
     * Returns service that can be used to manage page templates, document templates and documents in
     * content version 2.
     *
     * @alpha
     */
    publisherV2(): IWorkspacePublisherServiceV2;

    /**
     * Returns service that reports how languages and translations are used in the workspace.
     *
     * @alpha
     */
    localization(): IWorkspaceLocalizationService;

    /**
     * Returns service that resolves catalog collections.
     *
     * @alpha
     */
    catalogCollections(): IWorkspaceCatalogCollectionsService;

    /**
     * Delete the workspace.
     *
     * @alpha
     */
    delete(): Promise<void>;
}

/**
 * Workspace descriptor contains details about the analytical workspace.
 *
 * @public
 */
export interface IWorkspaceDescriptor {
    id: string;
    title: string;
    description: string;
    isDemo?: boolean;

    /**
     * Prefix used by current workspace
     */
    prefix?: string;
    /**
     * Identifier of the parent workspace
     */
    parentWorkspace?: string;
    /**
     * Prefixes of parent workspaces
     */
    parentPrefixes?: string[];
    /**
     * Early access attribute value of the workspace
     * @deprecated - use earlyAccessValues instead
     */
    earlyAccess?: string;

    /**
     * Early access flags of the workspace
     */
    earlyAccessValues?: string[];

    /**
     * Number of child workspaces
     */
    childWorkspacesCount?: number;
}

/**
 * Workspace descriptor properties to update.
 * Optional properties can be set to null to delete the value.
 *
 * @see IWorkspaceDescriptor
 * @public
 */
export interface IWorkspaceDescriptorUpdate {
    title?: string;
    description?: string;
    prefix?: string | null;
    earlyAccess?: string | null;
    earlyAccessValues?: string[] | null;
}

/**
 * Factory providing creating queries used to get available workspaces.
 *
 * @public
 */
export interface IWorkspacesQueryFactory {
    /**
     * Creates a query for workspaces available to the specified user.
     *
     * @param userId - id of the user to retrieve workspaces for
     * @public
     */
    forUser(userId: string): IWorkspacesQuery;

    /**
     * Creates a query for workspaces available to the user currently logged in.
     *
     * @public
     */
    forCurrentUser(): IWorkspacesQuery;

    /**
     * Creates a new workspace.
     *
     * @param definition - definition of the workspace
     * @returns descriptor of the created workspace
     * @alpha
     */
    createWorkspace(definition: IWorkspaceDefinition): Promise<IWorkspaceDescriptor>;
}

/**
 * Definition of a new workspace.
 *
 * @alpha
 */
export interface IWorkspaceDefinition {
    id: string;
    title: string;
    description?: string;
    /**
     * Identifier of the parent workspace. The new workspace inherits its content.
     */
    parentWorkspace?: string;
    prefix?: string;
    earlyAccessValues?: string[];
    cacheExtraLimit?: number;
    /**
     * Data source that the workspace uses instead of the data source of its model.
     */
    dataSource?: IWorkspaceDataSourceOverride;
}

/**
 * Data source that a workspace uses instead of the data source of its model.
 *
 * @alpha
 */
export interface IWorkspaceDataSourceOverride {
    id: string;
    /**
     * Path to the schema of the data source to use.
     */
    schemaPath?: string[];
}

/**
 * Filter options for workspaces query.
 *
 * @public
 */
export interface IWorkspacesQueryFilter {
    /**
     * Filter by description of the workspace
     */
    description?: string;
    /**
     * Filter by earlyAccess property on the workspace
     */
    earlyAccess?: string;

    /**
     * Filter by entity identifiers prefix in the workspace
     */
    prefix?: string;
    /**
     * When applied, only root workspaces without a parent workspace are queried
     */
    rootWorkspacesOnly?: boolean;
}

/**
 * Additional options for workspaces query.
 *
 * @public
 */
export interface IWorkspacesQueryOptions {
    /**
     * Include count of child workspaces in the result
     */
    includeChildWorkspacesCount?: boolean;
}

/**
 * Query to retrieve available workspaces.
 *
 * @public
 */
export interface IWorkspacesQuery {
    /**
     * Sets a limit on how many items to retrieve at once.
     * @param limit - how many items to retrieve at most
     *
     * @public
     */
    withLimit(limit: number): IWorkspacesQuery;

    /**
     * Sets a number of items to skip.
     * @param offset - how many items to skip
     */
    withOffset(offset: number): IWorkspacesQuery;

    /**
     * Sets a identifier of the parent workspace to get its children, otherwise the root workspace.
     * @param workspaceId - identifier of the parent workspace
     */
    withParent(workspaceId: string | undefined): IWorkspacesQuery;

    /**
     * Sets filter of workspaces by given attributes
     * @param filter - an object of attributes and values to filter by
     * @alpha
     */
    withFilter(filter: IWorkspacesQueryFilter): IWorkspacesQuery;

    /**
     * Sets additional options for the query.
     * @param options - an object of options to modify the query behavior
     * @alpha
     */
    withOptions(options: IWorkspacesQueryOptions): IWorkspacesQuery;

    /**
     * Sets a text to search.
     * @param search - text to search
     */
    withSearch(search: string): IWorkspacesQuery;

    /**
     * Executes the query and returns the result asynchronously.
     */
    query(): Promise<IWorkspacesQueryResult>;

    /**
     * Executes the query and returns workspace descriptors in a paged result.
     * This is more efficient when you only need workspace metadata (id, title, etc.)
     * and don't need the full workspace services.
     */
    queryDescriptors(): Promise<IPagedResource<IWorkspaceDescriptor>>;

    /**
     * Executes the query and returns all workspace descriptors.
     * This is more efficient when you only need workspace metadata (id, title, etc.)
     * and don't need the full workspace services.
     */
    queryAllDescriptors(): Promise<IWorkspaceDescriptor[]>;
}

/**
 * Paged resource with results of a workspace query.
 *
 * @public
 */
export type IWorkspacesQueryResult = IPagedResource<IAnalyticalWorkspace>;
