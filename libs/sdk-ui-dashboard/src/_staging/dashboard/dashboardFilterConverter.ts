// (C) 2021-2026 GoodData Corporation

import {
    type DashboardDateFilterOfAnyType,
    type DateFilterGranularity,
    type ObjRef,
    absoluteDateFilterValues,
    absoluteGranularityDateFilterValues,
    idRef,
    isAbsoluteDateFilter,
    isAbsoluteDateFilterForm,
    isAbsoluteGranularityDateFilter,
    isEmptyValuesDateFilterOption,
    isParameterizedDateFilter,
    isRelativeDateFilter,
    newAllTimeDashboardDateFilter,
    newDashboardParameterizedDateFilter,
    relativeDateFilterValues,
} from "@gooddata/sdk-model";
import { DateFilterHelpers, type DateFilterOption } from "@gooddata/sdk-ui-filters";

/**
 * Converts {@link DateFilterOption} to the date filter of the filter context.
 *
 * @param dateFilterOption - date filter option to convert
 * @param excludeCurrentPeriod - whether or not to exclude the current period
 * @param dataSet - optional date dataset of the filter
 * @param localIdentifier - optional local identifier of the filter
 * @returns converted filter
 */
export function dateFilterOptionToDashboardDateFilter(
    dateFilterOption: DateFilterOption,
    excludeCurrentPeriod: boolean,
    dataSet?: ObjRef,
    localIdentifier?: string,
): DashboardDateFilterOfAnyType | undefined {
    const emptyValueHandling = isEmptyValuesDateFilterOption(dateFilterOption)
        ? "only"
        : dateFilterOption.emptyValueHandling;
    const emptyValues = emptyValueHandling ? { emptyValueHandling } : {};
    const tempDateDatasetId = dataSet ?? idRef("TEMP");
    const afmFilter = DateFilterHelpers.mapOptionToAfm(
        dateFilterOption,
        tempDateDatasetId,
        excludeCurrentPeriod,
    );

    if (!afmFilter) {
        // All time filter representation
        return {
            dateFilter: {
                type: "relative",
                granularity: "GDC.time.date",
                dataSet,
                localIdentifier,
                ...emptyValues,
            },
        };
    }

    if (isRelativeDateFilter(afmFilter)) {
        const { from, to, granularity, boundedFilter } = relativeDateFilterValues(afmFilter);
        return {
            dateFilter: {
                type: "relative",
                granularity: granularity as DateFilterGranularity,
                from,
                to,
                dataSet,
                localIdentifier,
                boundedFilter,
                ...emptyValues,
            },
        };
    } else if (isAbsoluteDateFilter(afmFilter)) {
        const { from, to } = absoluteDateFilterValues(afmFilter);
        return {
            dateFilter: {
                type: "absolute",
                granularity: isAbsoluteDateFilterForm(dateFilterOption)
                    ? (dateFilterOption.granularity ?? "GDC.time.date")
                    : "GDC.time.date",
                from,
                to,
                dataSet,
                localIdentifier,
                ...emptyValues,
            },
        };
    } else if (isAbsoluteGranularityDateFilter(afmFilter)) {
        const { granularity, ...range } = absoluteGranularityDateFilterValues(afmFilter);
        return {
            dashboardAbsoluteGranularityDateFilter: {
                granularity,
                ...range,
                dataSet,
                localIdentifier,
                ...emptyValues,
            },
        };
    } else if (isParameterizedDateFilter(afmFilter)) {
        return newDashboardParameterizedDateFilter(afmFilter.parameterizedDateFilter.parameter, {
            dataSet,
            localIdentifier,
            emptyValueHandling,
        });
    }

    const unknownFilter: never = afmFilter;
    console.warn("A date filter of an unknown type is replaced by All time.", unknownFilter);
    return newAllTimeDashboardDateFilter(dataSet, localIdentifier, emptyValueHandling);
}
