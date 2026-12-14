// (C) 2023-2026 GoodData Corporation

import type { DateAttributeGranularity, DatePeriodRange } from "../base/dateGranularities.js";
import type { IDashboardDefinition } from "../dashboard/dashboard.js";
import type { FilterContextItem } from "../dashboard/filterContext.js";
import type { IAttribute } from "../execution/attribute/index.js";
import type { IFilter } from "../execution/filter/index.js";
import type { IMeasure } from "../execution/measure/index.js";
import type { IInsight } from "../insight/index.js";
import type { ICatalogAttribute } from "../ldm/catalog/attribute/index.js";
import type { ICatalogDateDataset } from "../ldm/catalog/dateDataset/index.js";
import type { IDataSetMetadataObject } from "../ldm/metadata/dataSet/index.js";
import type { ObjRef } from "../objRef/index.js";
import type { IPublisherDocumentDefinitionV1 } from "../publisher/v1/document.js";
import type { IPublisherDocumentDefinitionV2 } from "../publisher/v2/document.js";

import type { GenAIObjectType } from "./common.js";
import type { ISemanticSearchResult, ISemanticSearchResultItem } from "./semanticSearch.js";

/**
 * Role of the chat interaction.
 * @internal
 */
export type GenAIChatRole = "USER" | "AI";

/**
 * User feedback for the chat interaction.
 * @public
 */
export type GenAIChatInteractionUserFeedback = "POSITIVE" | "NEGATIVE" | "NONE";

/**
 * Effort level the user requests for a chat message, hinting how much the LLM should reason.
 * @internal
 */
export type GenAIChatEffort = "LOW" | "MEDIUM" | "HIGH";

/**
 * User visualization for the chat interaction.
 * @internal
 */
export type GenAIChatInteractionUserVisualisation = {
    /**
     * ID of the visualization that server created.
     */
    createdId: string;
    /**
     * ID of the visualization that was saved by the user.
     */
    savedId: string;
};

/**
 * A route that was detected by the assistant based on the user question.
 * @internal
 */
export type GenAIChatRoutingUseCase =
    | "ALERT"
    | "SEARCH"
    | "HOWTO"
    | "CHANGE_ANALYSIS"
    | "SEARCH_ALL"
    | "SEARCH_VISUALIZATIONS"
    | "SEARCH_DASHBOARDS"
    | "CREATE_VISUALIZATION"
    | "EXTEND_VISUALIZATION"
    | "BUILD_DASHBOARD"
    | "BUILD_DOCUMENT"
    | "GENERAL"
    | "WHAT_IF"
    | "INVALID";

/**
 * Routing for the chat interaction.
 * @internal
 */
export interface IGenAIChatRouting {
    /**
     * Detected use case for the routing.
     */
    useCase: GenAIChatRoutingUseCase;
    /**
     * Assistant reasoning on why the use case was detected.
     */
    reasoning: string;
}

/**
 * Reasoning steps for the chat interaction.
 * @internal
 */
export interface IGenAIChatReasoning {
    /**
     * Localized answer summarizing the assistant's reasoning.
     */
    answer?: string;
    /**
     * Array of reasoning steps describing the thought process.
     */
    steps: IGenAIChatReasoningStep[];
}

/**
 * A single reasoning step.
 * @internal
 */
export interface IGenAIChatReasoningStep {
    /**
     * Title or description of the reasoning step.
     */
    title: string;
    /**
     * Additional localized thoughts that belong to the step.
     */
    thoughts?: IGenAIChatReasoningThought[];
}

/**
 * A single reasoning thought item.
 * @internal
 */
export interface IGenAIChatReasoningThought {
    /**
     * Localized text that explains an individual thought.
     */
    text: string;
}

/**
 * User context for GenAI.
 * @internal
 */
export interface IGenAIUserContext {
    /**
     * Ambient UI state: what the user is currently looking at.
     */
    view?: IGenAIUIContext;
    /**
     * Active object the user is interacting with.
     */
    activeObject?: IGenAIActiveObject;
    /**
     * Groups of explicitly referenced objects, each optionally scoped by a context.
     */
    referencedObjects?: IGenAIObjectReferenceGroup[];
}

/**
 * Ambient UI state for GenAI.
 * @internal
 */
