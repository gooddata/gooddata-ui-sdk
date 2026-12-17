// (C) 2026 GoodData Corporation

import { type PayloadAction } from "@reduxjs/toolkit";

import {
    type DashboardDateFilterOfAnyType,
    type FilterContextItem,
    type IDashboardAttributeFilter,
    type IDashboardMeasureValueFilter,
    type ObjRef,
    areObjRefsEqual,
    dashboardAttributeFilterItemLocalIdentifier,
    dashboardFilterLocalIdentifier,
    dashboardFilterObjRef,
    isAllTimeDashboardDateFilter,
    isDashboardAbsoluteGranularityDateFilter,
    isDashboardAttributeFilter,
    isDashboardAttributeFilterItem,
    isDashboardCommonDateFilterOfAnyType,
    isDashboardDateFilterOfAnyType,
    isDashboardDateFilterWithDimensionOfAnyType,
    isDashboardMeasureValueFilter,
    isDashboardParameterizedDateFilter,
    isNoopAllTimeDashboardDateFilter,
} from "@gooddata/sdk-model";

import {
    type IUpsertDateFilterPayload,
    upsertDateFilterPayloadDataSet,
} from "../../../store/tabs/filterContext/filterContextReducers.js";
import {
    type IMirroredParameterValue,
    applyMirroredFilterValue,
    findAppliedFilterForStaged,
    findCounterpartFilter,
    findOriginalFilter,
    isCrossFilteringVirtualFilter,
    retargetAttributeFilterItem,
    targetAcceptsAttributeFilterValue,
} from "../../../store/tabs/filterContext/filterSync.js";
import { tabsActions } from "../../../store/tabs/index.js";
import { type ITabState } from "../../../store/tabs/tabsState.js";
import { isDisplayFormMetadataReferencedBy } from "../../../utils/attributeFilterMatching.js";

import { type ITabSyncRuleContext, type TabSyncActionsRule, type TabSyncRule } from "./tabSyncScope.js";

type AnyTabSyncRule = TabSyncActionsRule<any>;

type PayloadActionCreatorLike = ((payload: any) => PayloadAction<any>) & {
    readonly type: string;
};

function defineRule<C extends PayloadActionCreatorLike>(
    actionCreator: C,
    rule: TabSyncRule<Parameters<C>[0]>,
): [string, AnyTabSyncRule] {
    return defineActionsRule(actionCreator, (payload, target, ctx) => {
        const targetPayload = rule(payload, target, ctx);
        return targetPayload ? [actionCreator(targetPayload)] : [];
    });
}

function defineActionsRule<C extends PayloadActionCreatorLike>(
    actionCreator: C,
    rule: TabSyncActionsRule<Parameters<C>[0]>,
): [string, AnyTabSyncRule] {
    return [actionCreator.type, rule];
}

//
// Shared lookups
//

function filtersOf(tab: ITabState): FilterContextItem[] {
    return tab.filterContext?.filterContextDefinition?.filters ?? [];
}

function findFilterByLocalId(tab: ITabState, localIdentifier: string): FilterContextItem | undefined {
    return filtersOf(tab).find((item) => dashboardFilterLocalIdentifier(item) === localIdentifier);
}

function findCounterpartOf(
    ctx: ITabSyncRuleContext,
    sourceTab: ITabState,
    sourceFilter: FilterContextItem,
    target: ITabState,
): FilterContextItem | undefined {
    const { crossFilteringLocalIdsByTab } = ctx.scope;
    if (
        isCrossFilteringVirtualFilter(
            sourceTab,
            dashboardFilterLocalIdentifier(sourceFilter),
            crossFilteringLocalIdsByTab,
        )
    ) {
        return undefined;
    }
    return findCounterpartFilter(sourceTab, sourceFilter, target, ctx.state.attributesWithReferences, {
        crossFilteringLocalIdsByTab,
    });
}

/**
 * The filter on `target` that is the same logical filter as the source tab filter `sourceLocalId`.
 * Cross-filtering virtual filters have no counterpart.
 */
