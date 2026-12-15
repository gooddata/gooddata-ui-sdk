// (C) 2024-2026 GoodData Corporation

import { omitBy } from "lodash-es";
import { v4 as uuidv4 } from "uuid";

import {
    type ArithmeticMeasureOperatorEnum,
    type AutomationRawExportAutomationRequest,
    type ComparisonOperatorEnum,
    type JsonApiAutomationIn,
    type JsonApiAutomationInAttributesAlert,
    type JsonApiAutomationInAttributesRawExportsInner,
    type JsonApiAutomationOutAttributes,
    type RelativeOperatorEnum,
} from "@gooddata/api-client-tiger";
import { type AutomationRawExportExecutions } from "@gooddata/sdk-backend-spi";
import {
    type IAutomationAlert,
    type IAutomationMetadataObject,
    type IAutomationMetadataObjectDefinition,
    type IExportDefinitionVisualizationObjectRequestPayload,
    isAutomationExternalUserRecipient,
    isAutomationUserRecipient,
    isExportDefinitionDashboardRequestPayload,
    isExportDefinitionVisualizationObjectRequestPayload,
} from "@gooddata/sdk-model";
import { _isEmpty, _omit } from "@gooddata/util";

import { fixNumber } from "../../utils/fixNumber.js";
import { convertAutomationMetadataToTiger } from "../shared/automationMetadataConverter.js";
import { isFilterContextItems } from "../shared/sdkFilterTypeGuards.js";

import { convertAfmFilters } from "./afm/AfmFiltersConverter.js";
import { convertAttribute } from "./afm/AttributeConverter.js";
import { convertMeasure } from "./afm/MeasureConverter.js";
import { convertParameterValues } from "./afm/toAfmResultSpec.js";
import {
    convertToDashboardTabularExportRequest,
    convertToImageExportRequest,
    convertToRawExportRequest,
    convertToSlidesExportRequest,
    convertToStoredRawExportRequest,
    convertToTabularExportRequest,
    convertToVisualExportRequest,
    convertVisualizationToDashboardTabularExportRequest,
} from "./ExportDefinitionsConverter.js";
import { toDateDataSetQualifier } from "./ObjRefConverter.js";

const rawExportKey = (fileName: string, widget?: string, visualizationObject?: string): string =>
    JSON.stringify([fileName, widget || "", visualizationObject || ""]);

// Each stored raw export is handed out once, to the export definition that was loaded from it.
function storedRawExportLookup(storedRawExports: JsonApiAutomationInAttributesRawExportsInner[] = []) {
    const byKey = new Map<string, AutomationRawExportAutomationRequest[]>();
    storedRawExports.forEach(({ requestPayload }) => {
        const { widget, visualizationObject } = (requestPayload.metadata ?? {}) as {
            widget?: string;
            visualizationObject?: string;
        };
        const key = rawExportKey(requestPayload.fileName, widget, visualizationObject);
        byKey.set(key, [...(byKey.get(key) ?? []), requestPayload]);
    });

    return ({ fileName, content }: IExportDefinitionVisualizationObjectRequestPayload) =>
        byKey.get(rawExportKey(fileName, content.widget, content.visualizationObject))?.shift();
}

// The execution of a widget is `own` only for the first raw export of that widget.
function rawExportExecutionLookup(rawExportExecutions: AutomationRawExportExecutions = {}) {
    const widgetsWithRawExport = new Set<string>();

    return ({ content }: IExportDefinitionVisualizationObjectRequestPayload) => {
        const widget = content.widget ?? "";
        const ofWidget = Object.hasOwn(rawExportExecutions, widget) ? rawExportExecutions[widget] : undefined;
        const own = widgetsWithRawExport.has(widget) ? undefined : ofWidget;
        widgetsWithRawExport.add(widget);

        return { own, ofWidget };
    };
}

function withAutomationDashboard(
    requestPayload: IExportDefinitionVisualizationObjectRequestPayload,
    dashboardId: string | undefined,
): IExportDefinitionVisualizationObjectRequestPayload {
    if (!dashboardId || !requestPayload.content.widget || requestPayload.content.dashboard) {
        return requestPayload;
    }
    return { ...requestPayload, content: { ...requestPayload.content, dashboard: dashboardId } };
}

// A dashboard tabular export keeps only dashboard filters. It loses the execution filters of a tabular export.
function isDashboardTabularExport(
    { content: { widget, dashboard, filters } }: IExportDefinitionVisualizationObjectRequestPayload,
    automationDashboardId: string | undefined,
): boolean {
    return (
        !!widget &&
        !!(dashboard ?? automationDashboardId) &&
        (!filters?.length || isFilterContextItems(filters))
    );
}

/**
 * Whether the automation has a raw export that has no execution of its own among the given ones.
 */
