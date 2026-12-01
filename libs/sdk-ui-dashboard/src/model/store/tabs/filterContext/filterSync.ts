// (C) 2026 GoodData Corporation

import { type IAttributeWithReferences } from "@gooddata/sdk-backend-spi";
import {
    type DashboardAttributeFilterItem,
    type DashboardDateFilterOfAnyType,
    type FilterContextItem,
    type IAttributeDisplayFormMetadataObject,
    type IDashboardMeasureValueFilter,
    type ObjRef,
    type ParameterValue,
    areObjRefsEqual,
    dashboardAttributeFilterItemDisplayForm,
    dashboardAttributeFilterItemFilterElementsBy,
    dashboardAttributeFilterItemFilterElementsByDate,
    dashboardAttributeFilterItemLocalIdentifier,
    dashboardAttributeFilterItemValidateElementsBy,
    dashboardFilterLocalIdentifier,
    dashboardFilterObjRef,
    isDashboardAbsoluteGranularityDateFilter,
    isDashboardArbitraryAttributeFilter,
    isDashboardAttributeFilter,
    isDashboardAttributeFilterItem,
    isDashboardCommonDateFilterOfAnyType,
    isDashboardDateFilterOfAnyType,
    isDashboardDateFilterWithDimensionOfAnyType,
    isDashboardMatchAttributeFilter,
    isDashboardMeasureValueFilter,
    isDashboardParameterizedDateFilter,
    isSingleSelectionFilter,
} from "@gooddata/sdk-model";

import { findAttributeFilterCounterpart } from "../../../utils/attributeFilterMatching.js";
import { canApplyFilterTypeToTarget } from "../../../utils/attributeFilterSelectionTypeCompatibility.js";
import { type ITabState } from "../tabsState.js";

import { type WorkingFilterContextItem } from "./filterContextState.js";

type StagedFilter = FilterContextItem | WorkingFilterContextItem;

// Not a type guard, so that a false result does not narrow out the date filters with a data set.
const isCommonDateFilter = (item: unknown): boolean => isDashboardCommonDateFilterOfAnyType(item);

/**
 * Cross-tab identity match.
 */
export interface IFindCounterpartOptions {
    /**
     * Cross-filtering virtual filters on the target tab are never a counterpart.
     */
    readonly crossFilteringLocalIdsByTab?: CrossFilteringLocalIdsByTab;
}

/**
 * Local identifiers of cross-filtering virtual filters keyed by tab local identifier.
 * Sourced from the drill slice, which reducers of the tabs slice cannot read.
 *
 * @internal
 */
export type CrossFilteringLocalIdsByTab = Readonly<Record<string, readonly string[]>>;

/**
 * True when `localIdentifier` belongs to a cross-filtering virtual filter on `tab`.
 * Those filters are applied on their own tab only and are not mirrored to or from other tabs.
 *
 * @internal
 */
export function isCrossFilteringVirtualFilter(
    tab: ITabState,
    localIdentifier: string | undefined,
    crossFilteringLocalIdsByTab: CrossFilteringLocalIdsByTab | undefined,
): boolean {
    if (!localIdentifier) {
        return false;
    }
    return crossFilteringLocalIdsByTab?.[tab.localIdentifier]?.includes(localIdentifier) ?? false;
}

/**
 * Finds the filter on `targetTab` that is the same logical filter as `sourceFilter`.
 * An attribute filter is a counterpart when it is of the same type (list or text), shows the same
 * label, and selects either a single value or multiple values. Selection type is not part of that
 * identity: it only limits how a value can be entered on a tab. Whether the value itself can be
 * stored on the counterpart is decided by {@link targetAcceptsAttributeFilterValue}.
 * A missing counterpart is a no-op for the caller.
 *
 * Assumes at most one filter per display form, date data set, and measure with a given
 * dimensionality on a tab.
 *
 * @internal
 */
