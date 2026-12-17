// (C) 2023-2026 GoodData Corporation

import { v4 as uuidV4 } from "uuid";

import {
    type DeclarativeAnalyticalDashboard,
    type DeclarativeAnalyticalDashboardPermissionForAssignee,
    type DeclarativeAnalyticalDashboardPermissionForAssigneeRule,
    type DeclarativeFilterContext,
} from "@gooddata/api-client-tiger";
import type {
    ContainerWidget,
    Dashboard,
    DashboardAbsoluteDateFilter,
    DashboardAttributeFilter,
    DashboardFilters,
    DashboardMetricValueFilter,
    DashboardPeriodDateFilter,
    DashboardRelativeDateFilter,
    DashboardTextFilter,
    IgnoredDrillDown,
    IgnoredDrillDownIntersection,
    Interaction,
    InteractionFilters,
    InteractionIncludedSourceMeasureFilters,
    InteractionOpenParamUrl,
    LocalDateFilter,
    RichTextWidget,
    Section,
    State,
    Visualisation,
    VisualisationWidget,
    VisualizationSwitcherWidget,
    Widget,
} from "@gooddata/sdk-code-schemas/v1";
import {
    type DashboardAttributeFilterSelectionType,
    type DashboardDateFilterConfigMode,
    type DrillOrigin,
    type IDashboardAttributeFilterConfig,
    type IDashboardDateFilter,
    type IDashboardDateFilterConfig,
    type IDashboardDateFilterConfigItem,
    type IDashboardFilterGroup,
    type IDashboardFilterGroupsConfig,
    type IDashboardFilterReference,
    type IDashboardMeasureValueFilterConfig,
    type IDashboardParameter,
    type IDashboardPluginLink,
    type IDashboardTimezoneConfig,
    type IDrillDownIntersectionIgnoredAttributes,
    type IDrillDownReference,
    type IDrillToAttributeUrl,
    type IDrillToCustomUrl,
    type IDrillToDashboard,
    type IDrillToInsight,
    type IFilterContextDefinition,
    type IInsightWidget,
    type IInsightWidgetDefinition,
    type InsightDrillDefinition,
    type MeasureValueFilterCondition,
    isValidDashboardTimezoneId,
} from "@gooddata/sdk-model";

import { VisualisationsTypes } from "../conts.js";
import { type OverrideDashboardDefinition } from "../from/declarativeDashboardToYaml.js";
import { type DashboardTab, type ExportEntities } from "../types.js";
import { periodRange, readAbsoluteGranularityDateFilter } from "../utils/absoluteGranularityDateFilter.js";
import { parseUrlTarget } from "../utils/customUrl.js";
import { CoreErrorCode, type IErrorContext, newError, updateErrorContext } from "../utils/errors.js";
import { yamlConditionToMatch } from "../utils/filterUtils.js";
import { convertGranularity } from "../utils/granularityUtils.js";
import { isPeriodDateFilter, periodDateFilterToStored } from "../utils/periodDateFilter.js";
import { toDeclarativePermissions } from "../utils/permissionUtils.js";
import { collectFieldLevelFilters, convertIdToTitle, getFullField } from "../utils/sharedUtils.js";
import {
    isAttributeField,
    isAttributeFilter,
    isContainerWidget,
    isDashboardAbsoluteDateFilter,
    isDashboardArbitraryTextFilter,
    isDashboardAttributeFilter,
    isDashboardDateFilter,
    isDashboardMatchTextFilter,
    isDashboardMetricValueFilter,
    isDashboardNoopDateFilter,
    isDashboardRelativeDateFilter,
    isDashboardTextFilter,
    isDateFilter,
    isInsightWidget,
    isMetricValueFilter,
    isRankingFilter,
    isRichTextWidget,
    isVisualizationSwitcherWidget,
    parseReferenceObject,
} from "../utils/typeGuards.js";
import { createIdentifier, createLocalIdentifier } from "../utils/yamlUtils.js";

/** @internal */
export type DashboardDefinition = Pick<
    OverrideDashboardDefinition,
    | "layout"
    | "plugins"
    | "dateFilterConfig"
    | "dateFilterConfigs"
    | "timezoneConfig"
    | "disableCrossFiltering"
    | "disableUserFilterSave"
    | "disableUserFilterReset"
    | "disableFilterViews"
    | "enablePersistentFiltersAcrossTabs"
    | "attributeFilterConfigs"
    | "measureValueFilterConfigs"
    | "filterContextRef"
    | "tabs"
    | "activeTabLocalIdentifier"
    | "parameters"
> & {
    version: string;
};

type YamlTimezoneConfig = NonNullable<Dashboard["timezone_config"]>;

/** @internal */
export type FilterContextDefinition = Pick<IFilterContextDefinition, "filters"> & {
    version: string;
};
/** @internal */
export type DashboardSection = Required<DashboardDefinition>["layout"]["sections"][number];
/** @internal */
export type DashboardWidget = DashboardSection["items"][number];
/** @internal */
export type EmptyValueHandling = NonNullable<IDashboardDateFilter["dateFilter"]["emptyValueHandling"]>;

function extractDashboardEmptyValueHandling(filter: unknown): EmptyValueHandling | undefined {
    const value = (filter as { empty_values?: unknown }).empty_values;
    if (value === "include" || value === "exclude" || value === "only") {
        return value;
    }
    return undefined;
}

function createFilterContextId(baseId: string): string {
    return `${baseId}_filterContext_${uuidV4()}`;
}

/**
 * Convert YAML tabs to Dashboard tabs with their own layouts and filter contexts.
 * Each tab maintains its own sections, filters, and filter configurations independently.
 * Filter contexts are created as separate entities referenced by filterContextRef.
 */
function yamlTabsToDeclarative(
    entities: ExportEntities,
    tabs: Array<{
        id: string;
        title: string;
        filters?: Dashboard["filters"];
        parameters?: Dashboard["parameters"];
        sections?: Section[];
    }>,
    enableSectionHeaders?: boolean,
): {
    tabs: DashboardTab[];
    filterContexts: DeclarativeFilterContext[];
} {
    const declarativeTabs: DashboardTab[] = [];
    const filterContexts: DeclarativeFilterContext[] = [];

    tabs.forEach((tab) => {
        // Convert tab sections to layout
        const layout = yamlLayoutToDeclarative(entities, tab.sections, enableSectionHeaders);

        // Process tab filters to get filter context and configs
        const {
            filterContext,
            dateFilterConfig,
            dateFilterConfigs,
            attributeFilterConfigs,
            measureValueFilterConfigs,
            filterGroupsConfig,
        } = yamlFilterContextToDeclarative(tab.id, tab.filters);

        // Store the filter context separately
        filterContexts.push(filterContext);

        // Create the tab structure with filterContextRef
        declarativeTabs.push({
            localIdentifier: tab.id,
            title: tab.title,
            layout,
            filterContextRef: createIdentifier<any>(filterContext.id, { forceType: "filterContext" }),
            dateFilterConfig,
            dateFilterConfigs,
            attributeFilterConfigs,
            measureValueFilterConfigs,
            ...(filterGroupsConfig ? { filterGroupsConfig } : {}),
            ...(tab.parameters?.length ? { parameters: yamlParametersToDeclarative(tab.parameters) } : {}),
        });
    });

    return {
        tabs: declarativeTabs,
        filterContexts,
    };
}

