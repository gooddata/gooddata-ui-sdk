// (C) 2022-2026 GoodData Corporation

import {
    type FilterContextItem,
    type IAlertComparisonOperator,
    type IAutomationAlertCondition,
    type IAutomationAlertTrigger,
    type IAutomationCommonDateFilter,
    type IAutomationMetadataObjectDefinition,
    type IAutomationRecipient,
    type IAutomationSchedule,
    type IAutomationVisibleFilter,
    type IFilter,
    type IInsight,
    type IWidget,
    dashboardFilterLocalIdentifier,
    isDashboardCommonDateFilterOfAnyType,
    isNoopAllTimeDashboardDateFilter,
} from "@gooddata/sdk-model";

import {
    COMMON_DATE_FILTER_FALLBACK_LOCAL_IDENTIFIER,
    ensureCommonDateFilterLocalIdentifier,
} from "../../../../_staging/dashboard/commonDateFilters.js";
import { getAppliedWidgetFilters } from "../../shared/filters/index.js";
import { type AlertMetric } from "../types.js";

import { type IMeasureFormatMap, getMeasureFormat, getMeasureTitle } from "./getters.js";
import { transformAlertExecutionByMetric } from "./transformation.js";

/**
 * @internal
 */
export function createDefaultAlert(
    filters: IFilter[],
    metrics: AlertMetric[],
    measure: AlertMetric | undefined,
    notificationChannelId: string,
    currentUser: IAutomationRecipient,
    measureFormatMap: IMeasureFormatMap,
    comparisonOperator: IAlertComparisonOperator = "GREATER_THAN",
    schedule?: IAutomationSchedule,
    visibleWidgetFilters?: IAutomationVisibleFilter[],
    commonDateFilter?: IAutomationCommonDateFilter,
    widgetLocalId?: string,
    dashboardId?: string,
    widgetName?: string,
    targetTabIdentifier?: string,
    executionTimezone?: string,
): IAutomationMetadataObjectDefinition | undefined {
    if (!measure) {
        return undefined;
    }

    const condition: IAutomationAlertCondition = {
        type: "comparison",
        left: {
            id: measure.measure.measure.localIdentifier,
            format: getMeasureFormat(measure.measure, measureFormatMap),
            title: getMeasureTitle(measure.measure),
        },
        operator: comparisonOperator,
        right: undefined!,
    };
    const execution = {
        attributes: [],
        measures: [measure.measure],
        filters,
        // The alert evaluation service has only the settings hierarchy available; a timezone
        // effective from any other source (view-mode override, browser resolution, dashboard
        // configuration) must be baked into the execution. Downstream transforms spread the
        // execution, so the config survives metric/attribute changes.
        ...(executionTimezone ? { executionConfig: { timezone: executionTimezone } } : {}),
    };
    const trigger: IAutomationAlertTrigger = {
        state: "ACTIVE",
    };

    return {
        type: "automation",
        title: "",
        notificationChannel: notificationChannelId,
        dashboard: dashboardId ? { id: dashboardId } : undefined,
        alert: {
            trigger,
            condition,
            ...transformAlertExecutionByMetric(
                metrics,
                { alert: { execution, condition, trigger } },
                condition,
                measure,
                undefined,
            ),
        },
        ...(schedule ? { schedule } : {}),
        recipients: [currentUser],
        metadata: {
            widget: widgetLocalId,
            visibleFilters: visibleWidgetFilters,
            commonDateFilter,
            ...(targetTabIdentifier ? { targetTabIdentifier } : {}),
        },
        details: {
            widgetName: widgetName,
        },
    };
}

/**
 * The filters an alert runs with: the ones selected in the dialog, the dashboard's hidden ones and the
 * insight's own. The dashboard's common date filter keeps a local identifier in them, its own or, when it has
 * none, the same one every time, which the alert records with {@link getAlertCommonDateFilter}.
 *
 * @internal
 */
export function getAlertExecutionFilters(
    selectedFilters: FilterContextItem[],
    dashboardHiddenFilters: FilterContextItem[],
    widget: IWidget | undefined,
    insight: IInsight | undefined,
    commonDateFilterId: string | undefined,
    withoutWidget = false,
): IFilter[] {
    return getAppliedWidgetFilters(
        ensureCommonDateFilterLocalIdentifier(selectedFilters),
        ensureCommonDateFilterLocalIdentifier(dashboardHiddenFilters),
        widget,
        insight,
        commonDateFilterId ?? COMMON_DATE_FILTER_FALLBACK_LOCAL_IDENTIFIER,
        true,
        withoutWidget,
    );
}

/**
 * The dashboard's common date filter as an alert stores it, from the filters its execution filters are made
 * of. The alert link tells by it the common date filter from another date filter on the widget's date data set.
 *
 * @internal
 */
export function getAlertCommonDateFilter(
    selectedFilters: FilterContextItem[],
    dashboardHiddenFilters: FilterContextItem[],
): IAutomationCommonDateFilter {
    const commonDateFilter = ensureCommonDateFilterLocalIdentifier([
        ...selectedFilters,
        ...dashboardHiddenFilters,
    ]).find(isDashboardCommonDateFilterOfAnyType);
    const localIdentifier = commonDateFilter && dashboardFilterLocalIdentifier(commonDateFilter);
    if (!commonDateFilter || isNoopAllTimeDashboardDateFilter(commonDateFilter)) {
        return { localIdentifier, isAllTimeDateFilter: true };
    }
    return { localIdentifier };
}
