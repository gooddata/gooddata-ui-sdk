// (C) 2021-2026 GoodData Corporation

import { batchActions } from "redux-batched-actions";
import { type SagaIterator } from "redux-saga";
import { type SagaReturnType, all, call, put, select } from "redux-saga/effects";

import { generateDateFilterLocalIdentifier } from "@gooddata/sdk-backend-base";
import {
    type DashboardAttributeFilterSelectionType,
    type DashboardDateFilterOfAnyType,
    type DateFilterOfAnyType,
    type FilterContextItem,
    type IAutomationCommonDateFilter,
    type IAutomationMetadataObject,
    type IAutomationVisibleFilter,
    type IExportDefinitionDashboardRequestPayload,
    type IExportDefinitionVisualizationObjectRequestPayload,
    type IFilter,
    type IInsight,
    type IInsightDefinition,
    type IInsightWidget,
    areObjRefsEqual,
    dashboardFilterLocalIdentifier,
    dashboardFilterObjRef,
    dashboardFilterWithObjRef,
    filterLocalIdentifier,
    filterObjRef,
    idRef,
    insightFilters,
    isAbsoluteDateFilter,
    isAbsoluteGranularityDateFilter,
    isAttributeFilter,
    isDashboardAttributeFilter,
    isDashboardAttributeFilterItem,
    isDashboardCommonDateFilterOfAnyType,
    isDashboardDateFilterOfAnyType,
    isDashboardDateFilterWithDimensionOfAnyType,
    isDashboardFilterOfAnyType,
    isDateFilterOfAnyType,
    isExportDefinitionDashboardRequestPayload,
    isExportDefinitionVisualizationObjectRequestPayload,
    isFilterContextItemOfAnyType,
    isInsightWidget,
    isMeasureValueFilter,
    isParameterizedDateFilter,
    isRankingFilter,
    isRelativeDateFilter,
    isSingleSelectionFilter,
} from "@gooddata/sdk-model";
import { convertError } from "@gooddata/sdk-ui";
import { isAutomationRestricted } from "@gooddata/sdk-ui-ext";
import { _compact, _omit } from "@gooddata/util";

import {
    getAutomationAlertParameters,
    getAutomationExportParametersByTab,
} from "../../../_staging/automation/index.js";
import { dashboardFilterToFilterContextItem } from "../../../_staging/dashboard/dashboardFilterContext.js";
import { type IDashboardFilter } from "../../../types.js";
import {
    changeFilterContextSelection,
    changeFilterContextSelectionByParams,
} from "../../commands/filters.js";
import { changeParameterValues } from "../../commands/parameters.js";
import { type IInitializeAutomations } from "../../commands/scheduledEmail.js";
import { switchDashboardTab } from "../../commands/tabs.js";
import { dispatchDashboardEvent } from "../../store/_infra/eventDispatcher.js";
import {
    selectAutomationsIsInitialized,
    selectAutomationsIsLoading,
} from "../../store/automations/automationsSelectors.js";
import { automationsActions } from "../../store/automations/index.js";
import {
    selectCatalogParameters,
    selectCatalogParametersIsLoaded,
} from "../../store/catalog/catalogSelectors.js";
import {
    selectEnableDashboardPartialRendering,
    selectEnableNotificationChannelIdentifiers,
    selectEnableParameters,
    selectEnableS3NotificationChannel,
    selectExternalRecipient,
    selectFocusObject,
    selectIsExport,
    selectIsReadOnly,
    selectOpenAutomationOnLoad,
} from "../../store/config/configSelectors.js";
import {
    selectAllDashboardFiltersWithoutCrossFiltering,
    selectRestrictedDashboardFilterLocalIdentifiers,
    selectRestrictedDashboardFilterLocalIdentifiersForTab,
} from "../../store/filtering/dashboardFilterSelectors.js";
import { isDashboardFilterCopyRestricted } from "../../store/filtering/restrictedFilterUtils.js";
import { selectInsightByWidgetRef } from "../../store/insights/insightsSelectors.js";
import { selectDashboardId } from "../../store/meta/metaSelectors.js";
import { notificationChannelsActions } from "../../store/notificationChannels/index.js";
import { selectCanManageWorkspace } from "../../store/permissions/permissionsSelectors.js";
import { selectIsInExportMode } from "../../store/renderMode/renderModeSelectors.js";
import {
    selectAttributeFilterConfigsSelectionTypeMap,
    selectAttributeFilterConfigsSelectionTypeMapByTab,
} from "../../store/tabs/attributeFilterConfigs/attributeFilterConfigsSelectors.js";
import {
    selectFilterContextFilters,
    selectFiltersForTab,
} from "../../store/tabs/filterContext/filterContextSelectors.js";
import { selectWidgetByRef } from "../../store/tabs/layout/layoutSelectors.js";
import { selectActiveTabLocalIdentifier } from "../../store/tabs/tabsSelectors.js";
import { uiActions } from "../../store/ui/index.js";
import { selectUnavailableObjects } from "../../store/unavailableObjects/unavailableObjectsSelectors.js";
import { selectCurrentUser } from "../../store/user/userSelectors.js";
import { type DashboardContext } from "../../types/commonTypes.js";
import { type PromiseFnReturnType } from "../../types/sagas.js";
import { isFilterTypeCompatibleWithSelectionType } from "../../utils/attributeFilterSelectionTypeCompatibility.js";
import { changeFilterContextSelectionHandler } from "../filterContext/changeFilterContextSelectionHandler.js";
import { changeParameterValuesHandler } from "../parameters/changeParameterValuesHandler.js";
import { switchDashboardTabHandler } from "../tabs/switchDashboardTabHandler.js";

