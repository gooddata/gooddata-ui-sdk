// (C) 2025-2026 GoodData Corporation

import { NotSupported } from "@gooddata/sdk-backend-spi";
import {
    type DateFilterGranularity,
    type FilterContextItem,
    type IAutomationVisibleFilter,
    type IFilter,
    type IInsight,
    type ObjRefInScope,
    absoluteGranularityDateFilterValues,
    attributeLocalId,
    dashboardFilterLocalIdentifier,
    filterAttributeElements,
    filterContextItemsToDashboardFiltersByWidget,
    filterLocalIdentifier,
    filterObjRef,
    hasMeasureValueFilterConditions,
    insightAttributes,
    isAbsoluteDateFilter,
    isAbsoluteGranularityDateFilter,
    isAllDashboardMeasureValueFilter,
    isAllTimeDateFilter,
    isAllValuesAttributeFilter,
    isAllValuesDashboardAttributeFilter,
    isArbitraryAttributeFilter,
    isAttributeFilterWithSelection,
    isDashboardDateFilterOfAnyType,
    isDashboardMeasureValueFilter,
    isDashboardParameterizedDateFilter,
    isDateFilterOfAnyType,
    isInsightWidget,
    isLocalIdRef,
    isMatchAttributeFilter,
    isMeasureValueFilter,
    isNegativeAttributeFilter,
    isNoopAllTimeDashboardDateFilter,
    isObjRef,
    isParameterizedDateFilter,
    isRankingFilter,
    isRelativeBoundedDateFilter,
    isRelativeDateFilter,
    measureValueFilterConditions,
    measureValueFilterMeasure,
    mergeFilters,
    newAbsoluteDashboardDateFilter,
    newAllTimeDashboardDateFilter,
    newDashboardParameterizedDateFilter,
    newRelativeDashboardDateFilter,
} from "@gooddata/sdk-model";
import { _compact } from "@gooddata/util";

import { type ExtendedDashboardWidget } from "../../../../model/types/layoutTypes.js";
import { removeIgnoredWidgetFilters } from "../../../../model/utils/widgetFilters.js";
import { type IDashboardFilter } from "../../../../types.js";

/**
 * The automation's own stored entries, used to keep a restricted filter's name as it was saved.
 * `TStored` is the flat list, or the per-tab record for {@link getVisibleFiltersByFiltersByTab}.
 */
export interface IRestrictedVisibleFiltersFallback<TStored = IAutomationVisibleFilter[]> {
    storedVisibleFilters: TStored | undefined;
    isFilterRestricted: (filter: FilterContextItem, tabId?: string) => boolean;
}

function findVisibleFilter(
    localIdentifier: string | undefined,
    visibleFilters: IAutomationVisibleFilter[] | undefined,
): IAutomationVisibleFilter | undefined {
    return (visibleFilters ?? []).find((visibleFilter) => visibleFilter.localIdentifier === localIdentifier);
}

export const getVisibleFiltersByFilters = (
    selectedFilters: FilterContextItem[] | undefined,
    visibleFiltersMetadata: IAutomationVisibleFilter[] | undefined,
    storeFilters?: boolean,
    restrictedFallback?: IRestrictedVisibleFiltersFallback,
): IAutomationVisibleFilter[] | undefined => {
    if (!storeFilters) {
        return undefined;
    }

    const filters = (selectedFilters ?? [])
        // Strip noop "All values" attribute filters and "All" measure value filters —
        // they have no effect on execution and should not be stored in visible filters metadata.
        .filter(
            (filter) =>
                !isAllValuesDashboardAttributeFilter(filter) && !isAllDashboardMeasureValueFilter(filter),
        )
        .map((selectedFilter) => {
            const selectedLocalIdentifier = dashboardFilterLocalIdentifier(selectedFilter);
            // A restricted date or measure value filter still resolves a title from the dashboard, so
            // the stored entry has to win or the saved name is replaced by that derived one.
            const storedFilter = restrictedFallback?.isFilterRestricted(selectedFilter)
                ? findVisibleFilter(selectedLocalIdentifier, restrictedFallback.storedVisibleFilters)
                : undefined;
            const targetFilter =
                storedFilter ?? findVisibleFilter(selectedLocalIdentifier, visibleFiltersMetadata);

            if (targetFilter && isDashboardDateFilterOfAnyType(selectedFilter)) {
                return {
                    ...targetFilter,
                    // NOTE: despite the name, this flag is used to mark *noop* "All time" filters (implicit default)
                    // that are intentionally not stored in automation execution filters.
                    isAllTimeDateFilter: isNoopAllTimeDashboardDateFilter(selectedFilter),
                };
            }

            return targetFilter;
        });

    return _compact(filters);
};

