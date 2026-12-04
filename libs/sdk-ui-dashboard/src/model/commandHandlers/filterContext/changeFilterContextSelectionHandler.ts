// (C) 2021-2026 GoodData Corporation

import { type SagaIterator } from "redux-saga";
import { type SagaReturnType, all, call, put, select } from "redux-saga/effects";

import { NotSupported } from "@gooddata/sdk-backend-spi";
import {
    type DashboardAttributeFilterItem,
    type DashboardAttributeFilterSelectionType,
    type DashboardDateFilterOfAnyType,
    type DashboardTextAttributeFilter,
    type FilterContextItem,
    type IDashboardAttributeFilter,
    type IDashboardAttributeFilterConfig,
    type IDashboardMeasureValueFilter,
    type ObjRef,
    areObjRefsEqual,
    attributeElementsIsEmpty,
    dashboardAttributeFilterItemDisplayForm,
    dashboardAttributeFilterItemFilterElementsBy,
    dashboardAttributeFilterItemFilterElementsByDate,
    dashboardAttributeFilterItemLocalIdentifier,
    dashboardAttributeFilterItemValidateElementsBy,
    dashboardFilterLocalIdentifier,
    dashboardFilterObjRef,
    dashboardMeasureValueFilterLocalIdentifier,
    getAttributeElementsItems,
    isDashboardAbsoluteGranularityDateFilter,
    isDashboardArbitraryAttributeFilter,
    isDashboardAttributeFilter,
    isDashboardAttributeFilterItem,
    isDashboardCommonDateFilterOfAnyType,
    isDashboardDateFilterOfAnyType,
    isDashboardMeasureValueFilter,
    isDashboardParameterizedDateFilter,
    isDashboardTextAttributeFilter,
    isObjRef,
    isSingleSelectionFilter,
    isUriRef,
    objRefToString,
    serializeObjRef,
    updateAttributeElementsItems,
} from "@gooddata/sdk-model";
import { _compact, _partition, _uniqBy } from "@gooddata/util";

import { dashboardFilterToFilterContextItem } from "../../../_staging/dashboard/dashboardFilterContext.js";
import { type ChangeFilterContextSelection } from "../../commands/filters.js";
import { invalidArgumentsProvided } from "../../events/general.js";
import { dispatchDashboardEvent } from "../../store/_infra/eventDispatcher.js";
import {
    selectCatalogDateRangeParameters,
    selectCatalogDateRangeParametersStatus,
} from "../../store/catalog/catalogSelectors.js";
import {
    selectRestrictedDashboardFilterLocalIdentifiers,
    selectRestrictedDashboardFilterLocalIdentifiersForTab,
} from "../../store/filtering/dashboardFilterSelectors.js";
import { isDashboardFilterUsingRestrictedObject } from "../../store/filtering/restrictedFilterUtils.js";
import {
    selectAttributeFilterConfigsOverrides,
    selectAttributeFilterConfigsOverridesByTab,
    selectAttributeFilterConfigsSelectionTypeMap,
    selectAttributeFilterConfigsSelectionTypeMapByTab,
} from "../../store/tabs/attributeFilterConfigs/attributeFilterConfigsSelectors.js";
import { type IUpdateAttributeFilterSelectionPayload } from "../../store/tabs/filterContext/filterContextReducers.js";
import {
    isDisplayFormRefOf,
    selectAttributeFilterDisplayFormsMap,
    type selectFilterContextAttributeFilterByDisplayForm,
    type selectFilterContextAttributeFilterByLocalId,
    type selectFilterContextAttributeFilterItemByDisplayForm,
    type selectFilterContextAttributeFilterItemByLocalId,
    selectFilterContextAttributeFilterItems,
    selectFilterContextAttributeFilterItemsForTab,
    type selectFilterContextAttributeFilters,
    selectFilterContextDateFilterByDataSetForTab,
    selectFilterContextDateFilterOfAnyTypeByDataSet,
    selectFilterContextDateFiltersWithDimensionForTab,
    selectFilterContextDateFiltersWithDimensionOfAnyType,
    selectFilterContextFilters,
    selectFilterContextMeasureValueFilters,
    selectFiltersByTab,
    selectFiltersForTab,
    selectOriginalFilterContextFilters,
    selectOriginalFilterContextFiltersByTab,
} from "../../store/tabs/filterContext/filterContextSelectors.js";
import { tabsActions } from "../../store/tabs/index.js";
import { selectTabs } from "../../store/tabs/tabsSelectors.js";
import { selectUnavailableObjects } from "../../store/unavailableObjects/unavailableObjectsSelectors.js";
import { type DashboardContext } from "../../types/commonTypes.js";
import { canApplyFilterTypeToTarget } from "../../utils/attributeFilterSelectionTypeCompatibility.js";
import { resolveAttributeMetadata } from "../../utils/attributeResolver.js";
import {
    type DisplayFormResolutionResult,
    resolveDisplayFormMetadata,
} from "../../utils/displayFormResolver.js";

import { resolveAndRegisterDisplayFormMetadata } from "./attributeFilter/resolveDisplayFormMetadata.js";
import {
    computedAttributesDisabledMessage,
    findDisabledComputedAttributeRef,
} from "./attributeFilter/validation/computedAttributesEnabledValidation.js";
import { canApplyDateFilter } from "./common.js";
import { toUpsertDateFilterPayload } from "./tabSync/tabSyncRules.js";
import { type ITabSyncSession, beginTabSync, endTabSync, putTabSynced } from "./tabSync/tabSyncSaga.js";
import { writtenFiltersOf } from "./tabSync/writtenTargets.js";

/**
 * Actions the selection-change generators may emit.
 * A new `tabsActions` call there is not assignable until it is added to this union.
 */
type SelectionUpdateAction =
    | ReturnType<typeof tabsActions.updateAttributeFilterSelection>
    | ReturnType<typeof tabsActions.replaceAttributeFilterItem>
    | ReturnType<typeof tabsActions.clearAttributeFiltersSelection>
    | ReturnType<typeof tabsActions.upsertDateFilter>
    | ReturnType<typeof tabsActions.changeMeasureValueFilterCondition>
    | ReturnType<typeof tabsActions.setMeasureValueFilterDimensionality>
    | ReturnType<typeof tabsActions.addAttributeFilterDisplayForm>
    | ReturnType<typeof tabsActions.changeAttributeDisplayForm>
    | ReturnType<typeof tabsActions.changeDisplayAsLabel>;

type AttributeFilterUpdateResult = {
    actions: SelectionUpdateAction[];
    displayFormsToResolve: ObjRef[];
};

/**
 * Whether reset stamps `restoreTargetOriginal` on the action.
 * `true` is legal only when the payload declares the flag, and `RESTORE_TARGET_ORIGINAL` must
 * list every action in the union.
 */
type RestoreTargetOriginalByAction = {
    [K in SelectionUpdateAction["type"]]: "restoreTargetOriginal" extends keyof Extract<
        SelectionUpdateAction,
        { type: K }
    >["payload"]
        ? true
        : false;
};

function classifyRestore<K extends SelectionUpdateAction["type"]>(
    type: K,
    restoresOriginal: RestoreTargetOriginalByAction[K],
): { [P in K]: RestoreTargetOriginalByAction[K] } {
    // A computed key is not inferred as a single-property mapped type.
    return { [type]: restoresOriginal } as { [P in K]: RestoreTargetOriginalByAction[K] };
}

const RESTORE_TARGET_ORIGINAL = {
    ...classifyRestore(tabsActions.updateAttributeFilterSelection.type, true),
    ...classifyRestore(tabsActions.replaceAttributeFilterItem.type, true),
    ...classifyRestore(tabsActions.clearAttributeFiltersSelection.type, true),
    ...classifyRestore(tabsActions.upsertDateFilter.type, true),
    ...classifyRestore(tabsActions.changeMeasureValueFilterCondition.type, true),
    ...classifyRestore(tabsActions.setMeasureValueFilterDimensionality.type, true),
    ...classifyRestore(tabsActions.addAttributeFilterDisplayForm.type, false),
    ...classifyRestore(tabsActions.changeAttributeDisplayForm.type, true),
    ...classifyRestore(tabsActions.changeDisplayAsLabel.type, true),
} satisfies RestoreTargetOriginalByAction;

/**
 * Reset persists one payload (the active tab's saved values). Mark the value-writing actions so
 * other tabs restore their own originals instead of receiving that payload.
 */