export function findCounterpartFilter(
    sourceTab: ITabState,
    sourceFilter: FilterContextItem,
    targetTab: ITabState,
    attributesWithReferences?: IAttributeWithReferences[],
    options?: IFindCounterpartOptions,
): FilterContextItem | undefined {
    const targets = appliedFilters(targetTab).filter(
        (filter) =>
            !isCrossFilteringVirtualFilter(
                targetTab,
                dashboardFilterLocalIdentifier(filter),
                options?.crossFilteringLocalIdsByTab,
            ),
    );

    if (targets.length === 0) {
        return undefined;
    }

    const displayForms = collectDisplayForms(sourceTab, targetTab, attributesWithReferences);

    if (isDashboardAttributeFilterItem(sourceFilter)) {
        const sourcePresentation = attributeFilterPresentation(sourceTab, sourceFilter);
        const result = findAttributeFilterCounterpart(
            sourceFilter,
            targets
                .filter(isDashboardAttributeFilterItem)
                .filter((target) =>
                    samePresentation(sourcePresentation, attributeFilterPresentation(targetTab, target)),
                ),
            {
                sourceFilterConfigs: sourceTab.attributeFilterConfigs?.attributeFilterConfigs,
                targetFilterConfigs: targetTab.attributeFilterConfigs?.attributeFilterConfigs,
                displayForms,
                attributesWithReferences,
                allowListToText: false,
                allowTextToList: false,
            },
        );
        return result.status === "matched" ? result.counterpart : undefined;
    }
    if (isDashboardDateFilterOfAnyType(sourceFilter)) {
        return findDateCounterpart(sourceFilter, targets);
    }
    if (isDashboardMeasureValueFilter(sourceFilter)) {
        return findMeasureValueCounterpart(sourceFilter, targets);
    }
    return undefined;
}

/**
 * The common date filter with the local identifier, also when the identifier is undefined.
 *
 * @internal
 */
export function withCommonDateFilterLocalIdentifier(
    filter: DashboardDateFilterOfAnyType,
    localIdentifier: string | undefined,
): DashboardDateFilterOfAnyType {
    return withDateFilterIdentity(filter, localIdentifier, undefined);
}

/**
 * The value of the date filter with the identity of another one: its local identifier and its date dataset,
 * also when they are undefined.
 *
 * @internal
 */
export function withDateFilterIdentity(
    filter: DashboardDateFilterOfAnyType,
    localIdentifier: string | undefined,
    dataSet: ObjRef | undefined,
): DashboardDateFilterOfAnyType {
    const identity = {
        ...(dataSet ? { dataSet } : {}),
        ...(localIdentifier ? { localIdentifier } : {}),
    };
    if (isDashboardAbsoluteGranularityDateFilter(filter)) {
        const {
            localIdentifier: _localIdentifier,
            dataSet: _dataSet,
            ...body
        } = filter.dashboardAbsoluteGranularityDateFilter;
        return { dashboardAbsoluteGranularityDateFilter: { ...body, ...identity } };
    }
    if (isDashboardParameterizedDateFilter(filter)) {
        const {
            localIdentifier: _localIdentifier,
            dataSet: _dataSet,
            ...body
        } = filter.dashboardParameterizedDateFilter;
        return { dashboardParameterizedDateFilter: { ...body, ...identity } };
    }
    const { localIdentifier: _localIdentifier, dataSet: _dataSet, ...body } = filter.dateFilter;
    return { dateFilter: { ...body, ...identity } };
}

/**
 * The saved initial filter on `tab` that corresponds to `appliedFilter`.
 * Same-tab `localIdentifier` wins; identity matching is the fallback.
 * Returns undefined when this tab has no saved counterpart.
 *
 * @internal
 */
export function findOriginalFilter(
    tab: ITabState,
    appliedFilter: FilterContextItem,
): FilterContextItem | undefined {
    const originals = tab.filterContext?.originalFilterContextDefinition?.filters;
    if (!originals?.length) {
        return undefined;
    }
    const localIdentifier = dashboardFilterLocalIdentifier(appliedFilter);
    if (localIdentifier) {
        const byLocalId = originals.find(
            (filter) => dashboardFilterLocalIdentifier(filter) === localIdentifier,
        );
        if (byLocalId) {
            return byLocalId;
        }
    }
    if (!tab.filterContext?.originalFilterContextDefinition) {
        return undefined;
    }
    const originalTab: ITabState = {
        ...tab,
        filterContext: {
            ...tab.filterContext,
            filterContextDefinition: tab.filterContext.originalFilterContextDefinition,
        },
    };
    return findCounterpartFilter(tab, appliedFilter, originalTab);
}

