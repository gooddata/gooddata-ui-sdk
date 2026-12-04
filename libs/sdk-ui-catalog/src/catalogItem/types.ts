// (C) 2025-2026 GoodData Corporation

import type {
    AnalyticsCatalogGenerateDescriptionObjectType,
    IAnalyticalBackend,
} from "@gooddata/sdk-backend-spi";
import type {
    AccessGranularPermission,
    CertificationStatus,
    IAttributeDisplayFormMetadataObject,
    IDataSetMetadataObject,
    IParameterDefinition,
    ISemanticConditionalFormatting,
    IdentifierRef,
    MetricType,
    ObjectOrigin,
} from "@gooddata/sdk-model";

import { type AsyncStatus } from "../async/types.js";
import type { ObjectType } from "../objectType/types.js";

/**
 * Catalog item reference.
 * @public
 */
export interface ICatalogItemRef extends IdentifierRef {
    type: ObjectType;
}

/**
 * Fields common to every catalog item variant.
 * @public
 */
export interface ICatalogItemBase extends ICatalogItemRef {
    title: string;
    description: string;
    certification?: {
        status: CertificationStatus;
        message?: string;
        certifiedAt?: Date | null;
        certifiedBy?: string;
    };
    tags: string[];
    createdBy: string;
    updatedBy: string;
    createdAt: Date | null;
    updatedAt: Date | null;
    isLocked: boolean;
    isEditable: boolean;
    isHidden?: boolean;
}

/**
 * Catalog item.
 *
 * Narrow by `item.type` before accessing type-specific fields such as
 * `visualizationType`, `dataSet`, `definition`, `format`, or `metricType`.
 * @public
 */
export type ICatalogItem =
    | ICatalogItemDashboard
    | ICatalogItemInsight
    | ICatalogItemMeasure
    | ICatalogItemParameter
    | ICatalogItemComputedAttribute
    | ICatalogItemAttribute
    | ICatalogItemFact
    | ICatalogItemDataSet
    | ICatalogItemDocument;

/**
 * Catalog item for analytical dashboards.
 * @public
 */
export interface ICatalogItemDashboard extends ICatalogItemBase {
    type: "analyticalDashboard";
}

/**
 * Catalog item for insights (visualizations).
 * @public
 */
export interface ICatalogItemInsight extends ICatalogItemBase {
    type: "insight";
    visualizationType: VisualizationType;
    /** Object-level permissions, only when the query asked for them. Undefined otherwise. */
    permissions?: AccessGranularPermission[];
}

/**
 * Visualization type
 * @public
 */
export type VisualizationType =
    | "scatter"
    | "donut"
    | "area"
    | "table"
    | "headline"
    | "column"
    | "line"
    | "treemap"
    | "pyramid"
    | "funnel"
    | "heatmap"
    | "bubble"
    | "pie"
    | "bar"
    | "combo"
    | "bullet"
    | "waterfall"
    | "dependencywheel"
    | "sankey"
    | "pushpin"
    | "repeater";

/**
 * Catalog item for measures (metrics).
 * @public
 */
export interface ICatalogItemMeasure extends ICatalogItemBase {
    type: "measure";
    isHiddenFromKda?: boolean;
    format?: string | null;
    metricType?: MetricType;
    /** Object-level permissions, only when the query asked for them. Undefined otherwise. */
    permissions?: AccessGranularPermission[];
    /**
     * Semantic-layer conditional formatting authored on this metric.
     * @alpha
     */
    conditionalFormatting?: ISemanticConditionalFormatting;
}

/**
 * Catalog item for parameters.
 * @public
 */
export interface ICatalogItemParameter extends ICatalogItemBase {
    type: "parameter";
    definition: IParameterDefinition;
}

/**
 * Catalog item for computed attributes.
 *
 * @remarks
 * The MAQL expression and the value-shaping fields are not carried here; the editor loads the full
 * computed attribute on demand.
 *
 * @public
 */
export interface ICatalogItemComputedAttribute extends ICatalogItemBase {
    type: "computedAttribute";
    /** Object-level permissions, only when the query asked for them. Undefined otherwise. */
    permissions?: AccessGranularPermission[];
}

/**
 * Catalog item for attributes.
 * @public
 */
export interface ICatalogItemAttribute extends ICatalogItemBase {
    type: "attribute";
    dataSet?: IDataSetMetadataObject;
    /**
     * The attribute's labels (display forms), each carrying its own semantic-layer conditional formatting.
     * @alpha
     */
    labels?: IAttributeDisplayFormMetadataObject[];
}

/**
 * Catalog item for facts.
 * @public
 */
export interface ICatalogItemFact extends ICatalogItemBase {
    type: "fact";
    dataSet?: IDataSetMetadataObject;
}

/**
 * Catalog item for date datasets.
 * @public
 */
export interface ICatalogItemDataSet extends ICatalogItemBase {
    type: "dataSet";
    dataSet: IDataSetMetadataObject;
}

/**
 * Catalog item for Reports documents.
 * @public
 */
export interface ICatalogItemDocument extends ICatalogItemBase {
    type: "document";
    /**
     * Login of the user who created the document. Besides workspace managers, only they may edit it.
     * @alpha
     */
    creatorLogin?: string;
}

/**
 * Catalog items that support the `isHidden` flag.
 * @internal
 */
export type ICatalogItemHidable = Extract<
    ICatalogItem,
    { type: "insight" | "measure" | "attribute" | "fact" }
>;

/**
 * Catalog items that support AI text generation.
 * @internal
 */
export type ICatalogItemTextGenerable = Extract<
    ICatalogItem,
    { type: AnalyticsCatalogGenerateDescriptionObjectType }
>;

/**
 * Catalog items that carry the current user's own object-level permissions.
 * @internal
 */
export type ICatalogItemWithPermissions = Extract<
    ICatalogItem,
    { type: "insight" | "measure" | "computedAttribute" }
>;

export type ICatalogItemFeedOptions = Omit<ICatalogItemQueryOptions, "origin" | "tags">;

export interface ICatalogItemQueryOptions {
    backend: IAnalyticalBackend;
    workspace: string;
    search?: string;
    origin: ObjectOrigin;
    id?: string[];
    excludeId?: string[];
    createdBy?: string[];
    excludeCreatedBy?: string[];
    tags?: string[];
    excludeTags?: string[];
    isHidden?: boolean;
    certification?: boolean;
    pageSize?: number;
    /** Ask for each metric's object-level permissions, kept on ICatalogItemMeasure.permissions. */
    loadPermissions?: boolean;
    /** Ask for each visualization's object-level permissions, kept on ICatalogItemInsight.permissions. */
    loadVisualizationPermissions?: boolean;
    /** The quality filter: objects with these issue ids, or with `isInverted` objects without them. */
    qualityIds?: { values: string[]; isInverted: boolean };
}

export interface ICatalogItemSemanticSearchOptions {
    queryOptions: ICatalogItemQueryOptions;
    items: ICatalogItem[];
    status: AsyncStatus;
    types: ObjectType[];
    search?: string;
}