export function hasRawExportWithoutExecution(
    automation: IAutomationMetadataObject | IAutomationMetadataObjectDefinition,
    rawExportExecutions?: AutomationRawExportExecutions,
): boolean {
    const findRawExportExecution = rawExportExecutionLookup(rawExportExecutions);

    return (automation.exportDefinitions ?? []).some(
        ({ requestPayload }) =>
            requestPayload.format === "CSV_RAW" && !findRawExportExecution(requestPayload).own,
    );
}

/**
 * @param automation - automation to convert
 * @param rawExportExecutions - execution and overrides of the first raw export of each widget, by the identifier of the widget
 * @param storedRawExports - raw exports the automation is stored with; a raw export without an execution of its own is saved as stored
 */
export function convertAutomation(
    automation: IAutomationMetadataObject | IAutomationMetadataObjectDefinition,
    rawExportExecutions?: AutomationRawExportExecutions,
    storedRawExports?: JsonApiAutomationInAttributesRawExportsInner[],
): JsonApiAutomationIn {
    const takeStoredRawExport = storedRawExportLookup(storedRawExports);
    const findRawExportExecution = rawExportExecutionLookup(rawExportExecutions);
    const {
        id,
        type,
        description,
        schedule,
        evaluationMode,
        alert,
        tags,
        title,
        recipients,
        details,
        notificationChannel,
        dashboard,
        metadata,
        exportDefinitions,
    } = automation;

    const relationships = omitBy(
        {
            recipients: recipients?.length
                ? {
                      data:
                          recipients
                              ?.filter(isAutomationUserRecipient)
                              .map((r) => ({ type: "user", id: r.id })) ?? [],
                  }
                : undefined,
            notificationChannel: notificationChannel
                ? {
                      data: { type: "notificationChannel", id: notificationChannel },
                  }
                : undefined,
            analyticalDashboard: dashboard
                ? { data: { type: "analyticalDashboard", id: dashboard?.id } }
                : undefined,
        },
        _isEmpty,
    );
    const externalRecipients =
        recipients?.filter(isAutomationExternalUserRecipient).map((r) => ({ email: r.email })) ?? [];

    const hasRelationships = !_isEmpty(relationships);

    const scheduleObj = schedule ? { schedule } : {};
    const evaluationModeObj = evaluationMode ? { evaluationMode } : {};
    const alertObj = alert
        ? {
              alert: convertAlert(alert),
          }
        : {};
    const state = alert ? alert.trigger.state : automation.state;
    const metadataObj = metadata
        ? {
              metadata: convertAutomationMetadataToTiger(metadata),
          }
        : {};

    const {
        tabularExports,
        visualExports,
        imageExports,
        slidesExports,
        dashboardTabularExports,
        rawExports,
    } = (exportDefinitions ?? []).reduce((acc, ed) => {
        switch (ed.requestPayload.format) {
            case "CSV":
                return {
                    ...acc,
                    tabularExports: [
                        ...(acc.tabularExports ?? []),
                        {
                            requestPayload: convertToTabularExportRequest(ed.requestPayload, ed.title),
                        },
                    ],
                };
            case "XLSX": {
                if (
                    isExportDefinitionVisualizationObjectRequestPayload(ed.requestPayload) &&
                    !isDashboardTabularExport(ed.requestPayload, dashboard?.id)
                ) {
                    return {
                        ...acc,
                        tabularExports: [
                            ...(acc.tabularExports ?? []),
                            {
                                requestPayload: convertToTabularExportRequest(ed.requestPayload, ed.title, {
                                    convertDashboardFilters: true,
                                }),
                            },
                        ],
                    };
                }

                const requestPayload = isExportDefinitionDashboardRequestPayload(ed.requestPayload)
                    ? convertToDashboardTabularExportRequest(ed.requestPayload)
                    : convertVisualizationToDashboardTabularExportRequest(
                          withAutomationDashboard(ed.requestPayload, dashboard?.id),
                      );

                return {
                    ...acc,
                    dashboardTabularExports: [
                        ...(acc.dashboardTabularExports ?? []),
                        {
                            requestPayload,
                        },
                    ],
                };
            }
            case "PDF_TABULAR": {
                const requestPayload = convertVisualizationToDashboardTabularExportRequest(
                    withAutomationDashboard(ed.requestPayload, dashboard?.id),
                );

                return {
                    ...acc,
                    dashboardTabularExports: [
                        ...(acc.dashboardTabularExports ?? []),
                        {
                            requestPayload,
                        },
                    ],
                };
            }
            case "PDF":
                return {
                    ...acc,
                    visualExports: [
                        ...(acc.visualExports ?? []),
                        ...(isExportDefinitionDashboardRequestPayload(ed.requestPayload)
                            ? [
                                  {
                                      requestPayload: convertToVisualExportRequest(
                                          ed.requestPayload,
                                          ed.title,
                                      ),
                                  },
                              ]
                            : []),
                    ],
                    slidesExports: [
                        ...(acc.slidesExports ?? []),
                        ...(isExportDefinitionVisualizationObjectRequestPayload(ed.requestPayload)
                            ? [
                                  {
                                      requestPayload: convertToSlidesExportRequest(
                                          ed.requestPayload,
                                          ed.title,
                                      ),
                                  },
                              ]
                            : []),
                    ],
                };
            case "PNG":
                return {
                    ...acc,
                    imageExports: [
                        ...(acc.imageExports ?? []),
                        ...(isExportDefinitionVisualizationObjectRequestPayload(ed.requestPayload)
                            ? [
                                  {
                                      requestPayload: convertToImageExportRequest(
                                          ed.requestPayload,
                                          ed.title,
                                      ),
                                  },
                              ]
                            : []),
                    ],
                };
            case "PPTX":
            case "PDF_SLIDES":
                return {
                    ...acc,
                    slidesExports: [
                        ...(acc.slidesExports ?? []),
                        {
                            requestPayload: convertToSlidesExportRequest(ed.requestPayload, ed.title),
                        },
                    ],
                };
            case "CSV_RAW": {
                const { own, ofWidget } = findRawExportExecution(ed.requestPayload);
                const stored = takeStoredRawExport(ed.requestPayload);

                return {
                    ...acc,
                    rawExports: [
                        ...(acc.rawExports ?? []),
                        {
                            requestPayload:
                                stored && !own
                                    ? convertToStoredRawExportRequest(ed.requestPayload, stored)
                                    : convertToRawExportRequest(
                                          ed.requestPayload,
                                          ofWidget?.execution,
                                          ofWidget?.overrides,
                                      ),
                        },
                    ],
                };
            }
            default:
                return acc;
        }
    }, {} as JsonApiAutomationOutAttributes);

    const attributes = omitBy(
        {
            title,
            description,
            tags,
            details,
            state,
            tabularExports,
            visualExports,
            imageExports,
            slidesExports,
            dashboardTabularExports,
            rawExports,
            externalRecipients,
            ...metadataObj,
            ...scheduleObj,
            ...evaluationModeObj,
            ...alertObj,
        },
        _isEmpty,
    );

    return {
        type,
        id: id ?? uuidv4(),
        attributes,
        ...(hasRelationships
            ? {
                  relationships,
              }
            : {}),
    };
}