/**
 * V2 (legacy): tabs present in YAML — mirror tabs[0] content into root-level properties
 * for backward compatibility with consumers that read root layout/filters.
 */
function processDashboardWithTabsV2(entities: ExportEntities, input: Dashboard) {
    const tabsResult = yamlTabsToDeclarative(entities, input.tabs!, input.enable_section_headers);

    const defaultTabIndex = 0;
    const defaultTab = tabsResult.tabs[defaultTabIndex];
    return {
        layout: defaultTab.layout,
        filterContext: tabsResult.filterContexts[defaultTabIndex],
        dateFilterConfig: defaultTab.dateFilterConfig,
        dateFilterConfigs: defaultTab.dateFilterConfigs,
        attributeFilterConfigs: defaultTab.attributeFilterConfigs,
        measureValueFilterConfigs: defaultTab.measureValueFilterConfigs,
        parameters: defaultTab.parameters,
        tabs: tabsResult.tabs,
        tabFilterContexts: tabsResult.filterContexts,
    };
}

/**
 * V2 (legacy): no tabs in YAML — wrap root content in a synthetic single tab AND keep
 * the same content at root level. Produces the duplicated declarative shape the older
 * SDK readers expect.
 */
function processDashboardWithoutTabsV2(entities: ExportEntities, input: Dashboard) {
    const {
        filterContext,
        tabFilterContexts: _tabFilterContexts,
        ...rest
    } = processDashboardWithTabsV2(entities, {
        ...input,
        tabs: [
            {
                id: "defaultTabId",
                title: "",
                filters: input.filters,
                parameters: input.parameters,
                sections: input.sections ?? [],
            },
        ],
    });

    const dashboardFilterContextId = createFilterContextId(input.id);
    const dashboardFilterContext = {
        ...filterContext,
        id: dashboardFilterContextId,
    };

    return {
        ...rest,
        tabs: rest.tabs.map((tab) => ({
            ...tab,
            filterContextRef: createIdentifier<any>(dashboardFilterContextId, { forceType: "filterContext" }),
        })),
        filterContext: dashboardFilterContext,
        tabFilterContexts: [dashboardFilterContext],
    };
}

/**
 * V3 (clean): tabs present in YAML — tabs are the sole source of layout and filter content.
 * No root-level mirroring. Root filter context reference is left empty; per-tab filter
 * context refs are the only source.
 */
function processDashboardWithTabsV3(entities: ExportEntities, input: Dashboard) {
    const tabsResult = yamlTabsToDeclarative(entities, input.tabs!, input.enable_section_headers);

    return {
        layout: undefined,
        filterContext: undefined,
        dateFilterConfig: undefined,
        dateFilterConfigs: undefined,
        attributeFilterConfigs: undefined,
        measureValueFilterConfigs: undefined,
        parameters: undefined,
        tabs: tabsResult.tabs,
        tabFilterContexts: tabsResult.filterContexts,
    };
}

/**
 * V3 (clean): no tabs in YAML — wrap root content in a synthetic single tab. No content
 * is left at root level in the resulting declarative model.
 */
function processDashboardWithoutTabsV3(entities: ExportEntities, input: Dashboard) {
    const tabsResult = yamlTabsToDeclarative(
        entities,
        [
            {
                id: "defaultTabId",
                title: "",
                filters: input.filters,
                parameters: input.parameters,
                sections: input.sections ?? [],
            },
        ],
        input.enable_section_headers,
    );

    return {
        layout: undefined,
        filterContext: undefined,
        dateFilterConfig: undefined,
        dateFilterConfigs: undefined,
        attributeFilterConfigs: undefined,
        measureValueFilterConfigs: undefined,
        parameters: undefined,
        tabs: tabsResult.tabs,
        tabFilterContexts: tabsResult.filterContexts,
    };
}