export interface IGenAIUIContext {
    /**
     * Dashboard the user is currently viewing.
     */
    dashboard?: IGenAIDashboardContext;
    /**
     * Document the user is currently viewing or editing.
     */
    publisherDocument?: IGenAIPublisherDocumentContext;
    /**
     * Document of Publisher content v2 the user is currently viewing or editing.
     */
    publisherDocumentV2?: IGenAIPublisherDocumentContextV2;
}

/**
 * Publisher document context for GenAI.
 * @internal
 */
export interface IGenAIPublisherDocumentContext {
    /**
     * Document object reference. Absent while the document is not saved yet.
     */
    ref?: ObjRef;
    /**
     * Document title.
     */
    title?: string;
    /**
     * Document definition as the user sees it, including edits that are not saved yet.
     * Pinned to the v1 type because the v1 copilot reads it; it does not follow newer Publisher versions.
     */
    definition?: IPublisherDocumentDefinitionV1;
    /**
     * Name of the conversation draft the editor shows, while that draft is not saved yet.
     */
    draftRef?: string;
}

/**
 * Why the user cannot save over the open Publisher document, so keeping a change takes "Save as new":
 * someone else created it and the user may not manage the workspace (`otherCreator`), or it comes from a
 * parent workspace (`parentWorkspace`).
 * @internal
 */
export type GenAISaveAsNewReason = "otherCreator" | "parentWorkspace";

/**
 * Publisher document context of Publisher content v2 for GenAI.
 * @internal
 */
export interface IGenAIPublisherDocumentContextV2 {
    /**
     * Document object reference. Absent while the document is not saved yet.
     */
    ref?: ObjRef;
    /**
     * Document title.
     */
    title?: string;
    /**
     * Document definition as the user sees it, including edits that are not saved yet.
     */
    definition?: IPublisherDocumentDefinitionV2;
    /**
     * Why the user cannot save over the document. Absent when the document saves in place.
     */
    saveAsNewReason?: GenAISaveAsNewReason;
    /**
     * Pages of `definition` in reading order, named as the editor shows them, for the user to focus the
     * assistant on one. Never sent to the backend, which reads the pages from `definition`.
     */
    pages?: IGenAIPublisherDocumentPage[];
}

/**
 * A page of the open Publisher document, as the user sees it.
 * @internal
 */
export interface IGenAIPublisherDocumentPage {
    /**
     * Page id in the document definition.
     */
    id: string;
    /**
     * Page number among the pages a reader gets. Absent on a hidden page, which has none.
     */
    number?: number;
    /**
     * Plain text of the page title, with variables resolved. Absent when the page has no title.
     */
    title?: string;
}

/**
 * Dashboard context for GenAI.
 * @internal
 */
export interface IGenAIDashboardContext {
    /**
     * Dashboard object reference.
     */
    ref: ObjRef;
    /**
     * Flag indicating whether the dashboard is new (not yet saved).
     */
    isNew?: boolean;
    /**
     * Dashboard title.
     */
    title?: string;
    /**
     * Widgets currently visible on the dashboard.
     */
    widgets: IGenAIWidgetDescriptor[];
    /**
     * Definitions and catalog metadata for unsaved visualizations on the dashboard.
     */
    references?: IGenAIDashboardContextReferences;
    /**
     * Dashboard filter bar as currently applied in the UI (live state).
     */
    filters?: GenAIUserContextFilter[];
    /**
     * Local identifier of the dashboard tab the user is currently on. Matches the `id` of one
     * entry in `definition.tabs`. Undefined for a dashboard without tabs.
     */
    activeTabId?: string;
    /**
     * Dashboard definition the assistant edits: the saved filters and parameters outside edit mode, the unsaved
     * edits in edit mode.
     */
    definition?: IDashboardDefinition;
    /**
     * The filters on the user's screen, outside edit mode only. Never sent as is: the backend receives just
     * the filters in which they differ from `definition`.
     *
     * @internal
     */
    liveFilters?: IGenAIDashboardLiveFilters;
}

/**
 * Model references needed to convert draft dashboard visualizations to AAC.
 * @internal
 */