function markRestoreTargetOriginal(
    actions: SelectionUpdateAction[],
    enabled: boolean,
): SelectionUpdateAction[] {
    if (!enabled) {
        return actions;
    }
    for (const action of actions) {
        if (RESTORE_TARGET_ORIGINAL[action.type]) {
            (action.payload as { restoreTargetOriginal?: boolean }).restoreTargetOriginal = true;
        }
    }
    return actions;
}

// Tab-aware select helpers — encapsulate the "if tab select ForTab else select" pattern.
// Named after the base selector they wrap.
//
// The attribute filter helpers see readable filters only. A restricted filter keeps its stored selection,
// so matching passes it over to a readable filter with the same label and resetOthers leaves it alone;
// an entry that addresses it exactly is dropped before matching.
function* selectRestrictedDashboardFilterLocalIdentifiersTabAware(
    tabLocalIdentifier?: string,
): SagaIterator<ReturnType<typeof selectRestrictedDashboardFilterLocalIdentifiers>> {
    return tabLocalIdentifier
        ? yield select(selectRestrictedDashboardFilterLocalIdentifiersForTab(tabLocalIdentifier))
        : yield select(selectRestrictedDashboardFilterLocalIdentifiers);
}

function* selectFilterContextAttributeFilterItemsTabAware(
    tabLocalIdentifier?: string,
): SagaIterator<ReturnType<typeof selectFilterContextAttributeFilterItems>> {
    const items: ReturnType<typeof selectFilterContextAttributeFilterItems> = tabLocalIdentifier
        ? yield select(selectFilterContextAttributeFilterItemsForTab(tabLocalIdentifier))
        : yield select(selectFilterContextAttributeFilterItems);
    const restrictedLocalIdentifiers: SagaReturnType<
        typeof selectRestrictedDashboardFilterLocalIdentifiersTabAware
    > = yield call(selectRestrictedDashboardFilterLocalIdentifiersTabAware, tabLocalIdentifier);
    return items.filter(
        (item) => !restrictedLocalIdentifiers.has(dashboardAttributeFilterItemLocalIdentifier(item) ?? ""),
    );
}

function* selectFilterContextAttributeFiltersTabAware(
    tabLocalIdentifier?: string,
): SagaIterator<ReturnType<typeof selectFilterContextAttributeFilters>> {
    const items: SagaReturnType<typeof selectFilterContextAttributeFilterItemsTabAware> = yield call(
        selectFilterContextAttributeFilterItemsTabAware,
        tabLocalIdentifier,
    );
    return items.filter(isDashboardAttributeFilter);
}

function* selectFilterContextAttributeFilterItemByLocalIdTabAware(
    localId: string,
    tabLocalIdentifier?: string,
): SagaIterator<ReturnType<ReturnType<typeof selectFilterContextAttributeFilterItemByLocalId>>> {
    const items: SagaReturnType<typeof selectFilterContextAttributeFilterItemsTabAware> = yield call(
        selectFilterContextAttributeFilterItemsTabAware,
        tabLocalIdentifier,
    );
    return items.find((item) => dashboardAttributeFilterItemLocalIdentifier(item) === localId);
}

function* selectFilterContextAttributeFilterByLocalIdTabAware(
    localId: string,
    tabLocalIdentifier?: string,
): SagaIterator<ReturnType<ReturnType<typeof selectFilterContextAttributeFilterByLocalId>>> {
    const filters: SagaReturnType<typeof selectFilterContextAttributeFiltersTabAware> = yield call(
        selectFilterContextAttributeFiltersTabAware,
        tabLocalIdentifier,
    );
    return filters.find((filter) => filter.attributeFilter.localIdentifier === localId);
}

function* selectFilterContextAttributeFilterItemByDisplayFormTabAware(
    displayForm: ObjRef,
    tabLocalIdentifier?: string,
): SagaIterator<ReturnType<ReturnType<typeof selectFilterContextAttributeFilterItemByDisplayForm>>> {
    const items: SagaReturnType<typeof selectFilterContextAttributeFilterItemsTabAware> = yield call(
        selectFilterContextAttributeFilterItemsTabAware,
        tabLocalIdentifier,
    );
    const displayFormsMap: ReturnType<typeof selectAttributeFilterDisplayFormsMap> = yield select(
        selectAttributeFilterDisplayFormsMap,
    );
    const df = displayFormsMap.get(displayForm);
    return df
        ? items.find((item) => isDisplayFormRefOf(dashboardAttributeFilterItemDisplayForm(item), df))
        : undefined;
}

function* selectFilterContextAttributeFilterByDisplayFormTabAware(
    displayForm: ObjRef,
    tabLocalIdentifier?: string,
): SagaIterator<ReturnType<ReturnType<typeof selectFilterContextAttributeFilterByDisplayForm>>> {
    const filters: SagaReturnType<typeof selectFilterContextAttributeFiltersTabAware> = yield call(
        selectFilterContextAttributeFiltersTabAware,
        tabLocalIdentifier,
    );
    const displayFormsMap: ReturnType<typeof selectAttributeFilterDisplayFormsMap> = yield select(
        selectAttributeFilterDisplayFormsMap,
    );
    const df = displayFormsMap.get(displayForm);
    return df
        ? filters.find((filter) => isDisplayFormRefOf(filter.attributeFilter.displayForm, df))
        : undefined;
}

function* selectFilterContextDateFilterByDataSetTabAware(
    dataSet: ObjRef,
    tabLocalIdentifier?: string,
): SagaIterator<DashboardDateFilterOfAnyType | undefined> {
    return tabLocalIdentifier
        ? yield select(selectFilterContextDateFilterByDataSetForTab(dataSet, tabLocalIdentifier))
        : yield select(selectFilterContextDateFilterOfAnyTypeByDataSet(dataSet));
}

// The saved local identifier of the common date filter, or the applied one on a dashboard saved
// with all time. A drill can ignore the filter by it.
function* selectCommonDateFilterLocalIdentifierTabAware(
    tabLocalIdentifier?: string,
): SagaIterator<string | undefined> {
    let originalFilters: FilterContextItem[];
    let filters: FilterContextItem[];
    if (tabLocalIdentifier) {
        const originalFiltersByTab: ReturnType<typeof selectOriginalFilterContextFiltersByTab> = yield select(
            selectOriginalFilterContextFiltersByTab,
        );
        const filtersByTab: ReturnType<typeof selectFiltersByTab> = yield select(selectFiltersByTab);
        originalFilters = originalFiltersByTab[tabLocalIdentifier] ?? [];
        filters = filtersByTab[tabLocalIdentifier] ?? [];
    } else {
        originalFilters = yield select(selectOriginalFilterContextFilters);
        filters = yield select(selectFilterContextFilters);
    }
    const localIdentifierOf = (items: FilterContextItem[]) => {
        const commonDateFilter = items.find(isDashboardCommonDateFilterOfAnyType);
        return commonDateFilter ? dashboardFilterLocalIdentifier(commonDateFilter) : undefined;
    };
    return localIdentifierOf(originalFilters) ?? localIdentifierOf(filters);
}

function* selectFilterContextDateFiltersWithDimensionTabAware(
    tabLocalIdentifier?: string,
): SagaIterator<DashboardDateFilterOfAnyType[]> {
    return tabLocalIdentifier
        ? yield select(selectFilterContextDateFiltersWithDimensionForTab(tabLocalIdentifier))
        : yield select(selectFilterContextDateFiltersWithDimensionOfAnyType);
}

/**
 * Period entries of the command that must not be applied: their parameter is neither one of the loaded
 * periods nor held by a filter of the dashboard, stored or applied, on any tab.
 *
 * @remarks
 * This keeps a caller from setting a period that does not exist, e.g. a deleted one. Without loaded periods
 * (their setting is off, or the load failed) every period applies, as it does when the dashboard loads.
 */
function* selectUnavailablePeriodFilters(
    filters: readonly FilterContextItem[],
): SagaIterator<ReadonlySet<FilterContextItem>> {
    const periodFilters = filters.filter(isDashboardParameterizedDateFilter);
    const status: ReturnType<typeof selectCatalogDateRangeParametersStatus> = yield select(
        selectCatalogDateRangeParametersStatus,
    );
    if (periodFilters.length === 0 || status !== "loaded") {
        return new Set();
    }

    const loadedPeriods: ReturnType<typeof selectCatalogDateRangeParameters> = yield select(
        selectCatalogDateRangeParameters,
    );
    const filtersByTab: ReturnType<typeof selectFiltersByTab> = yield select(selectFiltersByTab);
    const originalFiltersByTab: ReturnType<typeof selectOriginalFilterContextFiltersByTab> = yield select(
        selectOriginalFilterContextFiltersByTab,
    );
    const availableParameters = [
        ...loadedPeriods.map((parameter) => parameter.ref),
        ...[...Object.values(filtersByTab), ...Object.values(originalFiltersByTab)]
            .flat()
            .filter(isDashboardParameterizedDateFilter)
            .map((filter) => filter.dashboardParameterizedDateFilter.parameter),
    ];

    return new Set(
        periodFilters.filter(
            ({ dashboardParameterizedDateFilter: { parameter } }) =>
                !availableParameters.some((available) => areObjRefsEqual(available, parameter)),
        ),
    );
}

