// (C) 2020-2026 GoodData Corporation

import {
    type DatePeriodGranularity,
    type DatePeriodRange,
    type EmptyValues,
    type ObjectType,
} from "@gooddata/sdk-model";
import { _isEmpty } from "@gooddata/util";

/**
 * @public
 */
export interface ILegacyBaseExportConfig {
    /**
     * Specify title of the exported file.
     */
    title?: string;

    /**
     * Specify format of the exported file (default CSV).
     */
    format?: "xlsx" | "csv" | "raw";

    /**
     * When exporting to CSV, specify delimiter to use between values.
     */
    delimiter?: string;

    /**
     * When exporting to XLSX, specify whether to merge table headers or not.
     */
    mergeHeaders?: boolean;
}

/**
 * @public
 */
export interface IVisualizationObjectRelativeDateFilter {
    relativeDateFilter: {
        dataSet: ObjQualifier;
        granularity: string;
        from?: number;
        to?: number;
        /**
         * How the filter treats empty date values. Present only when the filter says so.
         */
        emptyValueHandling?: EmptyValues;
    };
}

/**
 * @public
 */
export interface IVisualizationObjectAbsoluteDateFilter {
    absoluteDateFilter: {
        dataSet: ObjQualifier;
        from?: string;
        to?: string;
        /**
         * How the filter treats empty date values. Present only when the filter says so.
         */
        emptyValueHandling?: EmptyValues;
    };
}

/**
 * Absolute date filter of a visualization, or of its measure, that selects whole weeks, months, quarters or
 * years.
 *
 * @remarks
 * 'from' and 'to' are periods of the granularity, both included: 'YYYY-WW' for a week, 'YYYY-MM' for
 * a month, 'YYYY-Q' for a quarter and 'YYYY' for a year.
 *
 * The type allows a range with one of them only, but a range open on one side is not supported yet:
 * a command with such a filter fails as a command with an invalid filter format does.
 *
 * @public
 */
export interface IVisualizationObjectAbsoluteGranularityDateFilter {
    absoluteGranularityDateFilter: {
        dataSet: ObjQualifier;
        granularity: DatePeriodGranularity;
        /**
         * How the filter treats empty date values. Present only when the filter says so.
         */
        emptyValueHandling?: EmptyValues;
        /**
         * Local identifier of the filter. Present only when the filter has one.
         */
        localIdentifier?: string;
    } & DatePeriodRange;
}

/**
 * Date filter of a visualization, or of its measure, that references a period, a date range parameter.
 * The backend resolves the range of the period at every execution.
 *
 * @public
 */
export interface IVisualizationObjectParameterizedDateFilter {
    parameterizedDateFilter: {
        dataSet: ObjQualifier;
        /**
         * The date range parameter that holds the period, referenced by its identifier.
         */
        parameter: IObjIdentifierQualifier;
        /**
         * How the filter treats empty date values. Present only when the filter says so.
         */
        emptyValueHandling?: EmptyValues;
        /**
         * Local identifier of the filter. Present only when the filter has one.
         */
        localIdentifier?: string;
    };
}

/**
 * @public
 */
export interface IVisualizationObjectPositiveAttributeFilter {
    positiveAttributeFilter: {
        displayForm: ObjQualifier;
        in: string[];
    };
}

/**
 * @public
 */
export interface IVisualizationObjectNegativeAttributeFilter {
    negativeAttributeFilter: {
        displayForm: ObjQualifier;
        notIn: string[];
    };
}

/**
 * @public
 */
export type VisualizationObjectAttributeFilter =
    | IVisualizationObjectPositiveAttributeFilter
    | IVisualizationObjectNegativeAttributeFilter;

/**
 * @public
 */
export type VisualizationObjectDateFilter =
    | IVisualizationObjectRelativeDateFilter
    | IVisualizationObjectAbsoluteDateFilter
    | IVisualizationObjectAbsoluteGranularityDateFilter
    | IVisualizationObjectParameterizedDateFilter;

/**
 * @public
 */
export type VisualizationObjectFilter = VisualizationObjectDateFilter | VisualizationObjectAttributeFilter;

/**
 * @public
 */
export type ArithmeticMeasureOperator = "sum" | "difference" | "multiplication" | "ratio" | "change";

/**
 * @public
 */
export type MeasureAggregation = "sum" | "count" | "avg" | "min" | "max" | "median" | "runsum";

/**
 * @public
 */
export interface IPreviousPeriodDateDataSet {
    dataSet: ObjQualifier;
    periodsAgo: number;
}