export interface IGenAIDashboardContextReferences {
    /** Unsaved visualizations referenced by dashboard widgets. */
    visualizations?: IInsight[];
    /** Catalog datasets available to the visualization converter. */
    datasets?: IDataSetMetadataObject[];
    /** Catalog attributes used to reconstruct dataset fields for visualization conversion. */
    attributes?: ICatalogAttribute[];
    /** Catalog date datasets available to the visualization converter. */
    dateDatasets?: ICatalogDateDataset[];
}

/**
 * Filter context items on the user's screen, for the root filter context and for each tab.
 * @internal
 */
export interface IGenAIDashboardLiveFilters {
    /**
     * Items of the root filter context.
     */
    filters?: FilterContextItem[];
    /**
     * Items of each tab's filter context, by the tab's local identifier.
     */
    tabs?: Record<string, FilterContextItem[]>;
}

/**
 * Attribute filter in the GenAI user context (wire-aligned shape).
 * @internal
 */
export interface IGenAIUserContextAttributeFilter {
    type: "attribute_filter";
    /**
     * Identifier of the label (display form) the filter uses. A computed attribute is sent as
     * `computed_attribute/<id>`; a bare identifier is read as a label.
     */
    using: string;
    state: {
        include?: string[];
        exclude?: string[];
    };
    /**
     * Human-readable filter title. Display-only — stripped before the request is sent.
     */
    title?: string;
}

/**
 * Absolute date filter in the GenAI user context (wire-aligned shape).
 * @internal
 */
export interface IGenAIUserContextAbsoluteDateFilter {
    type: "date_filter";
    /**
     * Identifier of the date dataset the filter uses. The dashboard's common date filter has
     * no dataset ref in the filter context (it resolves per-widget), so it is omitted there;
     * the backend then uses the filter for prompt context only, not for execution.
     */
    using?: string;
    from: string;
    to: string;
    /**
     * Human-readable filter title. Display-only — stripped before the request is sent.
     */
    title?: string;
}

/**
 * Relative date filter in the GenAI user context (wire-aligned shape).
 * @internal
 */
export interface IGenAIUserContextRelativeDateFilter {
    type: "date_filter";
    /**
     * Identifier of the date dataset the filter uses. The dashboard's common date filter has
     * no dataset ref in the filter context (it resolves per-widget), so it is omitted there;
     * the backend then uses the filter for prompt context only, not for execution.
     */
    using?: string;
    /**
     * A relative range of weeks is counted in weeks that start on Sunday; the backend reads no other week
     * here.
     */
    granularity: Exclude<GenAIDateGranularity, "WEEK"> | "WEEK_US";
    from: number;
    to: number;
    /**
     * Human-readable filter title. Display-only — stripped before the request is sent.
     */
    title?: string;
}

/**
 * Absolute date filter of whole weeks, months, quarters or years in the GenAI user context (wire-aligned
 * shape).
 *
 * @remarks
 * 'from' is the first and 'to' the last period of the range, both included, and at least one of them is
 * set; a missing edge leaves the range open on that side. Each is a {@link DatePeriodLiteral} of the
 * granularity:
 *
 * - WEEK: 'YYYY-WW', where 'WW' is the zero-padded ISO-8601 week number, for example '2026-05'
 * - MONTH: 'YYYY-MM', for example '2026-03'
 * - QUARTER: 'YYYY-Q', for example '2026-1'
 * - YEAR: 'YYYY', for example '2026'
 *
 * @internal
 */
export type IGenAIUserContextAbsoluteGranularityDateFilter = {
    type: "date_filter";
    /**
     * Identifier of the date dataset the filter uses. The dashboard's common date filter has
     * no dataset ref in the filter context (it resolves per-widget), so it is omitted there;
     * the backend then uses the filter for prompt context only, not for execution.
     */
    using?: string;
    /**
     * Granularity of the periods in 'from' and 'to'.
     */
    granularity: "WEEK" | "MONTH" | "QUARTER" | "YEAR";
    /**
     * Human-readable filter title. Display-only — stripped before the request is sent.
     */
    title?: string;
} & DatePeriodRange;

/**
 * Filter in the GenAI user context (wire-aligned shape).
 * @internal
 */
