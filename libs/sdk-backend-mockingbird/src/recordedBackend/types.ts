// (C) 2019-2026 GoodData Corporation

import {
    type IAnalyticalBackendConfig,
    type ICollectionItemsResult,
    type IDashboardWithReferences,
    type IGeoStyleSpecification,
    type IWorkspaceDescriptor,
    type ValidationContext,
} from "@gooddata/sdk-backend-spi";
import {
    type AccessGranteeDetail,
    type CatalogItem,
    type IAbsoluteGranularityDateFilter,
    type IAttributeDisplayFormMetadataObject,
    type IAttributeElement,
    type IAttributeFilter,
    type IAvailableAccessGrantee,
    type ICatalogAttribute,
    type ICatalogAttributeHierarchy,
    type ICatalogComputedAttribute,
    type ICatalogDateDataset,
    type ICatalogFact,
    type ICatalogGroup,
    type ICatalogMeasure,
    type IColorPalette,
    type IDashboardFilterView,
    type IDateFilter,
    type IDateFilterConfig,
    type IExecutionDefinition,
    type IInsight,
    type IMeasure,
    type IParameterizedDateFilter,
    type ISettings,
    type ITheme,
    type IUser,
    type IVisualizationClass,
    type IWorkspaceUser,
    type IWorkspaceUserGroup,
    type Identifier,
    type ObjRef,
} from "@gooddata/sdk-model";

/**
 * @internal
 */
export type RecordedRefType = "id" | "uri";

/**
 * Recorded backend allows convenient programmatic configuration of some services outcomes.
 *
 * @internal
 */
export type RecordedBackendConfig = IAnalyticalBackendConfig & {
    /**
     * Specify settings that will be returned by any settings service (e.g. workspace settings)
     */
    globalSettings?: ISettings;

    /**
     * Specify color palette to return
     */
    globalPalette?: IColorPalette;

    /**
     * Specify date filter config to return. If not specified, then the date filter config
     * resolves empty result.
     */
    dateFilterConfig?: IDateFilterConfig;

    /**
     * Specify descriptor for workspace
     */
    workspaceDescriptor?: Partial<Pick<IWorkspaceDescriptor, "title" | "description" | "isDemo">>;

    /**
     * Specify theme to return
     */
    theme?: ITheme;

    /**
     * Specify which ref type should be added to recorded entities. Recording infrastructure does not
     * store 'ref'. Instead, the recorded backend can return refs as either uri or identifier, thus allowing
     * to simulate behavior of the different backend types.
     *
     * Note: this is currently implemented for executions and insights. it is not yet supported in catalog
     *
     * Default: 'uri'
     */
    useRefType?: RecordedRefType;

    /**
     * Specify validator that returns boolean for provided URL value and validation context type.
     *
     * The backend responds with `true` for every validation request when this custom validator is not setup.
     */
    securitySettingsUrlValidator?: SecuritySettingsUrlValidator;

    /**
     * Specify validator that returns boolean for provided plugin URL value and workspace where the plugin is being loaded.
     *
     * The backend responds with `true` for every validation request when this custom validator is not setup.
     */
    securitySettingsPluginUrlValidator?: SecuritySettingsPluginUrlValidator;

    /**
     * Specify function that builds organization scope from organization ID.
     *
     * The scope accessible on `ISecuritySettingsService` is constructed as `/gdc/domains/${organizationId}`
     * when this custom factory is not setup.
     */
    securitySettingsOrganizationScope?: SecuritySettingsOrganizationScope;

    /**
     * Specify responses to the getCommonAttributes calls. The key of the map MUST be created using the {@link objRefsToStringKey} function.
     */
    getCommonAttributesResponses?: Record<string, ObjRef[]>;

    /**
     * Specify functions to apply on different types of catalog items when determining item availability.
     */
    catalogAvailability?: {
        availableAttributes?: (attributes: ICatalogAttribute[]) => ICatalogAttribute[];
        availableMeasures?: (measures: ICatalogMeasure[]) => ICatalogMeasure[];
        availableFacts?: (facts: ICatalogFact[]) => ICatalogFact[];
        availableDateDatasets?: (datasets: ICatalogDateDataset[]) => ICatalogDateDataset[];
        availableAttributeHierarchies?: (
            attributeHierarchies: ICatalogAttributeHierarchy[],
        ) => ICatalogAttributeHierarchy[];
        availableComputedAttributes?: (
            computedAttributes: ICatalogComputedAttribute[],
        ) => ICatalogComputedAttribute[];
    };

    /**
     * Specify currently authenticated user or workspace users or groups or access to the objects
     */
    userManagement?: IUserManagement;

    /**
     * Specify how attribute elements should be filtered when using limiting measures or filters.
     */
    attributeElementsFiltering?: AttributeElementsFiltering;

    /**
     * Specify how to get valid descendants for attribute elements
     */
    getValidDescendants?: (refs: ObjRef[]) => ObjRef[];

    /**
     * Provide a custom geo style specification returned by the mock geo service.
     */
    geoStyleSpecification?: IGeoStyleSpecification;

    /**
     * Specify filter views of the current user. Each dashboard returns the views that reference it.
     */
    filterViews?: IDashboardFilterView[];
};