/** @public */
export function yamlDashboardToDeclarative(
    entities: ExportEntities,
    input: Dashboard,
): {
    dashboard: DeclarativeAnalyticalDashboard;
    filterContext?: DeclarativeFilterContext;
    tabFilterContexts?: DeclarativeFilterContext[];
} {
    const hasTabs = Boolean(input.tabs && input.tabs.length > 0);
    const hasRootContent = Boolean(
        (input.sections && input.sections.length > 0) ||
        (input.filters && Object.keys(input.filters).length > 0) ||
        (input.parameters && input.parameters.length > 0),
    );

    if (hasTabs && hasRootContent) {
        throw newError(CoreErrorCode.TabsAndRootContentMutuallyExclusive, [input.id]);
    }

    const yamlVersion = input.version ?? "2";

    // Process dashboard based on YAML version and whether it has tabs.
    // V2 mirrors content into root for backward compat; V3 keeps content only inside tabs.
    const {
        layout,
        filterContext,
        dateFilterConfig,
        dateFilterConfigs,
        attributeFilterConfigs,
        measureValueFilterConfigs,
        parameters,
        tabs,
        tabFilterContexts,
    } =
        yamlVersion === "3"
            ? hasTabs
                ? processDashboardWithTabsV3(entities, input)
                : processDashboardWithoutTabsV3(entities, input)
            : hasTabs
              ? processDashboardWithTabsV2(entities, input)
              : processDashboardWithoutTabsV2(entities, input);

    const plugins = yamlPluginsToDeclarative(input.plugins);
    const timezoneConfig = yamlTimezoneConfigToDeclarative(input.timezone_config);
    const [, permissions] = toDeclarativePermissions(input.permissions) as [
        Array<
            | DeclarativeAnalyticalDashboardPermissionForAssignee
            | DeclarativeAnalyticalDashboardPermissionForAssigneeRule
        >,
        [],
    ];

    const content: DashboardDefinition =
        yamlVersion === "3"
            ? {
                  version: "3",
                  plugins,
                  tabs,
                  ...(timezoneConfig ? { timezoneConfig } : {}),
                  ...(input.cross_filtering === false ? { disableCrossFiltering: true } : {}),
                  ...(input.user_filters_save === false ? { disableUserFilterSave: true } : {}),
                  ...(input.user_filters_reset === false ? { disableUserFilterReset: true } : {}),
                  ...(input.filter_views === false ? { disableFilterViews: true } : {}),
                  ...(typeof input.persistent_filters_across_tabs === "boolean"
                      ? { enablePersistentFiltersAcrossTabs: input.persistent_filters_across_tabs }
                      : {}),
              }
            : {
                  version: "2",
                  layout,
                  plugins,
                  attributeFilterConfigs,
                  measureValueFilterConfigs,
                  dateFilterConfig,
                  dateFilterConfigs,
                  ...(parameters ? { parameters } : {}),
                  ...(timezoneConfig ? { timezoneConfig } : {}),
                  ...(tabs ? { tabs } : {}),
                  ...(input.cross_filtering === false ? { disableCrossFiltering: true } : {}),
                  ...(input.user_filters_save === false ? { disableUserFilterSave: true } : {}),
                  ...(input.user_filters_reset === false ? { disableUserFilterReset: true } : {}),
                  ...(input.filter_views === false ? { disableFilterViews: true } : {}),
                  ...(typeof input.persistent_filters_across_tabs === "boolean"
                      ? { enablePersistentFiltersAcrossTabs: input.persistent_filters_across_tabs }
                      : {}),
                  filterContextRef: filterContext
                      ? createIdentifier<any>(filterContext.id, { forceType: "filterContext" })
                      : undefined,
              };

    const dashboard = {
        id: input.id,
        title: input.title ?? convertIdToTitle(input.id),
        tags: input.tags ?? [],
        description: input.description ?? "",
        content,
        permissions,
    };

    return {
        dashboard,
        filterContext,
        ...(tabFilterContexts && tabFilterContexts.length > 0 ? { tabFilterContexts } : {}),
    };
}

function yamlLayoutToDeclarative(
    entities: ExportEntities,
    sections: Section[] = [],
    enableSectionHeaders?: boolean,
): DashboardDefinition["layout"] {
    return {
        type: "IDashboardLayout",
        sections: sections.map((yamlSection) =>
            yamlSectionToDeclarative(entities, yamlSection, enableSectionHeaders),
        ),
        ...(enableSectionHeaders === undefined
            ? {}
            : {
                  configuration: {
                      sections: {
                          enableHeader: enableSectionHeaders,
                      },
                  },
              }),
    };
}

function yamlSectionToDeclarative(
    entities: ExportEntities,
    yamlSection: Section,
    enableSectionHeaders?: boolean,
): DashboardSection {
    return {
        type: "IDashboardLayoutSection",
        ...(yamlSection.title || yamlSection.description
            ? {
                  header: {
                      title: yamlSection.title ?? "",
                      description: yamlSection.description ?? "",
                  },
              }
            : {}),
        items: yamlSection.widgets
            .map((widget) => yamlWidgetItemToDeclarative(entities, widget, enableSectionHeaders))
            .filter(Boolean) as DashboardWidget[],
    };
}

/** @internal */
export function yamlWidgetItemToDeclarative(
    entities: ExportEntities,
    input: Widget,
    enableSectionHeaders?: boolean,
): DashboardWidget | null {
    const size = yamlSizeToDeclarative(input);
    const widget = yamlWidgetToDeclarative(entities, input, enableSectionHeaders ?? true);

    if (!widget) {
        return null;
    }

    return {
        type: "IDashboardLayoutItem",
        size,
        widget,
    };
}

function yamlSizeToDeclarative(input: Widget) {
    return {
        xl: {
            gridWidth: input.columns ?? 12,
            gridHeight: input.rows ?? 22,
        },
    };
}

/** @internal */
export function yamlInsightWidgetToDeclarative(
    entities: ExportEntities,
    input: VisualisationWidget,
): IInsightWidgetDefinition {
    const target = entities
        .filter((e) => VisualisationsTypes.includes(e.type))
        .find((e) => e.id === input.visualization)?.data as Visualisation;

    return {
        ...(input.id ? { localIdentifier: input.id } : {}),
        type: "insight",
        insight: createIdentifier<any>(input.visualization, { forceType: "visualizationObject" }),
        title: input.title || target?.title || "",
        description: useInherit(input.description),
        configuration: {
            hideTitle: input.title === false,
            description: {
                includeMetrics: false,
                source:
                    input.description === "inherit" || input.description === undefined ? "insight" : "widget",
                visible: input.description !== false,
            },
        },
        ignoreDashboardFilters: (input.ignored_filters ?? [])
            .map((filterId) => yamlIgnoredFilterToDeclarative(filterId))
            .filter(Boolean) as IDashboardFilterReference[],
        ...(input.date
            ? {
                  dateDataSet: createIdentifier<any>(input.date, { forceType: "dataset" }),
              }
            : {}),
        properties: yamlWidgetPropertiesToDeclarative(input),
        drills: (input.interactions ?? [])
            .map((interaction) => yamlInteractionToDeclarative(entities, input.visualization, interaction))
            .filter(Boolean) as InsightDrillDefinition[],
        ignoredDrillDownHierarchies: (input.ignored_drill_downs ?? [])
            .map((hierarchy) => yamlIgnoredDrillDownToDeclarative(entities, input.visualization, hierarchy))
            .filter(Boolean) as IDrillDownReference[],
        drillDownIntersectionIgnoredAttributes: (input.ignored_drill_downs_intersections ?? [])
            .map((intersection) =>
                yamlIgnoredDrillDownsIntersectionsToDeclarative(entities, input.visualization, intersection),
            )
            .filter(Boolean) as IDrillDownIntersectionIgnoredAttributes[],
        ...(input.ignored_cross_filtering ? { ignoreCrossFiltering: true } : {}),
    };
}