/**
 * Get visible filters metadata structured by tab.
 * Applies the same logic as getVisibleFiltersByFilters to each tab's filters.
 */
export const getVisibleFiltersByFiltersByTab = (
    filtersByTab: Record<string, FilterContextItem[]> | undefined,
    visibleFiltersMetadata: Record<string, IAutomationVisibleFilter[]> | undefined,
    storeFilters?: boolean,
    restrictedFallback?: IRestrictedVisibleFiltersFallback<Record<string, IAutomationVisibleFilter[]>>,
): Record<string, IAutomationVisibleFilter[]> | undefined => {
    if (!storeFilters || !filtersByTab) {
        return undefined;
    }

    return Object.entries(filtersByTab).reduce<Record<string, IAutomationVisibleFilter[]>>(
        (acc, [tabId, tabFilters]) => {
            const visibleFilters = getVisibleFiltersByFilters(
                tabFilters,
                visibleFiltersMetadata?.[tabId],
                true,
                restrictedFallback && {
                    storedVisibleFilters: restrictedFallback.storedVisibleFilters?.[tabId],
                    isFilterRestricted: (filter) => restrictedFallback.isFilterRestricted(filter, tabId),
                },
            );
            if (visibleFilters && visibleFilters.length > 0) {
                acc[tabId] = visibleFilters;
            }
            return acc;
        },
        {},
    );
};

/**
 * Get final execution filters for the widget alert or scheduled export.
 */
export const getAppliedWidgetFilters = (
    selectedAutomationFilters: FilterContextItem[],
    dashboardHiddenFilters: FilterContextItem[],
    widget: ExtendedDashboardWidget | undefined,
    insight: IInsight | undefined,
    commonDateFilterId: string | undefined,
    mergeInsightFilters: boolean = false,
    withoutWidget: boolean = false,
) => {
    // Hidden filters are never included in selectedAutomationFilters,
    // but we need them to construct proper execution filters, so merge them.
    const selectedFiltersWithHiddenFilters = [...selectedAutomationFilters, ...dashboardHiddenFilters];

    // Now, remove ignored filters (some of the hidden filters might be ignored).
    const selectedFiltersWithoutIgnoredFilters = removeIgnoredWidgetFilters(
        selectedFiltersWithHiddenFilters,
        widget,
    );

    // Now, convert sanitized selected filters to execution filters shape.
    const selectedExecutionFilters = isInsightWidget(widget)
        ? filterContextItemsToDashboardFiltersByWidget(selectedFiltersWithoutIgnoredFilters, widget)
        : withoutWidget
          ? filterContextItemsToDashboardFiltersByWidget(
                // without a widget, a common period has no date data set to apply to
                selectedFiltersWithoutIgnoredFilters.filter(
                    (filter) =>
                        !isDashboardParameterizedDateFilter(filter) ||
                        !!filter.dashboardParameterizedDateFilter.dataSet,
                ),
                undefined,
            )
          : [];

    const filtersToUse = mergeInsightFilters
        ? mergeFilters(insight?.insight?.filters ?? [], selectedExecutionFilters, commonDateFilterId)
        : selectedExecutionFilters;

    // Resolve MVF / ranking filter dimensionality localIdRefs to stable identifierRefs so that
    // alert executions (which have empty attributes) don't contain dangling refs.
    const resolvedFilters = resolveFilterDimensionalityLocalRefs(filtersToUse, insight);

    // Strip noop filters - they have no effect on execution.
    return resolvedFilters.filter((filter) => !isNoopExecutionFilter(filter));
};