function findCounterpart(
    ctx: ITabSyncRuleContext,
    target: ITabState,
    sourceLocalId: string,
): FilterContextItem | undefined {
    const sourceFilter = findFilterByLocalId(ctx.source, sourceLocalId);
    return sourceFilter ? findCounterpartOf(ctx, ctx.source, sourceFilter, target) : undefined;
}

/**
 * Attribute-filter counterpart of a replacement.
 *
 * The first lookup uses the filter before the action. A value the target cannot store, such as a
 * text value on a list-only filter, leaves the tabs on different kinds, so the next value is matched
 * from the filter after the action. A reset does the same: the restored source value is a list again,
 * and the target restores its own original.
 */
function findReplacedAttributeCounterpart(
    ctx: ITabSyncRuleContext,
    target: ITabState,
    sourceFilter: FilterContextItem,
    sourceLocalId: string,
): FilterContextItem | undefined {
    const counterpart = findCounterpartOf(ctx, ctx.source, sourceFilter, target);
    if (isDashboardAttributeFilterItem(counterpart)) {
        return counterpart;
    }
    const sourceFilterAfter = findFilterByLocalId(ctx.sourceAfter, sourceLocalId);
    return isDashboardAttributeFilterItem(sourceFilterAfter)
        ? findCounterpartOf(ctx, ctx.sourceAfter, sourceFilterAfter, target)
        : undefined;
}

function counterpartLocalId(
    ctx: ITabSyncRuleContext,
    target: ITabState,
    sourceLocalId: string,
): string | undefined {
    const counterpart = findCounterpart(ctx, target, sourceLocalId);
    return counterpart ? dashboardFilterLocalIdentifier(counterpart) : undefined;
}

function findDimensionDateFilter(tab: ITabState, dataSet: ObjRef): DashboardDateFilterOfAnyType | undefined {
    return filtersOf(tab).find(
        (item): item is DashboardDateFilterOfAnyType =>
            isDashboardDateFilterWithDimensionOfAnyType(item) &&
            areObjRefsEqual(dashboardFilterObjRef(item), dataSet),
    );
}

//
// Selection
//

function findSelectionCounterpart(
    ctx: ITabSyncRuleContext,
    target: ITabState,
    sourceLocalId: string,
): IDashboardAttributeFilter | undefined {
    const sourceFilter = findFilterByLocalId(ctx.source, sourceLocalId);
    if (!isDashboardAttributeFilter(sourceFilter)) {
        return undefined;
    }
    const counterpart = findCounterpartOf(ctx, ctx.source, sourceFilter, target);
    return isDashboardAttributeFilter(counterpart) && counterpart.attributeFilter.localIdentifier
        ? counterpart
        : undefined;
}

/**
 * The list filter on `target` that stores a list selection from `sourceLocalId`.
 * A list value is written onto a list filter and onto a list-or-text filter, and is not written
 * onto a text-only filter. A reset still resolves the counterpart, so the tab restores its own value.
 */
function mirroredListSelection(
    ctx: ITabSyncRuleContext,
    target: ITabState,
    sourceLocalId: string,
    restoreTargetOriginal: boolean | undefined,
): IDashboardAttributeFilter | undefined {
    const counterpart = findSelectionCounterpart(ctx, target, sourceLocalId);
    if (!counterpart || restoreTargetOriginal) {
        return counterpart;
    }
    const sourceFilter = findFilterByLocalId(ctx.source, sourceLocalId);
    return isDashboardAttributeFilter(sourceFilter) &&
        targetAcceptsAttributeFilterValue(target, counterpart, sourceFilter)
        ? counterpart
        : undefined;
}

function hasDisplayForm(counterpart: IDashboardAttributeFilter, displayForm: ObjRef): boolean {
    return areObjRefsEqual(counterpart.attributeFilter.displayForm, displayForm);
}

/**
 * Actions that let `counterpart` take `displayForm` and keep showing the label it shows now.
 * The target tab learns the metadata of `displayForm`, and a counterpart without a display-as label
 * gets its current display form as one. The display form itself is changed by the caller.
 */