/** @internal */
export function yamlWidgetToDeclarative(
    entities: ExportEntities,
    input: VisualisationWidget | RichTextWidget | VisualizationSwitcherWidget | ContainerWidget,
    enableSectionHeaders?: boolean,
): DashboardWidget["widget"] {
    if (isContainerWidget(input)) {
        return {
            ...(input.container ? { localIdentifier: input.container } : {}),
            type: "IDashboardLayout",
            sections: input.sections.map((section) => ({
                type: "IDashboardLayoutSection",
                header: {
                    ...(enableSectionHeaders && section.title ? { title: section.title } : {}),
                    ...(enableSectionHeaders && section.description
                        ? { description: section.description }
                        : {}),
                },
                items: section.widgets
                    .map((widget) => yamlWidgetItemToDeclarative(entities, widget, enableSectionHeaders))
                    .filter(Boolean) as DashboardWidget[],
            })),
            configuration: {
                sections: {
                    enableHeader:
                        input.enable_section_headers === undefined
                            ? !!input.sections.some((s) => s.title || s.description)
                            : input.enable_section_headers,
                },
                ...(input.layout_direction ? { direction: input.layout_direction } : {}),
            },
        } as any;
    }
    if (isVisualizationSwitcherWidget(input)) {
        const visualizations = input.visualizations
            .map((vis) => yamlInsightWidgetToDeclarative(entities, vis) as IInsightWidget)
            .filter((vis) => vis !== null && vis !== undefined);
        return {
            ...(input.id ? { localIdentifier: input.id } : {}),
            type: "visualizationSwitcher",
            visualizations,
            description: "",
            title: "",
            drills: [],
            ignoreDashboardFilters: [],
        };
    }
    if (isRichTextWidget(input)) {
        return {
            ...(input.id ? { localIdentifier: input.id } : {}),
            type: "richText",
            content: input.content,
            description: "",
            title: "",
            drills: [],
            ignoreDashboardFilters: [],
        };
    }
    if (isInsightWidget(input)) {
        return yamlInsightWidgetToDeclarative(entities, input);
    }
    return undefined;
}

function yamlIgnoredDrillDownToDeclarative(
    entities: ExportEntities,
    visualization: string,
    hierarchy: IgnoredDrillDown,
): IDrillDownReference | null {
    const target = entities
        .filter((e) => VisualisationsTypes.includes(e.type))
        .find((e) => e.id === visualization)?.data as Visualisation;

    if (!target) {
        return null;
    }

    if (hierarchy.hierarchy) {
        return {
            type: "attributeHierarchyReference",
            attributeHierarchy: hierarchy.hierarchy as any,
            attribute: createIdentifier<any>(hierarchy.on),
        };
    }
    if (hierarchy.template) {
        return {
            type: "dateHierarchyReference",
            dateHierarchyTemplate: hierarchy.template as any,
            dateDatasetAttribute: createIdentifier<any>(hierarchy.on),
        };
    }

    return null;
}

function yamlIgnoredDrillDownsIntersectionsToDeclarative(
    entities: ExportEntities,
    visualization: string,
    intersection: IgnoredDrillDownIntersection,
): IDrillDownIntersectionIgnoredAttributes | null {
    if (!intersection.attributes || intersection.attributes.length === 0) {
        return null;
    }

    const drillDownReference = yamlIgnoredDrillDownToDeclarative(
        entities,
        visualization,
        intersection.hierarchy,
    );

    if (!drillDownReference) {
        return null;
    }

    return {
        ignoredAttributes: intersection.attributes.map((attribute) => attribute),
        drillDownReference,
    };
}

function yamlWidgetPropertiesToDeclarative(input: VisualisationWidget): any {
    const controls = {} as any;

    if (input.zoom_data) {
        controls.zoomInsight = true;
    }

    if (Object.keys(controls).length > 0) {
        return {
            controls,
        };
    }
    return {};
}

/** @internal */
export function yamlInteractionToDeclarative(
    entities: ExportEntities,
    visualisation: string,
    input: Interaction,
): IDrillToInsight | IDrillToDashboard | IDrillToCustomUrl | IDrillToAttributeUrl | null {
    const target = entities
        .filter((e) => VisualisationsTypes.includes(e.type))
        .find((e) => e.id === visualisation)?.data as Visualisation;

    if (!target) {
        return null;
    }

    const field = target.query.fields[input.click_on as string] ?? null;
    if (!field) {
        return null;
    }

    const origin: DrillOrigin = isAttributeField(getFullField(field))
        ? {
              type: "drillFromAttribute",
              attribute: createLocalIdentifier(input.click_on as string),
          }
        : {
              type: "drillFromMeasure",
              measure: createLocalIdentifier(input.click_on as string),
          };

    const sourceMeasureFilters = collectFieldLevelFilters(target);
    const interactionFilters = yamlInteractionFiltersToDeclarative(
        input,
        target.query?.filter_by,
        sourceMeasureFilters,
    );
    const ignoredAttrs = (input.ignored_intersection_attributes as string[] | undefined)?.length
        ? { drillIntersectionIgnoredAttributes: input.ignored_intersection_attributes as string[] }
        : {};

    if (input.open_visualization) {
        const target = createIdentifier<any>((input.open_visualization ?? "") as string, {
            forceType: "visualizationObject",
        });
        return {
            type: "drillToInsight",
            transition: "pop-up",
            target,
            origin,
            ...interactionFilters.ignoredAttrs,
            ...interactionFilters.ignoredDashboardFilters,
            ...interactionFilters.includedSourceInsight,
            ...interactionFilters.includedSourceMeasure,
        } as IDrillToInsight;
    }
    if (input.open_dashboard) {
        const target = createIdentifier<any>((input.open_dashboard ?? "") as string, {
            forceType: "analyticalDashboard",
        });
        return {
            type: "drillToDashboard",
            transition: "in-place",
            target,
            origin,
            ...(input.open_dashboard_tab ? { targetTabLocalIdentifier: input.open_dashboard_tab } : {}),
            ...interactionFilters.ignoredAttrs,
            ...interactionFilters.ignoredDashboardFilters,
            ...interactionFilters.includedSourceInsight,
            ...interactionFilters.includedSourceMeasure,
        } as IDrillToDashboard;
    }
    if (input.open_url && typeof input.open_url === "string") {
        const url = parseUrlTarget(input.open_url as string) as any;
        return {
            type: "drillToCustomUrl",
            transition: "new-window",
            target: {
                url,
            },
            origin,
            ...ignoredAttrs,
        } as IDrillToCustomUrl;
    }
    if (input.open_url && typeof input.open_url === "object") {
        const url = input.open_url as InteractionOpenParamUrl;
        const displayForm = createIdentifier<any>((url["label"] ?? "") as string);
        const hyperlinkDisplayForm = createIdentifier<any>((url["href"] ?? "") as string);
        return {
            type: "drillToAttributeUrl",
            transition: "new-window",
            target: {
                displayForm,
                hyperlinkDisplayForm,
            },
            origin,
            ...ignoredAttrs,
        } as IDrillToAttributeUrl;
    }
    return null;
}

