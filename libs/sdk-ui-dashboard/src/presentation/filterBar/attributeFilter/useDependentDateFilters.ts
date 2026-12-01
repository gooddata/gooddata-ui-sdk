// (C) 2024-2026 GoodData Corporation

import { useMemo } from "react";

import { invariant } from "ts-invariant";

import {
    type DashboardAttributeFilterItem,
    type DashboardDateFilterOfAnyType,
    type IDashboardAttributeFilterByDate,
    type IDateRangeParameterMetadataObject,
    type ObjRef,
    areObjRefsEqual,
    dashboardAttributeFilterItemFilterElementsByDate,
    dashboardFilterLocalIdentifier,
    dashboardFilterObjRef,
    isDashboardAbsoluteGranularityDateFilter,
    isDashboardParameterizedDateFilter,
    objRefToString,
} from "@gooddata/sdk-model";
import { type IAttributeFilterBaseProps } from "@gooddata/sdk-ui-filters";

import { useDashboardSelector } from "../../../model/react/DashboardStoreProvider.js";
import {
    selectCatalogDateRangeParameters,
    selectCatalogDateRangeParametersStatus,
} from "../../../model/store/catalog/catalogSelectors.js";
import { type CatalogParametersStatus } from "../../../model/store/catalog/catalogState.js";
import { selectIsApplyFiltersAllAtOnceEnabledAndSet } from "../../../model/store/config/configSelectors.js";
import {
    selectFilterContextDateFilterForTab,
    selectFilterContextDateFilterOfAnyType,
    selectFilterContextDateFiltersWithDimensionForTab,
    selectFilterContextDateFiltersWithDimensionOfAnyType,
    selectWorkingFilterContextDateFilterForTab,
    selectWorkingFilterContextDateFilterOfAnyType,
    selectWorkingFilterContextDateFiltersWithDimensionForTab,
    selectWorkingFilterContextDateFiltersWithDimensionOfAnyType,
} from "../../../model/store/tabs/filterContext/filterContextSelectors.js";

/**
 * Result of the {@link useDependentDateFilters} hook, that can be used as dependent date filtering input props for {@link @gooddata/sdk-ui-filters#AttributeFilter}.
 *
 * @beta
 */
export type UseParentFiltersResult = Pick<IAttributeFilterBaseProps, "dependentDateFilters">;

/**
 * Returns depdent date filtering input props for {@link @gooddata/sdk-ui-filters#AttributeFilter} for particular dashboard attribute filter.
 *
 * @param filter - dashboard filter to get the depdendent date filter-related data
 * @param tabId - optional tab identifier to read filter context from a specific tab instead of the active one
 *
 * @beta
 */
