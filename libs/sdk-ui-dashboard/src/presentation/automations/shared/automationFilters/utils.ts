// (C) 2025-2026 GoodData Corporation

import { type IntlShape } from "react-intl";

import {
    type DateFilterOfAnyType,
    type FilterContextItem,
    type ICatalogAttribute,
    type ICatalogDateDataset,
    type ICatalogMeasure,
    type IDashboardAttributeFilterConfig,
    type IDashboardDateFilterConfigItem,
    type IDashboardMeasureValueFilterConfig,
    type IFilter,
    type IParameterizedDateFilter,
    type ObjRef,
    absoluteDateFilterValues,
    absoluteGranularityDateFilterValues,
    areObjRefsEqual,
    dashboardAttributeFilterItemDisplayForm,
    dashboardAttributeFilterItemLocalIdentifier,
    dashboardFilterLocalIdentifier,
    dashboardFilterObjRef,
    filterAttributeElements,
    filterLocalIdentifier,
    filterObjRef,
    getAttributeElementsItems,
    isAbsoluteDateFilter,
    isAbsoluteGranularityDateFilter,
    isAllTimeDateFilter,
    isArbitraryAttributeFilter,
    isAttributeFilter,
    isDashboardArbitraryAttributeFilter,
    isDashboardAttributeFilter,
    isDashboardAttributeFilterItem,
    isDashboardCommonDateFilterOfAnyType,
    isDashboardDateFilterOfAnyType,
    isDashboardMatchAttributeFilter,
    isDashboardMeasureValueFilter,
    isDateFilterOfAnyType,
    isInsightWidget,
    isMatchAttributeFilter,
    isNegativeAttributeFilter,
    isParameterizedDateFilter,
    isPositiveAttributeFilter,
    isRelativeDateFilter,
    relativeDateFilterValues,
} from "@gooddata/sdk-model";
import { _isEqual } from "@gooddata/util";

import { type ExtendedDashboardWidget } from "../../../../model/types/layoutTypes.js";

export const getFilterLocalIdentifier = (filter: FilterContextItem): string | undefined => {
    return dashboardFilterLocalIdentifier(filter);
};

export const validateAllFilterLocalIdentifiers = (filters: FilterContextItem[]): boolean => {
    return filters.every((filter) => getFilterLocalIdentifier(filter) !== undefined);
};

export const areFiltersMatchedByIdentifier = (
    filter1: FilterContextItem,
    filter2: FilterContextItem,
): boolean => {
    return getFilterLocalIdentifier(filter1) === getFilterLocalIdentifier(filter2);
};

/**
 * Returns `filters` with the entry matching `changed` (by filter local identifier) replaced by
 * `changed`; non-matching entries keep their references.
 */
export function applyFilterChange(
    filters: FilterContextItem[],
    changed: FilterContextItem,
): FilterContextItem[] {
    return filters.map((filter) => (areFiltersMatchedByIdentifier(filter, changed) ? changed : filter));
}

/**
 * Returns `filters` without the entry matching `toRemove` (by filter local identifier).
 */
export function removeFilterFrom(
    filters: FilterContextItem[],
    toRemove: FilterContextItem,
): FilterContextItem[] {
    return filters.filter((filter) => !areFiltersMatchedByIdentifier(filter, toRemove));
}

function getCatalogItemTargets(
    catalogItemRef: ObjRef,
    attributes: ICatalogAttribute[],
    dateDatasets: ICatalogDateDataset[],
): { attributeDisplayForms: ObjRef[]; dateDataSets: ICatalogDateDataset[] } {
    // The dropdown may emit a different display form than the filter uses, so all display forms
    // of the owning attribute are candidates.
    const attributeDisplayForms =
        attributes
            .find((attribute) => attribute.displayForms.some((df) => areObjRefsEqual(df.ref, catalogItemRef)))
            ?.displayForms?.map((df) => df.ref) ?? [];
    const dateDataSets = dateDatasets.filter((ds) => areObjRefsEqual(ds.dataSet.ref, catalogItemRef));
    return { attributeDisplayForms, dateDataSets };
}

/**
 * Resolves the filter to add for a catalog item picked in the Add dropdown, searching `candidates`
 * (the not-yet-selected filters). Attribute items match through every display form of the owning
 * attribute, date items through their dataset, measure items by the metric's own ref (MVF only).
 */