type LegacyInteractionFilterFields = {
    ignored_intersection_attributes?: string[];
    ignored_dashboard_filters?: string[];
    included_source_insight_filters?: string[];
    included_source_measure_filters?: InteractionIncludedSourceMeasureFilters;
};

type SourceVisualizationFilters = NonNullable<Visualisation["query"]>["filter_by"];

type InteractionExclude = NonNullable<InteractionFilters["exclude"]>;
type InteractionInclude = Omit<
    NonNullable<InteractionFilters["include"]>,
    "visualization_filters" | "metric_filters"
> & {
    visualization_filters?: string[];
    metric_filters?: string[];
};

function yamlInteractionFiltersToDeclarative(
    input: Interaction,
    sourceVisualizationFilters?: SourceVisualizationFilters,
    sourceMeasureFilters?: SourceVisualizationFilters,
) {
    const interaction = input as Interaction &
        LegacyInteractionFilterFields & {
            filters?: Omit<InteractionFilters, "exclude" | "include"> & {
                exclude?: InteractionExclude;
                include?: InteractionInclude;
            };
        };
    const excluded = interaction.filters?.exclude;
    const included = interaction.filters?.include;

    const ignoredAttrs = (excluded?.drilled_datapoint ?? interaction.ignored_intersection_attributes)?.length
        ? {
              drillIntersectionIgnoredAttributes: (excluded?.drilled_datapoint ??
                  interaction.ignored_intersection_attributes) as string[],
          }
        : {};
    const ignoredDashboardFilters = (excluded?.dashboard_filters ?? interaction.ignored_dashboard_filters)
        ?.length
        ? {
              ignoredDashboardFilters: (excluded?.dashboard_filters ??
                  interaction.ignored_dashboard_filters) as string[],
          }
        : {};
    const includedSourceInsight =
        included?.visualization_filters ?? interaction.included_source_insight_filters;
    const includedSourceMeasure = included?.metric_filters ?? interaction.included_source_measure_filters;

    return {
        ignoredAttrs,
        ignoredDashboardFilters,
        includedSourceInsight: includedSourceInsight
            ? {
                  includedSourceInsightFiltersObjRefs: yamlSourceFiltersToDeclarative(
                      includedSourceInsight,
                      sourceVisualizationFilters,
                  ),
              }
            : {},
        includedSourceMeasure: includedSourceMeasure
            ? {
                  includedSourceMeasureFiltersObjRefs: yamlSourceFiltersToDeclarative(
                      includedSourceMeasure,
                      sourceMeasureFilters,
                  ),
              }
            : {},
    };
}

function yamlSourceFiltersToDeclarative(
    input: string[],
    sourceVisualizationFilters?: SourceVisualizationFilters,
): any[] {
    return input
        .map((filterId) => sourceInsightFilterIdToDeclarative(filterId, sourceVisualizationFilters))
        .filter(Boolean);
}

function sourceInsightFilterIdToDeclarative(
    filterId: string,
    sourceVisualizationFilters?: SourceVisualizationFilters,
) {
    const filter = sourceVisualizationFilters?.[filterId];
    if (!filter) {
        return null;
    }

    if (isAttributeFilter(filter)) {
        return {
            type: "attributeFilter",
            label: createIdentifier<any>(filter.using),
        };
    }
    if (isDateFilter(filter)) {
        return {
            type: "dateFilter",
            dataSet: createIdentifier<any>(filter.using, { forceType: "dataset" }),
        };
    }
    if (isMetricValueFilter(filter)) {
        return {
            type: "measureValueFilter",
            measure:
                createIdentifier<any>(filter.using, { forceMetric: true }) ??
                createLocalIdentifier(filter.using),
        };
    }
    if (isRankingFilter(filter)) {
        return {
            type: "rankingFilter",
            measure:
                createIdentifier<any>(filter.using, { forceMetric: true }) ??
                createLocalIdentifier(filter.using),
        };
    }

    return null;
}

/** @internal */
export function yamlIgnoredFilterToDeclarative(input: string): IDashboardFilterReference | null {
    const ref = parseReferenceObject(input);

    if (ref?.type === "label" || ref?.type === "computed_attribute") {
        return {
            type: "attributeFilterReference",
            displayForm: createIdentifier<any>(input),
        };
    }
    if (ref?.type === "dataset") {
        return {
            type: "dateFilterReference",
            dataSet: createIdentifier<any>(input),
        };
    }

    if (ref?.type === "metric") {
        return {
            type: "measureValueFilterReference",
            measure: createIdentifier<any>(input, { forceMetric: true }),
        };
    }
    return null;
}

function yamlParametersToDeclarative(parameters: Required<Dashboard>["parameters"]): IDashboardParameter[] {
    return parameters.map((parameter) => ({
        ref: createIdentifier<any>(parameter.id, { forceType: "parameter" }),
        parameterType: parameter.type,
        ...(parameter.value === undefined ? {} : { value: parameter.value }),
        ...(parameter.title === undefined ? {} : { label: parameter.title }),
        ...(parameter.mode && parameter.mode !== "active" ? { mode: parameter.mode } : {}),
    })) as IDashboardParameter[];
}

/** @internal */
export function yamlPluginsToDeclarative(plugins: Dashboard["plugins"]) {
    return plugins?.map((plugin) => yamlPluginToDeclarative(plugin));
}

function yamlPluginToDeclarative(input: Required<Dashboard>["plugins"][number]): IDashboardPluginLink {
    if (typeof input === "string") {
        return {
            type: "IDashboardPluginLink",
            plugin: createIdentifier<any>(input, { forceType: "dashboardPlugin" }),
        };
    }
    return {
        type: "IDashboardPluginLink",
        plugin: createIdentifier<any>(input.id, { forceType: "dashboardPlugin" }),
        parameters: serialiseParameters(input.parameters ?? ""),
    };
}

function yamlTimezoneConfigToDeclarative(
    input: YamlTimezoneConfig | undefined,
    errorContext?: IErrorContext,
): IDashboardTimezoneConfig | undefined {
    if (!input) {
        return undefined;
    }

    if (input.timezone_id !== undefined && !isValidDashboardTimezoneId(input.timezone_id)) {
        throw newError(
            CoreErrorCode.InvalidIanaTimezoneId,
            [input.timezone_id],
            updateErrorContext(errorContext, { path: ["timezone_config", "timezone_id"] }),
        );
    }

    return {
        ...(input.timezone_id ? { timezoneId: input.timezone_id } : {}),
        ...(input.show_timezone_info ? { showTimezoneInfo: input.show_timezone_info } : {}),
        ...(input.allow_user_override_in_view_mode
            ? { allowUserOverrideInViewMode: input.allow_user_override_in_view_mode }
            : {}),
    };
}

