// (C) 2021-2026 GoodData Corporation

import { useCallback, useMemo, useState } from "react";

import {
    type DashboardAttributeFilterItem,
    type DashboardDateFilterOfAnyType,
    type FilterContextItem,
    type IDashboardFilterGroup,
    type IDashboardMeasureValueFilter,
    type ObjRef,
    areObjRefsEqual,
    dashboardAttributeFilterItemDisplayForm,
    dashboardFilterObjRef,
    isDashboardAttributeFilterItem,
    isDashboardCommonDateFilterOfAnyType,
    isDashboardDateFilterOfAnyType,
    isDashboardDateFilterWithDimensionOfAnyType,
    isDashboardMeasureValueFilter,
} from "@gooddata/sdk-model";
import { _partition } from "@gooddata/util";

import {
    addAttributeFilter as addAttributeFilterAction,
    addDateFilter as addDateFilterAction,
    addMeasureValueFilter as addMeasureValueFilterAction,
} from "../../../model/commands/filters.js";
import { useDashboardDispatch, useDashboardSelector } from "../../../model/react/DashboardStoreProvider.js";
import { dispatchAndWaitFor } from "../../../model/store/_infra/dispatchAndWaitFor.js";
import {
    selectAllCatalogDateDatasetsMap,
    selectCatalogAttributesWithComputed,
} from "../../../model/store/catalog/catalogSelectors.js";
import { getFilterIdentifier } from "../../../model/store/tabs/filterContext/filterContextUtils.js";
import { selectActiveTabLocalIdentifier } from "../../../model/store/tabs/tabsSelectors.js";
import { uiActions } from "../../../model/store/ui/index.js";
import { selectSelectedFilterIndex } from "../../../model/store/ui/uiSelectors.js";
import { type DashboardFilterSelectionType } from "../filterSelectionTypes.js";

/**
 * @internal
 */
export type FilterBarFilterPlaceholder = {
    type: "filterPlaceholder";
    filterIndex: number;
    displayForm?: ObjRef;
};

/**
 * @internal
 */
export function isFilterBarFilterPlaceholder(object: any): object is FilterBarFilterPlaceholder {
    return object.type === "filterPlaceholder";
}

/**
 * @internal
 */
export type FilterBarAttributeFilterIndexed = {
    filter: DashboardAttributeFilterItem;
    filterIndex: number;
    workingFilter?: DashboardAttributeFilterItem;
};

/**
 * @internal
 */
export type FilterBarAttributeItem = FilterBarFilterPlaceholder | FilterBarAttributeFilterIndexed;
export function isFilterBarAttributeFilter(object: any): object is FilterBarAttributeFilterIndexed {
    return isDashboardAttributeFilterItem(object.filter);
}

/**
 * @internal
 */
export type FilterBarAttributeItems = FilterBarAttributeItem[];

/**
 * @internal
 */
export type FilterBarDateFilterIndexed = {
    filter: DashboardDateFilterOfAnyType;
    filterIndex: number;
    workingFilter?: DashboardDateFilterOfAnyType;
};

/**
 * @internal
 */
export function isFilterBarDateFilterWithDimension(
    object: FilterBarItem,
): object is FilterBarDateFilterIndexed {
    if (
        !isFilterBarFilterPlaceholder(object) &&
        !isFilterBarFilterGroupItem(object) &&
        !isFilterBarMeasureValueFilter(object) &&
        isDashboardDateFilterOfAnyType(object.filter)
    ) {
        return isDashboardDateFilterWithDimensionOfAnyType(object.filter);
    }
    return false;
}

/**
 * @internal
 */
export type FilterBarMeasureValueFilterIndexed = {
    filter: IDashboardMeasureValueFilter;
    filterIndex: number;
};

/**
 * @internal
 */
export function isFilterBarMeasureValueFilter(
    object: FilterBarItem,
): object is FilterBarMeasureValueFilterIndexed {
    if (isFilterBarFilterPlaceholder(object) || isFilterBarFilterGroupItem(object)) {
        return false;
    }
    return isDashboardMeasureValueFilter(object.filter);
}

/**
 * @alpha
 */
export interface IFilterBarFilterGroupItem {
    filterIndex: number;
    groupConfig: IDashboardFilterGroup;
    filters: FilterBarItem[];
}

/**
 * @internal
 */
export function isFilterBarFilterGroupItem(object?: FilterBarItem) {
    return object !== undefined && "groupConfig" in object;
}

/**
 * @internal
 */
export type FilterBarItem =
    | FilterBarFilterPlaceholder
    | FilterBarAttributeFilterIndexed
    | FilterBarDateFilterIndexed
    | FilterBarMeasureValueFilterIndexed
    | IFilterBarFilterGroupItem;

/**
 * @internal
 */
export type FilterBarDraggableItems = FilterBarItem[];

function isNotDashboardCommonDateFilter(
    obj: unknown,
): obj is DashboardAttributeFilterItem | DashboardDateFilterOfAnyType | IDashboardMeasureValueFilter {
    return (
        isDashboardAttributeFilterItem(obj) ||
        isDashboardDateFilterWithDimensionOfAnyType(obj) ||
        isDashboardMeasureValueFilter(obj)
    );
}