import { extractAutomationParameterChanges } from "./automationParametersRestore.js";
import { loadDashboardUserAutomations, loadWorkspaceAutomationsCount } from "./loadAutomations.js";
import { loadNotificationChannels } from "./loadNotificationChannels.js";

/**
 * Only a workspace manager or the creator of the automation may open its dialog, as from the list.
 * @internal
 */
export function canOpenAutomationOnLoad(
    automation: IAutomationMetadataObject,
    user: { login?: string } | undefined,
    canManageWorkspace: boolean,
): boolean {
    return canManageWorkspace || (!!user?.login && automation.createdBy?.login === user.login);
}

export function* initializeAutomationsHandler(
    ctx: DashboardContext,
    _cmd: IInitializeAutomations,
): SagaIterator {
    const dashboardId: ReturnType<typeof selectDashboardId> = yield select(selectDashboardId);
    const user: ReturnType<typeof selectCurrentUser> = yield select(selectCurrentUser);
    const canManageAutomations: ReturnType<typeof selectCanManageWorkspace> =
        yield select(selectCanManageWorkspace);
    const enableNotificationChannelIdentifiers: ReturnType<
        typeof selectEnableNotificationChannelIdentifiers
    > = yield select(selectEnableNotificationChannelIdentifiers);
    const enableS3NotificationChannel: ReturnType<typeof selectEnableS3NotificationChannel> = yield select(
        selectEnableS3NotificationChannel,
    );
    const automationsInitialized: ReturnType<typeof selectAutomationsIsInitialized> = yield select(
        selectAutomationsIsInitialized,
    );
    const automationsIsLoading: ReturnType<typeof selectAutomationsIsLoading> =
        yield select(selectAutomationsIsLoading);
    const isReadOnly: ReturnType<typeof selectIsReadOnly> = yield select(selectIsReadOnly);
    const isExport: ReturnType<typeof selectIsExport> = yield select(selectIsExport);
    const isInExportMode: ReturnType<typeof selectIsInExportMode> = yield select(selectIsInExportMode);
    const { automationId }: ReturnType<typeof selectFocusObject> = yield select(selectFocusObject);
    const externalRecipient: ReturnType<typeof selectExternalRecipient> =
        yield select(selectExternalRecipient);
    const openAutomationOnLoad: ReturnType<typeof selectOpenAutomationOnLoad> =
        yield select(selectOpenAutomationOnLoad);
    const isPartialRenderingEnabled: ReturnType<typeof selectEnableDashboardPartialRendering> = yield select(
        selectEnableDashboardPartialRendering,
    );

    if (
        !dashboardId ||
        !user ||
        automationsInitialized ||
        automationsIsLoading ||
        isReadOnly ||
        isExport ||
        isInExportMode
    ) {
        return;
    }

    yield put(automationsActions.setAutomationsLoading(true));

    try {
        const [automations, allAutomationsCount, notificationChannels]: [
            PromiseFnReturnType<typeof loadDashboardUserAutomations>,
            PromiseFnReturnType<typeof loadWorkspaceAutomationsCount>,
            PromiseFnReturnType<typeof loadNotificationChannels>,
        ] = yield all([
            call(loadDashboardUserAutomations, ctx, {
                dashboardId,
                userId: user.login,
                filterByUser: !canManageAutomations,
                externalRecipient,
                includeUnavailableReferences: isPartialRenderingEnabled,
            }),
            call(loadWorkspaceAutomationsCount, ctx),
            call(
                loadNotificationChannels,
                ctx,
                enableNotificationChannelIdentifiers,
                enableS3NotificationChannel,
            ),
        ]);

        const targetAutomation = automationId ? automations.find((a) => a.id === automationId) : undefined;

        // Set filters according to provided automationId
        if (automationId) {
            const targetWidget = targetAutomation?.metadata?.widget;
            const targetTabIdentifier = targetAutomation?.metadata?.targetTabIdentifier;

            // Switch to the tab containing the target widget if necessary
            if (targetTabIdentifier) {
                const currentActiveTabId: ReturnType<typeof selectActiveTabLocalIdentifier> = yield select(
                    selectActiveTabLocalIdentifier,
                );

                // If widget is on a different tab, switch to it before continuing
                if (targetTabIdentifier !== currentActiveTabId) {
                    const switchTabCmd = switchDashboardTab(targetTabIdentifier);
                    const switchedEvent = yield call(switchDashboardTabHandler, ctx, switchTabCmd);
                    yield dispatchDashboardEvent(switchedEvent);
                }
            }

            const insight: ReturnType<ReturnType<typeof selectInsightByWidgetRef>> = yield select(
                selectInsightByWidgetRef(targetWidget ? idRef(targetWidget) : undefined),
            );

            const filterContextFilters: ReturnType<typeof selectFilterContextFilters> =
                yield select(selectFilterContextFilters);
            const commonDateFilter = filterContextFilters.find(isDashboardCommonDateFilterOfAnyType);
            const commonDateFilterLocalId =
                (commonDateFilter && dashboardFilterLocalIdentifier(commonDateFilter)) ??
                generateDateFilterLocalIdentifier(0);

            const activeTabLocalIdentifier: ReturnType<typeof selectActiveTabLocalIdentifier> = yield select(
                selectActiveTabLocalIdentifier,
            );
            const selectionTypeMapByTab: ReturnType<
                typeof selectAttributeFilterConfigsSelectionTypeMapByTab
            > = yield select(selectAttributeFilterConfigsSelectionTypeMapByTab);
            const selectionTypeMap: ReturnType<typeof selectAttributeFilterConfigsSelectionTypeMap> =
                yield select(selectAttributeFilterConfigsSelectionTypeMap);
            const effectiveActiveTabSelectionTypeMap = resolveSelectionTypeMapForActiveTab(
                selectionTypeMapByTab,
                selectionTypeMap,
                activeTabLocalIdentifier,
            );

            const {
                targetAlertFilters,
                targetExportDefinition,
                targetExportDefinitionFilters,
                targetExportVisibleFilters,
            } = extractRelevantFilters(targetAutomation, insight, activeTabLocalIdentifier);

            // Set filters to the dashboard based on alert execution filters
            if (targetWidget && targetAlertFilters) {
                const widget: ReturnType<ReturnType<typeof selectWidgetByRef>> = yield select(
                    selectWidgetByRef(idRef(targetWidget)),
                );
                // the dashboard filters as the alert dialog offered them, with the common date filter
                const dashboardFilters: ReturnType<typeof selectAllDashboardFiltersWithoutCrossFiltering> =
                    yield select(selectAllDashboardFiltersWithoutCrossFiltering);
                const filtersToSet =
                    insight && isInsightWidget(widget)
                        ? getDashboardFiltersOnly(
                              targetAlertFilters,
                              insight,
                              widget,
                              dashboardFilters,
                              extractVisibleFiltersForTab(targetAutomation, activeTabLocalIdentifier),
                              targetAutomation.metadata?.commonDateFilter,
                          )
                        : targetAlertFilters;
                const keepDateFilterDataSets = !!ctx.backend.capabilities.supportsMultipleDateFilters;
                const filtersToSetAsFilterContextItems = _compact(
                    filtersToSet.map((filter) =>
                        dashboardFilterToFilterContextItem(filter, keepDateFilterDataSets),
                    ),
                );
                const compatibleFiltersToSet = filtersToSetAsFilterContextItems.filter((filter) =>
                    isFilterContextItemCompatibleWithSelectionType(
                        filter,
                        effectiveActiveTabSelectionTypeMap,
                        filterContextFilters,
                    ),
                );

                // Empty alert execution filters = reset all filters (set them to all).
                // Empty sanitized filters = keep filters as they are, do not reset them (all alert execution filters are insight specific / ignored).
                // Non-empty sanitized filters = set them (some alert execution filters are originating from the dashboard).
                if (targetAlertFilters.length === 0 || compatibleFiltersToSet.length > 0) {
                    const readableFiltersToSet: SagaReturnType<typeof omitRestrictedFilterCopies> =
                        yield call(omitRestrictedFilterCopies, compatibleFiltersToSet);
                    const cmd = changeFilterContextSelection(readableFiltersToSet, true, automationId);
                    yield call(changeFilterContextSelectionHandler, ctx, cmd);
                }
            }

            // Set filters to the dashboard based on export definition filters
            if (targetExportDefinition) {
                const exportContent = targetExportDefinition.requestPayload;

                if (
                    isExportDefinitionDashboardRequestPayload(exportContent) &&
                    exportContent.content.filtersByTab
                ) {
                    // Multi-tab path: apply each tab's filters with explicit tabLocalIdentifier
                    const filtersByTab: Record<string, FilterContextItem[]> =
                        exportContent.content.filtersByTab;
                    for (const [tabId, tabFilters] of Object.entries(filtersByTab)) {
                        const tabCurrentFilters: FilterContextItem[] = yield select(
                            selectFiltersForTab(tabId),
                        );
                        const tabCommonDateFilter = tabCurrentFilters.find(
                            isDashboardCommonDateFilterOfAnyType,
                        );
                        const tabCommonDateFilterLocalId =
                            (tabCommonDateFilter && dashboardFilterLocalIdentifier(tabCommonDateFilter)) ??
                            generateDateFilterLocalIdentifier(0);

                        const tabVisibleFilters = extractVisibleFiltersForTab(targetAutomation, tabId);

                        const compactedTabFilters = _compact(tabFilters);
                        const filtersToSet = compactedTabFilters.filter((filter) => {
                            if (tabVisibleFilters) {
                                return tabVisibleFilters.some(
                                    (f) => f.localIdentifier === dashboardFilterLocalIdentifier(filter),
                                );
                            }
                            return true;
                        });

                        const sanitizedFilters = sanitizeDateFilters(
                            filtersToSet,
                            tabCommonDateFilterLocalId,
                        );
                        const tabSelectionTypeMap = selectionTypeMapByTab[tabId];
                        const compatibleFilters = sanitizedFilters.filter((filter) =>
                            isFilterContextItemCompatibleWithSelectionType(
                                filter,
                                tabSelectionTypeMap,
                                tabCurrentFilters,
                            ),
                        );

                        // Empty tab filters = reset all filters (set them to all).
                        // Empty sanitized filters = keep filters as they are.
                        // Non-empty sanitized filters = set them.
                        if (compactedTabFilters.length === 0 || compatibleFilters.length > 0) {
                            const readableFilters: SagaReturnType<typeof omitRestrictedFilterCopies> =
                                yield call(omitRestrictedFilterCopies, compatibleFilters, tabId);
                            const cmd = changeFilterContextSelectionByParams({
                                filters: readableFilters,
                                resetOthers: true,
                                correlationId: automationId,
                                tabLocalIdentifier: tabId,
                            });
                            yield call(changeFilterContextSelectionHandler, ctx, cmd);
                        }
                    }
                } else if (targetExportDefinitionFilters) {
                    // Flat filters path: backward compatibility for non-tab export definitions
                    const filtersToSet =
                        targetExportDefinitionFilters?.filter((filter) => {
                            if (targetExportVisibleFilters) {
                                return targetExportVisibleFilters.some(
                                    (f) => f.localIdentifier === dashboardFilterLocalIdentifier(filter),
                                );
                            }
                            return true;
                        }) ?? [];

                    const sanitizedFiltersToSet = sanitizeDateFilters(filtersToSet, commonDateFilterLocalId);
                    const compatibleFiltersToSet = sanitizedFiltersToSet.filter((filter) =>
                        isFilterContextItemCompatibleWithSelectionType(
                            filter,
                            effectiveActiveTabSelectionTypeMap,
                            filterContextFilters,
                        ),
                    );

                    // Empty schedule execution filters = reset all filters (set them to all).
                    // Empty sanitized filters = keep filters as they are, do not reset them (all schedule execution filters are ignored).
                    // Non-empty sanitized filters = set them (some schedule export definition filters are originating from the dashboard).
                    if (targetExportDefinitionFilters.length === 0 || compatibleFiltersToSet.length > 0) {
                        const readableFiltersToSet: SagaReturnType<typeof omitRestrictedFilterCopies> =
                            yield call(omitRestrictedFilterCopies, compatibleFiltersToSet);
                        const cmd = changeFilterContextSelection(readableFiltersToSet, true, automationId);
                        yield call(changeFilterContextSelectionHandler, ctx, cmd);
                    }
                }
            }

            // Restore the automation's stored parameter overrides, mirroring the filter restoration
            // above: alert params apply to the active tab, export params apply per tab.
            const enableParameters: ReturnType<typeof selectEnableParameters> =
                yield select(selectEnableParameters);
            const catalogParameters: ReturnType<typeof selectCatalogParameters> =
                yield select(selectCatalogParameters);
            const catalogParametersIsLoaded: ReturnType<typeof selectCatalogParametersIsLoaded> =
                yield select(selectCatalogParametersIsLoaded);
            const parameterChanges = extractAutomationParameterChanges({
                enableParameters,
                alertParameters: getAutomationAlertParameters(targetAutomation),
                exportParametersByTab: getAutomationExportParametersByTab(targetAutomation),
                catalog: catalogParameters,
                catalogIsLoaded: catalogParametersIsLoaded,
                correlationId: automationId,
            });
            for (const change of parameterChanges) {
                yield call(changeParameterValuesHandler, ctx, changeParameterValues(change));
            }

            if (
                targetAutomation &&
                openAutomationOnLoad &&
                !isAutomationRestricted(targetAutomation) &&
                canOpenAutomationOnLoad(targetAutomation, user, canManageAutomations)
            ) {
                const widgetRef = targetWidget && idRef(targetWidget);

                if (targetAutomation.alert) {
                    yield put(
                        uiActions.openAlertingDialog({
                            widgetRef: widgetRef || undefined,
                            alert: targetAutomation,
                        }),
                    );
                }

                if (targetAutomation.schedule) {
                    yield put(
                        uiActions.openScheduleEmailDialog({
                            ...(widgetRef
                                ? { widgetRef, openedFrom: "widget" }
                                : { openedFrom: "dashboard" }),
                            schedule: targetAutomation,
                        }),
                    );
                }
            }
        }

        yield put(
            batchActions([
                automationsActions.setAutomationsInitialized(),
                automationsActions.setAutomationsLoading(false),
                automationsActions.setUserAutomations(automations),
                automationsActions.setAllAutomationsCount(allAutomationsCount),
                notificationChannelsActions.setNotificationChannels(notificationChannels),
            ]),
        );
    } catch (e) {
        yield put(
            batchActions([
                automationsActions.setAutomationsInitialized(),
                automationsActions.setAutomationsLoading(false),
                automationsActions.setAutomationsError(convertError(e)),
            ]),
        );
    }
}