/**
 * @public
 */
export interface IObjUriQualifier {
    uri: string;
}

/**
 * @public
 */
export interface IObjIdentifierQualifier {
    identifier: string;

    /**
     * Type of the referenced object.
     *
     * @remarks
     * An identifier alone does not say what kind of object it names. This matters for attribute filters:
     * a filter's `displayForm` may point either at a label (`displayForm`) or at a computed attribute
     * (`computedAttribute`). A computed attribute has no labels of its own; it is referenced directly and
     * such reference is distinguished from a label reference solely by this type. Without it, the
     * receiving application has to assume a label and a computed attribute filter silently turns into
     * a filter on a non-existent label.
     *
     * When omitted, the reference is treated as a label (`displayForm`). Events always carry the type
     * so that consumers can tell the two apart; commands may pass it back as received.
     */
    type?: ObjectType;
}

/**
 * @public
 */
export type ObjQualifier = IObjUriQualifier | IObjIdentifierQualifier;

/**
 * @public
 */
export interface IVisualizationObjectMeasureDefinition {
    measureDefinition: {
        item: ObjQualifier;
        aggregation?: MeasureAggregation;
        filters?: VisualizationObjectFilter[];
        computeRatio?: boolean;
    };
}

/**
 * @public
 */
export interface IVisualizationObjectArithmeticMeasureDefinition {
    arithmeticMeasure: {
        measureIdentifiers: Identifier[];
        operator: ArithmeticMeasureOperator;
    };
}

/**
 * @public
 */
export interface IVisualizationObjectPoPMeasureDefinition {
    popMeasureDefinition: {
        measureIdentifier: Identifier;
        popAttribute: ObjQualifier;
    };
}

/**
 * @public
 */
export interface IVisualizationObjectPreviousPeriodMeasureDefinition {
    previousPeriodMeasure: {
        measureIdentifier: Identifier;
        dateDataSets: IPreviousPeriodDateDataSet[];
    };
}

/**
 * @public
 */
export type VisualizationObjectMeasureDefinitionType =
    | IVisualizationObjectMeasureDefinition
    | IVisualizationObjectArithmeticMeasureDefinition
    | IVisualizationObjectPoPMeasureDefinition
    | IVisualizationObjectPreviousPeriodMeasureDefinition;

/**
 * @public
 */
export interface IMeasureContent {
    localIdentifier: Identifier;
    definition: VisualizationObjectMeasureDefinitionType;
    alias?: string;
    title?: string;
    format?: string;
}

/**
 * @public
 */
export interface IVisualizationObjectMeasure {
    measure: IMeasureContent;
}

/**
 * @public
 */
export interface IVisualizationObjectAttribute {
    visualizationAttribute: IVisualizationAttributeContent;
}

/**
 * @public
 */
export interface IVisualizationAttributeContent {
    localIdentifier: Identifier;
    displayForm: ObjQualifier;
    alias?: string;
    showAllValues?: boolean;
}

/**
 * @public
 */
export type BucketItem = IVisualizationObjectMeasure | IVisualizationObjectAttribute;

/**
 * @public
 */
export type Identifier = string;

/**
 * @public
 */
export type TotalType = "sum" | "avg" | "max" | "min" | "nat" | "med";

/**
 * @public
 */
export interface ITotal {
    type: TotalType;
    measureIdentifier: string;
    attributeIdentifier: string;
    alias?: string;
}

/**
 * @public
 */
export interface IBucket {
    localIdentifier?: Identifier;
    items: BucketItem[];
    totals?: ITotal[];
}

/**
 * @public
 */
export interface IObjUriQualifier {
    uri: string;
}

/**
 * @public
 */
export interface ILocalIdentifierQualifier {
    localIdentifier: string;
}

/**
 * @public
 */
export type ComparisonConditionOperator =
    | "GREATER_THAN"
    | "GREATER_THAN_OR_EQUAL_TO"
    | "LESS_THAN"
    | "LESS_THAN_OR_EQUAL_TO"
    | "EQUAL_TO"
    | "NOT_EQUAL_TO";

/**
 * @public
 */
export interface IComparisonCondition {
    comparison: {
        operator: ComparisonConditionOperator;
        value: number;
        treatNullValuesAs?: number;
    };
}

/**
 * @public
 */
export type RangeConditionOperator = "BETWEEN" | "NOT_BETWEEN";

/**
 * @public
 */
export interface IRangeCondition {
    range: {
        operator: RangeConditionOperator;
        from: number;
        to: number;
        treatNullValuesAs?: number;
    };
}