/**
 * Rewrites an attribute filter item so it keeps `localIdentifier` (the target tab's id).
 *
 * @internal
 */
export function retargetAttributeFilterItem(
    filter: DashboardAttributeFilterItem,
    localIdentifier: string,
): DashboardAttributeFilterItem {
    if (isDashboardAttributeFilter(filter)) {
        return {
            attributeFilter: { ...filter.attributeFilter, localIdentifier },
        };
    }
    if (isDashboardArbitraryAttributeFilter(filter)) {
        return {
            arbitraryAttributeFilter: {
                ...filter.arbitraryAttributeFilter,
                localIdentifier,
            },
        };
    }
    if (isDashboardMatchAttributeFilter(filter)) {
        return {
            matchAttributeFilter: {
                ...filter.matchAttributeFilter,
                localIdentifier,
            },
        };
    }
    return filter;
}

/**
 * Carries over parent-filter dependencies from the filter being replaced.
 *
 * @internal
 */
export function preserveFilterDependencies(
    existing: DashboardAttributeFilterItem,
    replacement: DashboardAttributeFilterItem,
): DashboardAttributeFilterItem {
    const filterElementsBy = dashboardAttributeFilterItemFilterElementsBy(existing);
    const filterElementsByDate = dashboardAttributeFilterItemFilterElementsByDate(existing);
    const validateElementsBy = dashboardAttributeFilterItemValidateElementsBy(existing);

    if (!filterElementsBy?.length && !filterElementsByDate?.length && !validateElementsBy?.length) {
        return replacement;
    }

    const preserved = {
        ...(filterElementsBy?.length ? { filterElementsBy } : {}),
        ...(filterElementsByDate?.length ? { filterElementsByDate } : {}),
        ...(validateElementsBy?.length ? { validateElementsBy } : {}),
    };

    if (isDashboardAttributeFilter(replacement)) {
        return {
            attributeFilter: { ...replacement.attributeFilter, ...preserved },
        };
    }
    if (isDashboardArbitraryAttributeFilter(replacement)) {
        return {
            arbitraryAttributeFilter: {
                ...replacement.arbitraryAttributeFilter,
                ...preserved,
            },
        };
    }
    return replacement;
}

/**
 * Copies an applied source filter onto an existing target filter, keeping the target's
 * local identifier, parent dependencies, and measure-value dimensionality. Does not create a filter.
 * A list filter takes the display form of the source, because its elements are values of that display form.
 *
 * @internal
 */
export function applyMirroredFilterValue(
    source: FilterContextItem,
    target: FilterContextItem,
): FilterContextItem {
    if (isDashboardAttributeFilter(source) && isDashboardAttributeFilter(target)) {
        const sameDisplayForm = areObjRefsEqual(
            source.attributeFilter.displayForm,
            target.attributeFilter.displayForm,
        );
        return {
            attributeFilter: {
                ...target.attributeFilter,
                displayForm: sameDisplayForm
                    ? target.attributeFilter.displayForm
                    : source.attributeFilter.displayForm,
                attributeElements: source.attributeFilter.attributeElements,
                negativeSelection: source.attributeFilter.negativeSelection,
            },
        };
    }

    if (isDashboardCommonDateFilterOfAnyType(source) && isDashboardCommonDateFilterOfAnyType(target)) {
        return withCommonDateFilterLocalIdentifier(source, dashboardFilterLocalIdentifier(target));
    }

    if (isDashboardDateFilterOfAnyType(source) && isDashboardDateFilterOfAnyType(target)) {
        return withDateFilterIdentity(
            source,
            dashboardFilterLocalIdentifier(target),
            dashboardFilterObjRef(target),
        );
    }

    if (isDashboardMeasureValueFilter(source) && isDashboardMeasureValueFilter(target)) {
        const { measure, localIdentifier, title, dimensionality } = target.dashboardMeasureValueFilter;
        return {
            dashboardMeasureValueFilter: {
                measure,
                localIdentifier,
                ...(title === undefined ? {} : { title }),
                conditions: source.dashboardMeasureValueFilter.conditions,
                ...(dimensionality?.length ? { dimensionality } : {}),
            },
        };
    }

    if (isDashboardAttributeFilterItem(source) && isDashboardAttributeFilterItem(target)) {
        const targetLocalId = dashboardAttributeFilterItemLocalIdentifier(target);
        if (!targetLocalId) {
            return target;
        }
        return preserveFilterDependencies(target, retargetAttributeFilterItem(source, targetLocalId));
    }

    return target;
}