function prepareDisplayFormChange(
    ctx: ITabSyncRuleContext,
    targetTabState: ITabState,
    targetFilter: IDashboardAttributeFilter,
    sourceDisplayForm: ObjRef,
): PayloadAction<object>[] {
    const actions: PayloadAction<object>[] = [];
    const targetDisplayForms = targetTabState.filterContext?.attributeFilterDisplayForms;
    const metadata = (ctx.source.filterContext?.attributeFilterDisplayForms ?? []).find((candidate) =>
        isDisplayFormMetadataReferencedBy(candidate, sourceDisplayForm),
    );
    if (
        metadata &&
        targetDisplayForms &&
        !targetDisplayForms.some((candidate) =>
            isDisplayFormMetadataReferencedBy(candidate, sourceDisplayForm),
        )
    ) {
        actions.push(
            tabsActions.addAttributeFilterDisplayForm({
                displayForm: metadata,
            }),
        );
    }
    const localIdentifier = targetFilter.attributeFilter.localIdentifier!;
    const hasDisplayAsLabel = targetTabState.attributeFilterConfigs?.attributeFilterConfigs?.some(
        (config) => config.localIdentifier === localIdentifier && config.displayAsLabel,
    );
    if (!hasDisplayAsLabel) {
        actions.push(
            tabsActions.changeDisplayAsLabel({
                localIdentifier,
                displayAsLabel: targetFilter.attributeFilter.displayForm,
            }),
        );
    }
    return actions;
}

function findMeasureValueCounterpart(
    ctx: ITabSyncRuleContext,
    target: ITabState,
    sourceLocalId: string,
): IDashboardMeasureValueFilter | undefined {
    const sourceFilter = findFilterByLocalId(ctx.source, sourceLocalId);
    if (!isDashboardMeasureValueFilter(sourceFilter)) {
        return undefined;
    }
    const counterpart = findCounterpartOf(ctx, ctx.source, sourceFilter, target);
    return isDashboardMeasureValueFilter(counterpart) ? counterpart : undefined;
}

function findAppliedDateFilter(
    tab: ITabState,
    dataSet: ObjRef | undefined,
): DashboardDateFilterOfAnyType | undefined {
    return dataSet
        ? findDimensionDateFilter(tab, dataSet)
        : filtersOf(tab).find(isDashboardCommonDateFilterOfAnyType);
}

/**
 * The upsert payload that writes the date filter. The old absolute filter selects days, so its payload
 * always has the day granularity.
 *
 * @internal
 */
export function toUpsertDateFilterPayload(filter: DashboardDateFilterOfAnyType): IUpsertDateFilterPayload {
    if (isDashboardParameterizedDateFilter(filter)) {
        const { parameter, dataSet, localIdentifier, emptyValueHandling } =
            filter.dashboardParameterizedDateFilter;
        return {
            type: "parameterized",
            parameter,
            ...(dataSet ? { dataSet } : {}),
            ...(localIdentifier ? { localIdentifier } : {}),
            ...(emptyValueHandling ? { emptyValueHandling } : {}),
        };
    }
    if (isDashboardAbsoluteGranularityDateFilter(filter)) {
        const { granularity, from, to, dataSet, localIdentifier, emptyValueHandling } =
            filter.dashboardAbsoluteGranularityDateFilter;
        return {
            type: "absoluteGranularity",
            granularity,
            from,
            to,
            ...(dataSet ? { dataSet } : {}),
            ...(localIdentifier ? { localIdentifier } : {}),
            ...(emptyValueHandling ? { emptyValueHandling } : {}),
        };
    }
    const { dataSet, localIdentifier, emptyValueHandling, boundedFilter, type, granularity, from, to } =
        filter.dateFilter;
    const shared = {
        ...(dataSet ? { dataSet } : {}),
        ...(localIdentifier ? { localIdentifier } : {}),
        ...(emptyValueHandling ? { emptyValueHandling } : {}),
    };
    if (isAllTimeDashboardDateFilter(filter)) {
        return { type: "allTime", ...shared };
    }
    return {
        type,
        granularity: type === "absolute" ? "GDC.time.date" : granularity,
        from,
        to,
        ...(boundedFilter ? { boundedFilter } : {}),
        ...shared,
    };
}

