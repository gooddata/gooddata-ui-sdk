// (C) 2026 GoodData Corporation

import { useCallback, useMemo, useState } from "react";

import { useIntl } from "react-intl";
import { useDispatch } from "react-redux";

import { DefaultLocale, type IInsight, isLocale } from "@gooddata/sdk-model";
import {
    ErrorCodes,
    ErrorComponent,
    type GoodDataSdkError,
    type IDrillEvent,
    type ILoadingState,
    LoadingComponent,
    IntlWrapper as SdkUiIntlWrapper,
    newErrorMapping,
} from "@gooddata/sdk-ui";
import { InsightRenderer, convertInsightToTableDefinition } from "@gooddata/sdk-ui-ext";
import { useAgGridToken } from "@gooddata/sdk-ui-pivot/next";
import { ScopedThemeProvider, useTheme } from "@gooddata/sdk-ui-theme-provider";
import { _isEqual } from "@gooddata/util";

import { mapVisualizationAnomalyDetectionToChartConfig } from "../../../anomalyDetection/anomalyDetectionMapping.js";
import { mapVisualizationClusteringToChartConfig } from "../../../clustering/clusteringMapping.js";
import { mapVisualizationForecastToChartConfig } from "../../../forecast/forecastMapping.js";
import { getKdaDrillCombinations, getKdaDrillableItems } from "../../../keyDriverAnalysis/drilling.js";
import {
    saveVisualisationRenderStatusAction,
    visualizationErrorAction,
} from "../../../store/messages/messagesSlice.js";
import { storeKdaReturnFocusFromDrillContext } from "../../../utils/kdaReturnFocus.js";
import { type IGenAIAssistantConversationVisualisationProps } from "../../customized/types.js";

import { isViewableError } from "./utils/errors.js";

const visualizationTooltipOptions = {
    tooltip: {
        className: "gd-gen-ai-chat__vis_tooltip",
    },
};

const legendTooltipOptions = {
    legend: {
        position: "top",
        responsive: "autoPositionWithPopup" as const,
    },
};

const defaultsChartOptions = {
    enableChartSorting: true,
    enableReversedStacking: true,
    enableSeparateTotalLabels: true,
};

function VisualizationError({ error, locale }: { error: GoodDataSdkError; locale: string }) {
    return (
        <SdkUiIntlWrapper locale={locale}>
            <VisualizationErrorContent error={error} />
        </SdkUiIntlWrapper>
    );
}

function VisualizationErrorContent({ error }: { error: GoodDataSdkError }) {
    const intl = useIntl();
    const errorMapping = useMemo(() => newErrorMapping(intl), [intl]);
    const errorProps =
        errorMapping[error.seType] ??
        errorMapping[error.getMessage()] ??
        errorMapping[ErrorCodes.UNKNOWN_ERROR];

    return <ErrorComponent code={error.seType} {...errorProps} />;
}

function analyticsConfigFor(insight: IInsight["insight"]) {
    const controls = insight.properties["controls"];

    if (insight.visualizationUrl === "local:line") {
        const forecast = mapVisualizationForecastToChartConfig(controls);
        const anomalies = mapVisualizationAnomalyDetectionToChartConfig(controls);

        return {
            ...(forecast ? { forecast } : {}),
            ...(anomalies ? { anomalies } : {}),
        };
    }

    if (insight.visualizationUrl === "local:scatter") {
        const clustering = mapVisualizationClusteringToChartConfig(controls);

        return clustering ? { clustering } : {};
    }

    return {};
}

export type ConversationVisualisationProps = IGenAIAssistantConversationVisualisationProps;