export const convertAlert = (alert: IAutomationAlert): JsonApiAutomationInAttributesAlert => {
    const { condition, execution } = alert;

    const { filters: convertedFilters } = convertAfmFilters(execution.measures, execution.filters, true);
    const timezone = execution.executionConfig?.timezone;
    const base = {
        execution: {
            filters: convertedFilters,
            measures: execution.measures.map((measure) => {
                return _omit(convertMeasure(measure), "alias", "format", "title");
            }),
            auxMeasures: execution.auxMeasures?.map((measure) => {
                return _omit(convertMeasure(measure), "alias", "format", "title");
            }),
            attributes: execution.attributes?.map((attribute, i) => {
                return _omit(convertAttribute(attribute, i), "alias");
            }),
            ...(execution.parameters?.length
                ? { parameters: convertParameterValues(execution.parameters) }
                : {}),
        },
        trigger: alert.trigger.mode,
        interval: alert.trigger.interval,
        ...(timezone ? { settings: { timezone } } : {}),
    };

    //comparison
    if (condition.type === "comparison") {
        return {
            condition: {
                comparison: {
                    operator: condition.operator as ComparisonOperatorEnum,
                    left: {
                        localIdentifier: condition.left.id,
                        title: condition.left.title,
                        format: condition.left.format,
                    },
                    right: { value: condition.right },
                },
            },
            ...base,
        };
    }

    //relative
    if (condition.type === "relative") {
        return {
            condition: {
                relative: {
                    operator: condition.operator as RelativeOperatorEnum,
                    measure: {
                        operator: condition.measure.operator as ArithmeticMeasureOperatorEnum,
                        left: {
                            localIdentifier: condition.measure.left.id,
                            title: condition.measure.left.title,
                            format: condition.measure.left.format,
                        },
                        right: {
                            localIdentifier: condition.measure.right.id,
                            title: condition.measure.right.title,
                            format: condition.measure.right.format,
                        },
                    },
                    threshold:
                        condition.measure.operator === "CHANGE"
                            ? {
                                  value: fixNumber(condition.threshold / 100),
                              }
                            : {
                                  value: condition.threshold,
                              },
                },
            },
            ...base,
        };
    }

    //anomaly detection
    if (condition.type === "anomalyDetection") {
        return {
            condition: {
                anomaly: {
                    measure: {
                        localIdentifier: condition.measure.id,
                        title: condition.measure.title,
                        format: condition.measure.format,
                    },
                    sensitivity: condition.sensitivity,
                    granularity: condition.granularity,
                    dataset: toDateDataSetQualifier(condition.dataset),
                },
            },
            ...base,
        };
    }

    throw new Error("Unsupported alert condition type.");
};