/**
 * @internal
 */
export function useFiltersWithAddedPlaceholder(
    filters: FilterContextItem[],
    workingFilters?: FilterContextItem[],
): [
    {
        commonDateFilter: DashboardDateFilterOfAnyType;
        commonWorkingDateFilter?: DashboardDateFilterOfAnyType;
        draggableFiltersWithPlaceholder: FilterBarDraggableItems;
        draggableFiltersCount: number;
        autoOpenFilter: ObjRef | undefined;
    },
    {
        addDraggableFilterPlaceholder: (index: number) => void;
        selectDraggableFilter: (ref: ObjRef, selectionType?: DashboardFilterSelectionType) => void;
        closeAttributeSelection: () => void;
        onCloseAttributeFilter: () => void;
    },
] {
    const dispatch = useDashboardDispatch();
    const selectedFilterIndex = useDashboardSelector(selectSelectedFilterIndex);
    const allAttributes = useDashboardSelector(selectCatalogAttributesWithComputed);
    const dateDatasetsMap = useDashboardSelector(selectAllCatalogDateDatasetsMap);

    const commonWorkingDateFilter = workingFilters?.find(isDashboardCommonDateFilterOfAnyType);
    const [draggableFilters, nonDraggableFilters] = _partition(filters, isNotDashboardCommonDateFilter);
    // nonDraggableFilters may contain new filter types (arbitrary, match) alongside the common date filter.
    // Use a cast since TypeScript cannot narrow FilterContextItem exclusions through .find().
    const commonDateFilter = nonDraggableFilters.find((f) =>
        isDashboardCommonDateFilterOfAnyType(f),
    ) as unknown as DashboardDateFilterOfAnyType;
    const [dateFiltersWithDimensions, attributeFilters] = _partition(
        draggableFilters,
        isDashboardDateFilterWithDimensionOfAnyType,
    );

    const [selectedDisplayForm, setSelectedDisplayForm] = useState<ObjRef | undefined>();
    const activeTabLocalIdentifier = useDashboardSelector(selectActiveTabLocalIdentifier);
    const [autoOpen, setAutoOpen] = useState<{ ref: ObjRef; tabLocalIdentifier: string | undefined }>();

    // A dropdown left open is unmounted by a tab switch without reporting a close,
    // so the filter must not open again when its tab becomes active again.
    if (autoOpen && autoOpen.tabLocalIdentifier !== activeTabLocalIdentifier) {
        setAutoOpen(undefined);
    }

    const autoOpenFilter =
        autoOpen?.tabLocalIdentifier === activeTabLocalIdentifier ? autoOpen?.ref : undefined;

    const setAutoOpenFilter = useCallback(
        (ref: ObjRef | undefined) => {
            setAutoOpen(ref ? { ref, tabLocalIdentifier: activeTabLocalIdentifier } : undefined);
        },
        [activeTabLocalIdentifier],
    );

    const addedAttributeFilter: FilterBarFilterPlaceholder | undefined = useMemo(() => {
        if (selectedFilterIndex !== undefined) {
            if (selectedDisplayForm) {
                return {
                    ...({
                        type: "filterPlaceholder",
                        filterIndex: selectedFilterIndex,
                    } as FilterBarFilterPlaceholder),
                    selectedDisplayForm,
                };
            }
            return { type: "filterPlaceholder", filterIndex: selectedFilterIndex };
        }
        return undefined;
    }, [selectedFilterIndex, selectedDisplayForm]);

    const addDraggableFilterPlaceholder = useCallback(
        function (index: number) {
            dispatch(uiActions.selectFilterIndex(index));
        },
        [dispatch],
    );

    const clearAddedFilter = useCallback(() => {
        setSelectedDisplayForm(undefined);
        dispatch(uiActions.clearFilterIndexSelection());
    }, [dispatch]);

    const closeAttributeSelection = useCallback(
        function () {
            // close after select attribute should not clear placeholder
            if (selectedDisplayForm) {
                return;
            }

            clearAddedFilter();
        },
        [selectedDisplayForm, clearAddedFilter],
    );

    const draggableFiltersWithPlaceholder = useMemo(() => {
        const filterObjects: FilterBarDraggableItems = draggableFilters.map((filter, filterIndex) => {
            if (isDashboardAttributeFilterItem(filter)) {
                const workingFilter =
                    workingFilters
                        ?.filter(isDashboardAttributeFilterItem)
                        .find((wf) => getFilterIdentifier(wf) === getFilterIdentifier(filter)) ?? filter;
                return {
                    filter,
                    filterIndex,
                    workingFilter,
                };
            }

            if (isDashboardMeasureValueFilter(filter)) {
                return {
                    filter,
                    filterIndex,
                };
            }

            const workingFilter =
                workingFilters
                    ?.filter(isDashboardDateFilterOfAnyType)
                    .find((wf) => getFilterIdentifier(wf) === getFilterIdentifier(filter)) ?? filter;
            return {
                filter,
                filterIndex,
                workingFilter,
            };
        });

        const containsAddedAttributeDisplayForm =
            selectedDisplayForm &&
            draggableFilters.some((draggableFilter) => {
                if (isDashboardAttributeFilterItem(draggableFilter)) {
                    return areObjRefsEqual(
                        dashboardAttributeFilterItemDisplayForm(draggableFilter),
                        selectedDisplayForm,
                    );
                }
                if (isDashboardMeasureValueFilter(draggableFilter)) {
                    return areObjRefsEqual(dashboardFilterObjRef(draggableFilter), selectedDisplayForm);
                }
                return areObjRefsEqual(dashboardFilterObjRef(draggableFilter), selectedDisplayForm);
            });

        if (addedAttributeFilter === undefined || containsAddedAttributeDisplayForm) {
            return filterObjects;
        }

        filterObjects.splice(addedAttributeFilter.filterIndex, 0, addedAttributeFilter);

        return filterObjects;
        // oxlint-disable-next-line react-hooks/exhaustive-deps
    }, [addedAttributeFilter, draggableFilters, selectedDisplayForm]);

    // selects AF, DF with dimension, or MVF
    const selectDraggableFilter = useCallback(
        function (ref: ObjRef, selectionType?: DashboardFilterSelectionType) {
            if (!addedAttributeFilter) {
                return;
            }

            if (selectionType === "measure") {
                const usedMeasureValueFilter = draggableFilters
                    .filter(isDashboardMeasureValueFilter)
                    .find((filter) => areObjRefsEqual(dashboardFilterObjRef(filter), ref));

                if (usedMeasureValueFilter) {
                    setAutoOpenFilter(dashboardFilterObjRef(usedMeasureValueFilter));
                    clearAddedFilter();
                } else {
                    setSelectedDisplayForm(ref);
                    setAutoOpenFilter(ref);
                    void dispatchAndWaitFor(
                        dispatch,
                        addMeasureValueFilterAction(ref, addedAttributeFilter.filterIndex),
                    ).finally(clearAddedFilter);
                }

                return;
            }

            // date filter added
            if (selectionType === "dateDataset") {
                const relatedDateDataset = dateDatasetsMap.get(ref);

                const usedDateDataset = dateFiltersWithDimensions.find((df) =>
                    areObjRefsEqual(dashboardFilterObjRef(df), relatedDateDataset?.dataSet.ref),
                );

                // We allowed just one dateFilter for one date dimension,
                if (usedDateDataset) {
                    setAutoOpenFilter(dashboardFilterObjRef(usedDateDataset));
                    clearAddedFilter();
                } else {
                    setSelectedDisplayForm(ref);
                    setAutoOpenFilter(ref);
                    void dispatchAndWaitFor(
                        dispatch,
                        addDateFilterAction(ref, addedAttributeFilter.filterIndex),
                    ).finally(clearAddedFilter);
                }
            } else {
                // attribute filter added
                const relatedAttribute = allAttributes.find((att) =>
                    att.displayForms.some((df) => areObjRefsEqual(df.ref, ref)),
                );

                const usedDisplayForm = relatedAttribute?.displayForms.find((df) => {
                    return attributeFilters
                        .filter(isDashboardAttributeFilterItem)
                        .find((x) => areObjRefsEqual(dashboardAttributeFilterItemDisplayForm(x), df.ref));
                });

                const primaryDisplayForm = relatedAttribute?.displayForms.find((df) => {
                    return df.isPrimary;
                });

                // We allowed just one attributeFilter for one attribute,
                if (usedDisplayForm) {
                    setAutoOpenFilter(usedDisplayForm.ref);
                    clearAddedFilter();
                } else {
                    setSelectedDisplayForm(ref);
                    setAutoOpenFilter(primaryDisplayForm ? primaryDisplayForm.ref : ref);
                    void dispatchAndWaitFor(
                        dispatch,
                        addAttributeFilterAction(
                            ref,
                            addedAttributeFilter.filterIndex,
                            undefined,
                            undefined,
                            undefined,
                            undefined,
                            undefined,
                            undefined,
                            primaryDisplayForm?.ref,
                        ),
                    ).finally(clearAddedFilter);
                }
            }
        },
        [
            addedAttributeFilter,
            dateFiltersWithDimensions,
            attributeFilters,
            draggableFilters,
            dateDatasetsMap,
            allAttributes,
            clearAddedFilter,
            dispatch,
            setAutoOpenFilter,
        ],
    );

    const onCloseAttributeFilter = useCallback(() => {
        setAutoOpen(undefined);
    }, []);
    return [
        {
            commonDateFilter,
            commonWorkingDateFilter,
            draggableFiltersWithPlaceholder,
            draggableFiltersCount: draggableFilters.length,
            autoOpenFilter,
        },
        {
            addDraggableFilterPlaceholder,
            selectDraggableFilter,
            closeAttributeSelection,
            onCloseAttributeFilter,
        },
    ];
}