function isFilterGroup(
    filter: unknown,
): filter is { type: "filter_group"; title: string; filters: DashboardFilters } {
    return (
        typeof filter === "object" &&
        filter !== null &&
        "type" in filter &&
        (filter as { type: string }).type === "filter_group" &&
        "filters" in filter
    );
}

function flattenFilters(
    yamlFilters: DashboardFilters | undefined,
): Record<
    string,
    | DashboardAttributeFilter
    | DashboardTextFilter
    | DashboardAbsoluteDateFilter
    | DashboardRelativeDateFilter
    | DashboardPeriodDateFilter
    | DashboardMetricValueFilter
> {
    if (!yamlFilters) {
        return {};
    }
    const result: Record<
        string,
        | DashboardAttributeFilter
        | DashboardTextFilter
        | DashboardAbsoluteDateFilter
        | DashboardRelativeDateFilter
        | DashboardPeriodDateFilter
        | DashboardMetricValueFilter
    > = {};

    for (const [key, filter] of Object.entries(yamlFilters)) {
        if (isFilterGroup(filter)) {
            // Flatten nested filters from the group
            const nestedFlat = flattenFilters(filter.filters);
            Object.assign(result, nestedFlat);
        } else {
            result[key] = filter as
                | DashboardAttributeFilter
                | DashboardTextFilter
                | DashboardAbsoluteDateFilter
                | DashboardRelativeDateFilter
                | DashboardPeriodDateFilter
                | DashboardMetricValueFilter;
        }
    }

    return result;
}

/**
 * The display form a dashboard filter's `using` names. An attribute stands for its primary label,
 * which has the attribute's id. Every other reference converts as written.
 */
function filterDisplayForm(using: string | undefined) {
    const reference = using ?? "";
    return parseReferenceObject(reference)?.type === "attribute"
        ? createIdentifier(reference, { forceType: "label" })
        : createIdentifier(reference);
}

/**
 * A full date under WEEK, MONTH, QUARTER, YEAR, WEEK_US or a fiscal granularity, as an older clone wrote it, is
 * the absolute date filter of those days, stored without that granularity. `fullDatePeriods: "reject"` refuses it.
 *
 * @internal
 */
