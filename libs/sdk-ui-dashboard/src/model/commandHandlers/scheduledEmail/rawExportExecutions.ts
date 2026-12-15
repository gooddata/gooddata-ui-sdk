// (C) 2021-2026 GoodData Corporation

import { type SagaIterator } from "redux-saga";
import { call, select } from "redux-saga/effects";

import {
    type AutomationRawExportExecutions,
    type IAutomationRawExportExecution,
} from "@gooddata/sdk-backend-spi";
import {
    type IAutomationMetadataObjectDefinition,
    type IExportDefinitionVisualizationObjectRequestPayload,
    type IFilter,
    type IInsight,
    dashboardFilterLocalIdentifier,
    defSetExecConfig,
    defWithDimensions,
    defaultDimensionsGenerator,
    idRef,
    insightRef,
    insightSetFilters,
    isDashboardCommonDateFilterOfAnyType,
    isInsightWidget,
    isWidget,
    newDefForInsight,
} from "@gooddata/sdk-model";
import {
    fillMissingTitles,
    resolveDefaultDisplayFormRefForDisplayForm,
    resolveMessages,
} from "@gooddata/sdk-ui";

import { queryWithInsight, queryWithInsightAcrossTabs } from "../../queryServices/queryWidgetFilters.js";
import { selectCatalogAttributesWithComputed } from "../../store/catalog/catalogSelectors.js";
import { selectLocale, selectSettings } from "../../store/config/configSelectors.js";
import { selectExecutionResultByRef } from "../../store/executionResults/executionResultsSelectors.js";
import {
    selectAutomationCommonDateFilterId,
    selectAutomationFiltersByTab,
} from "../../store/filtering/dashboardFilterSelectors.js";
import {
    selectInsightByRef,
    selectInsightByWidgetRef,
    selectRawExportOverridesForInsight,
} from "../../store/insights/insightsSelectors.js";
import { selectPreloadedAttributesWithReferences } from "../../store/tabs/filterContext/filterContextSelectors.js";
import { selectAllTabsWidgetContexts, selectWidgetByRef } from "../../store/tabs/layout/layoutSelectors.js";
import {
    selectEffectiveParameterValuesForWidget,
    selectReferencedInsightParameterValuesForWidget,
} from "../../store/tabs/parameters/parametersSelectors.js";
import { type DashboardContext } from "../../types/commonTypes.js";
import { type ExtendedDashboardWidget } from "../../types/layoutTypes.js";
import { prepareGeoRawExportDefinition } from "../common/prepareGeoRawExportDefinition.js";

import { prepareCsvRawExecutionDefinition } from "./csvRawExecutionDefinition.js";

/**
 * Prepares the execution and the title overrides of the first raw CSV export of each widget, by the widget
 * identifier. An export with no widget gets none (the backend keeps its stored one), and neither does one
 * of a widget outside `widgetIds`. A widget counts as available on any tab of the dashboard, with
 * `openTabOnly` on the open tab only. With `skipUnavailableWidgets` an export of an unavailable widget
 * gets none either; otherwise that one fails.
 */
export function* prepareRawExportExecutions(
    ctx: DashboardContext,
    exportDefinitions: IAutomationMetadataObjectDefinition["exportDefinitions"],
    {
        skipUnavailableWidgets = false,
        openTabOnly = false,
        widgetIds,
    }: { skipUnavailableWidgets?: boolean; openTabOnly?: boolean; widgetIds?: string[] } = {},
): SagaIterator<AutomationRawExportExecutions> {
    const executionsByWidget = new Map<string, IAutomationRawExportExecution | undefined>();

    for (const { requestPayload } of exportDefinitions ?? []) {
        if (requestPayload.format !== "CSV_RAW") {
            continue;
        }
        const widgetId = requestPayload.content.widget;
        if (!widgetId || executionsByWidget.has(widgetId) || widgetIds?.includes(widgetId) === false) {
            continue;
        }
        const execution: IAutomationRawExportExecution | undefined = yield call(
            prepareRawExportExecution,
            ctx,
            requestPayload,
            widgetId,
            skipUnavailableWidgets,
            openTabOnly,
        );
        executionsByWidget.set(widgetId, execution);
    }

    return Object.fromEntries(
        [...executionsByWidget].flatMap(([widgetId, execution]) =>
            execution ? [[widgetId, execution]] : [],
        ),
    );
}

interface IRawExportWidget {
    widget: ExtendedDashboardWidget | undefined;
    insight: IInsight | undefined;
    /**
     * Local identifier of the widget's tab; undefined when the widget is on no tab.
     */
    tabId: string | undefined;
    /**
     * Whether the widget was found on a tab other than the open one.
     */
    isOnAnotherTab: boolean;
    commonDateFilterId: string | undefined;
}

/**
 * Finds the widget of a raw CSV export on the open tab, else on the other tabs of the dashboard, with the
 * insight and the common date filter of its tab.
 */