function* selectFilterContextMeasureValueFiltersTabAware(
    tabLocalIdentifier?: string,
): SagaIterator<ReturnType<typeof selectFilterContextMeasureValueFilters>> {
    if (tabLocalIdentifier) {
        const filters: ReturnType<ReturnType<typeof selectFiltersForTab>> = yield select(
            selectFiltersForTab(tabLocalIdentifier),
        );
        return filters.filter(isDashboardMeasureValueFilter);
    }
    return yield select(selectFilterContextMeasureValueFilters);
}

function* selectAttributeFilterConfigsSelectionTypeMapTabAware(
    tabLocalIdentifier?: string,
): SagaIterator<ReturnType<typeof selectAttributeFilterConfigsSelectionTypeMap>> {
    if (tabLocalIdentifier) {
        const byTab: ReturnType<typeof selectAttributeFilterConfigsSelectionTypeMapByTab> = yield select(
            selectAttributeFilterConfigsSelectionTypeMapByTab,
        );
        return byTab[tabLocalIdentifier] ?? new Map();
    }
    return yield select(selectAttributeFilterConfigsSelectionTypeMap);
}

export function* changeFilterContextSelectionHandler(
    ctx: DashboardContext,
    cmd: ChangeFilterContextSelection,
): SagaIterator<void> {
    const {
        filters,
        resetOthers,
        attributeFilterConfigs = [],
        tabLocalIdentifier,
        matchByLocalIdentifier = false,
        restorePerTabOriginals = false,
        setAsOriginalToo = false,
        skipSync = false,
        applyUnavailablePeriods = false,
    } = cmd.payload;

    // Validate that the target tab exists if tabLocalIdentifier is provided
    if (tabLocalIdentifier) {
        const tabs: ReturnType<typeof selectTabs> = yield select(selectTabs);
        const tabExists = tabs?.some((tab) => tab.localIdentifier === tabLocalIdentifier);
        if (!tabExists) {
            yield dispatchDashboardEvent(
                invalidArgumentsProvided(
                    ctx,
                    cmd,
                    `Tab with local identifier "${tabLocalIdentifier}" does not exist.`,
                ),
            );
            return;
        }
    }

    // Cross-filtering is always compatible with dashboard tabs now
    // (removed the check that prevented cross-filtering without tabs)

    const unavailableObjects: ReturnType<typeof selectUnavailableObjects> =
        yield select(selectUnavailableObjects);

    // A restricted filter keeps its stored selection. An entry that uses a restricted object is dropped:
    // a restricted label is never resolved, and a restricted "For attribute" would restrict the measure
    // value filter it is applied to. With matchByLocalIdentifier, an entry that addresses a restricted
    // filter exactly is dropped too; a list entry addresses a filter exactly only with an equivalent
    // display form, as its element values are valid for one display form only.
    const restrictedLocalIdentifiers: SagaReturnType<
        typeof selectRestrictedDashboardFilterLocalIdentifiersTabAware
    > = yield call(selectRestrictedDashboardFilterLocalIdentifiersTabAware, tabLocalIdentifier);
    const tabFilters: ReturnType<typeof selectFilterContextFilters> = tabLocalIdentifier
        ? yield select(selectFiltersForTab(tabLocalIdentifier))
        : yield select(selectFilterContextFilters);
    const displayFormsMap: ReturnType<typeof selectAttributeFilterDisplayFormsMap> = yield select(
        selectAttributeFilterDisplayFormsMap,
    );
    const addressesRestrictedFilter = (entry: FilterContextItem): boolean => {
        const localIdentifier = dashboardFilterLocalIdentifier(entry);
        const target =
            localIdentifier && restrictedLocalIdentifiers.has(localIdentifier)
                ? tabFilters.find((filter) => dashboardFilterLocalIdentifier(filter) === localIdentifier)
                : undefined;
        if (isDashboardAttributeFilter(entry)) {
            const df = displayFormsMap.get(entry.attributeFilter.displayForm);
            return (
                !!df &&
                isDashboardAttributeFilter(target) &&
                isDisplayFormRefOf(target.attributeFilter.displayForm, df)
            );
        }
        if (isDashboardAttributeFilterItem(entry)) {
            return isDashboardAttributeFilterItem(target);
        }
        return isDashboardMeasureValueFilter(entry) && isDashboardMeasureValueFilter(target);
    };
    const convertedFilters: FilterContextItem[] = _compact(
        filters.map((filter): FilterContextItem | undefined => {
            if (
                isDashboardAttributeFilterItem(filter) ||
                isDashboardDateFilterOfAnyType(filter) ||
                isDashboardMeasureValueFilter(filter)
            ) {
                return filter;
            }
            return dashboardFilterToFilterContextItem(
                filter,
                !!ctx.backend.capabilities.supportsMultipleDateFilters,
            );
        }),
    ).filter(
        (filter) =>
            !(
                (isDashboardAttributeFilterItem(filter) || isDashboardMeasureValueFilter(filter)) &&
                isDashboardFilterUsingRestrictedObject(filter, unavailableObjects)
            ) && !(matchByLocalIdentifier && addressesRestrictedFilter(filter)),
    );

    const unavailablePeriodFilters: SagaReturnType<typeof selectUnavailablePeriodFilters> =
        applyUnavailablePeriods ? new Set() : yield call(selectUnavailablePeriodFilters, convertedFilters);
    unavailablePeriodFilters.forEach((filter) => {
        console.warn(
            "changeFilterContextSelection: ignoring a date filter set to a period that is not available.",
            filter,
        );
    });
    const normalizedFilters = convertedFilters.filter((filter) => !unavailablePeriodFilters.has(filter));
    // a date filter whose period was dropped keeps its value, also when the command resets the others
    const droppedPeriods = [...unavailablePeriodFilters].filter(isDashboardParameterizedDateFilter);
    const keepsCommonDateFilter = droppedPeriods.some(isDashboardCommonDateFilterOfAnyType);
    const keptDataSets = droppedPeriods.map(dashboardFilterObjRef).filter(isObjRef);

    const disabledComputedAttributeRef: SagaReturnType<typeof findDisabledComputedAttributeRef> = yield call(
        findDisabledComputedAttributeRef,
        [
            ...normalizedFilters
                .filter(isDashboardAttributeFilterItem)
                .map((filter) => dashboardAttributeFilterItemDisplayForm(filter)),
            ...attributeFilterConfigs.map((config) => config.displayAsLabel),
        ],
    );
    if (disabledComputedAttributeRef) {
        yield dispatchDashboardEvent(
            invalidArgumentsProvided(
                ctx,
                cmd,
                computedAttributesDisabledMessage(disabledComputedAttributeRef),
            ),
        );
        return;
    }

    // Separate text filter types (arbitrary, match) — they use whole-filter replacement
    const textAttributeFiltersRaw = normalizedFilters.filter(
        (filter): filter is DashboardAttributeFilterItem =>
            isDashboardAttributeFilterItem(filter) && !isDashboardAttributeFilter(filter),
    );

    // Deduplicate text filters by localIdentifier (last occurrence wins, matching batch behavior)
    const textAttributeFilters = _uniqBy(
        textAttributeFiltersRaw
            .filter((f) => dashboardAttributeFilterItemLocalIdentifier(f))
            .slice()
            .reverse(),
        (f) => dashboardAttributeFilterItemLocalIdentifier(f)!,
    ).reverse();

    const supportedFilters = normalizedFilters.filter(
        (filter): filter is IDashboardAttributeFilter | DashboardDateFilterOfAnyType =>
            isDashboardAttributeFilter(filter) || isDashboardDateFilterOfAnyType(filter),
    );

    // Measure value filters use whole-condition replacement keyed by localIdentifier; deduplicate
    // by localIdentifier (last occurrence wins, mirroring text attribute filter handling).
    const measureValueFilters = _uniqBy(
        normalizedFilters.filter(isDashboardMeasureValueFilter).slice().reverse(),
        (f) => dashboardMeasureValueFilterLocalIdentifier(f),
    ).reverse();

    const uniqueFilters = _uniqBy(supportedFilters, (filter) => {
        if (matchByLocalIdentifier && isDashboardAttributeFilter(filter)) {
            const localIdentifier = dashboardAttributeFilterItemLocalIdentifier(filter);
            if (localIdentifier) {
                // The prefix keeps localIdentifier keys different from display form keys that have
                // the same string value.
                return `localId:${localIdentifier}`;
            }
        }
        const identification = isDashboardAttributeFilter(filter)
            ? dashboardAttributeFilterItemDisplayForm(filter)
            : dashboardFilterObjRef(filter);
        let config;
        if (isDashboardAttributeFilter(filter)) {
            config = attributeFilterConfigs.find(
                (config) => config.localIdentifier === dashboardAttributeFilterItemLocalIdentifier(filter),
            );
        }
        // do not remove duplicates using same primary label, but different display as label
        const secondaryIdentification = config?.displayAsLabel ? objRefToString(config.displayAsLabel) : "";
        return identification
            ? objRefToString(identification) + secondaryIdentification
            : identification + secondaryIdentification;
    });

    const [dateFilters, attributeFilters] = _partition(uniqueFilters, isDashboardDateFilterOfAnyType);

    const [[commonDateFilter], dateFiltersWithDimension] = _partition(
        dateFilters,
        isDashboardCommonDateFilterOfAnyType,
    );

    const selectionTypeMap: ReturnType<typeof selectAttributeFilterConfigsSelectionTypeMap> = yield call(
        selectAttributeFilterConfigsSelectionTypeMapTabAware,
        tabLocalIdentifier,
    );

    const [
        attributeFilterResult,
        commonDateFilterUpdateActions,
        dateFiltersUpdateActions,
        measureValueFilterUpdateActions,
    ]: [
        AttributeFilterUpdateResult,
        SelectionUpdateAction[],
        SelectionUpdateAction[],
        SelectionUpdateAction[],
    ] = yield all([
        call(
            getAttributeFiltersUpdateActions,
            [...attributeFilters].reverse(),
            textAttributeFilters,
            attributeFilterConfigs,
            resetOthers,
            ctx,
            tabLocalIdentifier,
            selectionTypeMap,
            matchByLocalIdentifier,
        ),
        call(
            getDateFilterUpdateActions,
            commonDateFilter,
            resetOthers && !keepsCommonDateFilter,
            restorePerTabOriginals,
            tabLocalIdentifier,
        ),
        call(
            getDateFiltersUpdateActions,
            dateFiltersWithDimension,
            resetOthers,
            restorePerTabOriginals,
            keptDataSets,
            tabLocalIdentifier,
        ),
        call(getMeasureValueFiltersUpdateActions, measureValueFilters, resetOthers, tabLocalIdentifier),
    ]);

    const session: ITabSyncSession = yield call(beginTabSync, { tabLocalIdentifier, enabled: !skipSync });

    // Ensure display form metadata is loaded for filters that will actually be applied.
    // This handles the case where a default saved view changed filter types (e.g., list→text)
    // and then local storage restores original types whose display forms weren't loaded during init.
    if (attributeFilterResult.displayFormsToResolve.length > 0) {
        const displayFormsMap: ReturnType<typeof selectAttributeFilterDisplayFormsMap> = yield select(
            selectAttributeFilterDisplayFormsMap,
        );
        for (const displayForm of attributeFilterResult.displayFormsToResolve) {
            if (!displayFormsMap.get(displayForm)) {
                yield call(resolveAndRegisterDisplayFormMetadata, displayForm);
            }
        }
    }

    const dispatchedActions: SagaReturnType<typeof putTabSynced> = yield call(
        putTabSynced,
        session,
        markRestoreTargetOriginal(
            [
                ...attributeFilterResult.actions,
                ...commonDateFilterUpdateActions,
                ...dateFiltersUpdateActions,
                ...measureValueFilterUpdateActions,
            ],
            restorePerTabOriginals,
        ),
    );

    yield call(endTabSync, ctx, cmd, session, tabLocalIdentifier);

    // A default filter view initializes the shared state. The values it wrote are that initial state,
    // on this tab and on every tab they were synced to, so a reset restores them.
    if (setAsOriginalToo) {
        yield put(tabsActions.adoptAppliedFiltersAsOriginal(writtenFiltersOf(dispatchedActions)));
    }
}