export function resolveFilterToAdd(
    catalogItemRef: ObjRef,
    candidates: FilterContextItem[],
    attributes: ICatalogAttribute[],
    dateDatasets: ICatalogDateDataset[],
): FilterContextItem | undefined {
    const { attributeDisplayForms, dateDataSets } = getCatalogItemTargets(
        catalogItemRef,
        attributes,
        dateDatasets,
    );

    const attributeFilter = attributeDisplayForms.reduce<FilterContextItem | undefined>(
        (acc, displayFormRef) => acc || getFilterByCatalogItemRef(displayFormRef, candidates),
        undefined,
    );
    const dateFilter = dateDataSets.reduce<FilterContextItem | undefined>(
        (acc, dateDataSet) => acc || getFilterByCatalogItemRef(dateDataSet.dataSet.ref, candidates),
        undefined,
    );
    // For MVF: the dropdown emits the metric's catalog ref directly; look it up by ref.
    const measureFilter = getFilterByCatalogItemRef(catalogItemRef, candidates);

    return (
        attributeFilter ||
        dateFilter ||
        (measureFilter && isDashboardMeasureValueFilter(measureFilter) ? measureFilter : undefined)
    );
}

/**
 * By-tab variant of {@link resolveFilterToAdd}: searches a tab's `availableFilters` by filter
 * shape. Deliberately not converged with the flat resolver — the candidate sets differ
 * (available vs non-selected), so unifying them changes duplicate-add behavior.
 */
export function resolveTabFilterToAdd(
    catalogItemRef: ObjRef,
    availableFilters: FilterContextItem[],
    attributes: ICatalogAttribute[],
    dateDatasets: ICatalogDateDataset[],
): FilterContextItem | undefined {
    const { attributeDisplayForms, dateDataSets } = getCatalogItemTargets(
        catalogItemRef,
        attributes,
        dateDatasets,
    );

    return availableFilters.find((f) => {
        if (isDashboardAttributeFilterItem(f)) {
            return attributeDisplayForms.some((dfRef) =>
                areObjRefsEqual(dashboardAttributeFilterItemDisplayForm(f), dfRef),
            );
        } else if (isDashboardDateFilterOfAnyType(f)) {
            return dateDataSets.some((ds) => areObjRefsEqual(dashboardFilterObjRef(f), ds.dataSet.ref));
        } else if (isDashboardMeasureValueFilter(f)) {
            return areObjRefsEqual(f.dashboardMeasureValueFilter.measure, catalogItemRef);
        }
        return false;
    });
}

export const getNonSelectedFilters = (
    allFilters: FilterContextItem[],
    selectedFilters: FilterContextItem[],
) => {
    return allFilters.filter((allFilter) => {
        return !selectedFilters.some((selectedFilter) => {
            return areFiltersMatchedByIdentifier(allFilter, selectedFilter);
        });
    });
};

export const getCatalogAttributesByFilters = (
    filters: FilterContextItem[],
    attributes: ICatalogAttribute[],
    attributeConfigs: IDashboardAttributeFilterConfig[],
): ICatalogAttribute[] => {
    const ignoredLocalIdentifiers = attributeConfigs
        .filter((config) => config.mode === "hidden")
        .map((config) => config.localIdentifier);

    return attributes.filter((attribute) => {
        return filters.some((filter) => {
            if (isDashboardAttributeFilterItem(filter)) {
                const localIdentifier = dashboardAttributeFilterItemLocalIdentifier(filter);
                const displayForm = dashboardAttributeFilterItemDisplayForm(filter);
                return (
                    localIdentifier &&
                    !ignoredLocalIdentifiers.includes(localIdentifier) &&
                    attribute.displayForms.some((attributeDisplayForm) => {
                        return areObjRefsEqual(attributeDisplayForm.ref, displayForm);
                    })
                );
            }

            return false;
        });
    });
};

export const getCatalogMeasuresByFilters = (
    filters: FilterContextItem[],
    measures: ICatalogMeasure[],
    mvfConfigs: IDashboardMeasureValueFilterConfig[],
): ICatalogMeasure[] => {
    const ignoredLocalIdentifiers = mvfConfigs
        .filter((config) => config.mode === "hidden")
        .map((config) => config.localIdentifier);

    return measures.filter((measure) => {
        return filters.some((filter) => {
            if (isDashboardMeasureValueFilter(filter)) {
                const localIdentifier = filter.dashboardMeasureValueFilter.localIdentifier;
                return (
                    !ignoredLocalIdentifiers.includes(localIdentifier) &&
                    areObjRefsEqual(filter.dashboardMeasureValueFilter.measure, measure.measure.ref)
                );
            }
            return false;
        });
    });
};

