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
    defWithDimensions,
    defaultDimensionsGenerator,
    idRef,
    insightRef,
    insightSetFilters,
    isWidget,
    newDefForInsight,
} from "@gooddata/sdk-model";
import {
    fillMissingTitles,
    resolveDefaultDisplayFormRefForDisplayForm,
    resolveMessages,
} from "@gooddata/sdk-ui";

import { queryWithInsight } from "../../queryServices/queryWidgetFilters.js";
import { selectCatalogAttributesWithComputed } from "../../store/catalog/catalogSelectors.js";
import { selectLocale, selectSettings } from "../../store/config/configSelectors.js";
import { selectExecutionResultByRef } from "../../store/executionResults/executionResultsSelectors.js";
import { selectAutomationCommonDateFilterId } from "../../store/filtering/dashboardFilterSelectors.js";
import {
    selectInsightByRef,
    selectInsightByWidgetRef,
    selectRawExportOverridesForInsight,
} from "../../store/insights/insightsSelectors.js";
import { selectPreloadedAttributesWithReferences } from "../../store/tabs/filterContext/filterContextSelectors.js";
import { selectWidgetByRef } from "../../store/tabs/layout/layoutSelectors.js";
import { selectReferencedInsightParameterValuesForWidget } from "../../store/tabs/parameters/parametersSelectors.js";
import { type DashboardContext } from "../../types/commonTypes.js";
import { prepareGeoRawExportDefinition } from "../common/prepareGeoRawExportDefinition.js";

import { prepareCsvRawExecutionDefinition } from "./csvRawExecutionDefinition.js";

/**
 * Prepares the execution and the title overrides of the first raw CSV export of each widget, by the widget
 * identifier. An export with no widget gets none (the backend keeps its stored one), and neither does one
 * of a widget outside `widgetIds`. With `skipUnavailableWidgets` an export whose widget is not on the open
 * tab gets none either; otherwise that one fails.
 */
export function* prepareRawExportExecutions(
    ctx: DashboardContext,
    exportDefinitions: IAutomationMetadataObjectDefinition["exportDefinitions"],
    {
        skipUnavailableWidgets = false,
        widgetIds,
    }: { skipUnavailableWidgets?: boolean; widgetIds?: string[] } = {},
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
        );
        executionsByWidget.set(widgetId, execution);
    }

    return Object.fromEntries(
        [...executionsByWidget].flatMap(([widgetId, execution]) =>
            execution ? [[widgetId, execution]] : [],
        ),
    );
}

function* prepareRawExportExecution(
    ctx: DashboardContext,
    csvRawRequest: IExportDefinitionVisualizationObjectRequestPayload,
    widgetId: string,
    skipUnavailableWidget: boolean,
): SagaIterator<IAutomationRawExportExecution | undefined> {
    const ref = idRef(widgetId);
    const executionEnvelope: ReturnType<ReturnType<typeof selectExecutionResultByRef>> = yield select(
        selectExecutionResultByRef(ref),
    );

    let executionDefinition = executionEnvelope?.executionResult?.definition;

    const widget: ReturnType<ReturnType<typeof selectWidgetByRef>> = yield select(selectWidgetByRef(ref));
    const commonDateFilterId: ReturnType<typeof selectAutomationCommonDateFilterId> = yield select(
        selectAutomationCommonDateFilterId,
    );

    const insight: ReturnType<ReturnType<typeof selectInsightByWidgetRef>> = yield select(
        selectInsightByWidgetRef(ref),
    );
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
        const resolvedFilters: IFilter[] = yield call(queryWithInsight, ctx, widget, lookupInsight);
        const insightWithResolvedFilters = insightSetFilters(lookupInsight, resolvedFilters);
        executionDefinition = defWithDimensions(
            newDefForInsight(ctx.workspace, insightWithResolvedFilters),
            defaultDimensionsGenerator,
        );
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
