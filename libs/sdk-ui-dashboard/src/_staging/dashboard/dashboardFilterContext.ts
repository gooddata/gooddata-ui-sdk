// (C) 2021-2026 GoodData Corporation

import { v4 as uuidv4 } from "uuid";

import { NotSupported } from "@gooddata/sdk-backend-spi";
import {
    type DateFilterGranularity,
    type FilterContextItem,
    type IDashboard,
    type IDashboardObjectIdentity,
    type IDateFilterConfig,
    type IFilterContextDefinition,
    absoluteGranularityDateFilterValues,
    dashboardAttributeFilterItemFilterElementsBy,
    dashboardFilterLocalIdentifier,
    filterAttributeElements,
    filterLocalIdentifier,
    filterObjRef,
    isAbsoluteDateFilter,
    isAbsoluteGranularityDateFilter,
    isAllTimeDateFilter,
    isArbitraryAttributeFilter,
    isAttributeFilterWithSelection,
    isDashboardArbitraryAttributeFilter,
    isDashboardAttributeFilter,
    isDashboardAttributeFilterItem,
    isDateFilterGranularity,
    isMatchAttributeFilter,
    isMeasureValueFilter,
    isNegativeAttributeFilter,
    isObjRef,
    isParameterizedDateFilter,
    isRelativeBoundedDateFilter,
    isRelativeDateFilter,
    isTempFilterContext,
    measureValueFilterConditions,
    measureValueFilterMeasure,
    newAbsoluteDashboardDateFilter,
    newAllTimeDashboardDateFilter,
    newDashboardParameterizedDateFilter,
    newRelativeDashboardDateFilter,
} from "@gooddata/sdk-model";

import { type IDashboardFilter } from "../../types.js";

import { createDefaultFilterContext } from "./defaultFilterContext.js";

/**
 * Given a dashboard, this function will inspect its filter context and always return a valid instance of IFilterContextDefinition to use.
 *
 * The filter context definition represents a filter context that may or may not be already persisted on the backend. As such, this is
 * ideal to represent all possible states:
 *
 * 1. Dashboard has a persisted filter context
 * 2. Dashboard has no persisted filter context, in which case a new, default context should be used
 * 3. Dashboard is being exported and uses a temporary filter context that may stored in a different persistence store and
 *    possibly in a different format - while holding the same information.
 *
 * The filter context will be validated and sanitized so that any bad items (that may be added through rest API without validation)
 * will be removed.
 *
 * TODO: it's worth considering whether the temp filter context should be rather hidden as an impl detail and not exposed via SPI.
 *
 * @param dashboard - dashboard to get filter context from
 * @param dateFilterConfig - date filter config to use in case default filter context has to be created
 * @param filters - predefined filters
 */
export function dashboardFilterContextDefinition<TWidget>(
    dashboard: IDashboard<TWidget> | null | undefined,
    dateFilterConfig: IDateFilterConfig,
    filters?: FilterContextItem[],
): IFilterContextDefinition {
    if (!dashboard) {
        return createDefaultFilterContext(dateFilterConfig, true, filters);
    }

    const { filterContext } = dashboard;

    if (!filterContext) {
        return createDefaultFilterContext(dateFilterConfig, !dashboard.ref, filters);
    }

    if (isTempFilterContext(filterContext)) {
        // Temp filter context is not sanitized.. not sure why, but this is how KD was doing it.
        return {
            title: "filterContext",
            description: "",
            filters: filterContext.filters,
        };
    }

    const result = {
        ...dashboardFilterContextSanitize(filterContext),
    };
    delete result.ref;
    delete result.uri;
    delete result.identifier;

    return result;
}

/**
 * Given a dashboard, this function will return identity information about the filter context used by the dashboard.
 *
 * If the dashboard has no filter context or a temporary filter context (used during exports) the identity
 * will be undefined. This should be indication to the caller that whatever the filter context the dashboard
 * is working with is not persisted.
 *
 * @param dashboard - dashboard to get filter context from.
 */
export function dashboardFilterContextIdentity<TWidget>({
    filterContext,
}: IDashboard<TWidget>): IDashboardObjectIdentity | undefined {
    if (!filterContext || isTempFilterContext(filterContext) || !filterContext.ref) {
        return undefined;
    }

    return {
        ref: filterContext.ref,
        uri: filterContext.uri,
        identifier: filterContext.identifier,
    };
}

/**
 * This function will sanitize the filter context and remove invalid entries:
 *
 * 1.  Attribute filters that are setup with parent filters, but those parent filters do not exist in the contex.
 */
export function dashboardFilterContextSanitize(
    filterContext: IFilterContextDefinition,
): IFilterContextDefinition {
    const filters = filterContext.filters;
    const allAttributeFilterLocalIds = filters
        .filter((filter) => isDashboardAttributeFilterItem(filter))
        .map(dashboardFilterLocalIdentifier)
        .filter(Boolean) as string[];

    const sanitizedFilters = filters.map((filter) => {
        if (!isDashboardAttributeFilterItem(filter)) {
            return filter;
        }

        const filterElementsBy = dashboardAttributeFilterItemFilterElementsBy(filter);
        if (!filterElementsBy) {
            return filter;
        }

        const sanitizedFilterElementsBy = filterElementsBy.filter((parent) =>
            allAttributeFilterLocalIds.includes(parent.filterLocalIdentifier),
        );

        if (isDashboardAttributeFilter(filter)) {
            return {
                attributeFilter: {
                    ...filter.attributeFilter,
                    filterElementsBy: sanitizedFilterElementsBy,
                },
            };
        }
        if (isDashboardArbitraryAttributeFilter(filter)) {
            return {
                arbitraryAttributeFilter: {
                    ...filter.arbitraryAttributeFilter,
                    filterElementsBy: sanitizedFilterElementsBy,
                },
            };
        }
        return filter;
    });

    return {
        ...filterContext,
        filters: sanitizedFilters,
    };
}

/**
 * Transform supported dashboard filter to filter context item.
 *
 * Returns undefined when the input has no honest representation in the dashboard filter context —
 * specifically for insight-originated MVFs that reference the measure via LocalIdRef (bucket localId).
 * Dashboard MVFs require an ObjRef measure; callers receiving alert/automation execution filters
 * (which mix dashboard and insight filters) should drop the undefined entries.
 */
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
            isDateFilterGranularity(filter.absoluteDateFilter.granularity)
                ? filter.absoluteDateFilter.granularity
                : "GDC.time.date",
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
            ...(keepDatasets ? { dataSet } : {}),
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
                localIdentifier: filter.measureValueFilter.localIdentifier ?? uuidv4(),
                ...(conditions ? { conditions } : {}),
            },
        };
    }

    throw new NotSupported(
        `Unsupported filter type! Please provide valid dashboard filter. Filter: ${JSON.stringify(filter)}`,
    );
}