/**
 * @public
 */
export type MeasureValueFilterCondition = IComparisonCondition | IRangeCondition;

/**
 * @public
 */
export interface IVisualizationObjectMeasureValueFilter {
    measureValueFilter: {
        measure: ObjQualifier | ILocalIdentifierQualifier;
        condition?: MeasureValueFilterCondition;
        conditions?: MeasureValueFilterCondition[];
        dimensionality?: Array<ObjQualifier | ILocalIdentifierQualifier>;
    };
}

/**
 * @public
 */
export type RankingFilterOperator = "TOP" | "BOTTOM";

/**
 * @public
 */
export interface IVisualizationObjectRankingFilter {
    rankingFilter: {
        measures: (IObjUriQualifier | ILocalIdentifierQualifier)[];
        attributes?: (IObjUriQualifier | ILocalIdentifierQualifier)[];
        operator: RankingFilterOperator;
        value: number;
    };
}

/**
 * @public
 */
export type VisualizationObjectExtendedFilter =
    | VisualizationObjectFilter
    | IVisualizationObjectMeasureValueFilter
    | IVisualizationObjectRankingFilter;

/**
 * @public
 */
export interface IReferenceItems {
    [identifier: string]: string;
}

/**
 * @public
 */
export interface IVisualizationObjectContent {
    visualizationClass: IObjUriQualifier;
    buckets: IBucket[];
    filters?: VisualizationObjectExtendedFilter[];
    properties?: string;
    references?: IReferenceItems;
}

/**
 * @public
 */
export interface IVisualizationObjectContent {
    visualizationClass: IObjUriQualifier;
    buckets: IBucket[];
    filters?: VisualizationObjectExtendedFilter[];
    properties?: string;
    references?: IReferenceItems;
}

/**
 * @public
 */
export type ObjectCategory =
    | "analyticalDashboard"
    | "attribute"
    | "attributeDisplayForm"
    | "column"
    | "dashboardPlugin"
    | "dataLoadingColumn"
    | "dataSet"
    | "dateFilterConfig"
    | "dimension"
    | "domain"
    | "elementMasking"
    | "etlFile"
    | "executionContext"
    | "fact"
    | "filterContext"
    | "filter"
    | "folder"
    | "kpi"
    | "kpiAlert"
    | "metric"
    | "projectDashboard"
    | "prompt"
    | "reportDefinition"
    | "report"
    | "scheduledMail"
    | "tableDataload"
    | "table"
    | "userFilter"
    | "visualizationClass"
    | "visualizationObject"
    | "visualizationWidget"
    | "theme"
    | "colorPalette"
    | "attributeHierarchy"
    | "user"
    | "userGroup"
    | "dateHierarchyTemplate"
    | "dateAttributeHierarchy";

/**
 * @public
 */
export type Timestamp = string; // YYYY-MM-DD HH:mm:ss

/**
 * @public
 */
export interface ILegacyObjectMeta {
    category?: ObjectCategory;
    title: string;
    summary?: string;
    tags?: string;
    author?: string;
    contributor?: string;
    identifier?: string;
    uri?: string;
    deprecated?: "0" | "1";
    isProduction?: 1 | 0;
    created?: Timestamp;
    updated?: Timestamp;
    flags?: string[];
    locked?: boolean;
    projectTemplate?: string;
    sharedWithSomeone?: 1 | 0;
    unlisted?: 1 | 0;
}

/**
 * @public
 */
export interface IVisualizationObject {
    meta: ILegacyObjectMeta;
    content: IVisualizationObjectContent;
}

/**
 * @public
 */
export interface IVisualization {
    visualizationObject: IVisualizationObject;
}

/**
 * @public
 */
export function isObjIdentifierQualifier(qualifier: ObjQualifier): qualifier is IObjIdentifierQualifier {
    return !_isEmpty(qualifier) && (qualifier as IObjIdentifierQualifier).identifier !== undefined;
}

/**
 * @public
 */
export function isObjectUriQualifier(qualifier: ObjQualifier): qualifier is IObjUriQualifier {
    return !_isEmpty(qualifier) && (qualifier as IObjUriQualifier).uri !== undefined;
}

/**
 * @public
 */
export function isLocalIdentifierQualifier(qualifier: unknown): qualifier is ILocalIdentifierQualifier {
    return !_isEmpty(qualifier) && (qualifier as ILocalIdentifierQualifier).localIdentifier !== undefined;
}