export const useDependentDateFilters = (
    filter: DashboardAttributeFilterItem,
    tabId?: string,
): UseParentFiltersResult => {
    const isApplyAllAtOnceEnabledAndSet = useDashboardSelector(selectIsApplyFiltersAllAtOnceEnabledAndSet);

    // Use tab-specific selectors when tabId is provided
    const allAppliedDateFilters = useDashboardSelector(
        tabId
            ? selectFilterContextDateFiltersWithDimensionForTab(tabId)
            : selectFilterContextDateFiltersWithDimensionOfAnyType,
    );

    const allWorkingDateFilters = useDashboardSelector(
        tabId
            ? selectWorkingFilterContextDateFiltersWithDimensionForTab(tabId)
            : selectWorkingFilterContextDateFiltersWithDimensionOfAnyType,
    );

    const allDateFilters = isApplyAllAtOnceEnabledAndSet ? allWorkingDateFilters : allAppliedDateFilters;

    // Use tab-specific selectors for common date filter when tabId is provided
    const commonAppliedDateFilter = useDashboardSelector(
        tabId ? selectFilterContextDateFilterForTab(tabId) : selectFilterContextDateFilterOfAnyType,
    );
    const commonWorkingDateFilter = useDashboardSelector(
        tabId
            ? selectWorkingFilterContextDateFilterForTab(tabId)
            : selectWorkingFilterContextDateFilterOfAnyType,
    );
    const commonDateFilter = isApplyAllAtOnceEnabledAndSet
        ? commonWorkingDateFilter
        : commonAppliedDateFilter;
    const commonDateFilterWithAllTime = getCommonDateFilterWithAllTime(commonDateFilter);

    const periodsStatus = useDashboardSelector(selectCatalogDateRangeParametersStatus);
    const periods = useDashboardSelector(selectCatalogDateRangeParameters);

    const filterElementsByDate = dashboardAttributeFilterItemFilterElementsByDate(filter);

    const dependentDateFilters = useMemo(() => {
        return filterElementsByDate
            ?.map((dependentDateFilter: IDashboardAttributeFilterByDate): DashboardDateFilterOfAnyType => {
                if (dependentDateFilter.isCommonDate) {
                    // The dimension to apply the common date range through.
                    // New format: the explicit `dataSet` field (filterLocalIdentifier references the common
                    // date filter itself). Legacy format: no `dataSet` field, so the dataset identifier was
                    // stored directly in filterLocalIdentifier.
                    const dataSet: ObjRef = dependentDateFilter.dataSet ?? {
                        identifier: dependentDateFilter.filterLocalIdentifier,
                        type: "dataSet",
                    };

                    return applyCommonDateFilterToDataSet(commonDateFilterWithAllTime, dataSet);
                } else {
                    // Try localIdentifier first (new format), then fall back to dataset identifier
                    // (legacy format) for dashboards saved before the localIdentifier-based approach.
                    // NOTE: If a filter's localIdentifier happens to equal another filter's dataset
                    // identifier the wrong filter could be matched — this is an accepted theoretical
                    // risk given the practical namespace separation between the two.
                    const matchingFilter = allDateFilters.find(
                        (filter) =>
                            dashboardFilterLocalIdentifier(filter) ===
                                dependentDateFilter.filterLocalIdentifier ||
                            objRefToString(dashboardFilterObjRef(filter)!) ===
                                dependentDateFilter.filterLocalIdentifier,
                    );

                    invariant(matchingFilter); // if this blows up, the state is inconsistent

                    return matchingFilter;
                }
            })
            .filter((dateFilter) => !hasDeletedPeriod(dateFilter, periodsStatus, periods));
    }, [allDateFilters, commonDateFilterWithAllTime, filterElementsByDate, periodsStatus, periods]);

    return {
        dependentDateFilters,
    };
};

/**
 * A date filter whose period is not among the loaded periods: the period was deleted. The elements API
 * rejects it, so it limits nothing, as a period without a date data set. Without loaded periods (still
 * loading, failed, or their setting off) every period counts as existing.
 */
const hasDeletedPeriod = (
    dateFilter: DashboardDateFilterOfAnyType,
    periodsStatus: CatalogParametersStatus,
    periods: IDateRangeParameterMetadataObject[],
): boolean =>
    periodsStatus === "loaded" &&
    isDashboardParameterizedDateFilter(dateFilter) &&
    !periods.some((period) =>
        areObjRefsEqual(period.ref, dateFilter.dashboardParameterizedDateFilter.parameter),
    );

/**
 * Applies the range of the common date filter through the given date dataset.
 */
const applyCommonDateFilterToDataSet = (
    commonDateFilter: DashboardDateFilterOfAnyType,
    dataSet: ObjRef,
): DashboardDateFilterOfAnyType => {
    if (isDashboardAbsoluteGranularityDateFilter(commonDateFilter)) {
        // granularity and the period range, the range may be open on one side
        const {
            dataSet: _dataSet,
            localIdentifier: _localIdentifier,
            emptyValueHandling: _emptyValueHandling,
            ...periodRange
        } = commonDateFilter.dashboardAbsoluteGranularityDateFilter;

        return {
            dashboardAbsoluteGranularityDateFilter: {
                ...periodRange,
                dataSet,
            },
        };
    }

    if (isDashboardParameterizedDateFilter(commonDateFilter)) {
        const { parameter } = commonDateFilter.dashboardParameterizedDateFilter;
        return { dashboardParameterizedDateFilter: { parameter, dataSet } };
    }

    const { type, granularity, from, to } = commonDateFilter.dateFilter;

    return {
        dateFilter: {
            type,
            granularity,
            from,
            to,
            dataSet,
        },
    };
};

const getCommonDateFilterWithAllTime = (
    commonDate?: DashboardDateFilterOfAnyType,
): DashboardDateFilterOfAnyType => {
    if (commonDate) {
        return commonDate;
    } else {
        return {
            dateFilter: {
                granularity: "GDC.time.date",
                type: "relative",
            },
        };
    }
};