export const getCatalogDateDatasetsByFilters = (
    filters: FilterContextItem[],
    dateDataset: ICatalogDateDataset[],
    dateConfigs: IDashboardDateFilterConfigItem[],
): ICatalogDateDataset[] => {
    const ignoredDateDatasets = dateConfigs
        .filter((config) => {
            return config.config.mode === "hidden";
        })
        .map((config) => config.dateDataSet);

    return dateDataset.filter((dateDataset) => {
        return filters.some((filter) => {
            if (isDashboardDateFilterOfAnyType(filter)) {
                return (
                    !ignoredDateDatasets.some((ignoredDataset) =>
                        areObjRefsEqual(dateDataset.dataSet.ref, ignoredDataset),
                    ) && areObjRefsEqual(dateDataset.dataSet.ref, dashboardFilterObjRef(filter))
                );
            }

            return false;
        });
    });
};

export const getFilterByCatalogItemRef = (
    ref: ObjRef,
    filters: FilterContextItem[],
): FilterContextItem | undefined => {
    return filters.find((filter) => {
        if (isDashboardAttributeFilterItem(filter)) {
            return areObjRefsEqual(dashboardAttributeFilterItemDisplayForm(filter), ref);
        } else if (isDashboardDateFilterOfAnyType(filter)) {
            return areObjRefsEqual(dashboardFilterObjRef(filter), ref);
        } else if (isDashboardMeasureValueFilter(filter)) {
            return areObjRefsEqual(filter.dashboardMeasureValueFilter.measure, ref);
        }
        return false;
    });
};

export const getNonHiddenFilters = (
    filters: FilterContextItem[] | undefined,
    attributeConfigs: IDashboardAttributeFilterConfig[],
    dateConfigs: IDashboardDateFilterConfigItem[],
    mvfConfigs: IDashboardMeasureValueFilterConfig[],
    isCommonDateFilterHidden: boolean,
    disableDateFilters: boolean,
): FilterContextItem[] => {
    return (filters ?? []).filter((filter) => {
        if (isDashboardAttributeFilterItem(filter)) {
            const localIdentifier = dashboardAttributeFilterItemLocalIdentifier(filter);
            const config = attributeConfigs.find(
                (attribute) => attribute.localIdentifier === localIdentifier,
            );
            return config?.mode !== "hidden";
        } else if (isDashboardCommonDateFilterOfAnyType(filter)) {
            return !isCommonDateFilterHidden && !disableDateFilters;
        } else if (isDashboardDateFilterOfAnyType(filter)) {
            const config = dateConfigs.find((date) =>
                areObjRefsEqual(date.dateDataSet, dashboardFilterObjRef(filter)),
            );
            return config?.config.mode !== "hidden" && !disableDateFilters;
        } else if (isDashboardMeasureValueFilter(filter)) {
            const localIdentifier = filter.dashboardMeasureValueFilter.localIdentifier;
            const config = mvfConfigs.find((mvf) => mvf.localIdentifier === localIdentifier);
            return config?.mode !== "hidden";
        } else {
            // New filter types (arbitrary, match) - show by default
            return true;
        }
    });
};

export const getFilterByLocalIdentifier = (
    localIdentifier: string | undefined,
    filters: FilterContextItem[],
): FilterContextItem | undefined => {
    if (!localIdentifier) {
        return undefined;
    }

    return filters.find((filter) => {
        const filterLocalIdentifier = getFilterLocalIdentifier(filter);
        return filterLocalIdentifier === localIdentifier;
    });
};

/**
 * Analytical Designer is storing all-time date filters inconsistently,
 * it does not use ALL_TIME_GRANULARITY, but instead stores it as relative date filter without from / to values.
 * This function is used to fix this inconsistency.
 */
export function isAllTimeDateFilterFixed(f: IFilter): boolean {
    // Standard check for all-time date filter.
    if (isAllTimeDateFilter(f)) {
        return true;
    }

    // This is the case when all-time date filter is stored as relative date filter without from / to value from Analytical Designer.
    if (isRelativeDateFilter(f)) {
        return (
            (f.relativeDateFilter.from === null || f.relativeDateFilter.from === undefined) &&
            (f.relativeDateFilter.to === null || f.relativeDateFilter.to === undefined)
        );
    }

    // This is not likely, just for sake of safety.
    if (isAbsoluteDateFilter(f)) {
        return (
            (f.absoluteDateFilter.from === null || f.absoluteDateFilter.from === undefined) &&
            (f.absoluteDateFilter.to === null || f.absoluteDateFilter.to === undefined)
        );
    }

    return false;
}