function* getDashboardFilterByAttributeMatching(
    filterRef: ObjRef,
    resolvedDisplayForms: DisplayFormResolutionResult,
    ctx: DashboardContext,
    tabLocalIdentifier?: string,
    isFilterExcluded?: (filter: IDashboardAttributeFilter) => boolean,
    areDisplayFormsEquivalent: (a: ObjRef, b: ObjRef) => boolean = areObjRefsEqual,
) {
    if (isUriRef(filterRef) && !ctx.backend.capabilities.supportsObjectUris) {
        throw new NotSupported("Unsupported filter ObjRef! Please provide IdentifierRef instead of UriRef.");
    }

    const filterDF = resolvedDisplayForms.resolved.get(filterRef);
    const resolvedAttribute: SagaReturnType<typeof resolveAttributeMetadata> = yield call(
        resolveAttributeMetadata,
        ctx,
        _compact([filterDF?.attribute]),
    );
    const attribute = filterDF?.attribute && resolvedAttribute.resolved.get(filterDF?.attribute);

    for (const displayForm of attribute?.displayForms ?? []) {
        const dashboardFilter: ReturnType<
            ReturnType<typeof selectFilterContextAttributeFilterByDisplayForm>
        > = yield call(
            selectFilterContextAttributeFilterByDisplayFormTabAware,
            displayForm.ref,
            tabLocalIdentifier,
        );
        if (dashboardFilter && !isFilterExcluded?.(dashboardFilter)) {
            return dashboardFilter;
        }
        if (dashboardFilter && isFilterExcluded) {
            // The first match with this display form is excluded. Continue with a free filter.
            const contextFilters: SagaReturnType<typeof selectFilterContextAttributeFiltersTabAware> =
                yield call(selectFilterContextAttributeFiltersTabAware, tabLocalIdentifier);
            const freeFilter = contextFilters.find(
                (candidate) =>
                    areDisplayFormsEquivalent(
                        dashboardAttributeFilterItemDisplayForm(candidate),
                        dashboardAttributeFilterItemDisplayForm(dashboardFilter),
                    ) && !isFilterExcluded(candidate),
            );
            if (freeFilter) {
                return freeFilter;
            }
        }
    }
    return undefined;
}

function* getDashboardFilterByDisplayAsLabelMatching(
    attributeFilter: IDashboardAttributeFilter,
    attributeFilterConfigs: IDashboardAttributeFilterConfig[],
    tabLocalIdentifier?: string,
) {
    let foundByDisplayAsLabel = false;
    let foundByDashboardFilterDisplayAsLabel = false;
    let dashboardFilter: IDashboardAttributeFilter | undefined = undefined;

    const filterRef = dashboardAttributeFilterItemDisplayForm(attributeFilter);

    const filterConfig = attributeFilterConfigs.find(
        (config) => config.localIdentifier === dashboardAttributeFilterItemLocalIdentifier(attributeFilter),
    );
    if (filterConfig?.displayAsLabel) {
        dashboardFilter = yield call(
            selectFilterContextAttributeFilterByDisplayFormTabAware,
            filterConfig.displayAsLabel,
            tabLocalIdentifier,
        );
        foundByDisplayAsLabel = !!dashboardFilter;
    }
    if (!foundByDisplayAsLabel) {
        const dashboardFiltersConfigsForActiveTab: SagaReturnType<
            typeof selectAttributeFilterConfigsOverrides
        > = yield select(selectAttributeFilterConfigsOverrides);

        const dashboardFiltersConfigsByTab: SagaReturnType<
            typeof selectAttributeFilterConfigsOverridesByTab
        > = yield select(selectAttributeFilterConfigsOverridesByTab);
        const dashboardFiltersConfigs = tabLocalIdentifier
            ? dashboardFiltersConfigsByTab[tabLocalIdentifier]
            : dashboardFiltersConfigsForActiveTab;
        // the config of a restricted filter may come first, its filter is not found
        const matchingDashboardFilterConfigs = dashboardFiltersConfigs.filter((config) =>
            areObjRefsEqual(config.displayAsLabel, filterRef),
        );
        for (const config of matchingDashboardFilterConfigs) {
            dashboardFilter = yield call(
                selectFilterContextAttributeFilterByLocalIdTabAware,
                config.localIdentifier,
                tabLocalIdentifier,
            );
            if (dashboardFilter) {
                break;
            }
        }
        foundByDashboardFilterDisplayAsLabel = !!dashboardFilter;
    }
    return { foundByDisplayAsLabel, foundByDashboardFilterDisplayAsLabel, dashboardFilter };
}