/**
 * Leaves out the stored copies of restricted filters. A restricted filter keeps its stored value, and the
 * selection change would pass it over and apply its copy to a readable filter with the same label.
 */
function* omitRestrictedFilterCopies(
    filters: FilterContextItem[],
    tabLocalIdentifier?: string,
): SagaIterator<FilterContextItem[]> {
    const unavailableObjects: ReturnType<typeof selectUnavailableObjects> =
        yield select(selectUnavailableObjects);
    const restrictedLocalIdentifiers: ReturnType<typeof selectRestrictedDashboardFilterLocalIdentifiers> =
        yield select(
            tabLocalIdentifier
                ? selectRestrictedDashboardFilterLocalIdentifiersForTab(tabLocalIdentifier)
                : selectRestrictedDashboardFilterLocalIdentifiers,
        );
    return filters.filter(
        (filter) => !isDashboardFilterCopyRestricted(filter, restrictedLocalIdentifiers, unavailableObjects),
    );
}

function extractRelevantFilters(
    targetAutomation: IAutomationMetadataObject | undefined,
    insight: IInsight | undefined,
    activeTabLocalIdentifier?: string,
) {
    //alert, widget
    const targetAlertFilters = targetAutomation?.alert?.execution?.filters;
    const sanitizedTargetAlertFilters =
        // Remove filters that are applied in the insight
        targetAlertFilters && insight
            ? removeInsightAttributeFilters(targetAlertFilters, insight).filter(isDashboardFilterOfAnyType)
            : undefined;

    //export definition
    const targetExportDefinition = targetAutomation?.exportDefinitions?.[0];
    const targetExportDefinitionFilters = extractExportDefinitionFilters(
        targetExportDefinition?.requestPayload,
        activeTabLocalIdentifier,
    );
    const targetExportVisibleFilters = extractVisibleFiltersForTab(
        targetAutomation,
        activeTabLocalIdentifier,
    );

    return {
        targetAlertFilters: sanitizedTargetAlertFilters,
        targetExportDefinition,
        targetExportDefinitionFilters,
        targetExportVisibleFilters,
    };
}