/**
 * Applied filter and parameter values committed on another tab, already fitted to the tab
 * they are written to.
 *
 * @internal
 */
export interface IMirroredSelection {
    readonly filters: readonly FilterContextItem[];
    readonly parameters: readonly IMirroredParameterValue[];
}

/**
 * @internal
 */
export interface IMirroredParameterValue {
    readonly ref: ObjRef;
    readonly value: ParameterValue | undefined;
}

/**
 * Writes `selection` onto the matching applied filters and parameters of `tab`. The tab's own staged
 * value of a written filter or parameter is dropped, so it cannot shadow the written value; staged
 * values of other filters and parameters are kept. Does not create a filter or parameter, except the
 * common date filter, whose absence means all time.
 *
 * @internal
 */
export function writeMirroredSelection(tab: ITabState, selection: IMirroredSelection): void {
    for (const filter of selection.filters) {
        const current = findAppliedFilterWithIdentityOf(tab, filter);
        if (current) {
            writeFilter(tab, current, filter);
        } else if (isDashboardCommonDateFilterOfAnyType(filter)) {
            tab.filterContext?.filterContextDefinition?.filters.unshift(filter);
        } else {
            continue;
        }
        dropStagedOverlay(tab, filter);
    }

    for (const { ref, value } of selection.parameters) {
        const entry = tab.parameters?.parameters.find((candidate) =>
            areObjRefsEqual(candidate.parameter.ref, ref),
        );
        if (!entry) {
            continue;
        }
        delete entry.workingOverride;
        entry.runtimeOverride = value;
    }
}

/**
 * The applied filter of `tab` that a staged entry overlays.
 *
 * @internal
 */
export function findAppliedFilterForStaged(
    tab: ITabState,
    staged: StagedFilter,
): FilterContextItem | undefined {
    const filters = appliedFilters(tab);
    if (isCommonDateFilter(staged)) {
        return filters.find(isDashboardCommonDateFilterOfAnyType);
    }
    if (isDashboardDateFilterWithDimensionOfAnyType(staged)) {
        const dataSet = dashboardFilterObjRef(staged);
        return filters.find(
            (filter) =>
                isDashboardDateFilterWithDimensionOfAnyType(filter) &&
                areObjRefsEqual(dashboardFilterObjRef(filter), dataSet),
        );
    }
    const localIdentifier = stagedLocalIdentifier(staged);
    if (!localIdentifier) {
        return undefined;
    }
    return filters.find((filter) => dashboardFilterLocalIdentifier(filter) === localIdentifier);
}

function writeFilter(tab: ITabState, current: FilterContextItem, next: FilterContextItem): void {
    const filters = tab.filterContext?.filterContextDefinition?.filters;
    if (!filters) {
        return;
    }
    const index = filters.indexOf(current);
    if (index < 0) {
        return;
    }
    filters[index] = next;
}

/**
 * Removes the working entries that `applyFilterContext` would overlay on `applied`.
 */