export type GenAIUserContextFilter =
    | IGenAIUserContextAttributeFilter
    | IGenAIUserContextAbsoluteDateFilter
    | IGenAIUserContextRelativeDateFilter
    | IGenAIUserContextAbsoluteGranularityDateFilter;

/**
 * Descriptor for a widget on the dashboard.
 * @internal
 */
export interface IGenAIWidgetDescriptor {
    /**
     * Widget title.
     */
    title: string;
    /**
     * Widget reference.
     */
    widgetRef: ObjRef;
    /**
     * Widget type.
     */
    widgetType: "insight" | "visualizationSwitcher" | "richText";
    /**
     * Insight reference (required for insight widgets). For a visualization switcher this is
     * the active (rendered) child's insight reference.
     */
    insightRef?: ObjRef;
    /**
     * All child insight references of a visualization switcher (set only for switcher widgets).
     * Lets the backend summarize the whole switcher by executing the non-active children, which
     * carry no cached result.
     */
    visualizations?: IGenAIWidgetDescriptor[];
    /**
     * Visualization URL of the widget's insight (e.g. `local:bar`).
     */
    visualizationUrl?: string;
    /**
     * Vis dashboard applied filter bar as currently applied in the UI (live state).
     */
    filters?: GenAIUserContextFilter[];
    /**
     * Signed result ID for this widget's cached execution result.
     */
    resultId?: string;
    /**
     * Textual content of the widget (set for richText widgets — the markdown body).
     */
    content?: string;
}

/**
 * Active object the user is interacting with.
 * @internal
 */
export interface IGenAIActiveObject {
    /**
     * Object reference.
     */
    ref: ObjRef;
    /**
     * ID of the workspace the object belongs to.
     */
    workspaceId: string;
    /**
     * Type of the object.
     */
    type: GenAIObjectType;
}

/**
 * Type of a referenced object.
 * @internal
 */
export type GenAIObjectReferenceType = "WIDGET" | "METRIC" | "ATTRIBUTE" | "DASHBOARD" | "PAGE";

/**
 * A reference to an object in the user context.
 * @internal
 */
export interface IGenAIObjectReference {
    /**
     * Title of the referenced object.
     */
    title: string;
    /**
     * Type of the referenced object.
     */
    type: GenAIObjectReferenceType;
    /**
     * Object reference.
     */
    ref: ObjRef;
    /**
     * URL of the visualization.
     */
    visualizationUrl?: string;
}

/**
 * A group of referenced objects, optionally scoped by a context.
 * @internal
 */
export interface IGenAIObjectReferenceGroup {
    /**
     * Context for this group of references (e.g. a dashboard).
     */
    context?: IGenAIObjectReference;
    /**
     * Objects the user explicitly referenced within this context.
     */
    objects: IGenAIObjectReference[];
}

/**
 * Visualization definition created by the assistant.
 * @internal
 */
export interface IGenAIVisualization {
    /**
     * ID of the visualization.
     */
    id: string;
    /**
     * Title of the visualization.
     */
    title: string;
    /**
     * Type of the visualization.
     */
    visualizationType: GenAIVisualizationType;
    /**
     * Metrics used in the visualization.
     */
    metrics: IGenAIVisualizationMetric[];
    /**
     * Dimensions used in the visualization.
     */
    dimensionality: IGenAIVisualizationDimension[];
    /**
     * Filters used in the visualization.
     */
    filters?: GenAIFilter[];
    /**
     * Visualization-level configuration.
     */
    config?: IGenAIVisualizationConfig;
    /**
     * Suggestions for the visualization.
     */
    suggestions?: IGenAISuggestion[];
    /**
     * A visualization ID in case it was saved.
     */
    savedVisualizationId?: string;
    /**
     * A flag indicating if visualization is being saved right now
     */
    saving?: boolean;
    /**
     * A flag indicating if visualization status waiting for report
     */
    statusReportPending?: boolean;
}

/**
 * Visualization configuration for GenAI-created visualization.
 * @internal
 */
export interface IGenAIVisualizationConfig {
    /**
     * Forecast configuration.
     */
    forecast?: IGenAIForecastConfig;
    /**
     * Anomaly detection configuration.
     */
    anomalyDetection?: IGenAIAnomalyDetectionConfig;
    /**
     * Clustering configuration.
     */
    clustering?: IGenAIClusteringConfig;
    /**
     * What-if scenario configuration.
     */
    whatIf?: IGenAIWhatIfConfig;
}

