// (C) 2026 GoodData Corporation

import { useEffect, useMemo, useState } from "react";

import {
    type FilterContextItem,
    type IAutomationMetadataObject,
    type IInsight,
    type IWidget,
} from "@gooddata/sdk-model";
import { fillMissingTitles } from "@gooddata/sdk-ui";

import { useAlertingDialogContext } from "../../contexts/AlertingDialogContext.js";
import { useAutomationsContext } from "../../contexts/AutomationsContext.js";
import { useAttributeValuesFromExecResults } from "../hooks/useAttributeValuesFromExecResults.js";
import { getAlertExecutionFilters } from "../utils/convertors.js";
import { getMeasureFormatsFromExecution } from "../utils/getters.js";
import {
    getAlertPeriodFilterLimit,
    getSupportedInsightAttributesByInsight,
    getSupportedInsightMeasuresByInsight,
} from "../utils/items.js";

import { type IAlertSupportedMetrics } from "./types.js";

export interface IUseAlertSupportedMetricsProps {
    insight?: IInsight;
    widget?: IWidget;
    alertToEdit?: IAutomationMetadataObject;
    /**
     * The dashboard filters selected in the dialog, which the alert runs with. Without them the
     * dashboard's filters available to automations are taken.
     */
    selectedFilters?: FilterContextItem[];
}

/**
 * Derives which measures and attributes the alerting dialog may offer for the current widget: it
 * resolves the effective insight and its execution result, then narrows the catalog down to the
 * metrics alerting actually supports.
 *
 * `execResult` and `effectiveInsight` stay internal — they are implementation detail rather than part
 * of the returned contract.
 *
 * @internal
 */
export function useAlertSupportedMetrics({
    insight,
    widget,
    alertToEdit,
    selectedFilters,
}: IUseAlertSupportedMetricsProps): IAlertSupportedMetrics {
    const { locale, separators, catalogDateDatasets, catalogAttributes, availableFilters, parameters } =
        useAutomationsContext();

    const { executionResultByRef, hiddenFilters, commonDateFilterId } = useAlertingDialogContext();

    const execResult = executionResultByRef(widget?.ref);

    const [effectiveInsight, setEffectiveInsight] = useState<IInsight | undefined>(insight);

    useEffect(() => {
        if (insight) {
            void fillMissingTitles(insight, locale, 9999).then(setEffectiveInsight);
        }
    }, [insight, locale]);

    const measureFormatMap = useMemo(() => {
        return getMeasureFormatsFromExecution(execResult?.executionResult);
    }, [execResult?.executionResult]);

    // the widget the alert is saved with: an edited alert keeps its own, found on the dashboard or not
    const withoutWidget = !(alertToEdit ? alertToEdit.metadata?.widget : widget?.localIdentifier);

    // the same merge the alert runs with: a dashboard date filter on the insight's date data set,
    // All time included, replaces the insight's own period
    const periodFilterLimit = getAlertPeriodFilterLimit(
        getAlertExecutionFilters(
            selectedFilters ?? availableFilters,
            hiddenFilters,
            widget,
            insight,
            commonDateFilterId,
            withoutWidget,
        ),
        parameters.dateRangeCatalog,
    );

    const supportedMeasures = useMemo(
        () =>
            getSupportedInsightMeasuresByInsight(
                effectiveInsight,
                catalogDateDatasets,
                alertToEdit,
                periodFilterLimit,
            ),
        [effectiveInsight, catalogDateDatasets, alertToEdit, periodFilterLimit],
    );

    const supportedAttributes = useMemo(
        () =>
            getSupportedInsightAttributesByInsight(
                insight,
                catalogAttributes,
                catalogDateDatasets,
                alertToEdit,
            ),
        [insight, catalogDateDatasets, catalogAttributes, alertToEdit],
    );

    // element values of numeric computed attributes are offered formatted, as the widget shows them
    const { isResultLoading, getAttributeValues, getMetricValue } = useAttributeValuesFromExecResults(
        execResult,
        { separators },
    );

    return {
        measureFormatMap,
        supportedMeasures,
        supportedAttributes,
        isResultLoading,
        getAttributeValues,
        getMetricValue,
    };
}