export function areFiltersEqual(filter1: IFilter, filter2: IFilter): boolean {
    if (isAttributeFilter(filter1) && isAttributeFilter(filter2)) {
        const filter1Ref = filterObjRef(filter1);
        const filter2Ref = filterObjRef(filter2);

        if (isArbitraryAttributeFilter(filter1) && isArbitraryAttributeFilter(filter2)) {
            return (
                areObjRefsEqual(filter1Ref, filter2Ref) &&
                _isEqual(filter1.arbitraryAttributeFilter.values, filter2.arbitraryAttributeFilter.values) &&
                (filter1.arbitraryAttributeFilter.negativeSelection ?? false) ===
                    (filter2.arbitraryAttributeFilter.negativeSelection ?? false)
            );
        }

        if (isMatchAttributeFilter(filter1) && isMatchAttributeFilter(filter2)) {
            const m1 = filter1.matchAttributeFilter;
            const m2 = filter2.matchAttributeFilter;
            return (
                areObjRefsEqual(filter1Ref, filter2Ref) &&
                m1.literal === m2.literal &&
                m1.operator === m2.operator &&
                (m1.caseSensitive ?? false) === (m2.caseSensitive ?? false) &&
                (m1.negativeSelection ?? false) === (m2.negativeSelection ?? false)
            );
        }

        if (
            (isPositiveAttributeFilter(filter1) && isPositiveAttributeFilter(filter2)) ||
            (isNegativeAttributeFilter(filter1) && isNegativeAttributeFilter(filter2))
        ) {
            const filter1Values = [...getAttributeElementsItems(filterAttributeElements(filter1))].sort();
            const filter1Type = isPositiveAttributeFilter(filter1) ? "positive" : "negative";
            const filter2Values = [...getAttributeElementsItems(filterAttributeElements(filter2))].sort();
            const filter2Type = isPositiveAttributeFilter(filter2) ? "positive" : "negative";

            return (
                areObjRefsEqual(filter1Ref, filter2Ref) &&
                _isEqual(filter1Values, filter2Values) &&
                filter1Type === filter2Type
            );
        }
    } else if (isParameterizedDateFilter(filter1) || isParameterizedDateFilter(filter2)) {
        return (
            isParameterizedDateFilter(filter1) &&
            isParameterizedDateFilter(filter2) &&
            areParameterizedDateFiltersEqual(filter1, filter2)
        );
    } else if (isAbsoluteDateFilter(filter1) && isAbsoluteDateFilter(filter2)) {
        // An alert does not store the granularity, so it counts only when both filters have one.
        const filter1Values = dateFilterValues(filter1);
        const filter2Values = dateFilterValues(filter2);
        if (!filter1Values || !filter2Values) {
            return false;
        }
        const { granularity: granularity1, ...values1 } = filter1Values;
        const { granularity: granularity2, ...values2 } = filter2Values;

        return (
            _isEqual(values1, values2) &&
            (granularity1 === undefined || granularity2 === undefined || granularity1 === granularity2)
        );
    } else if (isDateFilterOfAnyType(filter1) && isDateFilterOfAnyType(filter2)) {
        const values1 = dateFilterValues(filter1);
        const values2 = dateFilterValues(filter2);
        return values1 !== undefined && values2 !== undefined && _isEqual(values1, values2);
    }

    // Filter types are different
    return _isEqual(filter1, filter2);
}

// a missing emptyValueHandling means the backend default, which excludes empty dates
function areParameterizedDateFiltersEqual(
    filter1: IParameterizedDateFilter,
    filter2: IParameterizedDateFilter,
) {
    const body1 = filter1.parameterizedDateFilter;
    const body2 = filter2.parameterizedDateFilter;
    return (
        areObjRefsEqual(body1.dataSet, body2.dataSet) &&
        areObjRefsEqual(body1.parameter, body2.parameter) &&
        (body1.emptyValueHandling ?? "exclude") === (body2.emptyValueHandling ?? "exclude")
    );
}

/**
 * Values to compare date filters by. A bounded range never matches an empty date, so a missing
 * `emptyValueHandling` counts as "exclude" there; on an all-time filter it means no filtering at all.
 */