/**
 * Finds a matching filter item on the target dashboard for a text filter using displayForm-based matching.
 * Tries:
 * 1. Direct displayForm match (works for text→text and text→list by primary displayForm)
 * 2. DisplayAsLabel match (text filter's displayForm matches a list filter's displayAsLabel in config)
 */
function* findTargetFilterItemByDisplayForm(
    displayFormRef: ObjRef,
    tabLocalIdentifier?: string,
): SagaIterator<DashboardAttributeFilterItem | undefined> {
    // Direct displayForm match — covers text→text and text→list (by primary displayForm)
    const directMatch: ReturnType<ReturnType<typeof selectFilterContextAttributeFilterItemByDisplayForm>> =
        yield call(
            selectFilterContextAttributeFilterItemByDisplayFormTabAware,
            displayFormRef,
            tabLocalIdentifier,
        );
    if (directMatch) {
        return directMatch;
    }

    // DisplayAsLabel match — text filter's displayForm may match a list filter's displayAsLabel
    const dashboardFiltersConfigsForActiveTab: SagaReturnType<typeof selectAttributeFilterConfigsOverrides> =
        yield select(selectAttributeFilterConfigsOverrides);
    const dashboardFiltersConfigsByTab: SagaReturnType<typeof selectAttributeFilterConfigsOverridesByTab> =
        yield select(selectAttributeFilterConfigsOverridesByTab);
    const dashboardFiltersConfigs = tabLocalIdentifier
        ? dashboardFiltersConfigsByTab[tabLocalIdentifier]
        : dashboardFiltersConfigsForActiveTab;

    // the config of a restricted filter may come first, its filter is not found
    const matchingConfigs =
        dashboardFiltersConfigs?.filter((config) => areObjRefsEqual(config.displayAsLabel, displayFormRef)) ??
        [];
    for (const config of matchingConfigs) {
        const target: SagaReturnType<typeof selectFilterContextAttributeFilterItemByLocalIdTabAware> =
            yield call(
                selectFilterContextAttributeFilterItemByLocalIdTabAware,
                config.localIdentifier,
                tabLocalIdentifier,
            );
        if (target) {
            return target;
        }
    }

    return undefined;
}

