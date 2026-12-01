// (C) 2024-2026 GoodData Corporation

import { useMemo } from "react";

import { useIntl } from "react-intl";

import {
    type FilterContextItem,
    type IAttributeElement,
    type ICatalogMeasure,
    type IDateRangeParameterMetadataObject,
    type ISeparators,
    type ObjRef,
    areObjRefsEqual,
    dashboardAttributeFilterItemLocalIdentifier,
    dashboardAttributeFilterItemTitle,
    dashboardFilterLocalIdentifier,
    dashboardFilterObjRef,
    getAttributeElementsItems,
    getParameterTitle,
    isAllTimeDashboardDateFilter,
    isAllValuesDashboardAttributeFilter,
    isDashboardArbitraryAttributeFilter,
    isDashboardAttributeFilter,
    isDashboardDateFilter,
    isDashboardDateFilterOfAnyType,
    isDashboardDateFilterWithDimensionOfAnyType,
    isDashboardMatchAttributeFilter,
    isDashboardMeasureValueFilter,
    isDashboardParameterizedDateFilter,
    objRefToString,
    serializeObjRef,
} from "@gooddata/sdk-model";
import { type ILocale } from "@gooddata/sdk-ui";
import {
    DateFilterHelpers,
    type TextFilterOperator,
    getAttributeFilterSubtitle,
    getLocalizedIcuDateFormatPattern,
    getMeasureValueFilterConditionLabel,
    getTextFilterStateText,
} from "@gooddata/sdk-ui-filters";

import { type IAutomationsContextValue, useAutomationsContext } from "../../contexts/AutomationsContext.js";
import { convertDateFilterConfigToDateFilterOptions } from "../dateFilterConfig/dateFilterConfigConverters.js";
import { matchDateFilterToDateFilterOptionWithPreference } from "../dateFilterConfig/dateFilterOptionMapping.js";
import { defaultDateFilterConfig } from "../dateFilterConfig/defaultConfig.js";
import { ensureAllTimeFilterForExport } from "../exportUtils/filterUtils.js";

import { useAttributeFilterDisplayFormFromMap } from "./useAttributeFilterDisplayFormFromMap.js";
import { useCommonDateFilterTitle } from "./useCommonDateFilterTitle.js";
import { useDateFiltersTitles } from "./useDateFiltersTitles.js";

export type FilterNaming = {
    type: "attributeFilter" | "dateFilter" | "measureValueFilter";
    all: boolean;
    id: string;
    title: string;
    subtitle: string;
    common?: true;
    dataSet?: ObjRef;
};

type FilterNamingDependencies = {
    intl: ReturnType<typeof useIntl>;
    locale: ILocale;
    dateFormat: string | undefined;
    getAttributeFilterDisplayFormFromMap: ReturnType<typeof useAttributeFilterDisplayFormFromMap>;
    getCatalogAttributeByRef: IAutomationsContextValue["getCatalogAttributeByRef"];
    measures: ICatalogMeasure[];
    separators: ISeparators;
    commonDateFilterTitle: string | undefined;
    allDateFiltersTitlesObj: Record<string, string>;
    dateRangeParameters: IDateRangeParameterMetadataObject[];
};

const PERCENT_FORMAT_REGEX = /%/;

function isPercentageFormat(format: string | undefined): boolean {
    return !!format && PERCENT_FORMAT_REGEX.test(format);
}

/**
 * Hook that gathers all dependencies needed for filter naming transformations.
 * Reusable across different hooks that need to transform filters to namings.
 *
 * @param filtersForTitles - Array of filters (date filters will be extracted for titles)
 * @returns Object containing all dependencies needed for filter naming transformations
 */