/**
 * Clustering configuration for GenAI-created visualization.
 * @internal
 */
export interface IGenAIClusteringConfig {
    /**
     * Number of clusters.
     */
    numberOfClusters: number;
    /**
     * Clustering algorithm threshold.
     */
    threshold?: number;
}

/**
 * Anomaly detection configuration for GenAI-created visualization.
 * @internal
 */
export interface IGenAIAnomalyDetectionConfig {
    /**
     * Anomaly detection sensitivity level.
     */
    sensitivity: "LOW" | "MEDIUM" | "HIGH";
}

/**
 * Forecast configuration for GenAI-created visualization.
 * @internal
 */
export interface IGenAIForecastConfig {
    /**
     * Number of future periods that should be forecasted.
     */
    forecastPeriod: number;
    /**
     * Confidence interval boundary value.
     */
    confidenceLevel: number;
    /**
     * Whether the input data is seasonal.
     */
    seasonal: boolean;
}

/**
 * What-if scenario configuration for GenAI-created visualization.
 * @internal
 */
export interface IGenAIWhatIfConfig {
    /**
     * List of what-if scenarios.
     */
    scenarios: IGenAIWhatIfScenario[];
    /**
     * Whether to include the baseline (unmodified) visualization.
     */
    includeBaseline?: boolean;
}

/**
 * A single what-if scenario.
 * @internal
 */
export interface IGenAIWhatIfScenario {
    /**
     * Display label for the scenario.
     */
    label: string;
    /**
     * Metric adjustments for this scenario.
     */
    adjustments: IGenAIWhatIfAdjustment[];
}

/**
 * A metric adjustment within a what-if scenario.
 * @internal
 */
export interface IGenAIWhatIfAdjustment {
    /**
     * ID of the metric to override.
     */
    metricId: string;
    /**
     * Type of the metric object.
     */
    metricType: GenAIMetricType;
    /**
     * MAQL expression to use as the scenario override.
     */
    scenarioMaql: string;
}

/**
 * Positive attribute filter definition for the visualization.
 * @internal
 */
export type GenAIPositiveAttributeFilter = {
    using: string;
    include: Array<string | null>;
};

/**
 * Negative attribute filter definition for the visualization.
 * @internal
 */
export type GenAINegativeAttributeFilter = {
    using: string;
    exclude: Array<string | null>;
};

/**
 * Absolute date filter definition for the visualization.
 * @internal
 */
export type GenAIAbsoluteDateFilter = {
    using: string;
    from: string;
    to: string;
};

/**
 * Relative date filter definition for the visualization.
 * @internal
 */
export type GenAIRelativeDateFilter = {
    using: string;
    granularity: GenAIDateGranularity;
    from: number;
    to: number;
};

/**
 * Ranking filter definition for the visualization.
 * @internal
 */
export type GenAIRankingFilter = {
    measures: string[];
    dimensionality?: string[] | null;
    operator: "TOP" | "BOTTOM";
    value: number;
};

/**
 * Date granularity for the relative date filter.
 * @internal
 */
export type GenAIDateGranularity =
    | "MINUTE"
    | "HOUR"
    | "DAY"
    | "WEEK"
    | "MONTH"
    | "QUARTER"
    | "YEAR"
    | "MINUTE_OF_HOUR"
    | "HOUR_OF_DAY"
    | "DAY_OF_WEEK"
    | "DAY_OF_MONTH"
    | "DAY_OF_YEAR"
    | "WEEK_OF_YEAR"
    | "MONTH_OF_YEAR"
    | "QUARTER_OF_YEAR";

/**
 * Filter definition for the visualization.
 * @internal
 */
export type GenAIFilter =
    | GenAIPositiveAttributeFilter
    | GenAINegativeAttributeFilter
    | GenAIAbsoluteDateFilter
    | GenAIRelativeDateFilter
    | GenAIRankingFilter;

/**
 * Suggestion for the visualization.
 * @internal
 */
export type IGenAISuggestion = {
    /**
     * The actual suggestion.
     */
    query: string;
    /**
     * The label of the suggestion.
     */
    label: string;
};