/**
 * Extracts visible filters from automation metadata, handling both flat and per-tab structure.
 * When per-tab structure is present and activeTabLocalIdentifier is provided, extracts filters for that tab.
 */
function extractVisibleFiltersForTab(
    automation?: IAutomationMetadataObject,
    activeTabLocalIdentifier?: string,
): IAutomationVisibleFilter[] | undefined {
    if (!automation?.metadata) {
        return undefined;
    }

    const visibleFiltersByTab = automation.metadata.visibleFiltersByTab;

    // If per-tab visible filters exist and we have an active tab, use that tab's filters
    if (visibleFiltersByTab && activeTabLocalIdentifier) {
        return visibleFiltersByTab[activeTabLocalIdentifier];
    }

    // Fall back to flat visible filters
    return automation.metadata.visibleFilters;
}

export function extractExportDefinitionFilters(
    content?: IExportDefinitionVisualizationObjectRequestPayload | IExportDefinitionDashboardRequestPayload,
    activeTabLocalIdentifier?: string,
): FilterContextItem[] | undefined {
    if (isExportDefinitionDashboardRequestPayload(content)) {
        // Check if per-tab filters are provided and use the active tab's filters
        if (content.content.filtersByTab && activeTabLocalIdentifier) {
            const tabFilters = content.content.filtersByTab[activeTabLocalIdentifier];
            return tabFilters ? _compact(tabFilters) : undefined;
        }

        // The filters in dashboard case may be undefined or an array depending
        // on whether they should override filter context or use live filter context.
        return content.content.filters ? _compact(content.content.filters) : undefined;
    }
    if (isExportDefinitionVisualizationObjectRequestPayload(content)) {
        // There can either be execution filters or filter context items,
        // so we need to make sure we convert them to filter context items.
        return _compact(
            (content.content.filters ?? []).map((filter): FilterContextItem | undefined => {
                if (isFilterContextItemOfAnyType(filter)) {
                    return filter;
                }
                if (isDashboardFilterOfAnyType(filter)) {
                    return dashboardFilterToFilterContextItem(filter, true);
                }
                return undefined;
            }),
        );
    }
    return [];
}

