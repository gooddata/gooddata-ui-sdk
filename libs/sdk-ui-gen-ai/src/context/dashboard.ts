// (C) 2026 GoodData Corporation

import {
    type DateFilterGranularity,
    type DatePeriodGranularity,
    type FilterContextItem,
    type GenAIUserContextFilter,
    type IAttributeDisplayFormMetadataObject,
    type ICatalogAttribute,
    type ICatalogDateDataset,
    type IDashboardDefinition,
    type IDataSetMetadataObject,
    type IGenAIDashboardContext,
    type IGenAIDashboardContextReferences,
    type IGenAIDashboardLiveFilters,
    type IGenAIObjectReference,
    type IGenAIUserContext,
    type IGenAIUserContextAbsoluteGranularityDateFilter,
    type IGenAIUserContextRelativeDateFilter,
    type IGenAIWidgetDescriptor,
    type IInsight,
    type IWidget,
    type ObjRef,
    type WeekStart,
    insightAttributes,
    insightVisualizationUrl,
    isAttributeElementsByRef,
    isComputedAttributeRef,
    isDashboardAbsoluteGranularityDateFilter,
    isDashboardAttributeFilter,
    isDashboardDateFilter,
    isInsightWidget,
    isRichTextWidget,
    isVisualizationSwitcherWidget,
    objRefToString,
    serializeObjRef,
    toDatePeriodRange,
} from "@gooddata/sdk-model";
import { DEFAULT_MESSAGES } from "@gooddata/sdk-ui";
import { DateFilterHelpers } from "@gooddata/sdk-ui-filters";

import { buildContext } from "./build.js";

/**
 * @internal
 */
export function buildDashboardContext(
    dashboard: Omit<IGenAIDashboardContext, "definition" | "liveFilters">,
    definition?: IDashboardDefinition,
    liveFilters?: IGenAIDashboardLiveFilters,
): IGenAIUserContext {
    return buildContext({
        view: {
            dashboard: {
                ...dashboard,
                ...(definition ? { definition } : {}),
                ...(liveFilters ? { liveFilters } : {}),
            },
        },
    });
}

/**
 * Builds AAC conversion references for draft visualizations used by dashboard widgets.
 * @internal
 */
export function buildDashboardReferences(
    widgets: IGenAIWidgetDescriptor[],
    insightsMap: Pick<Map<ObjRef, IInsight>, "get"> | undefined,
    catalogAttributes: ICatalogAttribute[] = [],
    dateDatasets: ICatalogDateDataset[] = [],
): IGenAIDashboardContextReferences | undefined {
    if (!insightsMap) {
        return undefined;
    }

    const visualizations = new Map<string, IInsight>();
    const addDraftVisualization = (ref: ObjRef | undefined) => {
        if (!ref) {
            return;
        }
        const key = serializeObjRef(ref);
        const insight = insightsMap.get(ref);
        if (insight?.insight.isDraft) {
            visualizations.set(key, insight);
        }
    };

    for (const widget of widgets) {
        addDraftVisualization(widget.insightRef);
        widget.visualizations?.forEach((visualization) => addDraftVisualization(visualization.insightRef));
    }

    if (visualizations.size === 0) {
        return undefined;
    }

    const datasets = new Map<string, IDataSetMetadataObject>();
    const referencedDisplayForms = new Set(
        [...visualizations.values()].flatMap((insight) =>
            insightAttributes(insight).map((attribute) => serializeObjRef(attribute.attribute.displayForm)),
        ),
    );
    const attributes = catalogAttributes.filter((attribute) =>
        attribute.displayForms.some((displayForm) =>
            referencedDisplayForms.has(serializeObjRef(displayForm.ref)),
        ),
    );
    for (const attribute of attributes) {
        if (attribute.dataSet) {
            datasets.set(serializeObjRef(attribute.dataSet.ref), attribute.dataSet);
        }
    }
    for (const dateDataset of dateDatasets) {
        datasets.set(serializeObjRef(dateDataset.dataSet.ref), dateDataset.dataSet);
    }

    return {
        visualizations: [...visualizations.values()],
        ...(datasets.size > 0 ? { datasets: [...datasets.values()] } : {}),
        ...(attributes.length > 0 ? { attributes } : {}),
        ...(dateDatasets.length > 0 ? { dateDatasets } : {}),
    };
}

/**
 * @internal
 */
export function buildWidgetContext(
    title: string,
    widgetRef: ObjRef,
    widgetType: "insight" | "visualizationSwitcher" | "richText",
    props?: Partial<Omit<IGenAIWidgetDescriptor, "title" | "widgetRef" | "widgetType">>,
): IGenAIWidgetDescriptor {
    return {
        title,
        widgetRef,
        widgetType,
        ...props,
    };
}