export function ConversationVisualisation({
    message,
    colorPalette,
    separators,
    visualization,
    execConfig,
    settings,
    agGridToken,
    isTable,
    onVisualisationError,
    onVisualisationSuccess,
    onDrillFired,
    enableDrilling = true,
    enableChangeAnalysis = false,
    enableSecondGranularities = false,
    enableAccessibleChartTooltip = false,
}: ConversationVisualisationProps) {
    const intl = useIntl();
    const dispatch = useDispatch();
    const resolvedAgGridToken = useAgGridToken(agGridToken);
    const kpiTheme = useKpiTheme();
    const [renderError, setRenderError] = useState<{
        error: GoodDataSdkError;
        insight: IInsight;
    }>();
    const [loadingState, setLoadingState] = useState<{ insight: IInsight; isLoading: boolean }>();

    const insight = useMemo(() => {
        const originalInsight = { insight: visualization.insight };

        return isTable ? convertInsightToTableDefinition(originalInsight, { settings }) : originalInsight;
    }, [isTable, settings, visualization.insight]);

    const config = useMemo(() => {
        const commonConfig = {
            ...defaultsChartOptions,
            ...visualizationTooltipOptions,
            ...legendTooltipOptions,
            separators,
            enableAccessibleTooltip: enableAccessibleChartTooltip,
            cooperativeGestures: true,
            agGridToken: resolvedAgGridToken,
        };

        return {
            ...commonConfig,
            ...(isTable ? {} : analyticsConfigFor(visualization.insight)),
        };
    }, [enableAccessibleChartTooltip, isTable, resolvedAgGridToken, separators, visualization.insight]);

    const drillableItems = useMemo(() => {
        const items = getKdaDrillableItems(
            { insight: visualization.insight },
            enableDrilling && enableChangeAnalysis,
            enableSecondGranularities,
        );
        return items.length ? items : undefined;
    }, [enableChangeAnalysis, visualization, enableDrilling, enableSecondGranularities]);

    const handleSdkError = useCallback(
        (error: GoodDataSdkError) => {
            if (!visualization) {
                return;
            }

            setRenderError({ error, insight });

            // Error callback
            onVisualisationError?.(error);

            dispatch(
                visualizationErrorAction({
                    errorType: error.seType,
                    errorMessage: error.getMessage(),
                }),
            );

            switch (error.seType) {
                case "NO_DATA":
                    dispatch(
                        saveVisualisationRenderStatusAction({
                            visualizationId: visualization.insight.identifier,
                            assistantMessageId: message.localId,
                            status: "NO_DATA",
                        }),
                    );
                    break;
                case "DATA_TOO_LARGE_TO_COMPUTE":
                case "DATA_TOO_LARGE_TO_DISPLAY":
                    dispatch(
                        saveVisualisationRenderStatusAction({
                            visualizationId: visualization.insight.identifier,
                            assistantMessageId: message.localId,
                            status: "TOO_MANY_DATA_POINTS",
                        }),
                    );
                    break;
                default:
                    dispatch(
                        saveVisualisationRenderStatusAction({
                            visualizationId: visualization.insight.identifier,
                            assistantMessageId: message.localId,
                            status: "UNEXPECTED_ERROR",
                        }),
                    );
                    break;
            }
        },
        [visualization, insight, dispatch, onVisualisationError, message.localId],
    );
    const handleLoadingChanged = useCallback(
        (loadingState: ILoadingState) => {
            setLoadingState({ insight, isLoading: loadingState.isLoading });
            if (renderError?.insight === insight) {
                return;
            }
            if (!loadingState.isLoading && visualization?.insight?.visualizationUrl === "local:repeater") {
                onVisualisationSuccess?.();
                dispatch(
                    saveVisualisationRenderStatusAction({
                        visualizationId: visualization.insight.identifier,
                        assistantMessageId: message.localId,
                        status: "SUCCESSFUL",
                    }),
                );
            }
        },
        [dispatch, renderError, insight, visualization, message.localId, onVisualisationSuccess],
    );
    const handleSuccess = useCallback(() => {
        if (!visualization) {
            return;
        }
        onVisualisationSuccess?.();
        dispatch(
            saveVisualisationRenderStatusAction({
                visualizationId: visualization.insight.identifier,
                assistantMessageId: message.localId,
                status: "SUCCESSFUL",
            }),
        );
    }, [dispatch, visualization, message.localId, onVisualisationSuccess]);
    const handlerDrill = useCallback(
        (event: IDrillEvent) => {
            storeKdaReturnFocusFromDrillContext(event.drillContext);
            const keyDriverData = getKdaDrillCombinations(event, enableSecondGranularities);
            if (keyDriverData.length === 0) {
                onDrillFired?.(null);
            } else {
                onDrillFired?.({ keyDriverData, event });
            }
        },
        [onDrillFired, enableSecondGranularities],
    );

    const locale = isLocale(intl.locale) ? intl.locale : DefaultLocale;
    const currentError = renderError?.insight === insight ? renderError.error : undefined;
    const isLoading =
        !loadingState || !isSameRenderedInsight(loadingState.insight, insight) || loadingState.isLoading;
    const showLoading = isLoading && !currentError && insight.insight.visualizationUrl !== "local:table";

    if (currentError && !isViewableError(currentError)) {
        return <VisualizationError error={currentError} locale={locale} />;
    }

    return (
        <ScopedThemeProvider theme={kpiTheme}>
            <div className="gd-gen-ai-chat__conversation__visualization__renderer">
                {showLoading ? (
                    <div className="gd-gen-ai-chat__conversation__visualization__loading" role="status">
                        <LoadingComponent />
                    </div>
                ) : null}
                <InsightRenderer
                    insight={insight}
                    locale={locale}
                    settings={settings}
                    colorPalette={colorPalette}
                    config={config}
                    drillableItems={drillableItems}
                    onDrill={handlerDrill}
                    onError={handleSdkError}
                    onLoadingChanged={handleLoadingChanged}
                    onExportReady={handleSuccess}
                    execConfig={execConfig}
                />
            </div>
        </ScopedThemeProvider>
    );
}

function isSameRenderedInsight(prev: IInsight, next: IInsight) {
    const { identifier, title } = next.insight;
    return prev === next || _isEqual({ ...prev.insight, identifier, title }, next.insight);
}

function useKpiTheme() {
    const theme = useTheme();

    return useMemo(
        () => ({
            ...theme,
            kpi: {
                ...theme?.kpi,
                primaryMeasureColor:
                    theme?.dashboards?.content?.widget?.title?.color ?? theme?.palette?.complementary?.c8,
                secondaryInfoColor:
                    theme?.dashboards?.content?.widget?.title?.color ?? theme?.palette?.complementary?.c8,
            },
        }),
        [theme],
    );
}