export function yamlFilterContextToDeclarative(
    baseId: string,
    yamlFilters: DashboardFilters | undefined,
    options?: { fullDatePeriods?: "reject" | "absolute" },
): {
    filterContext: DeclarativeFilterContext;
    dateFilterConfig: IDashboardDateFilterConfig | undefined;
    dateFilterConfigs: IDashboardDateFilterConfigItem[] | undefined;
    attributeFilterConfigs: IDashboardAttributeFilterConfig[] | undefined;
    measureValueFilterConfigs: IDashboardMeasureValueFilterConfig[] | undefined;
    filterGroupsConfig: IDashboardFilterGroupsConfig | undefined;
} {
    const dateFilterConfig: Partial<IDashboardDateFilterConfig> = {};
    const dateFilterConfigs: IDashboardDateFilterConfigItem[] = [];
    const attributeFilterConfigs: IDashboardAttributeFilterConfig[] = [];
    const measureValueFilterConfigs: IDashboardMeasureValueFilterConfig[] = [];

    // Extract filter groups configuration
    const filterGroupsConfig = extractFilterGroupsConfig(yamlFilters);

    // Flatten filter groups to get individual filters
    const flatFilters = flattenFilters(yamlFilters);

    const allFilters = Object.entries(flatFilters);
    const attributeFilters = allFilters.filter(([, filter]) => isDashboardAttributeFilter(filter));
    const textFilters = allFilters.filter(([, filter]) => isDashboardTextFilter(filter));
    const dateFilters = allFilters.filter(([, filter]) => isDashboardDateFilter(filter));

    const resolveFilterParents = (
        parents: Array<string | LocalDateFilter> | undefined,
        allowTextParents = false,
    ) => {
        const attributeParents = parents?.filter((parent) => {
            const item = normalizeLocalDateFilter(parent);
            return (
                attributeFilters.some(([attributeKey]) => attributeKey === item.using) ||
                (allowTextParents && textFilters.some(([textKey]) => textKey === item.using))
            );
        });
        const dateParents = parents?.filter((parent) => {
            // Common-date object parents WITH a date field are accepted unconditionally — the common
            // date filter may not be materialized as a keyed entry (e.g. all-time), so it won't appear
            // in dateFilters. Requiring `date` prevents a { using, common: true } entry without a
            // dataset from bypassing validation: without `date`, mapDateParentToFilterElementByDate
            // produces no dataSet, and the runtime legacy fallback then treats filterLocalIdentifier
            // as a dataset id — wrong when using holds a date-filter localId like "0_dateFilter".
            if (typeof parent === "object" && parent?.common === true && parent.date) {
                return true;
            }
            // Non-common object parents and plain string parents (including bare-string legacy common-date
            // references) are validated against the existing date filter keys.
            // For objects, extract .using so the comparison is always string vs string.
            const key = typeof parent === "object" && parent !== null ? parent.using : parent;
            return dateFilters.some(([dateKey]) => dateKey === key);
        });

        return { attributeParents, dateParents };
    };

    const filters = Object.keys(flatFilters)
        .map((key) => {
            const filter = flatFilters[key];
            const isAbsoluteDateFilter = isDashboardAbsoluteDateFilter(filter);
            const isRelativeDateFilter = isDashboardRelativeDateFilter(filter);
            const isPeriodFilter = isPeriodDateFilter(filter);

            if (isDashboardArbitraryTextFilter(filter)) {
                const attributeFilterConfig: Partial<IDashboardAttributeFilterConfig> = {};
                if (filter.mode && filter.mode !== "active") {
                    attributeFilterConfig.mode = filter.mode;
                }
                if (filter.display_as) {
                    attributeFilterConfig.displayAsLabel = createIdentifier<any>(filter.display_as, {
                        forceType: "label",
                    });
                }
                if (filter.selection_type) {
                    attributeFilterConfig.selectionType =
                        filter.selection_type as DashboardAttributeFilterSelectionType;
                }
                if ((filter.mode && filter.mode !== "active") || filter.display_as || filter.selection_type) {
                    attributeFilterConfig.localIdentifier = key;
                    attributeFilterConfigs.push(attributeFilterConfig as IDashboardAttributeFilterConfig);
                }
                const { attributeParents, dateParents } = resolveFilterParents(filter.parents, true);

                return {
                    arbitraryAttributeFilter: {
                        displayForm: filterDisplayForm(filter.using),
                        values: filter.values ?? [],
                        negativeSelection: filter.condition === "isNot",
                        localIdentifier: key,
                        ...(attributeParents && attributeParents.length > 0
                            ? {
                                  filterElementsBy: attributeParents.map((parent) => ({
                                      filterLocalIdentifier:
                                          typeof parent === "string" ? parent : parent.using,
                                      over: {
                                          attributes: [],
                                      },
                                  })),
                              }
                            : {}),
                        ...(dateParents && dateParents.length > 0
                            ? {
                                  filterElementsByDate: dateParents.map(mapDateParentToFilterElementByDate),
                              }
                            : {}),
                        ...(filter.metric_filters
                            ? {
                                  validateElementsBy: filter["metric_filters"].map((metricFilter) =>
                                      createIdentifier(metricFilter, { forceMetric: true }),
                                  ),
                              }
                            : {}),
                        title: filter.title,
                    },
                };
            }
            if (isDashboardMatchTextFilter(filter)) {
                const attributeFilterConfig: Partial<IDashboardAttributeFilterConfig> = {};
                if (filter.mode && filter.mode !== "active") {
                    attributeFilterConfig.mode = filter.mode;
                }
                if (filter.display_as) {
                    attributeFilterConfig.displayAsLabel = createIdentifier<any>(filter.display_as, {
                        forceType: "label",
                    });
                }
                if (filter.selection_type) {
                    attributeFilterConfig.selectionType =
                        filter.selection_type as DashboardAttributeFilterSelectionType;
                }
                if ((filter.mode && filter.mode !== "active") || filter.display_as || filter.selection_type) {
                    attributeFilterConfig.localIdentifier = key;
                    attributeFilterConfigs.push(attributeFilterConfig as IDashboardAttributeFilterConfig);
                }

                const { operator, negativeSelection } = yamlConditionToMatch(filter.condition);

                return {
                    matchAttributeFilter: {
                        displayForm: filterDisplayForm(filter.using),
                        operator,
                        literal: filter.value,
                        caseSensitive: filter.case_sensitive,
                        negativeSelection,
                        localIdentifier: key,
                        title: filter.title,
                    },
                };
            }

            const period =
                isDashboardDateFilter(filter) && !isPeriodFilter
                    ? readAbsoluteGranularityDateFilter(
                          filter,
                          updateErrorContext(undefined, { path: [key] }),
                          {
                              fullDates: options?.fullDatePeriods ?? "absolute",
                          },
                      )
                    : undefined;
            if (period) {
                recordDateFilterSettings(filter, dateFilterConfig, dateFilterConfigs);
                const emptyValueHandling = extractDashboardEmptyValueHandling(filter);
                return {
                    dashboardAbsoluteGranularityDateFilter: {
                        localIdentifier: key,
                        granularity: period.granularity,
                        ...periodRange(period),
                        ...(filter["date"]
                            ? {
                                  dataSet: createIdentifier(filter["date"] as string, {
                                      forceType: "dataset",
                                  }),
                              }
                            : {}),
                        ...(emptyValueHandling ? { emptyValueHandling } : {}),
                    },
                };
            }

            if (isAbsoluteDateFilter || isRelativeDateFilter || isPeriodFilter) {
                const emptyValueHandling = extractDashboardEmptyValueHandling(filter);
                recordDateFilterSettings(filter, dateFilterConfig, dateFilterConfigs);
                // A common filter with nothing selected keeps its settings and is left out of the context.
                if (!filter["date"] && isDashboardNoopDateFilter(filter)) {
                    return null;
                }

                if (isPeriodFilter) {
                    return {
                        dashboardParameterizedDateFilter: periodDateFilterToStored(filter, key, "dashboard"),
                    };
                }

                return {
                    dateFilter: {
                        localIdentifier: key,
                        type: isAbsoluteDateFilter ? "absolute" : "relative",
                        // The absolute filter selects days or datetimes; a granularity its YAML names is not stored.
                        granularity: isAbsoluteDateFilter
                            ? "GDC.time.date"
                            : convertGranularity(filter["granularity"] ?? "DAY"),
                        ...(filter["from"] === undefined ? {} : { from: filter["from"] }),
                        ...(filter["to"] === undefined ? {} : { to: filter["to"] }),
                        ...(filter["date"]
                            ? {
                                  dataSet: createIdentifier(filter["date"] as string, {
                                      forceType: "dataset",
                                  }),
                              }
                            : {}),
                        ...(emptyValueHandling ? { emptyValueHandling } : {}),
                        //attribute
                    },
                };
            }
            if (isDashboardMetricValueFilter(filter)) {
                // The schema-generated DashboardMetricValueFilter only types the discriminator;
                // the runtime payload (validated against the JSON schema) carries the rich shape.
                const mvf = filter as unknown as {
                    using: string;
                    title?: string;
                    mode?: DashboardDateFilterConfigMode;
                    null_values_as_zero?: boolean;
                    dimensionality?: string[];
                    conditions?: Array<{
                        condition?: string;
                        value?: number;
                        from?: number;
                        to?: number;
                    }>;
                };

                const measureValueFilterConfig: Partial<IDashboardMeasureValueFilterConfig> = {};
                if (mvf.mode && mvf.mode !== "active") {
                    measureValueFilterConfig.mode = mvf.mode;
                    measureValueFilterConfig.localIdentifier = key;
                    measureValueFilterConfigs.push(
                        measureValueFilterConfig as IDashboardMeasureValueFilterConfig,
                    );
                }

                // The single top-level YAML flag is fanned out to each condition, mirroring
                // the insight MVF model where treatNullValuesAs lives per-condition.
                const treatNullValuesAs = mvf.null_values_as_zero ? 0 : undefined;
                const conditions: MeasureValueFilterCondition[] | undefined = mvf.conditions?.map((c) => {
                    if (c.condition === "BETWEEN" || c.condition === "NOT_BETWEEN") {
                        return {
                            range: {
                                operator: c.condition,
                                from: c.from ?? 0,
                                to: c.to ?? 0,
                                ...(treatNullValuesAs === undefined ? {} : { treatNullValuesAs }),
                            },
                        };
                    }
                    return {
                        comparison: {
                            operator: c.condition as
                                | "GREATER_THAN"
                                | "GREATER_THAN_OR_EQUAL_TO"
                                | "LESS_THAN"
                                | "LESS_THAN_OR_EQUAL_TO"
                                | "EQUAL_TO"
                                | "NOT_EQUAL_TO",
                            value: c.value ?? 0,
                            ...(treatNullValuesAs === undefined ? {} : { treatNullValuesAs }),
                        },
                    };
                });

                const measureRef =
                    createIdentifier<any>(mvf.using ?? "", { forceMetric: true }) ??
                    createLocalIdentifier(mvf.using ?? "");
                const dimensionality = mvf.dimensionality
                    ?.map((item) => createIdentifier<any>(item))
                    .filter((item) => item !== null);

                return {
                    dashboardMeasureValueFilter: {
                        measure: measureRef,
                        localIdentifier: key,
                        ...(conditions && conditions.length > 0 ? { conditions } : {}),
                        ...(dimensionality && dimensionality.length > 0 ? { dimensionality } : {}),
                        ...(mvf.title ? { title: mvf.title } : {}),
                    },
                };
            }

            if (isDashboardAttributeFilter(filter)) {
                const state = filter.state as State;

                const attributeFilterConfig: Partial<IDashboardAttributeFilterConfig> = {};
                if (filter.mode && filter.mode !== "active") {
                    attributeFilterConfig.mode = filter.mode;
                }

                if (filter.display_as) {
                    attributeFilterConfig.displayAsLabel = createIdentifier<any>(filter.display_as, {
                        forceType: "label",
                    });
                }

                if (filter.selection_type) {
                    attributeFilterConfig.selectionType =
                        filter.selection_type as DashboardAttributeFilterSelectionType;
                }

                if ((filter.mode && filter.mode !== "active") || filter.display_as || filter.selection_type) {
                    attributeFilterConfig.localIdentifier = key;
                    attributeFilterConfigs.push(attributeFilterConfig as IDashboardAttributeFilterConfig);
                }

                const { attributeParents, dateParents } = resolveFilterParents(filter.parents);
                return {
                    attributeFilter: {
                        displayForm: filterDisplayForm(filter.using),
                        negativeSelection: !state?.include,
                        attributeElements: {
                            uris: (state && (state.exclude ?? state.include)) ?? [],
                        },
                        localIdentifier: key,
                        ...(attributeParents && attributeParents.length > 0
                            ? {
                                  filterElementsBy: attributeParents.map((parent) => {
                                      return {
                                          filterLocalIdentifier: parent,
                                          over: {
                                              attributes: [],
                                          },
                                      };
                                  }),
                              }
                            : {}),
                        ...(dateParents && dateParents.length > 0
                            ? {
                                  filterElementsByDate: dateParents.map(mapDateParentToFilterElementByDate),
                              }
                            : {}),
                        ...(filter.metric_filters
                            ? {
                                  validateElementsBy: filter.metric_filters.map((metricFilter) =>
                                      createIdentifier(metricFilter, { forceMetric: true }),
                                  ),
                              }
                            : {}),
                        title: filter.title,
                        selectionMode: filter.multiselect === false ? "single" : "multi",
                    },
                };
            }
            return null;
        })
        .filter(Boolean);

    return {
        dateFilterConfig:
            Object.keys(dateFilterConfig).length > 0
                ? ({ filterName: "", ...dateFilterConfig } as IDashboardDateFilterConfig)
                : undefined,
        attributeFilterConfigs: attributeFilterConfigs.length > 0 ? attributeFilterConfigs : undefined,
        measureValueFilterConfigs:
            measureValueFilterConfigs.length > 0 ? measureValueFilterConfigs : undefined,
        dateFilterConfigs: dateFilterConfigs.length > 0 ? dateFilterConfigs : undefined,
        filterGroupsConfig,
        filterContext: {
            id: createFilterContextId(baseId),
            title: "",
            content: {
                version: "2",
                filters,
            } as FilterContextDefinition,
        },
    };
}