function useFilterNamingDependencies(filtersForTitles: FilterContextItem[]): FilterNamingDependencies {
    const intl = useIntl();
    const {
        locale,
        settings,
        catalogMeasures: measures,
        separators,
        getCatalogAttributeByRef,
        parameters: { dateRangeCatalog: dateRangeParameters },
    } = useAutomationsContext();
    const dateFormat = settings?.formatLocale
        ? getLocalizedIcuDateFormatPattern(settings.formatLocale)
        : settings?.responsiveUiDateFormat;
    const getAttributeFilterDisplayFormFromMap = useAttributeFilterDisplayFormFromMap();
    const dateFiltersForTitles = useMemo(
        () => filtersForTitles.filter(isDashboardDateFilterWithDimensionOfAnyType),
        [filtersForTitles],
    );
    const commonDateFilterTitle = useCommonDateFilterTitle(intl);
    const allDateFiltersTitlesObj = useDateFiltersTitles(dateFiltersForTitles, intl);

    return useMemo(
        () => ({
            intl,
            locale,
            dateFormat,
            getAttributeFilterDisplayFormFromMap,
            getCatalogAttributeByRef,
            measures,
            separators,
            commonDateFilterTitle,
            allDateFiltersTitlesObj,
            dateRangeParameters,
        }),
        [
            intl,
            locale,
            dateFormat,
            getAttributeFilterDisplayFormFromMap,
            getCatalogAttributeByRef,
            measures,
            separators,
            commonDateFilterTitle,
            allDateFiltersTitlesObj,
            dateRangeParameters,
        ],
    );
}

/**
 * Pure function that transforms filters into filter namings.
 * Extracted to avoid code duplication between useFiltersNamings and useFiltersByTabNamings.
 */