function* getAttributeFiltersUpdateActions(
    attributeFilters: IDashboardAttributeFilter[],
    textAttributeFilters: DashboardAttributeFilterItem[],
    attributeFilterConfigs: IDashboardAttributeFilterConfig[],
    resetOthers: boolean,
    ctx: DashboardContext,
    tabLocalIdentifier?: string,
    selectionTypeMap?: Map<string, DashboardAttributeFilterSelectionType | undefined>,
    matchByLocalIdentifier?: boolean,
): SagaIterator<AttributeFilterUpdateResult> {
    const updateActions: SelectionUpdateAction[] = [];
    const displayFormsToResolve: ObjRef[] = [];
    const handledLocalIds = new Set<string>();
    const resolvedDisplayForms: SagaReturnType<typeof resolveDisplayFormMetadata> = yield call(
        resolveDisplayFormMetadata,
        ctx,
        attributeFilters.map((af) => dashboardAttributeFilterItemDisplayForm(af)),
    );

    // A payload can give a display form as a URI ref, and the dashboard can store it as an
    // identifier ref. The two refs are equal when they point to the same display form metadata.
    const displayFormsMap: SagaReturnType<typeof selectAttributeFilterDisplayFormsMap> = yield select(
        selectAttributeFilterDisplayFormsMap,
    );
    const areSameDisplayForms = (a: ObjRef, b: ObjRef): boolean => {
        if (areObjRefsEqual(a, b)) {
            return true;
        }
        const metadataA = displayFormsMap.get(a);
        const metadataB = displayFormsMap.get(b);
        return !!metadataA && !!metadataB && metadataA.id === metadataB.id;
    };

    // The selection type config decides which filter kinds a candidate accepts.
    const selectionTypeOf = (
        candidate: DashboardAttributeFilterItem,
    ): DashboardAttributeFilterSelectionType | undefined => {
        const candidateLocalId = dashboardAttributeFilterItemLocalIdentifier(candidate);
        return candidateLocalId ? selectionTypeMap?.get(candidateLocalId) : undefined;
    };

    // Exact localIdentifier matches claim their targets before the loops start. A payload entry
    // without an exact match can then not take a claimed filter through its display form fallback.
    // An element filter's exact match is valid only when the display forms agree, because element
    // values are valid only for one display form. When the display forms do not agree, the entry
    // goes through the display form matching below. A text filter entry replaces the full filter,
    // so its exact match is valid on the localIdentifier alone.
    const claimedByLocalIdentifier = new Set<string>();
    if (matchByLocalIdentifier) {
        const claimEntries = [
            ...attributeFilters.map((entry) => ({ entry, isElementEntry: true })),
            ...textAttributeFilters.map((entry) => ({ entry, isElementEntry: false })),
        ];
        for (const { entry, isElementEntry } of claimEntries) {
            const localId = dashboardAttributeFilterItemLocalIdentifier(entry);
            if (!localId) {
                continue;
            }
            const match: SagaReturnType<typeof selectFilterContextAttributeFilterItemByLocalIdTabAware> =
                yield call(
                    selectFilterContextAttributeFilterItemByLocalIdTabAware,
                    localId,
                    tabLocalIdentifier,
                );
            if (!match) {
                continue;
            }
            if (
                isElementEntry &&
                !(
                    isDashboardAttributeFilter(match) &&
                    areSameDisplayForms(
                        dashboardAttributeFilterItemDisplayForm(match),
                        dashboardAttributeFilterItemDisplayForm(entry),
                    )
                )
            ) {
                continue;
            }
            claimedByLocalIdentifier.add(localId);
        }
    }

    // A fallback target is taken in two conditions: a different payload entry claims it exactly,
    // or an earlier payload entry has updated it. An entry can always use its own localIdentifier.
    // Thus an exact match is never blocked.
    const isTakenTarget = (candidateLocalId: string | undefined, ownLocalId: string | undefined): boolean =>
        !!candidateLocalId &&
        candidateLocalId !== ownLocalId &&
        (claimedByLocalIdentifier.has(candidateLocalId) || handledLocalIds.has(candidateLocalId));

    // This function keeps fallback matching one-to-one. It returns a free match unchanged. It
    // replaces a taken match with the next free accepted filter that has the same display form.
    // It returns nothing when no free filter exists. A taken target is never used, and it does
    // not stop the search.
    function* substituteTakenTarget<TItem extends DashboardAttributeFilterItem>(
        matched: TItem,
        ownLocalId: string | undefined,
        acceptsCandidate: (candidate: DashboardAttributeFilterItem) => candidate is TItem,
    ): SagaIterator<TItem | undefined> {
        if (!isTakenTarget(dashboardAttributeFilterItemLocalIdentifier(matched), ownLocalId)) {
            return matched;
        }
        const matchedDisplayForm = dashboardAttributeFilterItemDisplayForm(matched);
        const contextItems: SagaReturnType<typeof selectFilterContextAttributeFilterItemsTabAware> =
            yield call(selectFilterContextAttributeFilterItemsTabAware, tabLocalIdentifier);
        return contextItems.find(
            (candidate): candidate is TItem =>
                acceptsCandidate(candidate) &&
                areSameDisplayForms(dashboardAttributeFilterItemDisplayForm(candidate), matchedDisplayForm) &&
                !isTakenTarget(dashboardAttributeFilterItemLocalIdentifier(candidate), ownLocalId),
        );
    }

    for (const attributeFilter of attributeFilters) {
        const filterRef = dashboardAttributeFilterItemDisplayForm(attributeFilter);
        let dashboardFilter: ReturnType<ReturnType<typeof selectFilterContextAttributeFilterByDisplayForm>> =
            undefined;

        // When the option is set, the localIdentifier match must come first. Display form matching
        // cannot tell apart two filters that use the same display form. The display form check
        // occurs here again. Thus the exact match is correct on its own, and it does not depend on
        // how the claimed set was built.
        const incomingLocalId = dashboardAttributeFilterItemLocalIdentifier(attributeFilter);
        if (matchByLocalIdentifier && incomingLocalId) {
            const exactMatch: SagaReturnType<typeof selectFilterContextAttributeFilterByLocalIdTabAware> =
                yield call(
                    selectFilterContextAttributeFilterByLocalIdTabAware,
                    incomingLocalId,
                    tabLocalIdentifier,
                );
            if (
                exactMatch &&
                areSameDisplayForms(dashboardAttributeFilterItemDisplayForm(exactMatch), filterRef)
            ) {
                dashboardFilter = exactMatch;
            }
        }

        if (!dashboardFilter) {
            // only attribute filters with elements are relevant
            dashboardFilter = yield call(
                selectFilterContextAttributeFilterByDisplayFormTabAware,
                filterRef,
                tabLocalIdentifier,
            );
        }

        if (!dashboardFilter && canMapDashboardFilterFromAnotherDisplayForm(ctx)) {
            dashboardFilter = yield call(
                getDashboardFilterByAttributeMatching,
                filterRef,
                resolvedDisplayForms,
                ctx,
                tabLocalIdentifier,
            );
        }

        let foundByDisplayAsLabel = false;
        let foundByDashboardFilterDisplayAsLabel = false;

        if (!dashboardFilter) {
            const result = yield call(
                getDashboardFilterByDisplayAsLabelMatching,
                attributeFilter,
                attributeFilterConfigs,
                tabLocalIdentifier,
            );
            foundByDisplayAsLabel = result.foundByDisplayAsLabel;
            foundByDashboardFilterDisplayAsLabel = result.foundByDashboardFilterDisplayAsLabel;
            dashboardFilter = result.dashboardFilter;
        }

        // No fallback result may use a taken target. This applies to the direct display form
        // match, the attribute matching, and the display-as-label matching. A rejected match is
        // replaced with the next free filter that has the same display form. On backends that can
        // match across the display forms of one attribute, a free filter with a different display
        // form of that attribute is also accepted.
        if (
            matchByLocalIdentifier &&
            dashboardFilter &&
            isTakenTarget(dashboardAttributeFilterItemLocalIdentifier(dashboardFilter), incomingLocalId)
        ) {
            dashboardFilter = yield call(
                substituteTakenTarget,
                dashboardFilter,
                incomingLocalId,
                isDashboardAttributeFilter,
            );
            if (!dashboardFilter && canMapDashboardFilterFromAnotherDisplayForm(ctx)) {
                dashboardFilter = yield call(
                    getDashboardFilterByAttributeMatching,
                    filterRef,
                    resolvedDisplayForms,
                    ctx,
                    tabLocalIdentifier,
                    (candidate) =>
                        isTakenTarget(
                            dashboardAttributeFilterItemLocalIdentifier(candidate),
                            incomingLocalId,
                        ),
                    areSameDisplayForms,
                );
            }
            if (!dashboardFilter) {
                foundByDisplayAsLabel = false;
                foundByDashboardFilterDisplayAsLabel = false;
            }
        }

        const displayFormData = resolvedDisplayForms.resolved.get(filterRef);

        if (dashboardFilter) {
            const dashboardFilterLocalId = dashboardAttributeFilterItemLocalIdentifier(dashboardFilter)!;
            const dashboardFilterDisplayForm = dashboardAttributeFilterItemDisplayForm(dashboardFilter);

            if (foundByDisplayAsLabel && displayFormData) {
                updateActions.push(
                    // keep the attribute display form field up to date
                    tabsActions.addAttributeFilterDisplayForm(
                        tabLocalIdentifier
                            ? { displayForm: displayFormData, tabLocalIdentifier }
                            : displayFormData,
                    ),
                    tabsActions.changeAttributeDisplayForm({
                        filterLocalId: dashboardFilterLocalId,
                        displayForm: filterRef,
                        tabLocalIdentifier,
                    }),
                    // backup current displayForm to the displayAsLabel
                    tabsActions.changeDisplayAsLabel({
                        localIdentifier: dashboardFilterLocalId,
                        displayAsLabel: dashboardFilterDisplayForm,
                        tabLocalIdentifier,
                    }),
                );
            }
            if (foundByDashboardFilterDisplayAsLabel && displayFormData) {
                updateActions.push(
                    // keep the attribute display form field up to date
                    tabsActions.addAttributeFilterDisplayForm(
                        tabLocalIdentifier
                            ? { displayForm: displayFormData, tabLocalIdentifier }
                            : displayFormData,
                    ),
                    tabsActions.changeAttributeDisplayForm({
                        filterLocalId: dashboardFilterLocalId,
                        displayForm: filterRef,
                        tabLocalIdentifier,
                    }),
                    // clear displayAsLabel
                    tabsActions.changeDisplayAsLabel({
                        localIdentifier: dashboardFilterLocalId,
                        displayAsLabel: undefined,
                        tabLocalIdentifier,
                    }),
                );
            }
            displayFormsToResolve.push(filterRef);
            updateActions.push(
                tabsActions.updateAttributeFilterSelection({
                    ...getAttributeFilterSelectionPayload(attributeFilter, dashboardFilter),
                    tabLocalIdentifier,
                }),
            );

            handledLocalIds.add(dashboardFilterLocalId);
        } else {
            // No list filter found by displayForm — check if a text filter exists
            // that can accept the incoming list filter (list→text migration).
            // Try localId first (same-dashboard), then displayForm fallback (cross-dashboard drill).
            const sourceLocalId = dashboardAttributeFilterItemLocalIdentifier(attributeFilter);
            const sourceDisplayForm = dashboardAttributeFilterItemDisplayForm(attributeFilter);
            let targetTextFilter: DashboardAttributeFilterItem | undefined;

            if (sourceLocalId) {
                targetTextFilter = yield call(
                    selectFilterContextAttributeFilterItemByLocalIdTabAware,
                    sourceLocalId,
                    tabLocalIdentifier,
                );
            }

            // DisplayForm fallback for cross-dashboard drill where localIds differ
            if (!targetTextFilter) {
                targetTextFilter = yield call(
                    findTargetFilterItemByDisplayForm,
                    sourceDisplayForm,
                    tabLocalIdentifier,
                );
                // Also try source's displayAsLabel from incoming attributeFilterConfigs
                if (!targetTextFilter) {
                    const incomingConfig = attributeFilterConfigs.find(
                        (config) => config.localIdentifier === sourceLocalId,
                    );
                    if (incomingConfig?.displayAsLabel) {
                        targetTextFilter = yield call(
                            findTargetFilterItemByDisplayForm,
                            incomingConfig.displayAsLabel,
                            tabLocalIdentifier,
                        );
                    }
                }
            }

            // This fallback must not use a taken text target. Only a text filter that accepts a
            // list entry is a valid substitute, so the search does not stop on a filter that the
            // migration check below rejects.
            if (matchByLocalIdentifier && targetTextFilter) {
                targetTextFilter = yield call(
                    substituteTakenTarget,
                    targetTextFilter,
                    sourceLocalId,
                    (candidate: DashboardAttributeFilterItem): candidate is DashboardAttributeFilterItem =>
                        isDashboardTextAttributeFilter(candidate) &&
                        canApplyFilterTypeToTarget("list", selectionTypeOf(candidate), candidate),
                );
            }

            if (targetTextFilter && isDashboardTextAttributeFilter(targetTextFilter)) {
                const targetLocalId = dashboardAttributeFilterItemLocalIdentifier(targetTextFilter)!;
                const configSelectionType = selectionTypeMap?.get(targetLocalId);

                if (canApplyFilterTypeToTarget("list", configSelectionType, targetTextFilter)) {
                    // Text → list: set displayAsLabel to the text filter's displayForm
                    // so the list filter visually shows the same label.
                    // Strip selectionMode so the target's own config determines single/multi
                    // presentation.
                    const normalizedListFilter = fitReplacementToTarget(
                        { attributeFilter: { ...attributeFilter.attributeFilter, selectionMode: undefined } },
                        targetTextFilter,
                    );
                    updateActions.push(
                        tabsActions.replaceAttributeFilterItem({
                            filterLocalId: targetLocalId,
                            filter: normalizedListFilter,
                            tabLocalIdentifier,
                        }),
                        tabsActions.changeDisplayAsLabel({
                            localIdentifier: targetLocalId,
                            displayAsLabel: dashboardAttributeFilterItemDisplayForm(targetTextFilter),
                            tabLocalIdentifier,
                        }),
                    );
                    displayFormsToResolve.push(sourceDisplayForm);
                    handledLocalIds.add(targetLocalId);
                }
            }
        }
    }

    // Build replace actions for text filter types (arbitrary, match).
    for (const textFilter of textAttributeFilters) {
        const localId = dashboardAttributeFilterItemLocalIdentifier(textFilter);
        if (!localId) {
            continue;
        }

        // 1. Try localId match first (same-dashboard scenario)
        let existingFilter: DashboardAttributeFilterItem | undefined = yield call(
            selectFilterContextAttributeFilterItemByLocalIdTabAware,
            localId,
            tabLocalIdentifier,
        );

        // 2. DisplayForm fallback for cross-dashboard drill where localIds differ
        if (!existingFilter) {
            const textDisplayForm = dashboardAttributeFilterItemDisplayForm(textFilter);
            existingFilter = yield call(
                findTargetFilterItemByDisplayForm,
                textDisplayForm,
                tabLocalIdentifier,
            );
        }

        if (!existingFilter) {
            continue;
        }

        let targetLocalId = dashboardAttributeFilterItemLocalIdentifier(existingFilter)!;
        // The display form fallback of this entry must not use a taken target. The entry's own
        // localIdentifier identifies its exact match, and that match is always permitted. Only a
        // filter that accepts a text entry is a valid substitute, so the search does not stop on
        // a filter that the migration check below rejects.
        if (matchByLocalIdentifier) {
            existingFilter = yield call(
                substituteTakenTarget,
                existingFilter,
                localId,
                (candidate: DashboardAttributeFilterItem): candidate is DashboardAttributeFilterItem =>
                    isDashboardTextAttributeFilter(candidate) ||
                    canApplyFilterTypeToTarget("text", selectionTypeOf(candidate), candidate),
            );
            if (!existingFilter) {
                continue;
            }
            targetLocalId = dashboardAttributeFilterItemLocalIdentifier(existingFilter)!;
        }
        if (handledLocalIds.has(targetLocalId)) {
            continue;
        }

        // Check if migration is allowed based on selection type config
        const isExistingText = isDashboardTextAttributeFilter(existingFilter);
        if (!isExistingText) {
            // Text → list migration: check if target's selection type allows text
            const configSelectionType = selectionTypeMap?.get(targetLocalId);
            if (!canApplyFilterTypeToTarget("text", configSelectionType, existingFilter)) {
                continue;
            }
        }

        const normalizedTextFilter = fitReplacementToTarget(textFilter, existingFilter);
        updateActions.push(
            tabsActions.replaceAttributeFilterItem({
                filterLocalId: targetLocalId,
                filter: normalizedTextFilter,
                tabLocalIdentifier,
            }),
        );

        const textDisplayForm = dashboardAttributeFilterItemDisplayForm(textFilter);

        // List → text: update displayAsLabel to match the text filter's displayForm
        if (!isExistingText) {
            updateActions.push(
                tabsActions.changeDisplayAsLabel({
                    localIdentifier: targetLocalId,
                    displayAsLabel: textDisplayForm,
                    tabLocalIdentifier,
                }),
            );
        }

        // Ensure display-form metadata is available for both list → text
        // and text → text replacement.
        displayFormsToResolve.push(textDisplayForm);

        handledLocalIds.add(targetLocalId);
    }

    if (resetOthers) {
        const currentAttributeFilters: ReturnType<typeof selectFilterContextAttributeFilters> = yield call(
            selectFilterContextAttributeFiltersTabAware,
            tabLocalIdentifier,
        );

        // for element-based filters that have not been handled, create clear selection actions
        const unhandledFilters = currentAttributeFilters.filter(
            (filter) => !handledLocalIds.has(dashboardAttributeFilterItemLocalIdentifier(filter)!),
        );
        if (unhandledFilters.length > 0) {
            updateActions.push(
                tabsActions.clearAttributeFiltersSelection({
                    filterLocalIds: unhandledFilters.map((filter) =>
                        dashboardAttributeFilterItemLocalIdentifier(filter)!,
                    ),
                    tabLocalIdentifier,
                }),
            );
        }

        // for text filters (arbitrary/match) that have not been handled, reset to All state
        // (negative arbitrary filter with empty selection)
        const currentAllFilterItems: ReturnType<typeof selectFilterContextAttributeFilterItems> = yield call(
            selectFilterContextAttributeFilterItemsTabAware,
            tabLocalIdentifier,
        );

        const unhandledTextFilters = currentAllFilterItems.filter(
            (filter): filter is DashboardTextAttributeFilter =>
                isDashboardTextAttributeFilter(filter) &&
                !handledLocalIds.has(dashboardAttributeFilterItemLocalIdentifier(filter)!),
        );
        for (const textFilter of unhandledTextFilters) {
            const localId = dashboardAttributeFilterItemLocalIdentifier(textFilter)!;
            const resetFilter: DashboardAttributeFilterItem = {
                arbitraryAttributeFilter: {
                    displayForm: dashboardAttributeFilterItemDisplayForm(textFilter),
                    values: [],
                    negativeSelection: true,
                    localIdentifier: localId,
                    filterElementsBy: dashboardAttributeFilterItemFilterElementsBy(textFilter),
                    filterElementsByDate: dashboardAttributeFilterItemFilterElementsByDate(textFilter),
                    validateElementsBy: dashboardAttributeFilterItemValidateElementsBy(textFilter),
                },
            };
            updateActions.push(
                tabsActions.replaceAttributeFilterItem({
                    filterLocalId: localId,
                    filter: resetFilter,
                    tabLocalIdentifier,
                }),
            );
        }
    }

    return { actions: updateActions, displayFormsToResolve };
}