/**
 * Saved date filter of `target`. A common date filter without a saved original is all time, which is
 * stored as the absence of the filter. A dimension date filter without a saved original is left unchanged.
 */
function savedDateFilterPayload(
    target: ITabState,
    applied: DashboardDateFilterOfAnyType | undefined,
    dataSet: ObjRef | undefined,
): IUpsertDateFilterPayload | undefined {
    const original = findOriginalFilter(
        target,
        applied ?? {
            dateFilter: { type: "relative", granularity: "GDC.time.date" },
        },
    );
    if (isDashboardDateFilterOfAnyType(original)) {
        return toUpsertDateFilterPayload(original);
    }
    return dataSet ? undefined : { type: "allTime" };
}

function committedParameterValues(ctx: ITabSyncRuleContext, target: ITabState): IMirroredParameterValue[] {
    const stagedRefs = (ctx.source.parameters?.parameters ?? [])
        .filter((entry) => entry.workingOverride !== undefined)
        .map((entry) => entry.parameter.ref);
    return stagedRefs.flatMap((ref) => {
        const committed = ctx.sourceAfter.parameters?.parameters.find((entry) =>
            areObjRefsEqual(entry.parameter.ref, ref),
        );
        const definedOnTarget = target.parameters?.parameters.some((entry) =>
            areObjRefsEqual(entry.parameter.ref, ref),
        );
        return committed && definedOnTarget ? [{ ref, value: committed.runtimeOverride }] : [];
    });
}

function committedFilterValues(ctx: ITabSyncRuleContext, target: ITabState): FilterContextItem[] {
    const staged = ctx.source.filterContext?.workingFilterContextDefinition?.filters ?? [];
    return staged.flatMap((item): FilterContextItem[] => {
        const committed = findAppliedFilterForStaged(ctx.sourceAfter, item);
        if (!committed) {
            return [];
        }
        const counterpart = findCounterpartOf(ctx, ctx.sourceAfter, committed, target);
        if (counterpart) {
            if (
                isDashboardAttributeFilterItem(committed) &&
                isDashboardAttributeFilterItem(counterpart) &&
                !targetAcceptsAttributeFilterValue(target, counterpart, committed)
            ) {
                return [];
            }
            return [applyMirroredFilterValue(committed, counterpart)];
        }
        // A tab without a common date filter is all time, so it receives the committed value
        // without the local identifier of the source.
        if (!isDashboardCommonDateFilterOfAnyType(committed) || isNoopAllTimeDashboardDateFilter(committed)) {
            return [];
        }
        if (isDashboardAbsoluteGranularityDateFilter(committed)) {
            const { localIdentifier: _sourceLocalIdentifier, ...dateFilter } =
                committed.dashboardAbsoluteGranularityDateFilter;
            return [{ dashboardAbsoluteGranularityDateFilter: dateFilter }];
        }
        if (isDashboardParameterizedDateFilter(committed)) {
            const { localIdentifier: _sourceLocalIdentifier, ...dateFilter } =
                committed.dashboardParameterizedDateFilter;
            return [{ dashboardParameterizedDateFilter: dateFilter }];
        }
        const { localIdentifier: _sourceLocalIdentifier, ...dateFilter } = committed.dateFilter;
        return [{ dateFilter }];
    });
}

//
// Rules
//