function extractFilterGroupsConfig(
    yamlFilters: DashboardFilters | undefined,
): IDashboardFilterGroupsConfig | undefined {
    if (!yamlFilters) {
        return undefined;
    }

    const groups: IDashboardFilterGroup[] = [];

    for (const [groupId, filter] of Object.entries(yamlFilters)) {
        if (isFilterGroup(filter)) {
            const nestedFilters = filter.filters as DashboardFilters | undefined;
            const filterLocalIdentifiers = nestedFilters ? Object.keys(nestedFilters) : [];

            groups.push({
                title: filter.title,
                localIdentifier: groupId,
                filters: filterLocalIdentifiers.map((filterLocalIdentifier) => ({
                    filterLocalIdentifier,
                })),
            });
        }
    }

    return groups.length > 0 ? { groups } : undefined;
}

function recordDateFilterSettings(
    filter: object,
    dateFilterConfig: Partial<IDashboardDateFilterConfig>,
    dateFilterConfigs: IDashboardDateFilterConfigItem[],
): void {
    const { date } = filter as { date?: unknown };
    if (typeof date === "string") {
        dateFilterConfigs.push({
            dateDataSet: createIdentifier<any>(date, { forceType: "dataset" }),
            config: fillDateFilterConfig(filter),
        });
        return;
    }
    fillDateFilterConfig(filter, dateFilterConfig);
}

function fillDateFilterConfig(
    filter: object,
    config?: Partial<IDashboardDateFilterConfig>,
): IDashboardDateFilterConfig {
    const { mode, title } = filter as { mode?: unknown; title?: unknown };
    const current = config ?? {
        mode: "active",
        filterName: "",
    };

    if (typeof mode === "string" && mode !== "active") {
        current.mode = mode as DashboardDateFilterConfigMode;
    }
    if (typeof title === "string") {
        current.filterName = title;
    }
    return current as IDashboardDateFilterConfig;
}

function useInherit(input: string | "inherit" | undefined | false) {
    return input && input !== "inherit" ? input : "";
}

function serialiseParameters(params: object | string | number | boolean) {
    try {
        return JSON.stringify(params);
    } catch {
        return params as string;
    }
}

function mapDateParentToFilterElementByDate(parent: string | LocalDateFilter) {
    const item = normalizeLocalDateFilter(parent);
    return {
        filterLocalIdentifier: item.using,
        isCommonDate: item.common,
        ...(item.common && item.date
            ? {
                  dataSet: createIdentifier(item.date, {
                      forceType: "dataset",
                  }),
              }
            : {}),
    };
}

function normalizeLocalDateFilter(item: string | LocalDateFilter): LocalDateFilter {
    if (typeof item === "object") {
        return item;
    }
    return {
        using: item,
        common: true,
    };
}