/**
 * The filters a widget export of a scheduled export stores for a selection of dashboard filters: the
 * selection without the filters the widget ignores, in the shape of each kind of widget export. All are
 * undefined when the schedule does not store filters.
 */
export function getAppliedWidgetExportFilters(
    selectedAutomationFilters: FilterContextItem[],
    hiddenFilters: FilterContextItem[],
    widget: ExtendedDashboardWidget,
    insight: IInsight,
    commonDateFilterId: string | undefined,
    storeFilters: boolean,
): {
    dashboardFilters: FilterContextItem[] | undefined;
    widgetFilters: IFilter[] | undefined;
    widgetFiltersWithInsight: IFilter[] | undefined;
} {
    if (!storeFilters) {
        return { dashboardFilters: undefined, widgetFilters: undefined, widgetFiltersWithInsight: undefined };
    }
    const widgetFilters = (mergeInsightFilters: boolean) =>
        getAppliedWidgetFilters(
            selectedAutomationFilters,
            hiddenFilters,
            widget,
            insight,
            commonDateFilterId,
            mergeInsightFilters,
        );
    return {
        dashboardFilters: getAppliedDashboardFilters(
            removeIgnoredWidgetFilters([...selectedAutomationFilters, ...hiddenFilters], widget),
            [],
            true,
        ),
        widgetFilters: widgetFilters(false),
        widgetFiltersWithInsight: widgetFilters(true),
    };
}

/**
 * Get final filters for the dashboard scheduled export.
 */
export const getAppliedDashboardFilters = (
    selectedAutomationFilters: FilterContextItem[],
    dashboardHiddenFilters: FilterContextItem[],
    storeFilters?: boolean,
) => {
    if (!storeFilters) {
        return undefined;
    }
    // Hidden filters are never included in selectedAutomationFilters,
    // but we need them to construct proper execution filters, so merge them.
    const selectedFiltersWithHiddenFilters = [...selectedAutomationFilters, ...dashboardHiddenFilters];

    // Strip noop filters - they have no effect on execution.
    return selectedFiltersWithHiddenFilters.filter((filter) => !isNoopDashboardFilter(filter));
};