function* getDateFilterUpdateActions(
    dateFilter: DashboardDateFilterOfAnyType | undefined,
    resetOthers: boolean,
    restorePerTabOriginals: boolean,
    tabLocalIdentifier?: string,
): SagaIterator<SelectionUpdateAction[]> {
    if (dateFilter) {
        // a stored period, or the stored filter with granularity on reset, applies without being offered
        const canApply: SagaReturnType<typeof canApplyDateFilter> =
            isDashboardParameterizedDateFilter(dateFilter) ||
            (restorePerTabOriginals && isDashboardAbsoluteGranularityDateFilter(dateFilter))
                ? true
                : yield call(canApplyDateFilter, dateFilter);

        if (!canApply) {
            return [];
        }

        const localIdentifier: SagaReturnType<typeof selectCommonDateFilterLocalIdentifierTabAware> =
            yield call(selectCommonDateFilterLocalIdentifierTabAware, tabLocalIdentifier);
        return [
            tabsActions.upsertDateFilter({
                ...toUpsertDateFilterPayload(dateFilter),
                ...(localIdentifier ? { localIdentifier } : {}),
                tabLocalIdentifier,
            }),
        ];
    } else if (resetOthers) {
        return [
            tabsActions.upsertDateFilter({
                type: "allTime",
                tabLocalIdentifier,
            }),
        ];
    }

    return [];
}