/**
 * Sanitizes date filters by removing dataset information when needed.
 *
 * Automation filters may contain date filters with dataset information. However,
 * when applying these filters to the dashboard, the dataset needs to be removed
 * to properly match the dashboard's common date filter.
 *
 * This function removes the dataset from any date filter that matches the
 * dashboard's common date filter local identifier, or from filters that already
 * have no dataset (common date filters).
 *
 * @param filters - Filters to sanitize
 * @param commonDateFilterLocalId - Local identifier of the common date filter
 */
export function sanitizeDateFilters(
    filters: FilterContextItem[],
    commonDateFilterLocalId: string | undefined,
) {
    return filters.map((filter) => {
        if (isDashboardDateFilterOfAnyType(filter)) {
            // Primary match: by local identifier
            const matchesByLocalId =
                commonDateFilterLocalId && dashboardFilterLocalIdentifier(filter) === commonDateFilterLocalId;

            // Fallback: filters without datasets are common date filters
            const isCommonFilter = isDashboardCommonDateFilterOfAnyType(filter);

            if (matchesByLocalId || isCommonFilter) {
                return dashboardFilterWithObjRef(filter, undefined);
            }
        }

        return filter;
    });
}

/**
 * Filter out insight and alert only filters from the list of filters
 *
 * @param filters - Filters to process
 * @param insight - Insight to check filters against
 * @param widget - Widget to check filters against
 * @param dashboardFilters - Filters of the dashboard to match date filters against
 * @param visibleFilters - Visible filters the alert stored with its filters
 * @param commonDateFilter - The common date filter the alert recorded, absent for an alert saved before it did
 *
 * @internal
 */