/**
 * Type of the visualization.
 * @internal
 */
export type GenAIVisualizationType = "TABLE" | "HEADLINE" | "BAR" | "LINE" | "PIE" | "COLUMN" | "SCATTER";

/**
 * Metric definition for the visualization.
 * @internal
 */
export interface IGenAIVisualizationMetric {
    /**
     * ID of the object used in metric.
     */
    id: string;
    /**
     * Type of the object used in the metric.
     */
    type: GenAIMetricType;
    /**
     * Title of the metric.
     */
    title?: string;
    /**
     * Aggregation function for the metric.
     */
    aggFunction?: GenAIMetricAggregation;
}

/**
 * Type of the metric.
 * @internal
 */
export type GenAIMetricType = "metric" | "fact" | "attribute";

/**
 * Aggregation function for the metric.
 * @internal
 */
export type GenAIMetricAggregation = "COUNT" | "SUM" | "MIN" | "MAX" | "AVG" | "MEDIAN";

/**
 * Dimension definition for the visualization.
 * @internal
 */
export interface IGenAIVisualizationDimension {
    /**
     * ID of the object used in dimension.
     */
    id: string;
    /**
     * Type of the object used in the dimension.
     */
    type: "attribute";
}

/**
 * A singe user - assistant chat interaction.
 * @internal
 */
export interface IGenAIChatInteraction {
    /**
     * User question.
     */
    question: string;
    /**
     * ID of the interaction within the thread.
     */
    chatHistoryInteractionId: string;
    /**
     * Flag indicating whether the interaction is finished.
     */
    interactionFinished: boolean;
    /**
     * Routing for the interaction.
     */
    routing: IGenAIChatRouting;
    /**
     * Reasoning steps accumulated during the interaction.
     */
    reasoning?: IGenAIChatReasoning;
    /**
     * A generic text response from the assistant.
     */
    textResponse?: string;
    /**
     * A list of found objects for the interaction.
     * @deprecated Use `semanticSearch` property instead.
     */
    foundObjects?: IGenAIFoundObjects;
    /**
     * Semantic search results for the interaction.
     */
    semanticSearch?: ISemanticSearchResult;
    /**
     * A list of created visualizations for the interaction.
     */
    createdVisualizations?: IGenAICreatedVisualizations;
    /**
     * Change analysis parameters for the interaction.
     */
    changeAnalysisParams?: IGenAIChangeAnalysisParams;
    /**
     * User feedback for the assistant reply.
     */
    userFeedback?: GenAIChatInteractionUserFeedback;
    /**
     * An error message in case the interaction failed.
     */
    errorResponse?: string;
}

/**
 * A list of found objects for a given interaction
 * @internal
 */
export interface IGenAIFoundObjects {
    /**
     * List of found objects.
     */
    objects: ISemanticSearchResultItem[];
    /**
     * Assistant reasoning on how the objects were matched.
     */
    reasoning: string;
}

/**
 * A list of created visualizations for a given interaction
 * @internal
 */
export interface IGenAICreatedVisualizations {
    /**
     * List of created visualizations.
     */
    objects?: IGenAIVisualization[];
    /**
     * Assistant reasoning on how the visualizations were created.
     */
    reasoning: string;
    /**
     * Assistant suggestions for the visualizations.
     */
    suggestions?: IGenAISuggestion[];
}

/**
 * Change analysis parameters for a given interaction
 * @internal
 */
export interface IGenAIChangeAnalysisParams {
    /**
     * Measure definition to analyze
     */
    measure: IMeasure;
    /**
     * Date attribute definition
     */
    dateAttribute: IAttribute;
    /**
     * Date attribute granularity
     */
    dateGranularity: DateAttributeGranularity;
    /**
     * Attributes to apply
     */
    attributes: IAttribute[];
    /**
     * Reference period
     */
    referencePeriod: string;
    /**
     * Reference period normalized to ISO string
     */
    normalizedReferencePeriod: string;
    /**
     * Analyzed period
     */
    analyzedPeriod: string;
    /**
     * Analyzed period normalized to ISO string
     */
    normalizedAnalyzedPeriod: string;
    /**
     * Filters to apply
     */
    filters: IFilter[];
}