const filterContextRules: Array<[string, AnyTabSyncRule]> = [
    defineRule(tabsActions.addAttributeFilterDisplayForm, (payload, target) => {
        if (!target.filterContext?.attributeFilterDisplayForms) {
            return undefined;
        }
        return {
            displayForm: "displayForm" in payload ? payload.displayForm : payload,
        };
    }),

    // Selection changes swap the display form together with elements expressed in it, so the swap
    // follows the selection. Filter configuration handlers do not sync these actions.
    // A tab that shows its display form as its label keeps showing it as its display-as label.
    // With `restoreTargetOriginal`, every tab restores its own saved labels.
    defineActionsRule(tabsActions.changeAttributeDisplayForm, (payload, target, ctx) => {
        // Staged edits stay on their tab until applied; every tab migrates its own filters.
        if (payload.isWorkingSelectionChange || payload.isResultOfMigration) {
            return [];
        }
        const counterpart = findCounterpart(ctx, target, payload.filterLocalId);
        if (!isDashboardAttributeFilter(counterpart)) {
            return [];
        }
        const sourceFilter = findFilterByLocalId(ctx.source, payload.filterLocalId);
        if (
            !payload.restoreTargetOriginal &&
            (!isDashboardAttributeFilter(sourceFilter) ||
                !targetAcceptsAttributeFilterValue(target, counterpart, sourceFilter))
        ) {
            return [];
        }
        const filterLocalId = dashboardFilterLocalIdentifier(counterpart)!;
        if (!payload.restoreTargetOriginal) {
            const changeDisplayForm = tabsActions.changeAttributeDisplayForm({
                ...payload,
                filterLocalId,
            });
            const currentDisplayForm = counterpart.attributeFilter.displayForm;
            const hasDisplayAsLabel = target.attributeFilterConfigs?.attributeFilterConfigs?.some(
                (config) => config.localIdentifier === filterLocalId && config.displayAsLabel,
            );
            if (hasDisplayAsLabel || areObjRefsEqual(currentDisplayForm, payload.displayForm)) {
                return [changeDisplayForm];
            }
            return [
                changeDisplayForm,
                tabsActions.changeDisplayAsLabel({
                    localIdentifier: filterLocalId,
                    displayAsLabel: currentDisplayForm,
                }),
            ];
        }
        const original = findOriginalFilter(target, counterpart);
        if (
            !isDashboardAttributeFilter(original) ||
            areObjRefsEqual(original.attributeFilter.displayForm, counterpart.attributeFilter.displayForm)
        ) {
            return [];
        }
        return [
            tabsActions.changeAttributeDisplayForm({
                ...payload,
                filterLocalId,
                displayForm: original.attributeFilter.displayForm,
            }),
        ];
    }),
    // A display-as label is filter configuration, which stays on its tab. Only a reset is mirrored,
    // so that every tab restores its own saved label.
    defineRule(tabsActions.changeDisplayAsLabel, (payload, target, ctx) => {
        if (!payload.restoreTargetOriginal) {
            return undefined;
        }
        const localIdentifier = counterpartLocalId(ctx, target, payload.localIdentifier);
        if (!localIdentifier) {
            return undefined;
        }
        const savedConfigs = ctx.scope.persistedAttributeFilterConfigsByTab?.[target.localIdentifier];
        if (!savedConfigs) {
            return undefined;
        }
        const displayAsLabel = savedConfigs.find(
            (config) => config.localIdentifier === localIdentifier,
        )?.displayAsLabel;
        const currentDisplayAsLabel = target.attributeFilterConfigs?.attributeFilterConfigs?.find(
            (config) => config.localIdentifier === localIdentifier,
        )?.displayAsLabel;
        return areObjRefsEqual(displayAsLabel, currentDisplayAsLabel)
            ? undefined
            : { ...payload, localIdentifier, displayAsLabel };
    }),
];