/**
 * @internal
 */
export type IUserManagement = {
    /**
     * Specify currently authenticated user
     * Response of IUserService
     */
    user?: IUser;

    /**
     * Specify respond of Service to manage access to the objects.
     * IWorkspaceAccessControlService
     *
     */
    accessControl?: IAccessControl;

    /**
     *  Specify respond of Service to query user groups for current workspace
     *  IWorkspaceUserGroupsQuery
     */
    userGroup?: IUserGroup;

    /**
     * Specify users for current workspace
     * IWorkspaceUsersQuery
     */
    users?: IUsers;
};

/**
 * @internal
 */
export type IAccessControl = {
    accessList?: AccessGranteeDetail[];
    availableGrantees?: IAvailableAccessGrantee[];
};

/**
 * @internal
 */
export type IUserGroup = {
    userGroups?: IWorkspaceUserGroup[];
};

/**
 * @internal
 */
export type IUsers = {
    users?: IWorkspaceUser[];
};

/**
 * @internal
 */
export type RecordingIndex = {
    executions?: {
        [fp: string]: ExecutionRecording;
    };
    metadata?: {
        catalog?: CatalogRecording;
        displayForms?: Record<string, DisplayFormRecording>;
        insights?: Record<string, InsightRecording>;
        visClasses?: VisClassesRecording;
        dashboards?: Record<string, DashboardRecording>;
    };
    collectionItems?: Record<string, ICollectionItemsResult>;
};

/**
 * @internal
 */
export type ExecutionRecording = {
    scenarios?: any[];
    definition: IExecutionDefinition;
    executionResult: any;
    [dataViews: string]: any;
};

/**
 * @internal
 */
export type ScenarioRecording = {
    execution: ExecutionRecording;
    scenarioIndex: number;
};

/**
 * @internal
 */
export type DisplayFormRecording = {
    obj: IAttributeDisplayFormMetadataObject;
    elements: IAttributeElement[];
};

/**
 * @internal
 */
export type InsightRecording = {
    obj: IInsight;
};

/**
 * @internal
 */
export type CatalogRecording = {
    items: CatalogItem[];
    groups: ICatalogGroup[];
};

/**
 * @internal
 */
export type VisClassesRecording = {
    items: IVisualizationClass[];
};

/**
 * @internal
 */
export type DashboardRecording = {
    obj: IDashboardWithReferences;
};

/**
 * @internal
 */
export type SecuritySettingsUrlValidator = (url: string, context: ValidationContext) => boolean;

/**
 * @internal
 */
export type SecuritySettingsPluginUrlValidator = (url: string, workspace: string) => boolean;

/**
 * @internal
 */
export type SecuritySettingsOrganizationScope = (organizationId: string) => string;

/**
 * @internal
 */
export type AttributeElementsFilteringPredicate<T> = (
    item: IAttributeElement,
    index: number,
    scopingItem: T,
) => boolean;

/**
 * @internal
 */
export type AttributeElementsFiltering = {
    attributeFilters?: Record<Identifier, AttributeElementsFilteringPredicate<IAttributeFilter>>;
    dateFilters?: Record<
        Identifier,
        AttributeElementsFilteringPredicate<
            IDateFilter | IAbsoluteGranularityDateFilter | IParameterizedDateFilter
        >
    >;
    measures?: Record<Identifier, AttributeElementsFilteringPredicate<IMeasure>>;
};