function* getMeasureValueFiltersUpdateActions(
    measureValueFilters: IDashboardMeasureValueFilter[],
    resetOthers: boolean,
    tabLocalIdentifier?: string,
): SagaIterator<SelectionUpdateAction[]> {
    const updateActions: SelectionUpdateAction[] = [];
    const handledLocalIds = new Set<string>();

    // a restricted filter keeps its stored conditions: it is neither matched nor reset
    const allMeasureValueFilters: ReturnType<typeof selectFilterContextMeasureValueFilters> = yield call(
        selectFilterContextMeasureValueFiltersTabAware,
        tabLocalIdentifier,
    );
    const restrictedLocalIdentifiers: SagaReturnType<
        typeof selectRestrictedDashboardFilterLocalIdentifiersTabAware
    > = yield call(selectRestrictedDashboardFilterLocalIdentifiersTabAware, tabLocalIdentifier);
    const currentMeasureValueFilters = allMeasureValueFilters.filter(
        (filter) => !restrictedLocalIdentifiers.has(dashboardMeasureValueFilterLocalIdentifier(filter)),
    );
    const currentByLocalId = new Map(
        currentMeasureValueFilters.map((f) => [dashboardMeasureValueFilterLocalIdentifier(f), f]),
    );

    for (const incoming of measureValueFilters) {
        const incomingLocalIdentifier = dashboardMeasureValueFilterLocalIdentifier(incoming);
        const currentFilter =
            currentByLocalId.get(incomingLocalIdentifier) ??
            currentMeasureValueFilters.find((current) =>
                areObjRefsEqual(dashboardFilterObjRef(current), dashboardFilterObjRef(incoming)),
            );

        // Only update filters that already exist on the dashboard. Adding/removing MVFs is an
        // edit-mode operation and is not part of changeFilterContextSelection in view mode.
        if (!currentFilter) {
            console.warn(
                `changeFilterContextSelection: ignoring measure value filter with unknown localIdentifier "${incomingLocalIdentifier}". The dashboard does not currently have a measure value filter with this id or metric; adding new MVFs is not supported in view mode.`,
            );
            continue;
        }
        const localIdentifier = dashboardMeasureValueFilterLocalIdentifier(currentFilter);

        handledLocalIds.add(localIdentifier);
        updateActions.push(
            tabsActions.changeMeasureValueFilterCondition({
                localIdentifier,
                conditions: incoming.dashboardMeasureValueFilter.conditions,
                tabLocalIdentifier,
            }),
        );
        if ("dimensionality" in incoming.dashboardMeasureValueFilter) {
            updateActions.push(
                tabsActions.setMeasureValueFilterDimensionality({
                    localIdentifier,
                    dimensionality: incoming.dashboardMeasureValueFilter.dimensionality,
                    tabLocalIdentifier,
                }),
            );
        }
    }

    if (resetOthers) {
        // Reset any current MVF that wasn't covered by the incoming payload back to the "All"
        // state (no conditions). Mirrors the behavior of attribute and date filters.
        for (const current of currentMeasureValueFilters) {
            const localIdentifier = dashboardMeasureValueFilterLocalIdentifier(current);
            if (handledLocalIds.has(localIdentifier)) {
                continue;
            }
            updateActions.push(
                tabsActions.changeMeasureValueFilterCondition({
                    localIdentifier,
                    conditions: undefined,
                    tabLocalIdentifier,
                }),
            );
        }
    }

    return updateActions;
}

function* getDateFiltersUpdateActions(
    dateFilters: DashboardDateFilterOfAnyType[],
    resetOthers: boolean,
    restorePerTabOriginals: boolean,
    keptDataSets: readonly ObjRef[],
    tabLocalIdentifier?: string,
): SagaIterator<SelectionUpdateAction[]> {
    const updateActions: SelectionUpdateAction[] = [];
    const handledDataSets = new Set<string>();

    for (const dateFilter of dateFilters) {
        const filterRef = dashboardFilterObjRef(dateFilter);
        const dashboardFilter: SagaReturnType<typeof selectFilterContextDateFilterByDataSetTabAware> =
            filterRef
                ? yield call(selectFilterContextDateFilterByDataSetTabAware, filterRef, tabLocalIdentifier)
                : undefined;
        const dashboardFilterRef = dashboardFilter ? dashboardFilterObjRef(dashboardFilter) : undefined;

        if (dashboardFilter && dashboardFilterRef) {
            handledDataSets.add(serializeObjRef(dashboardFilterRef));
            // the same check as for the common date filter, a filter that cannot be applied keeps its selection
            const canApply: SagaReturnType<typeof canApplyDateFilter> =
                isDashboardAbsoluteGranularityDateFilter(dateFilter) && !restorePerTabOriginals
                    ? yield call(canApplyDateFilter, dateFilter)
                    : true;
            if (!canApply) {
                continue;
            }
            // the filter keeps its own local identifier, other filters can depend on it
            const localIdentifier = dashboardFilterLocalIdentifier(dashboardFilter);
            updateActions.push(
                tabsActions.upsertDateFilter({
                    ...toUpsertDateFilterPayload(dateFilter),
                    dataSet: dashboardFilterRef,
                    ...(localIdentifier ? { localIdentifier } : {}),
                    tabLocalIdentifier,
                }),
            );
        }
    }

    if (resetOthers) {
        const currentDateFilters: SagaReturnType<typeof selectFilterContextDateFiltersWithDimensionTabAware> =
            yield call(selectFilterContextDateFiltersWithDimensionTabAware, tabLocalIdentifier);

        // for filters that have not been handled by the loop above, create a clear selection actions
        for (const dateFilter of currentDateFilters) {
            const dataSet = dashboardFilterObjRef(dateFilter);
            if (
                !dataSet ||
                handledDataSets.has(serializeObjRef(dataSet)) ||
                keptDataSets.some((kept) => areObjRefsEqual(kept, dataSet))
            ) {
                continue;
            }
            const localIdentifier = dashboardFilterLocalIdentifier(dateFilter);
            updateActions.push(
                tabsActions.upsertDateFilter({
                    type: "allTime",
                    dataSet,
                    ...(localIdentifier ? { localIdentifier } : {}),
                    tabLocalIdentifier,
                }),
            );
        }
    }

    return updateActions;
}

const getAttributeFilterSelectionPayload = (
    incomingFilter: IDashboardAttributeFilter,
    currentFilter: IDashboardAttributeFilter,
): IUpdateAttributeFilterSelectionPayload => {
    const { attributeElements, negativeSelection } = incomingFilter.attributeFilter;

    const attributeFilterSelectionPayload: IUpdateAttributeFilterSelectionPayload = {
        elements: attributeElements,
        filterLocalId: currentFilter.attributeFilter.localIdentifier!,
        negativeSelection: negativeSelection,
    };

    if (isSingleSelectionFilter(currentFilter)) {
        if (negativeSelection) {
            return {
                ...attributeFilterSelectionPayload,
                elements: updateAttributeElementsItems(attributeElements, []),
                negativeSelection: false,
            };
        }

        if (!attributeElementsIsEmpty(attributeElements)) {
            const attributeElementsValues = getAttributeElementsItems(attributeElements);
            const singleSelectAttributeElements = [attributeElementsValues[0]];

            return {
                ...attributeFilterSelectionPayload,
                elements: updateAttributeElementsItems(attributeElements, singleSelectAttributeElements),
            };
        }
    }

    return attributeFilterSelectionPayload;
};

/**
 *  For Bear:
 *  Attribute element in Bear can be matched because Bear utilizes a unique URI to identify each attribute element.
 *  This URI remains constant regardless of the attribute label (the URI points to the attribute URI rather than the label URI).
 *  In Bear, there are duplicate values, and each label contains the same number of element values.
 *  As a result, we can easily map one value from one label to another, and enabling us to determine the customer's intended selection
 *
 *  For Tiger/Panther:
 *  Attribute elements in Tiger/Panther are referenced solely by the values that the user sees. There is no URI like in Bear.
 *  Only the display value is available in Tiger/Panther. Additionally, Tiger only displays unique values for each label.
 *  In Tiger/Panther, you may observe a varying number of element values in the labels if duplicates are present.
 *  Therefore, mapping one value from one label to another is not straightforward, as it can be mapped to multiple values,
 *  and it is not always possible to ascertain the customer's intended selection.
 */
function canMapDashboardFilterFromAnotherDisplayForm(ctx: DashboardContext) {
    return ctx.backend.capabilities.supportsElementUris;
}

/**
 * Fits a replacement to the dashboard filter it replaces. It takes the target's localIdentifier, so
 * attributeFilterConfigs (keyed by it) keep matching, and the target's dependencies, also when the target
 * has none: an entry's parents may name filters of another context, and such a parent could make the
 * replaced filter restricted.
 */
function fitReplacementToTarget(
    filter: DashboardAttributeFilterItem,
    target: DashboardAttributeFilterItem,
): DashboardAttributeFilterItem {
    const localIdentifier = dashboardAttributeFilterItemLocalIdentifier(target);
    const dependencies = {
        filterElementsBy: dashboardAttributeFilterItemFilterElementsBy(target),
        filterElementsByDate: dashboardAttributeFilterItemFilterElementsByDate(target),
        validateElementsBy: dashboardAttributeFilterItemValidateElementsBy(target),
    };
    if (isDashboardAttributeFilter(filter)) {
        return {
            attributeFilter: { ...filter.attributeFilter, localIdentifier, ...dependencies },
        };
    }
    if (isDashboardArbitraryAttributeFilter(filter)) {
        return {
            arbitraryAttributeFilter: {
                ...filter.arbitraryAttributeFilter,
                localIdentifier,
                ...dependencies,
            },
        };
    }
    // IDashboardMatchAttributeFilter
    return {
        matchAttributeFilter: {
            ...(filter as { matchAttributeFilter: Record<string, unknown> }).matchAttributeFilter,
            localIdentifier,
        },
    } as DashboardAttributeFilterItem;
}