// Staged edits stay on their tab until applied. With `restoreTargetOriginal`, every tab restores its own saved value.
const selectionRules: Array<[string, AnyTabSyncRule]> = [
    // Elements are values of the display form of their filter, so the counterpart takes the display
    // form of the written elements.
    defineActionsRule(tabsActions.updateAttributeFilterSelection, (payload, target, ctx) => {
        // Every tab migrates its own filters, so a migrated selection stays on its tab.
        if (payload.isWorkingSelectionChange || payload.isResultOfMigration) {
            return [];
        }
        const counterpart = mirroredListSelection(
            ctx,
            target,
            payload.filterLocalId,
            payload.restoreTargetOriginal,
        );
        if (!counterpart) {
            return [];
        }
        const filterLocalId = counterpart.attributeFilter.localIdentifier!;
        const filter = payload.restoreTargetOriginal
            ? findOriginalFilter(target, counterpart)
            : findFilterByLocalId(ctx.source, payload.filterLocalId);
        if (!isDashboardAttributeFilter(filter)) {
            return [];
        }
        const updateSelection = tabsActions.updateAttributeFilterSelection({
            ...payload,
            filterLocalId,
            ...(payload.restoreTargetOriginal
                ? {
                      elements: filter.attributeFilter.attributeElements,
                      negativeSelection: filter.attributeFilter.negativeSelection,
                  }
                : {}),
            // Every tab migrates its own filters.
            enableImmediateAttributeFilterDisplayAsLabelMigration: false,
        });
        const displayForm = filter.attributeFilter.displayForm;
        if (hasDisplayForm(counterpart, displayForm)) {
            return [updateSelection];
        }
        return [
            // A restored filter takes back its own saved display form, which its tab already knows.
            ...(payload.restoreTargetOriginal
                ? []
                : prepareDisplayFormChange(ctx, target, counterpart, displayForm)),
            tabsActions.changeAttributeDisplayForm({
                filterLocalId,
                displayForm,
            }),
            updateSelection,
        ];
    }),
    defineRule(tabsActions.replaceAttributeFilterItem, (payload, target, ctx) => {
        if (payload.isWorkingSelectionChange) {
            return undefined;
        }
        const sourceFilter = findFilterByLocalId(ctx.source, payload.filterLocalId);
        if (!isDashboardAttributeFilterItem(sourceFilter)) {
            return undefined;
        }
        const counterpart = findReplacedAttributeCounterpart(
            ctx,
            target,
            sourceFilter,
            payload.filterLocalId,
        );
        if (!isDashboardAttributeFilterItem(counterpart)) {
            return undefined;
        }
        const filterLocalId = dashboardAttributeFilterItemLocalIdentifier(counterpart);
        if (!filterLocalId) {
            return undefined;
        }
        const original = payload.restoreTargetOriginal ? findOriginalFilter(target, counterpart) : undefined;
        if (payload.restoreTargetOriginal && !isDashboardAttributeFilterItem(original)) {
            return undefined;
        }
        const replacement = isDashboardAttributeFilterItem(original) ? original : payload.filter;
        if (
            !payload.restoreTargetOriginal &&
            !targetAcceptsAttributeFilterValue(target, counterpart, replacement)
        ) {
            return undefined;
        }
        return {
            ...payload,
            filterLocalId,
            filter: retargetAttributeFilterItem(replacement, filterLocalId),
        };
    }),
    defineRule(tabsActions.clearAttributeFiltersSelection, (payload, target, ctx) => {
        const filterLocalIds = payload.filterLocalIds.flatMap((filterLocalId) => {
            const counterpart = mirroredListSelection(
                ctx,
                target,
                filterLocalId,
                payload.restoreTargetOriginal,
            );
            return counterpart ? [counterpart.attributeFilter.localIdentifier!] : [];
        });
        if (filterLocalIds.length === 0) {
            return undefined;
        }
        return {
            filterLocalIds,
            ...(payload.restoreTargetOriginal ? { restoreOriginal: true } : {}),
        };
    }),
    defineRule(tabsActions.upsertDateFilter, (payload, target) => {
        if (payload.isWorkingSelectionChange || !target.filterContext?.filterContextDefinition) {
            return undefined;
        }
        const dataSet = upsertDateFilterPayloadDataSet(payload);
        const counterpart = findAppliedDateFilter(target, dataSet);
        // A common date filter always has a counterpart: all time is stored as its absence.
        if (!counterpart && dataSet) {
            return undefined;
        }
        const value = payload.restoreTargetOriginal
            ? savedDateFilterPayload(target, counterpart, dataSet)
            : payload;
        if (!value) {
            return undefined;
        }
        // A common date filter created on the target takes its saved local identifier, not the source's.
        const savedLocalIdentifier = counterpart
            ? undefined
            : savedDateFilterPayload(target, undefined, dataSet)?.localIdentifier;
        // The target keeps the dataset ref of its own filter, its filter configuration is keyed by it.
        const ownDataSet = counterpart && dataSet ? dashboardFilterObjRef(counterpart) : undefined;
        return {
            ...value,
            ...(ownDataSet ? { dataSet: ownDataSet } : {}),
            localIdentifier:
                (counterpart && dashboardFilterLocalIdentifier(counterpart)) ?? savedLocalIdentifier,
        };
    }),
    defineRule(tabsActions.changeMeasureValueFilterCondition, (payload, target, ctx) => {
        if (payload.isWorkingSelectionChange) {
            return undefined;
        }
        const counterpart = findMeasureValueCounterpart(ctx, target, payload.localIdentifier);
        if (!counterpart) {
            return undefined;
        }
        const localIdentifier = counterpart.dashboardMeasureValueFilter.localIdentifier;
        if (!payload.restoreTargetOriginal) {
            return { ...payload, localIdentifier };
        }
        const original = findOriginalFilter(target, counterpart);
        return isDashboardMeasureValueFilter(original)
            ? {
                  ...payload,
                  localIdentifier,
                  conditions: original.dashboardMeasureValueFilter.conditions,
              }
            : undefined;
    }),
    defineRule(tabsActions.setMeasureValueFilterDimensionality, (payload, target, ctx) => {
        const counterpart = findMeasureValueCounterpart(ctx, target, payload.localIdentifier);
        if (!counterpart) {
            return undefined;
        }
        const localIdentifier = counterpart.dashboardMeasureValueFilter.localIdentifier;
        if (!payload.restoreTargetOriginal) {
            return { ...payload, localIdentifier };
        }
        const original = findOriginalFilter(target, counterpart);
        return isDashboardMeasureValueFilter(original)
            ? {
                  ...payload,
                  localIdentifier,
                  dimensionality: original.dashboardMeasureValueFilter.dimensionality,
              }
            : undefined;
    }),
    defineRule(tabsActions.setParameterRuntimeValues, (payload, target) => {
        const values = payload.values.filter((value) =>
            target.parameters?.parameters.some((entry) => areObjRefsEqual(entry.parameter.ref, value.ref)),
        );
        return values.length > 0 ? { ...payload, values } : undefined;
    }),
    // Other tabs receive the committed values of the source tab, not their own staged values.
    // A committed list filter brings its display form, which the mirrored selection writes.
    defineActionsRule(tabsActions.applyWorkingSelection, (_payload, target, ctx) => {
        const filters = committedFilterValues(ctx, target);
        const parameters = committedParameterValues(ctx, target);
        if (filters.length === 0 && parameters.length === 0) {
            return [];
        }
        const displayFormChanges = filters.filter(isDashboardAttributeFilter).flatMap((filter) => {
            const targetFilter = findFilterByLocalId(target, filter.attributeFilter.localIdentifier!);
            return isDashboardAttributeFilter(targetFilter) &&
                !hasDisplayForm(targetFilter, filter.attributeFilter.displayForm)
                ? prepareDisplayFormChange(ctx, target, targetFilter, filter.attributeFilter.displayForm)
                : [];
        });
        return [
            ...displayFormChanges,
            tabsActions.applyWorkingSelection({
                mirroredSelection: { filters, parameters },
            }),
        ];
    }),
];

/**
 * Tabs slice actions that are mirrored to other tabs when filters persist across tabs, keyed by action type.
 * Actions without a rule apply to their own tab only, which includes every filter configuration change.
 *
 * @internal
 */
export const tabSyncRules: ReadonlyMap<string, AnyTabSyncRule> = new Map([
    ...filterContextRules,
    ...selectionRules,
]);