function dropStagedOverlay(tab: ITabState, applied: FilterContextItem): void {
    const filterContext = tab.filterContext;
    const working = filterContext?.workingFilterContextDefinition;
    if (!filterContext || !working?.filters.length) {
        return;
    }
    const overlays = isDashboardCommonDateFilterOfAnyType(applied)
        ? (item: StagedFilter) => isDashboardCommonDateFilterOfAnyType(item)
        : isDashboardDateFilterWithDimensionOfAnyType(applied)
          ? (item: StagedFilter) =>
                isDashboardDateFilterWithDimensionOfAnyType(item) &&
                areObjRefsEqual(dashboardFilterObjRef(item), dashboardFilterObjRef(applied))
          : (item: StagedFilter) =>
                !isDashboardDateFilterOfAnyType(item) &&
                stagedLocalIdentifier(item) !== undefined &&
                stagedLocalIdentifier(item) === dashboardFilterLocalIdentifier(applied);
    const remaining = working.filters.filter((item) => !overlays(item));
    if (remaining.length !== working.filters.length) {
        filterContext.workingFilterContextDefinition = { filters: remaining };
    }
}

function findAppliedFilterWithIdentityOf(
    tab: ITabState,
    filter: FilterContextItem,
): FilterContextItem | undefined {
    if (isDashboardDateFilterOfAnyType(filter)) {
        return findDateCounterpart(filter, appliedFilters(tab));
    }
    const localIdentifier = dashboardFilterLocalIdentifier(filter);
    return localIdentifier
        ? appliedFilters(tab).find((item) => dashboardFilterLocalIdentifier(item) === localIdentifier)
        : undefined;
}

function stagedLocalIdentifier(item: StagedFilter): string | undefined {
    if ("attributeFilter" in item && item.attributeFilter) {
        return item.attributeFilter.localIdentifier;
    }
    if ("arbitraryAttributeFilter" in item && item.arbitraryAttributeFilter) {
        return item.arbitraryAttributeFilter.localIdentifier;
    }
    if ("matchAttributeFilter" in item && item.matchAttributeFilter) {
        return item.matchAttributeFilter.localIdentifier;
    }
    if ("dateFilter" in item && item.dateFilter) {
        return item.dateFilter.localIdentifier;
    }
    if ("dashboardAbsoluteGranularityDateFilter" in item && item.dashboardAbsoluteGranularityDateFilter) {
        return item.dashboardAbsoluteGranularityDateFilter.localIdentifier;
    }
    if ("dashboardParameterizedDateFilter" in item && item.dashboardParameterizedDateFilter) {
        return item.dashboardParameterizedDateFilter.localIdentifier;
    }
    if ("dashboardMeasureValueFilter" in item && item.dashboardMeasureValueFilter) {
        return item.dashboardMeasureValueFilter.localIdentifier;
    }
    return undefined;
}

function appliedFilters(tab: ITabState): FilterContextItem[] {
    return tab.filterContext?.filterContextDefinition?.filters ?? [];
}

function collectDisplayForms(
    sourceTab: ITabState,
    targetTab: ITabState,
    attributesWithReferences?: IAttributeWithReferences[],
): IAttributeDisplayFormMetadataObject[] {
    return [
        ...(sourceTab.filterContext?.attributeFilterDisplayForms ?? []),
        ...(targetTab.filterContext?.attributeFilterDisplayForms ?? []),
        ...(attributesWithReferences ?? []).flatMap((entry) => entry.attribute.displayForms ?? []),
    ];
}

interface IAttributeFilterPresentation {
    readonly displayAsLabel: ObjRef;
    readonly isSingleSelection: boolean;
}

function attributeFilterPresentation(
    tab: ITabState,
    filter: DashboardAttributeFilterItem,
): IAttributeFilterPresentation {
    const localIdentifier = dashboardAttributeFilterItemLocalIdentifier(filter);
    const config = localIdentifier
        ? tab.attributeFilterConfigs?.attributeFilterConfigs?.find(
              (item) => item.localIdentifier === localIdentifier,
          )
        : undefined;
    return {
        displayAsLabel: config?.displayAsLabel ?? dashboardAttributeFilterItemDisplayForm(filter),
        isSingleSelection: isDashboardAttributeFilter(filter) && isSingleSelectionFilter(filter),
    };
}