function* selectRawExportWidget(widgetId: string, openTabOnly: boolean): SagaIterator<IRawExportWidget> {
    const ref = idRef(widgetId);
    const openTabWidget: ReturnType<ReturnType<typeof selectWidgetByRef>> = yield select(
        selectWidgetByRef(ref),
    );
    const widgetContexts: ReturnType<typeof selectAllTabsWidgetContexts> =
        yield select(selectAllTabsWidgetContexts);
    const widgetContext = widgetContexts.find((context) => context.widget.identifier === widgetId);
    const tabId = widgetContext?.tab.localIdentifier;

    if (openTabWidget || openTabOnly || !widgetContext) {
        const insight: ReturnType<ReturnType<typeof selectInsightByWidgetRef>> = yield select(
            selectInsightByWidgetRef(ref),
        );
        const commonDateFilterId: ReturnType<typeof selectAutomationCommonDateFilterId> = yield select(
            selectAutomationCommonDateFilterId,
        );
        return { widget: openTabWidget, insight, tabId, isOnAnotherTab: false, commonDateFilterId };
    }

    const { widget } = widgetContext;
    const insight: IInsight | undefined = isInsightWidget(widget)
        ? yield select(selectInsightByRef(widget.insight))
        : undefined;
    const filtersByTab: ReturnType<typeof selectAutomationFiltersByTab> = yield select(
        selectAutomationFiltersByTab,
    );
    const commonDateFilter = filtersByTab
        .find((tab) => tab.tabId === tabId)
        ?.allFilters.find(isDashboardCommonDateFilterOfAnyType);
    return {
        widget,
        insight,
        tabId,
        isOnAnotherTab: true,
        commonDateFilterId: commonDateFilter && dashboardFilterLocalIdentifier(commonDateFilter),
    };
}

function* prepareRawExportExecution(
    ctx: DashboardContext,
    csvRawRequest: IExportDefinitionVisualizationObjectRequestPayload,
    widgetId: string,
    skipUnavailableWidget: boolean,
    openTabOnly: boolean,
): SagaIterator<IAutomationRawExportExecution | undefined> {
    const ref = idRef(widgetId);
    const { widget, insight, tabId, isOnAnotherTab, commonDateFilterId }: IRawExportWidget = yield call(
        selectRawExportWidget,
        widgetId,
        openTabOnly,
    );
    // a result of a widget on another tab is as old as the last visit of that tab, so it is not used
    const executionEnvelope: ReturnType<ReturnType<typeof selectExecutionResultByRef>> = isOnAnotherTab
        ? undefined
        : yield select(selectExecutionResultByRef(ref));

    let executionDefinition = executionEnvelope?.executionResult?.definition;

    const insightParameterValues: ReturnType<
        ReturnType<typeof selectReferencedInsightParameterValuesForWidget>
    > = yield select(selectReferencedInsightParameterValuesForWidget(ref));

    const locale = yield select(selectLocale);
    const messages = yield call(resolveMessages, locale);
    const lookupInsight = insight ? yield select(selectInsightByRef(insightRef(insight))) : undefined;
    const filledInsight = lookupInsight
        ? yield call(fillMissingTitles, lookupInsight, locale, messages)
        : undefined;

    // Without an execution result (the widget shows "no data"), build it as the widget rendering does.
    if (!executionDefinition && lookupInsight && isWidget(widget)) {
        const resolvedFilters: IFilter[] = yield call(
            isOnAnotherTab ? queryWithInsightAcrossTabs : queryWithInsight,
            ctx,
            widget,
            lookupInsight,
        );
        const insightWithResolvedFilters = insightSetFilters(lookupInsight, resolvedFilters);
        executionDefinition = defWithDimensions(
            newDefForInsight(ctx.workspace, insightWithResolvedFilters),
            defaultDimensionsGenerator,
        );
        // the values the widget renders with on its tab; the stored parameters of the export go on top
        const parameterValues: ReturnType<ReturnType<typeof selectEffectiveParameterValuesForWidget>> =
            isOnAnotherTab ? yield select(selectEffectiveParameterValuesForWidget(ref)) : [];
        if (parameterValues.length > 0) {
            executionDefinition = defSetExecConfig(executionDefinition, {
                ...executionDefinition.executionConfig,
                parameterValues,
            });
        }
    }

    if (skipUnavailableWidget && (!executionDefinition || !widget)) {
        return undefined;
    }
    if (!executionDefinition) {
        throw new Error("CSV raw widget attachment requires an available execution.");
    }
    if (!widget) {
        throw new Error("CSV raw widget attachment requires an available widget.");
    }

    const executionDefinitionWithFilters = prepareCsvRawExecutionDefinition({
        executionDefinition,
        csvRawRequest,
        insight,
        insightParameterValues,
        widget,
        commonDateFilterId,
        tabId,
    });
    const settings = yield select(selectSettings);
    const catalogAttributes = yield select(selectCatalogAttributesWithComputed);
    const preloadedAttributesWithReferences = yield select(selectPreloadedAttributesWithReferences);
    const preparedGeoRawExport =
        lookupInsight && filledInsight
            ? prepareGeoRawExportDefinition({
                  baseExecutionDefinition: executionDefinitionWithFilters,
                  sourceInsight: lookupInsight,
                  filledInsight,
                  workspace: ctx.workspace,
                  settings,
                  resolveDefaultDisplayFormRef: (displayFormRef) =>
                      resolveDefaultDisplayFormRefForDisplayForm(
                          displayFormRef,
                          catalogAttributes,
                          preloadedAttributesWithReferences,
                      ),
              })
            : undefined;
    const overridesInsight = preparedGeoRawExport?.filledInsight ?? filledInsight;
    const overrides: ReturnType<ReturnType<typeof selectRawExportOverridesForInsight>> = overridesInsight
        ? yield select(selectRawExportOverridesForInsight(overridesInsight))
        : undefined;

    return {
        execution: preparedGeoRawExport?.executionDefinition ?? executionDefinitionWithFilters,
        overrides,
    };
}