export function dateFilterValues(filter: Exclude<DateFilterOfAnyType, IParameterizedDateFilter>) {
    const values = dateFilterTypeValues(filter);

    if (!values) {
        return undefined;
    }

    if (values.emptyValueHandling !== undefined || isAllTimeDateFilterFixed(filter)) {
        return values;
    }

    return { ...values, emptyValueHandling: "exclude" as const };
}

function dateFilterTypeValues(filter: Exclude<DateFilterOfAnyType, IParameterizedDateFilter>) {
    if (isAbsoluteDateFilter(filter)) {
        return absoluteDateFilterValues(filter);
    } else if (isAbsoluteGranularityDateFilter(filter)) {
        return absoluteGranularityDateFilterValues(filter);
    } else if (isRelativeDateFilter(filter)) {
        return relativeDateFilterValues(filter);
    }
    const unknownFilter: never = filter;
    console.warn("A date filter of an unknown type does not equal any filter.", unknownFilter);
    return undefined;
}

export function isFilterIgnoredByWidget(filter: FilterContextItem, widget: ExtendedDashboardWidget): boolean {
    if (!isInsightWidget(widget)) {
        return false;
    }

    return isDashboardCommonDateFilterOfAnyType(filter)
        ? !widget.dateDataSet
        : widget.ignoreDashboardFilters.some((ignoredFilter) => {
              if (isDashboardDateFilterOfAnyType(filter) && ignoredFilter.type === "dateFilterReference") {
                  return areObjRefsEqual(ignoredFilter.dataSet, dashboardFilterObjRef(filter));
              }

              if (
                  isDashboardAttributeFilterItem(filter) &&
                  ignoredFilter.type === "attributeFilterReference"
              ) {
                  return areObjRefsEqual(
                      ignoredFilter.displayForm,
                      dashboardAttributeFilterItemDisplayForm(filter),
                  );
              }

              if (
                  isDashboardMeasureValueFilter(filter) &&
                  ignoredFilter.type === "measureValueFilterReference"
              ) {
                  return areObjRefsEqual(ignoredFilter.measure, dashboardFilterObjRef(filter));
              }

              return false;
          });
}

export function isFilterMatch(filter1: IFilter, filter2: IFilter): boolean {
    const localId1 = filterLocalIdentifier(filter1);
    const localId2 = filterLocalIdentifier(filter2);

    if (localId1 === localId2) {
        return true;
    }

    if (isDateFilterOfAnyType(filter1) && isDateFilterOfAnyType(filter2)) {
        return areObjRefsEqual(filterObjRef(filter1), filterObjRef(filter2));
    }

    return false;
}

export const getFilterTitle = (
    filter: FilterContextItem,
    allAttributes: ICatalogAttribute[],
    allDateDatasets: ICatalogDateDataset[],
    intl: IntlShape,
): string => {
    if (isDashboardAttributeFilter(filter)) {
        const attribute = allAttributes.find((attr) =>
            attr.displayForms.some((df) => areObjRefsEqual(df.ref, filter.attributeFilter.displayForm)),
        );
        return attribute?.attribute.title || "";
    }

    if (isDashboardArbitraryAttributeFilter(filter)) {
        const attribute = allAttributes.find((attr) =>
            attr.displayForms.some((df) =>
                areObjRefsEqual(df.ref, filter.arbitraryAttributeFilter.displayForm),
            ),
        );
        return filter.arbitraryAttributeFilter.title || attribute?.attribute.title || "";
    }

    if (isDashboardMatchAttributeFilter(filter)) {
        const attribute = allAttributes.find((attr) =>
            attr.displayForms.some((df) => areObjRefsEqual(df.ref, filter.matchAttributeFilter.displayForm)),
        );
        return filter.matchAttributeFilter.title || attribute?.attribute.title || "";
    }

    if (isDashboardDateFilterOfAnyType(filter)) {
        const dataSet = dashboardFilterObjRef(filter);
        // Handle common date filter (no specific dataSet)
        if (!dataSet) {
            return intl.formatMessage({ id: "dateFilterDropdown.title" });
        }

        const dateDataset = allDateDatasets.find((ds) => areObjRefsEqual(ds.dataSet.ref, dataSet));
        return dateDataset?.dataSet.title || "";
    }

    if (isDashboardMeasureValueFilter(filter)) {
        return filter.dashboardMeasureValueFilter.title || "";
    }

    return "";
};