// A bare identifier is read as a label by the backend, which would lose the fact that the filter
// targets a computed attribute, so that type is kept in the typed `computed_attribute/<id>` form.
function attributeFilterUsing(displayForm: ObjRef): string {
    return isComputedAttributeRef(displayForm)
        ? `computed_attribute/${objRefToString(displayForm)}`
        : objRefToString(displayForm); // TODO INE: remove this once all consumers are updated to expect id prefixed by type even for labels
}

/**
 * Converts the dashboard filters to the filters of the AI assistant's context.
 *
 * @remarks
 * An absolute date filter with granularity keeps its period literals. Its title writes whole weeks as their
 * days, which depend on `weekStart`.
 *
 * @param filters - filter context items to convert
 * @param displayForms - display forms that give a title to an attribute filter without one
 * @param weekStart - the first day of a week for the filter titles, defaults to Sunday
 * @internal
 */
export function buildFiltersContext(
    filters: FilterContextItem[],
    displayForms?: Pick<Map<ObjRef, IAttributeDisplayFormMetadataObject>, "get">,
    weekStart: WeekStart = "Sunday",
): GenAIUserContextFilter[] {
    const converted: GenAIUserContextFilter[] = [];

    for (const filter of filters) {
        if (isDashboardAttributeFilter(filter)) {
            const { displayForm, negativeSelection, attributeElements, title } = filter.attributeFilter;
            const elements = isAttributeElementsByRef(attributeElements)
                ? attributeElements.uris
                : attributeElements.values;

            const values = (elements ?? []).filter((value): value is string => value != null);
            if (values.length > 0) {
                converted.push({
                    type: "attribute_filter",
                    using: attributeFilterUsing(displayForm),
                    state: negativeSelection ? { exclude: values } : { include: values },
                    title: title ?? displayForms?.get(displayForm)?.title,
                });
            }
        }
        if (isDashboardAbsoluteGranularityDateFilter(filter)) {
            const { granularity, from, to, dataSet, localIdentifier } =
                filter.dashboardAbsoluteGranularityDateFilter;
            // The type promises one edge at least; a stored filter that has none selects no range.
            if (from !== undefined || to !== undefined) {
                converted.push({
                    title: DateFilterHelpers.getDateFilterRepresentation(
                        {
                            type: "absoluteGranularityForm",
                            visible: true,
                            localIdentifier: localIdentifier!,
                            granularity,
                            from,
                            to,
                        },
                        "en-US",
                        DEFAULT_MESSAGES["en-US"],
                        "full",
                        undefined,
                        weekStart,
                    ),
                    using: dataSet ? objRefToString(dataSet) : undefined,
                    type: "date_filter",
                    granularity: PERIOD_GRANULARITY_TO_GENAI[granularity],
                    ...toDatePeriodRange(from, to),
                });
            }
        }
        if (isDashboardDateFilter(filter)) {
            const { type, granularity, from, to, dataSet } = filter.dateFilter;
            const using = dataSet ? objRefToString(dataSet) : undefined;

            if (type === "absolute") {
                const convertedFrom = String(from);
                const convertedTo = String(to);
                converted.push({
                    title: DateFilterHelpers.getDateFilterRepresentation(
                        {
                            ...filter.dateFilter,
                            type: "absoluteForm",
                            visible: true,
                            localIdentifier: filter.dateFilter.localIdentifier!,
                            from: convertedFrom,
                            to: convertedTo,
                        },
                        "en-US",
                        DEFAULT_MESSAGES["en-US"],
                        "full",
                    ),
                    using,
                    type: "date_filter",
                    from: convertedFrom,
                    to: convertedTo,
                });
            }

            if (type === "relative") {
                const genAIGranularity = GRANULARITY_TO_GENAI[granularity];
                if (genAIGranularity && from !== undefined && to !== undefined) {
                    const convertedFrom = typeof from === "number" ? from : parseInt(String(from), 10);
                    const convertedTo = typeof to === "number" ? to : parseInt(String(to), 10);
                    converted.push({
                        title: DateFilterHelpers.getDateFilterRepresentation(
                            {
                                ...filter.dateFilter,
                                type: "relativeForm",
                                visible: true,
                                localIdentifier: filter.dateFilter.localIdentifier!,
                                from: convertedFrom,
                                to: convertedTo,
                            },
                            "en-US",
                            DEFAULT_MESSAGES["en-US"],
                            "full",
                        ),
                        using,
                        granularity: genAIGranularity,
                        type: "date_filter",
                        from: convertedFrom,
                        to: convertedTo,
                    });
                }
            }
        }
    }

    return converted;
}

