// (C) 2020-2026 GoodData Corporation

import {
    type DateFilterItem,
    type DateFilterItemOfAnyType,
    type IAbsoluteGranularityDateFilter as IEmbeddingAbsoluteGranularityDateFilter,
} from "@gooddata/sdk-embedding";
import {
    type DashboardDateFilterOfAnyType,
    type DateFilterOfAnyType,
    type IFilter,
    type IInsight,
    type IRelativeDateFilter,
    type IWidget,
    type ObjRef,
    absoluteDateFilterValues,
    absoluteGranularityDateFilterValues,
    areObjRefsEqual,
    filterObjRef,
    insightFilters,
    isAbsoluteDateFilter,
    isAbsoluteGranularityDateFilter,
    isAllTimeDateFilter,
    isDashboardAbsoluteGranularityDateFilter,
    isDashboardParameterizedDateFilter,
    isDateFilterOfAnyType,
    isIdentifierRef,
    isParameterizedDateFilter,
    isRelativeDateFilter,
    relativeDateFilterValues,
} from "@gooddata/sdk-model";
import { _compact } from "@gooddata/util";

const ALL_TIME_GRANULARITY = "ALL_TIME_GRANULARITY";
const PARAMETERIZED_DATE_FILTER_NOT_SUPPORTED =
    "Parameterized date filters are not supported in the insight editor yet.";

function getDateFilterItem(
    dataSet: ObjRef,
    dateFilterContextItem: DashboardDateFilterOfAnyType | undefined,
): DateFilterItem | IEmbeddingAbsoluteGranularityDateFilter {
    if (dateFilterContextItem) {
        if (isDashboardAbsoluteGranularityDateFilter(dateFilterContextItem)) {
            const {
                dataSet: _dataSet,
                localIdentifier: _localIdentifier,
                ...granularityRangeAndEmptyValues
            } = dateFilterContextItem.dashboardAbsoluteGranularityDateFilter;
            return {
                absoluteGranularityDateFilter: {
                    dataSet,
                    ...granularityRangeAndEmptyValues,
                },
            };
        } else if (isDashboardParameterizedDateFilter(dateFilterContextItem)) {
            throw new Error(PARAMETERIZED_DATE_FILTER_NOT_SUPPORTED);
        } else if (dateFilterContextItem.dateFilter.type === "absolute") {
            return {
                absoluteDateFilter: {
                    dataSet,
                    from: String(dateFilterContextItem.dateFilter.from),
                    to: String(dateFilterContextItem.dateFilter.to),
                },
            };
        } else {
            const boundedFilter = dateFilterContextItem.dateFilter.boundedFilter;
            return {
                relativeDateFilter: {
                    dataSet,
                    granularity: dateFilterContextItem.dateFilter.granularity,
                    from: Number(dateFilterContextItem.dateFilter.from),
                    to: Number(dateFilterContextItem.dateFilter.to),
                    ...(boundedFilter ? { boundedFilter } : {}),
                },
            };
        }
    } else {
        return {
            relativeDateFilter: {
                dataSet,
                granularity: ALL_TIME_GRANULARITY,
                from: -1,
                to: 1,
            },
        };
    }
}

export function getWidgetDateFilterItem(
    widget: IWidget,
    dateFilterContextItem: DashboardDateFilterOfAnyType | undefined,
): DateFilterItem | IEmbeddingAbsoluteGranularityDateFilter | undefined {
    if (!widget?.dateDataSet) {
        return undefined;
    }
    // a common parameterized date filter is not supported yet; the other filters still transfer, with all time
    const supportedDateFilter = isDashboardParameterizedDateFilter(dateFilterContextItem)
        ? undefined
        : dateFilterContextItem;
    return getDateFilterItem(widget.dateDataSet, supportedDateFilter);
}

const sanitizeCorruptedAllTimeFilters = (appliedDateFilter: DateFilterOfAnyType) => {
    if (!isRelativeDateFilter(appliedDateFilter)) {
        return appliedDateFilter;
    }
    // A corrupted all time filter misses its bounds, although the type requires them.
    const { from, to, dataSet } = appliedDateFilter.relativeDateFilter as {
        from?: number;
        to?: number;
        dataSet: ObjRef;
    };
    if (from === undefined || to === undefined) {
        const relativeAllTimeDateFilter: IRelativeDateFilter = {
            relativeDateFilter: {
                dataSet,
                granularity: ALL_TIME_GRANULARITY,
                from: 0,
                to: 0,
            },
        };

        return relativeAllTimeDateFilter;
    } else {
        return appliedDateFilter;
    }
};

function getDateFilterContext(dateFilter: DateFilterOfAnyType): DateFilterItemOfAnyType | undefined {
    const includeDataSet = true;
    if (isAllTimeDateFilter(dateFilter)) {
        const { dataSet } = relativeDateFilterValues(dateFilter, includeDataSet);

        return {
            relativeDateFilter: {
                dataSet,
                granularity: ALL_TIME_GRANULARITY,
                from: -1,
                to: 1,
            },
        };
    } else if (isAbsoluteDateFilter(dateFilter)) {
        const { dataSet, from, to } = absoluteDateFilterValues(dateFilter, includeDataSet);

        return {
            absoluteDateFilter: {
                dataSet,
                from,
                to,
            },
        };
    } else if (isAbsoluteGranularityDateFilter(dateFilter)) {
        return {
            absoluteGranularityDateFilter: absoluteGranularityDateFilterValues(dateFilter, includeDataSet),
        };
    } else if (isParameterizedDateFilter(dateFilter)) {
        const { dataSet, parameter, emptyValueHandling } = dateFilter.parameterizedDateFilter;
        if (!isIdentifierRef(parameter)) {
            return undefined;
        }

        return {
            parameterizedDateFilter: {
                dataSet,
                parameter,
                ...(emptyValueHandling ? { emptyValueHandling } : {}),
            },
        };
    } else if (isRelativeDateFilter(dateFilter)) {
        const { dataSet, from, to, granularity, boundedFilter } = relativeDateFilterValues(
            dateFilter,
            includeDataSet,
        );
        return {
            relativeDateFilter: {
                dataSet,
                granularity,
                from,
                to,
                ...(boundedFilter ? { boundedFilter } : {}),
            },
        };
    }

    const unknownFilter: never = dateFilter;
    console.warn("Skipping a date filter of an unknown type.", unknownFilter);
    return undefined;
}

export function getDateFilterItems(appliedFilters: IFilter[], insight: IInsight): DateFilterItemOfAnyType[] {
    const sanitizedAppliedDateFilters = appliedFilters
        .filter(isDateFilterOfAnyType)
        .map(sanitizeCorruptedAllTimeFilters);
    const insightDateFilters = insightFilters(insight).filter(isDateFilterOfAnyType);

    return getDateFilterItemsFromAppliedFilters(sanitizedAppliedDateFilters, insightDateFilters);
}

function getDateFilterItemsFromAppliedFilters(
    appliedFilters: DateFilterOfAnyType[],
    insightDateFilters: DateFilterOfAnyType[],
): DateFilterItemOfAnyType[] {
    const uniqueInsightDateFilters = insightDateFilters.filter((insightDateFilter) => {
        return !appliedFilters.some((appliedFilter) => {
            return areObjRefsEqual(filterObjRef(appliedFilter), filterObjRef(insightDateFilter));
        });
    });
    const allDateFilters = [...appliedFilters, ...uniqueInsightDateFilters];

    return _compact(allDateFilters.map(getDateFilterContext));
}
