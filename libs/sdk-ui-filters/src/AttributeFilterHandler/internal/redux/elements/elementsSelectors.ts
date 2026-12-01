// (C) 2021-2026 GoodData Corporation

import { createSelector } from "@reduxjs/toolkit";

import { type IElementsQueryAttributeFilter } from "@gooddata/sdk-backend-spi";
import {
    type IAbsoluteDateFilter,
    type IAbsoluteGranularityDateFilter,
    type IAttributeElement,
    type IAttributeMetadataObject,
    type IMeasure,
    type IMeasureDefinitionType,
    type IParameterizedDateFilter,
    type IRelativeDateFilter,
    type ISeparators,
    type ObjRef,
    type SortDirection,
} from "@gooddata/sdk-model";
import { type GoodDataSdkError } from "@gooddata/sdk-ui";
import { _compact } from "@gooddata/util";

import { type AsyncOperationStatus, type AttributeElementKey } from "../../../types/common.js";
import { type ILoadElementsOptions } from "../../../types/elementsLoader.js";
import { selectState, toCacheKey } from "../common/selectors.js";
import { type FilterSelector } from "../common/types.js";

import { formatElementTitlesMap } from "./formatElementTitles.js";
import { toRawValueSearch } from "./numericElementValues.js";

/**
 * Get the elements specified by the keys.
 *
 * @remarks
 * If an element is not available in elementsMap, it is skipped. This can be the case when using hiddenElements,
 * or when a particular element is no longer accessible on the backend (either because it was removed or hidden
 * by permissions in the current context).
 *
 * @internal
 */
export const getElementsByKeys = (
    keys: AttributeElementKey[],
    elementsMap: Record<string, IAttributeElement>,
) => {
    return _compact(keys.map((key) => elementsMap[toCacheKey(key)]));
};

/**
 * @internal
 */
export const selectElementKeys: FilterSelector<AttributeElementKey[]> = createSelector(
    selectState,
    (state) => state.elements.data ?? [],
);

/**
 * @internal
 */
const selectRawElementsCache: FilterSelector<Record<string, IAttributeElement>> = createSelector(
    selectState,
    (state) => state.elements.cache,
);

export const selectElementsSeparators: FilterSelector<ISeparators | undefined> = createSelector(
    selectState,
    (state) => state.config.separators,
);

export const selectElementsNumberFormat: FilterSelector<string | undefined> = createSelector(
    selectState,
    (state) => state.elements.numberFormat,
);

/**
 * Loaded elements, with a formatted title added to the values of a numeric computed attribute.
 *
 * @remarks
 * The number format comes with the loaded elements; the titles are formatted when read so that the raw
 * titles in the cache stay untouched for selection and filter definitions.
 */
export const selectElementsCache: FilterSelector<Record<string, IAttributeElement>> = createSelector(
    selectRawElementsCache,
    selectElementsNumberFormat,
    selectElementsSeparators,
    formatElementTitlesMap,
);

/**
 * @internal
 */
export const selectElements: FilterSelector<IAttributeElement[]> = createSelector(
    selectElementKeys,
    selectElementsCache,
    getElementsByKeys,
);

/**
 * @internal
 */
export const selectElementsTotalCount: FilterSelector<number | undefined> = createSelector(
    selectState,
    (state) => state.elements.totalCount,
);

/**
 * @internal
 */
export const selectInitTotalCountStatus: FilterSelector<AsyncOperationStatus> = createSelector(
    selectState,
    (state) => state.elements.totalCountInitialization?.status ?? "pending",
);

/**
 * @internal
 */
export const selectInitTotalCountError: FilterSelector<GoodDataSdkError | undefined> = createSelector(
    selectState,
    (state) => state.elements.totalCountInitialization?.error,
);

/**
 * @internal
 */
export const selectElementsTotalCountWithCurrentSettings: FilterSelector<number | undefined> = createSelector(
    selectState,
    (state) => state.elements.totalCountWithCurrentSettings,
);

/**
 * @internal
 */
export const selectStaticElements: FilterSelector<IAttributeElement[]> = createSelector(
    selectState,
    (state) => state.config.staticElements ?? [],
);

/**
 * @internal
 */
export const selectSearch: FilterSelector<string> = createSelector(
    selectState,
    (state) => state.elements.currentOptions.search ?? "",
);

/**
 * @internal
 */
export const selectOrder: FilterSelector<SortDirection | undefined> = createSelector(
    selectState,
    (state) => state.elements.currentOptions.order,
);

/**
 * @internal
 */
export const selectLimit: FilterSelector<number> = createSelector(
    selectState,
    (state) => state.elements.currentOptions.limit ?? 500,
);

/**
 * @internal
 */
export const selectOffset: FilterSelector<number> = createSelector(
    selectState,
    (state) => state.elements?.lastLoadedOptions?.offset ?? state.elements.currentOptions.offset ?? 0,
);

/**
 * @internal
 */
export const selectLimitingAttributeFilters: FilterSelector<IElementsQueryAttributeFilter[]> = createSelector(
    selectState,
    (state) => state.elements.currentOptions.limitingAttributeFilters ?? [],
);

/**
 * @internal
 */
export const selectLimitingMeasures: FilterSelector<IMeasure<IMeasureDefinitionType>[]> = createSelector(
    selectState,
    (state) => state.elements.currentOptions.limitingMeasures ?? [],
);

/**
 * @internal
 */
export const selectLimitingValidationItems: FilterSelector<ObjRef[]> = createSelector(
    selectState,
    (state) => state.elements.currentOptions.limitingValidationItems ?? [],
);

/**
 * @internal
 */
export const selectLimitingDateFilters: FilterSelector<
    (IRelativeDateFilter | IAbsoluteDateFilter | IAbsoluteGranularityDateFilter | IParameterizedDateFilter)[]
> = createSelector(selectState, (state) => state.elements.currentOptions.limitingDateFilters ?? []);

/**
 * @internal
 */
export const selectCacheId: FilterSelector<string | undefined> = createSelector(
    selectState,
    (state) => state.elements.cacheId,
);

/**
 * @internal
 */
export const selectLoadElementsOptions: FilterSelector<ILoadElementsOptions> = createSelector(
    selectOffset,
    selectLimit,
    selectOrder,
    selectSearch,
    selectLimitingAttributeFilters,
    selectLimitingMeasures,
    selectLimitingDateFilters,
    selectLimitingValidationItems,
    selectElementsNumberFormat,
    selectElementsSeparators,
    (
        offset,
        limit,
        order,
        search,
        limitingAttributeFilters,
        limitingMeasures,
        limitingDateFilters,
        limitingValidationItems,
        numberFormat,
        separators,
    ): ILoadElementsOptions => {
        return {
            limit,
            limitingAttributeFilters,
            limitingDateFilters,
            limitingMeasures,
            limitingValidationItems,
            offset,
            order,
            // number-formatted values are matched by their raw value, see toRawValueSearch
            search: toRawValueSearch(search, numberFormat, separators),
        };
    },
);

/**
 * @internal
 */
export const selectLastLoadedElementsOptions: FilterSelector<ILoadElementsOptions> = createSelector(
    selectState,
    (state): ILoadElementsOptions => {
        return state.elements.lastLoadedOptions ?? {};
    },
);

/**
 * @internal
 */
export const selectLimitingAttributeFiltersAttributes: FilterSelector<IAttributeMetadataObject[]> =
    createSelector(selectState, (state) => state.elements.limitingAttributeFiltersAttributes);