/**
 * Whether `value` can be stored on `targetFilter`.
 *
 * A list selection is valid on a list filter and on a list-or-text filter, so it syncs in both
 * directions. A text value, such as a "contains" match, is valid on a text filter and on a
 * list-or-text filter, and cannot be applied to a list-only filter. An omitted selection type
 * means list-or-text, except a single-value list filter, which means list.
 *
 * A text value is a value of one label, so it is valid only on a filter of the same display form.
 * A filter that shows that label through its display-as label filters by another label and keeps
 * its own value.
 *
 * @internal
 */
export function targetAcceptsAttributeFilterValue(
    targetTab: ITabState,
    targetFilter: DashboardAttributeFilterItem,
    value: DashboardAttributeFilterItem,
): boolean {
    const localIdentifier = dashboardAttributeFilterItemLocalIdentifier(targetFilter);
    const selectionType = localIdentifier
        ? targetTab.attributeFilterConfigs?.attributeFilterConfigs?.find(
              (config) => config.localIdentifier === localIdentifier,
          )?.selectionType
        : undefined;
    if (isDashboardAttributeFilter(value)) {
        return canApplyFilterTypeToTarget("list", selectionType, targetFilter);
    }
    return (
        canApplyFilterTypeToTarget("text", selectionType, targetFilter) &&
        areObjRefsEqual(
            dashboardAttributeFilterItemDisplayForm(value),
            dashboardAttributeFilterItemDisplayForm(targetFilter),
        )
    );
}

/**
 * Attribute filters are the same filter when they show the same label and both select either a
 * single value or multiple values.
 */
function samePresentation(left: IAttributeFilterPresentation, right: IAttributeFilterPresentation): boolean {
    return (
        left.isSingleSelection === right.isSingleSelection &&
        areObjRefsEqual(left.displayAsLabel, right.displayAsLabel)
    );
}

function findDateCounterpart(
    sourceFilter: DashboardDateFilterOfAnyType,
    targets: FilterContextItem[],
): DashboardDateFilterOfAnyType | undefined {
    if (isCommonDateFilter(sourceFilter)) {
        return targets.find(isDashboardCommonDateFilterOfAnyType);
    }
    const dataSet = dashboardFilterObjRef(sourceFilter);
    return targets.find(
        (filter): filter is DashboardDateFilterOfAnyType =>
            isDashboardDateFilterWithDimensionOfAnyType(filter) &&
            areObjRefsEqual(dashboardFilterObjRef(filter), dataSet),
    );
}

function findMeasureValueCounterpart(
    sourceFilter: IDashboardMeasureValueFilter,
    targets: FilterContextItem[],
): IDashboardMeasureValueFilter | undefined {
    const compatible = targets.filter(
        (filter): filter is IDashboardMeasureValueFilter =>
            isDashboardMeasureValueFilter(filter) &&
            areObjRefsEqual(
                filter.dashboardMeasureValueFilter.measure,
                sourceFilter.dashboardMeasureValueFilter.measure,
            ) &&
            dimensionalityCompatible(
                filter.dashboardMeasureValueFilter.dimensionality,
                sourceFilter.dashboardMeasureValueFilter.dimensionality,
            ),
    );
    return compatible.length === 1 ? compatible[0] : undefined;
}

/**
 * A measure value filter syncs only with a filter on the same measure and the same dimensionality.
 * The attributes are compared as a set, because their order does not change the filter result.
 * Missing dimensionality matches only another missing dimensionality.
 */
function dimensionalityCompatible(left: ObjRef[] | undefined, right: ObjRef[] | undefined): boolean {
    const leftRefs = left ?? [];
    const rightRefs = right ?? [];
    if (leftRefs.length !== rightRefs.length) {
        return false;
    }

    return leftRefs.every((leftRef) => rightRefs.some((rightRef) => areObjRefsEqual(leftRef, rightRef)));
}