function transformFiltersToNamings(
    filtersToDisplay: FilterContextItem[],
    deps: FilterNamingDependencies,
): (FilterNaming | undefined)[] {
    const {
        intl,
        dateFormat,
        getAttributeFilterDisplayFormFromMap,
        getCatalogAttributeByRef,
        measures,
        separators,
        commonDateFilterTitle,
        allDateFiltersTitlesObj,
        dateRangeParameters,
    } = deps;

    // we want to show all time filter in the list of filters even if it is not stored
    const extendedFiltersToDisplay = ensureAllTimeFilterForExport(filtersToDisplay);

    return extendedFiltersToDisplay.map((filter) => {
        if (isDashboardAttributeFilter(filter)) {
            const displayForm = getAttributeFilterDisplayFormFromMap(filter.attributeFilter.displayForm);
            if (!displayForm) {
                return undefined;
            }

            const attribute = getCatalogAttributeByRef(displayForm.attribute);
            if (!attribute) {
                return undefined;
            }

            const valuesAsAttributeElements: IAttributeElement[] = getAttributeElementsItems(
                filter.attributeFilter.attributeElements,
            )?.map((element) => ({
                title: element,
                uri: element,
            }));
            const subtitle = getAttributeFilterSubtitle(
                filter.attributeFilter.negativeSelection,
                valuesAsAttributeElements,
                intl,
            );

            return {
                type: "attributeFilter",
                all: isAllValuesDashboardAttributeFilter(filter),
                id: filter.attributeFilter.localIdentifier!,
                title: filter.attributeFilter.title ?? attribute.attribute.title,
                subtitle,
            };
        } else if (isDashboardDateFilterOfAnyType(filter)) {
            let subtitle: string;
            if (isDashboardParameterizedDateFilter(filter)) {
                // The period, not a range, is what the author picked, so the parameter's title is the
                // subtitle. The date filter option the other kinds match cannot represent one.
                const { parameter } = filter.dashboardParameterizedDateFilter;
                subtitle = getParameterTitle(
                    parameter,
                    dateRangeParameters.find((candidate) => areObjRefsEqual(candidate.ref, parameter)),
                );
            } else {
                /**
                 * Shenanigans inspired by core date filter and dashboard date filter implementation
                 * to get the date filter option for its subtitle.
                 */
                const dateFilterOptionInfo = matchDateFilterToDateFilterOptionWithPreference(
                    filter,
                    convertDateFilterConfigToDateFilterOptions(defaultDateFilterConfig),
                    undefined,
                );
                const dateFilterOption = DateFilterHelpers.applyExcludeCurrentPeriod(
                    dateFilterOptionInfo.dateFilterOption,
                    dateFilterOptionInfo.excludeCurrentPeriod,
                );
                subtitle = DateFilterHelpers.getDateFilterTitleUsingTranslator(
                    dateFilterOption!,
                    intl,
                    "full",
                    dateFormat,
                );
            }
            const dataSet = dashboardFilterObjRef(filter);
            const localIdentifier = dashboardFilterLocalIdentifier(filter);
            // only the old date filter type can select all time
            const all = isDashboardDateFilter(filter) && isAllTimeDashboardDateFilter(filter);

            if (dataSet) {
                const key = serializeObjRef(dataSet);
                return {
                    type: "dateFilter",
                    all,
                    id: localIdentifier ?? `dateFilter:${key}`,
                    title: allDateFiltersTitlesObj[key],
                    subtitle,
                    dataSet,
                };
            }

            return {
                type: "dateFilter",
                common: true,
                all,
                id: localIdentifier ?? "dateFilter:common",
                title: commonDateFilterTitle || intl.formatMessage({ id: "dateFilterDropdown.title" }),
                subtitle,
            };
        } else if (isDashboardArbitraryAttributeFilter(filter)) {
            const { values, negativeSelection, displayForm } = filter.arbitraryAttributeFilter;
            const filterDisplayForm = getAttributeFilterDisplayFormFromMap(displayForm);
            if (!filterDisplayForm) {
                return undefined;
            }
            const attribute = getCatalogAttributeByRef(filterDisplayForm.attribute);
            if (!attribute) {
                return undefined;
            }
            const operator: TextFilterOperator =
                values.length === 0 && negativeSelection ? "all" : negativeSelection ? "isNot" : "is";
            const subtitle = getTextFilterStateText(operator, values, "", intl);
            const title = dashboardAttributeFilterItemTitle(filter) ?? attribute.attribute.title;
            return {
                type: "attributeFilter",
                all: values.length === 0 && negativeSelection,
                id: dashboardAttributeFilterItemLocalIdentifier(filter)!,
                title,
                subtitle,
            };
        } else if (isDashboardMeasureValueFilter(filter)) {
            const {
                measure,
                localIdentifier,
                title: customTitle,
                conditions,
            } = filter.dashboardMeasureValueFilter;
            const catalogMetric = measures.find((m) => areObjRefsEqual(m.measure.ref, measure));
            const defaultTitle = catalogMetric?.measure.title ?? objRefToString(measure);
            const title = customTitle ?? defaultTitle;
            const format = catalogMetric?.measure.format;
            const usePercentage = isPercentageFormat(format);
            const subtitle = getMeasureValueFilterConditionLabel(intl, conditions, {
                usePercentage,
                separators,
            });
            return {
                type: "measureValueFilter",
                all: !conditions || conditions.length === 0,
                id: localIdentifier,
                title,
                subtitle,
            };
        } else if (isDashboardMatchAttributeFilter(filter)) {
            const {
                operator: matchOperator,
                literal,
                negativeSelection,
                displayForm,
            } = filter.matchAttributeFilter;
            const filterDisplayForm = getAttributeFilterDisplayFormFromMap(displayForm);
            if (!filterDisplayForm) {
                return undefined;
            }
            const attribute = getCatalogAttributeByRef(filterDisplayForm.attribute);
            if (!attribute) {
                return undefined;
            }
            const isNegative = negativeSelection ?? false;
            const operatorMap: Record<string, TextFilterOperator> = {
                contains: isNegative ? "doesNotContain" : "contains",
                startsWith: isNegative ? "doesNotStartWith" : "startsWith",
                endsWith: isNegative ? "doesNotEndWith" : "endsWith",
            };
            const operator: TextFilterOperator = operatorMap[matchOperator] ?? "contains";
            const subtitle = getTextFilterStateText(operator, [], literal, intl);
            const title = dashboardAttributeFilterItemTitle(filter) ?? attribute.attribute.title;
            return {
                type: "attributeFilter",
                all: false,
                id: dashboardAttributeFilterItemLocalIdentifier(filter)!,
                title,
                subtitle,
            };
        } else {
            return undefined;
        }
    });
}

export function useFiltersNamings(filtersToDisplay: FilterContextItem[]): (FilterNaming | undefined)[] {
    const deps = useFilterNamingDependencies(filtersToDisplay);

    return useMemo(() => transformFiltersToNamings(filtersToDisplay, deps), [filtersToDisplay, deps]);
}

export function useFiltersByTabNamings(
    tabFilters: Record<string, FilterContextItem[]>,
): Record<string, (FilterNaming | undefined)[]> {
    // Collect all filters from all tabs for titles lookup
    const allFilters = useMemo(() => Object.values(tabFilters).flat(), [tabFilters]);
    const deps = useFilterNamingDependencies(allFilters);

    // Process each tab's filters separately using the shared transformation function
    return useMemo(() => {
        const result: Record<string, (FilterNaming | undefined)[]> = {};

        Object.entries(tabFilters).forEach(([tabId, filters]) => {
            result[tabId] = transformFiltersToNamings(filters, deps);
        });

        return result;
    }, [tabFilters, deps]);
}