/**
 * @internal
 */
export function buildWidgetsContext(
    widgetsMap: Pick<Map<ObjRef, IWidget>, "values" | "get"> | undefined,
    resultsIdMap?: Pick<Map<string, string | undefined>, "values" | "get">,
    visualizationSwitcherActiveVisualizations?: Record<string, string>,
    insightsMap?: Pick<Map<ObjRef, IInsight>, "get">,
    widgetFilters?: Map<string, GenAIUserContextFilter[]>,
): { widgets: IGenAIWidgetDescriptor[]; referencedObjects: IGenAIObjectReference[] } {
    const widgets: IGenAIWidgetDescriptor[] = [];
    const referencedObjects: IGenAIObjectReference[] = [];

    if (!widgetsMap) {
        return { widgets, referencedObjects };
    }

    const switcherChildRefs = new Set<string>();
    for (const widget of widgetsMap.values()) {
        if (isVisualizationSwitcherWidget(widget)) {
            for (const visualization of widget.visualizations) {
                switcherChildRefs.add(serializeObjRef(visualization.ref));
            }
        }
    }

    for (const widget of widgetsMap.values()) {
        if (isInsightWidget(widget)) {
            if (!switcherChildRefs.has(serializeObjRef(widget.ref))) {
                widgets.push(
                    buildWidgetContext(widget.title, widget.ref, "insight", {
                        insightRef: widget.insight,
                        resultId: resultsIdMap?.get(serializeObjRef(widget.ref)),
                        ...visualizationUrlOf(insightsMap, widget.insight),
                        filters: widgetFilters?.get(serializeObjRef(widget.ref)),
                    }),
                );
                referencedObjects.push({ type: "WIDGET", ref: widget.ref, title: widget.title });
            }
        }
        if (isVisualizationSwitcherWidget(widget)) {
            const activeVisualizationId =
                visualizationSwitcherActiveVisualizations?.[objRefToString(widget.ref)];
            const activeVisualization =
                widget.visualizations.find((v) => v.identifier === activeVisualizationId) ??
                widget.visualizations[0];
            widgets.push(
                buildWidgetContext(
                    widget.title || activeVisualization?.title,
                    widget.ref,
                    "visualizationSwitcher",
                    {
                        insightRef: activeVisualization?.insight,
                        resultId: activeVisualization
                            ? resultsIdMap?.get(serializeObjRef(activeVisualization.ref))
                            : undefined,
                        ...visualizationUrlOf(insightsMap, activeVisualization?.insight),
                        filters: widgetFilters?.get(serializeObjRef(widget.ref)),
                        // All child insights, so the BE can execute the non-active children
                        // (which have no cached result).
                        visualizations: widget.visualizations.map((v) =>
                            buildWidgetContext(v.title, v.ref, "insight", {
                                insightRef: v.insight,
                                ...visualizationUrlOf(insightsMap, v.insight),
                                filters: widgetFilters?.get(serializeObjRef(v.ref)),
                            }),
                        ),
                    },
                ),
            );
            referencedObjects.push({
                type: "WIDGET",
                ref: widget.ref,
                title: widget.title || activeVisualization?.title,
            });
        }
        if (isRichTextWidget(widget)) {
            widgets.push(
                buildWidgetContext(widget.title, widget.ref, "richText", {
                    content: widget.content,
                }),
            );
        }
    }

    return { widgets, referencedObjects };
}

//utils

function visualizationUrlOf(
    insightsMap: Pick<Map<ObjRef, IInsight>, "get"> | undefined,
    insightRef: ObjRef | undefined,
): { visualizationUrl?: string } {
    const insight = insightRef ? insightsMap?.get(insightRef) : undefined;

    return insight ? { visualizationUrl: insightVisualizationUrl(insight) } : {};
}

const PERIOD_GRANULARITY_TO_GENAI: Record<
    DatePeriodGranularity,
    IGenAIUserContextAbsoluteGranularityDateFilter["granularity"]
> = {
    "GDC.time.week": "WEEK",
    "GDC.time.month": "MONTH",
    "GDC.time.quarter": "QUARTER",
    "GDC.time.year": "YEAR",
};

type GenAIRelativeGranularity = IGenAIUserContextRelativeDateFilter["granularity"];

const GRANULARITY_TO_GENAI: Partial<Record<DateFilterGranularity, GenAIRelativeGranularity>> = {
    "GDC.time.minute": "MINUTE",
    "GDC.time.hour": "HOUR",
    "GDC.time.date": "DAY",
    "GDC.time.week_us": "WEEK_US",
    "GDC.time.month": "MONTH",
    "GDC.time.quarter": "QUARTER",
    "GDC.time.year": "YEAR",
};