export function dashboardFilterToFilterContextItem(
    filter: IDashboardFilter,
    keepDatasets: boolean,
): FilterContextItem | undefined {
    if (isAttributeFilterWithSelection(filter)) {
        return {
            attributeFilter: {
                negativeSelection: isNegativeAttributeFilter(filter),
                displayForm: filterObjRef(filter),
                attributeElements: filterAttributeElements(filter),
                selectionMode: "multi",
                localIdentifier: filterLocalIdentifier(filter),
            },
        };
    } else if (isArbitraryAttributeFilter(filter)) {
        return {
            arbitraryAttributeFilter: {
                displayForm: filterObjRef(filter),
                values: filter.arbitraryAttributeFilter.values,
                negativeSelection: filter.arbitraryAttributeFilter.negativeSelection ?? false,
                localIdentifier: filterLocalIdentifier(filter),
            },
        };
    } else if (isMatchAttributeFilter(filter)) {
        return {
            matchAttributeFilter: {
                displayForm: filterObjRef(filter),
                operator: filter.matchAttributeFilter.operator,
                literal: filter.matchAttributeFilter.literal,
                caseSensitive: filter.matchAttributeFilter.caseSensitive,
                negativeSelection: filter.matchAttributeFilter.negativeSelection,
                localIdentifier: filterLocalIdentifier(filter),
            },
        };
    } else if (isAbsoluteDateFilter(filter)) {
        return newAbsoluteDashboardDateFilter(
            filter.absoluteDateFilter.from,
            filter.absoluteDateFilter.to,
            keepDatasets ? filter.absoluteDateFilter.dataSet : undefined,
            filter.absoluteDateFilter.localIdentifier,
            filter.absoluteDateFilter.emptyValueHandling,
        );
    } else if (isAllTimeDateFilter(filter)) {
        return newAllTimeDashboardDateFilter(
            keepDatasets ? filter.relativeDateFilter.dataSet : undefined,
            filter.relativeDateFilter.localIdentifier,
            filter.relativeDateFilter.emptyValueHandling,
        );
    } else if (isRelativeDateFilter(filter)) {
        return newRelativeDashboardDateFilter(
            filter.relativeDateFilter.granularity as DateFilterGranularity,
            filter.relativeDateFilter.from,
            filter.relativeDateFilter.to,
            keepDatasets ? filter.relativeDateFilter.dataSet : undefined,
            filter.relativeDateFilter.localIdentifier,
            isRelativeBoundedDateFilter(filter) ? filter.relativeDateFilter.boundedFilter : undefined,
            filter.relativeDateFilter.emptyValueHandling,
        );
    } else if (isAbsoluteGranularityDateFilter(filter)) {
        const { dataSet, localIdentifier } = filter.absoluteGranularityDateFilter;
        return {
            dashboardAbsoluteGranularityDateFilter: {
                ...absoluteGranularityDateFilterValues(filter),
                ...(keepDatasets ? { dataSet } : {}),
                ...(localIdentifier ? { localIdentifier } : {}),
            },
        };
    } else if (isParameterizedDateFilter(filter)) {
        const { dataSet, parameter, localIdentifier, emptyValueHandling } = filter.parameterizedDateFilter;
        return newDashboardParameterizedDateFilter(parameter, {
            dataSet: keepDatasets ? dataSet : undefined,
            localIdentifier,
            emptyValueHandling,
        });
    } else if (isMeasureValueFilter(filter)) {
        const measure = measureValueFilterMeasure(filter);
        // Dashboard MVFs always reference the measure by ObjRef. Insight MVFs use LocalIdRef
        // (bucket localId) and have no honest representation in the dashboard filter context —
        // they reach this converter only because automation execution filters mix dashboard and
        // insight filters. Caller is responsible for dropping these undefined entries.
        if (!isObjRef(measure)) {
            return undefined;
        }
        const conditions = measureValueFilterConditions(filter);
        return {
            dashboardMeasureValueFilter: {
                measure,
                localIdentifier:
                    filter.measureValueFilter.localIdentifier ?? `mvf:${JSON.stringify(measure)}`,
                ...(conditions ? { conditions } : {}),
            },
        };
    }

    throw new NotSupported(
        `Unsupported filter type! Please provide valid dashboard filter. Filter: ${JSON.stringify(filter)}`,
    );
}

/**
 * Resolve filter dimensionality localIdRefs to stable identifierRefs using the insight's attributes.
 *
 * Measure value filters (in `dimensionality`) and ranking filters (in `attributes`) may reference
 * attributes via localIdRef, which is only meaningful within the insight's own execution context.
 * When these filters are used in an alert execution (which may not include the original attributes),
 * the localIdRefs become dangling. This function resolves them to display form identifierRefs.
 */
export function resolveFilterDimensionalityLocalRefs(
    filters: IFilter[],
    insight: IInsight | undefined,
): IFilter[] {
    if (!insight) {
        return filters;
    }

    const attributeLocalIdToDisplayForm = new Map<string, ObjRefInScope>();
    insightAttributes(insight).forEach((attribute) => {
        attributeLocalIdToDisplayForm.set(attributeLocalId(attribute), attribute.attribute.displayForm);
    });

    if (attributeLocalIdToDisplayForm.size === 0) {
        return filters;
    }

    return filters.map((filter) => {
        if (isMeasureValueFilter(filter)) {
            const resolvedDimensionality = resolveDimensionalityItems(
                filter.measureValueFilter.dimensionality,
                attributeLocalIdToDisplayForm,
            );
            return resolvedDimensionality
                ? {
                      ...filter,
                      measureValueFilter: {
                          ...filter.measureValueFilter,
                          dimensionality: resolvedDimensionality,
                      },
                  }
                : filter;
        }

        if (isRankingFilter(filter)) {
            const resolvedAttributes = resolveDimensionalityItems(
                filter.rankingFilter.attributes,
                attributeLocalIdToDisplayForm,
            );
            return resolvedAttributes
                ? {
                      ...filter,
                      rankingFilter: {
                          ...filter.rankingFilter,
                          attributes: resolvedAttributes,
                      },
                  }
                : filter;
        }

        return filter;
    });
}