export function getDashboardFiltersOnly(
    filters: IFilter[],
    insight: IInsight,
    widget: IInsightWidget,
    dashboardFilters: FilterContextItem[],
    visibleFilters?: IAutomationVisibleFilter[],
    commonDateFilter?: IAutomationCommonDateFilter,
) {
    // Remove specific alert filters.
    const withoutAlertFilters = removeAlertFilters(filters);

    // Remove insight specific attribute filters from the list of filters.
    const withoutInsightAttributeFilters = removeInsightAttributeFilters(withoutAlertFilters, insight);

    // Remove insight specific MVFs from the list of filters.
    const withoutInsightMVFs = removeInsightMVFs(withoutInsightAttributeFilters, insight);

    // If widget has ignored date filter, remove date filter(s) - they originate from the insight, otherwise, it's the dashboard date filter, so keep it.
    const withoutInsightDateFilters = removeDateFiltersIfDateFilterIsIgnored(withoutInsightMVFs, widget);

    const matchedDashboardDateFilters = new Map(
        withoutInsightDateFilters
            .filter(isDateFilterOfAnyType)
            .map((f) => [f, findDashboardDateFilter(f, dashboardFilters, widget)]),
    );
    const isCommonDateFilter = commonDateFilter
        ? (f: DateFilterOfAnyType) =>
              !commonDateFilter.isAllTimeDateFilter &&
              commonDateFilter.localIdentifier !== undefined &&
              filterLocalIdentifier(f) === commonDateFilter.localIdentifier
        : guessCommonDateFilter(matchedDashboardDateFilters, widget, visibleFilters, dashboardFilters);

    return _compact(
        withoutInsightDateFilters.map((f) => {
            if (!isDateFilterOfAnyType(f)) {
                return f;
            }
            if (isCommonDateFilter(f)) {
                return withoutDataSet(f);
            }
            // A period made from none is the insight's own. Other kinds stay as before: an alert saved
            // before date filters had local identifiers stores them without one.
            return isParameterizedDateFilter(f) && !matchedDashboardDateFilters.get(f) ? undefined : f;
        }),
    ) as IDashboardFilter[];
}

/**
 * Which stored date filter is the common date filter, for an alert saved before it recorded that: the one made
 * from the dashboard's common date filter, or one on the widget's date data set made from none.
 */
function guessCommonDateFilter(
    matchedDashboardDateFilters: Map<DateFilterOfAnyType, DashboardDateFilterOfAnyType | undefined>,
    widget: IInsightWidget,
    visibleFilters: IAutomationVisibleFilter[] | undefined,
    dashboardFilters: FilterContextItem[],
) {
    const hasCommonDateFilter =
        [...matchedDashboardDateFilters.values()].some(isDashboardCommonDateFilterOfAnyType) ||
        wasCommonDateFilterAllTime(visibleFilters, dashboardFilters);

    return (f: DateFilterOfAnyType) => {
        const dashboardDateFilter = matchedDashboardDateFilters.get(f);
        if (dashboardDateFilter) {
            return isDashboardCommonDateFilterOfAnyType(dashboardDateFilter);
        }
        // All time leaves the common date filter out of the filter context, and setting it again gives it a
        // new local identifier. So one on the widget's date data set is the common date filter: the alert
        // never stores the insight's own there, the common date filter replaces it. Unless the alert's common
        // date filter is accounted for, as then it is a filter that left the dashboard.
        return !hasCommonDateFilter && areObjRefsEqual(filterObjRef(f), widget.dateDataSet);
    };
}

/**
 * The dashboard date filter a stored date filter was made from: the one with its local identifier, or, when
 * neither has one, the one on its date data set, the widget's for the common date filter. The insight
 * cannot tell: its date filter on the same data set looks the same whether the stored one is its own or
 * the dashboard's.
 */
function findDashboardDateFilter(
    filter: DateFilterOfAnyType,
    dashboardFilters: FilterContextItem[],
    widget: IInsightWidget,
): DashboardDateFilterOfAnyType | undefined {
    const localIdentifier = filterLocalIdentifier(filter);
    return dashboardFilters.filter(isDashboardDateFilterOfAnyType).find((dateFilter) => {
        const dashboardLocalIdentifier = dashboardFilterLocalIdentifier(dateFilter);
        return localIdentifier || dashboardLocalIdentifier
            ? localIdentifier === dashboardLocalIdentifier
            : areObjRefsEqual(dashboardFilterObjRef(dateFilter) ?? widget.dateDataSet, filterObjRef(filter));
    });
}

/**
 * Whether the alert's common date filter was All time when it was saved. The alert stores no All time filter,
 * only its visible filters mark one, and one that is no dashboard date filter with dimension was the common
 * date filter.
 */
function wasCommonDateFilterAllTime(
    visibleFilters: IAutomationVisibleFilter[] | undefined,
    dashboardFilters: FilterContextItem[],
) {
    return (visibleFilters ?? []).some(
        ({ localIdentifier, isAllTimeDateFilter }) =>
            isAllTimeDateFilter &&
            !dashboardFilters.some(
                (filter) =>
                    isDashboardDateFilterWithDimensionOfAnyType(filter) &&
                    dashboardFilterLocalIdentifier(filter) === localIdentifier,
            ),
    );
}