/**
 * Resolve localIdRef dimensionality items to display form refs; returns undefined when there is
 * nothing to resolve (empty dimensionality or no item changed), so callers can keep the original filter.
 */
function resolveDimensionalityItems(
    dimensionality: ObjRefInScope[] | undefined,
    attributeLocalIdToDisplayForm: Map<string, ObjRefInScope>,
): ObjRefInScope[] | undefined {
    if (!dimensionality?.length) {
        return undefined;
    }

    const resolved = dimensionality.map((item) => {
        if (!isLocalIdRef(item)) {
            return item;
        }
        return attributeLocalIdToDisplayForm.get(item.localIdentifier) ?? item;
    });

    const changed = dimensionality.some((item, i) => item !== resolved[i]);
    return changed ? resolved : undefined;
}

/** A filter with no effect on a widget execution: all-time date, condition-less MVF, all-values attribute. */
export function isNoopExecutionFilter(filter: IFilter): boolean {
    // Strip noop "All time" date filters (implicit default with no extra configuration).
    if (isDateFilterOfAnyType(filter)) {
        return isNoopAllTimeDateFilterFixed(filter);
    }
    // Strip noop "All" measure value filters (no conditions).
    if (isMeasureValueFilter(filter)) {
        return !hasMeasureValueFilterConditions(filter);
    }
    // Strip noop "All values" attribute filters (negative filter with empty exclusion list).
    return isAllValuesAttributeFilter(filter);
}

/** The FilterContextItem form of {@link isNoopExecutionFilter}. */
export function isNoopDashboardFilter(filter: FilterContextItem): boolean {
    // Strip noop "All time" date filters (implicit default with no extra configuration).
    if (isDashboardDateFilterOfAnyType(filter)) {
        return isNoopAllTimeDashboardDateFilter(filter);
    }
    // Strip noop "All" measure value filters (no/empty conditions).
    if (isDashboardMeasureValueFilter(filter)) {
        return isAllDashboardMeasureValueFilter(filter);
    }
    // Strip noop "All values" attribute filters.
    return isAllValuesDashboardAttributeFilter(filter);
}

/**
 * Matches all-time date filters that are *noop*, i.e. that have no effect on execution.
 *
 * @remarks
 * Noop all-time filters are implicit defaults and have no effect on execution. All-time filters with `emptyValueHandling`
 * are considered meaningful (they carry extra configuration) and should not be treated as no-op.
 */
export function isNoopAllTimeDateFilterFixed(f: IFilter): boolean {
    // Standard check for noop all-time date filter.
    if (isAllTimeDateFilter(f)) {
        return f.relativeDateFilter.emptyValueHandling === undefined;
    }

    // Analytical Designer may store "all-time" as a relative date filter without from/to.
    // Treat it as no-op only when it does NOT carry extra configuration (e.g. emptyValueHandling).
    if (isRelativeDateFilter(f)) {
        return (
            (f.relativeDateFilter.from === null || f.relativeDateFilter.from === undefined) &&
            (f.relativeDateFilter.to === null || f.relativeDateFilter.to === undefined) &&
            f.relativeDateFilter.emptyValueHandling === undefined
        );
    }

    // Not expected, but keep the symmetric safety behavior for absolute filters.
    if (isAbsoluteDateFilter(f)) {
        return (
            (f.absoluteDateFilter.from === null || f.absoluteDateFilter.from === undefined) &&
            (f.absoluteDateFilter.to === null || f.absoluteDateFilter.to === undefined) &&
            f.absoluteDateFilter.emptyValueHandling === undefined
        );
    }

    return false;
}