function withoutDataSet(f: DateFilterOfAnyType) {
    if (isRelativeDateFilter(f)) {
        return _omit(f, "relativeDateFilter.dataSet");
    } else if (isAbsoluteGranularityDateFilter(f)) {
        return _omit(f, "absoluteGranularityDateFilter.dataSet");
    } else if (isAbsoluteDateFilter(f)) {
        return _omit(f, "absoluteDateFilter.dataSet");
    }
    return _omit(f, "parameterizedDateFilter.dataSet");
}

/**
 * Remove alert filters (these that are set during creation of the alert sliced by attribute) from the list of filters.
 * These filters can be recognized by the fact that they do not have filter objRef (they have localIdentifier only).
 * MVFs and ranking filters are not the concern of this function — filterObjRef returns undefined for them,
 * so they are passed through and filtered by later steps.
 * @internal
 */
function removeAlertFilters(filters: IFilter[]) {
    return filters?.filter((f) => {
        if (isMeasureValueFilter(f) || isRankingFilter(f)) {
            return true;
        }
        const objRef = filterObjRef(f);
        return !!objRef;
    });
}

/**
 * Remove insight specific attribute filters from the list of filters
 * These filters can be recognized by matching them against insight filters and their local identifiers.
 */
export function removeInsightAttributeFilters(filters: IFilter[], insight: IInsightDefinition) {
    return removeFiltersByLocalIdentifier(filters, insightFilters(insight).filter(isAttributeFilter));
}

/**
 * Remove insight specific measure value filters from the list of filters.
 * These filters can be recognized by matching them against insight filters and their local identifiers.
 */
export function removeInsightMVFs(filters: IFilter[], insight: IInsightDefinition) {
    return removeFiltersByLocalIdentifier(filters, insightFilters(insight).filter(isMeasureValueFilter));
}

/**
 * Removes the filters whose local identifier matches one of the given filters.
 * A filter without a local identifier matches nothing, so it is always kept.
 */
function removeFiltersByLocalIdentifier(filters: IFilter[], toRemove: IFilter[]) {
    const localIdentifiers = new Set(toRemove.map(filterLocalIdentifier).filter(Boolean));

    return filters.filter((f) => {
        const localIdentifier = filterLocalIdentifier(f);
        return !localIdentifier || !localIdentifiers.has(localIdentifier);
    });
}

/**
 * Remove date filters if widget date filter is ignored.
 * If widget date filter is not ignored, date filter provided to the alert execution is the dashboard date filter.
 */
function removeDateFiltersIfDateFilterIsIgnored(filters: IFilter[], widget: IInsightWidget) {
    const isDateIgnored = !widget.dateDataSet;

    // If widget has ignored date filter, remove it
    return isDateIgnored ? filters.filter((f) => !isDateFilterOfAnyType(f)) : filters;
}

function isFilterContextItemCompatibleWithSelectionType(
    filter: FilterContextItem,
    selectionTypeMap?: Map<string, DashboardAttributeFilterSelectionType | undefined>,
    dashboardFilters?: FilterContextItem[],
): boolean {
    if (!isDashboardAttributeFilterItem(filter)) {
        return true;
    }

    const localIdentifier = dashboardFilterLocalIdentifier(filter);
    if (!localIdentifier) {
        return true;
    }

    const configuredSelectionType = selectionTypeMap?.get(localIdentifier);
    const filterType = isDashboardAttributeFilter(filter) ? "list" : "text";

    // Look up the corresponding filter in the dashboard's filter context to get its selection mode
    const dashboardFilter = dashboardFilters?.find(
        (f) => dashboardFilterLocalIdentifier(f) === localIdentifier,
    );

    const singleSelectionDefault =
        dashboardFilter &&
        isDashboardAttributeFilter(dashboardFilter) &&
        isSingleSelectionFilter(dashboardFilter)
            ? "list"
            : undefined;

    return isFilterTypeCompatibleWithSelectionType(
        filterType,
        configuredSelectionType,
        singleSelectionDefault,
    );
}

function resolveSelectionTypeMapForActiveTab(
    selectionTypeMapByTab: ReturnType<typeof selectAttributeFilterConfigsSelectionTypeMapByTab>,
    selectionTypeMap: ReturnType<typeof selectAttributeFilterConfigsSelectionTypeMap>,
    activeTabLocalIdentifier?: string,
) {
    if (activeTabLocalIdentifier && selectionTypeMapByTab[activeTabLocalIdentifier]) {
        return selectionTypeMapByTab[activeTabLocalIdentifier];
    }

    return selectionTypeMap;
}
