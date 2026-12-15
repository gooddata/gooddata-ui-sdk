// (C) 2020-2026 GoodData Corporation

import { omitBy } from "lodash-es";

import {
    type AutomationRawExportAutomationRequest,
    type DashboardTabularExportRequestV2,
    type ITigerFilter,
    type ITigerFilterContextItem,
    type ImageExportRequest,
    type JsonApiExportDefinitionInDocument,
    type JsonApiExportDefinitionPostOptionalIdDocument,
    type SlidesExportRequest,
    type TabularExportRequest,
    type VisualExportRequest,
    isTigerFilterContextItemOfAnyType,
} from "@gooddata/api-client-tiger";
import { type IRawExportCustomOverrides, NotSupported, UnexpectedError } from "@gooddata/sdk-backend-spi";
import {
    type FilterContextItem,
    type IExecutionDefinition,
    type IExportDefinitionDashboardRequestPayload,
    type IExportDefinitionMetadataObjectDefinition,
    type IExportDefinitionRequestPayload,
    type IExportDefinitionVisualizationObjectRequestPayload,
    type IFilter,
    filterContextItemsToDashboardFiltersByWidget,
    isDashboardAbsoluteGranularityDateFilter,
    isDashboardDateFilter,
    isDashboardParameterizedDateFilter,
    isExportDefinitionDashboardRequestPayload,
    isExportDefinitionVisualizationObjectRequestPayload,
    isNoopAllTimeDashboardDateFilter,
} from "@gooddata/sdk-model";
import { _isEmpty } from "@gooddata/util";

import { isFilterContextItems } from "../shared/sdkFilterTypeGuards.js";
import { convertSdkFiltersToTiger } from "../shared/storedFilterConverter.js";

import { convertAfmFilters } from "./afm/AfmFiltersConverter.js";
import { convertAttribute } from "./afm/AttributeConverter.js";
import { convertMeasure } from "./afm/MeasureConverter.js";
import { convertMeasureDefinitionOverrides, convertParameterValues } from "./afm/toAfmResultSpec.js";

type TabularExportSettings = NonNullable<TabularExportRequest["settings"]>;

/*
 * Export timezone channels
 * ------------------------
 * The effective dashboard timezone travels to the exporters through two sibling properties whose
 * duplication is deliberate — each has a different consumer:
 *
 * - Root `timezoneId` (visual/image/slides requests) is consumed by the backend: Playwright sets
 *   it as the headless browser's timezone (`setTimezoneId`), which drives the browser-detected
 *   resolution and client-side date display, and the export-date stamp printed on the document is
 *   formatted in it. Tabular/raw requests carry the equivalent as `executionSettings.timezone`,
 *   consumed directly by the server-side computation.
 * - `metadata.timezoneId` is consumed by the dashboard rendered in the headless browser: the
 *   metadata blob is the only part of the export request the UI can read back (no endpoint
 *   returns the request itself), and the dashboard applies the value as its execution timezone
 *   override before the first widget executions — without it, an explicitly configured dashboard
 *   timezone would win over the requested one. Image exports run through the slides pipeline, so
 *   their headless page reads the mirror via the slides metadata channel.
 *
 * Sites mirroring the value into `metadata` reference this note as "Export timezone channels".
 */

export const convertExportDefinitionMdObjectDefinition = (
    exportDefinition: IExportDefinitionMetadataObjectDefinition,
): JsonApiExportDefinitionPostOptionalIdDocument => {
    const { title, description, tags, requestPayload } = exportDefinition;

    return {
        data: {
            type: "exportDefinition",
            attributes: {
                title,
                description,
                tags,
                requestPayload: convertExportDefinitionRequestPayload(requestPayload, title),
            },
        },
    };
};

export const convertToRawExportRequest = (
    exportRequest: IExportDefinitionVisualizationObjectRequestPayload,
    widgetExecution?: IExecutionDefinition,
    overrides?: IRawExportCustomOverrides,
): AutomationRawExportAutomationRequest => {
    const { widget } = exportRequest.content;
    if (!widget || !widgetExecution) {
        throw new UnexpectedError("Export definition must have a widget with execution");
    }

    const { filters: convertedFilters, auxMeasures: filterAuxMeasures } = convertAfmFilters(
        widgetExecution.measures ?? [],
        widgetExecution.filters ?? [],
        true,
    );

    const automationMeasures =
        widgetExecution.measures?.map((measure) => {
            const { localIdentifier, definition } = convertMeasure(measure);
            return { localIdentifier, definition };
        }) ?? [];

    const automationAuxMeasuresFromFilters = filterAuxMeasures.map(({ localIdentifier, definition }) => ({
        localIdentifier,
        definition,
    }));

    const automationAttributes =
        widgetExecution.attributes?.map((attribute, idx) => {
            const { localIdentifier, label } = convertAttribute(attribute, idx);
            return { localIdentifier, label };
        }) ?? [];

    const { measureDefinitionOverrides, parameterValues, ...settings } =
        widgetExecution.executionConfig ?? {};

    const automationExecution = {
        attributes: automationAttributes,
        filters: convertedFilters ?? [],
        measures: automationMeasures,
        auxMeasures: automationAuxMeasuresFromFilters,
        ...(parameterValues?.length && { parameters: convertParameterValues(parameterValues) }),
        ...(measureDefinitionOverrides?.length && {
            measureDefinitionOverrides: convertMeasureDefinitionOverrides(measureDefinitionOverrides),
        }),
    };

    const customOverride =
        _isEmpty(overrides) || (_isEmpty(overrides?.measures) && _isEmpty(overrides?.displayForms))
            ? undefined
            : {
                  metrics: overrides?.measures,
                  labels: overrides?.displayForms,
              };

    const contentFilters = exportRequest.content.filters;
    const metadata = omitBy(
        {
            widget: exportRequest.content.widget,
            visualizationObject: exportRequest.content.visualizationObject,
            dashboard: exportRequest.content.dashboard,
            filters: convertSdkFiltersToTiger(contentFilters),
            // Round-trip storage only; the backend applies parameters from execution.parameters above.
            parametersByTab: exportRequest.content.parametersByTab,
        },
        (value) => value === undefined || (Array.isArray(value) && value.length === 0),
    );

    const timezone = exportRequest.timezoneId;
    const settingsWithTimezone = { ...settings, ...(timezone ? { timezone } : {}) };
    const executionSettings = _isEmpty(settingsWithTimezone) ? undefined : settingsWithTimezone;
    const delimiter = exportRequest.settings?.delimiter;

    return {
        fileName: exportRequest.fileName,
        format: "CSV",
        execution: automationExecution,
        executionSettings,
        customOverride,
        ...(delimiter ? { delimiter } : {}),
        ...(_isEmpty(metadata) ? {} : { metadata }),
    };
};

// The API reads execution settings without sampling back with 100 and accepts only a lower value on write.
const withoutFullDataSampling = (settings: AutomationRawExportAutomationRequest["executionSettings"]) => {
    if (settings?.dataSamplingPercentage === undefined || settings.dataSamplingPercentage < 100) {
        return settings;
    }
    const { dataSamplingPercentage: _dataSamplingPercentage, ...writableSettings } = settings;
    return writableSettings;
};

/**
 * Keeps a raw export as it is stored. Only the time zone and the delimiter follow the export definition,
 * and a data sampling of 100 % is left out, because the API does not accept it back.
 */
export const convertToStoredRawExportRequest = (
    exportRequest: IExportDefinitionVisualizationObjectRequestPayload,
    stored: AutomationRawExportAutomationRequest,
): AutomationRawExportAutomationRequest => {
    const storedSettings = withoutFullDataSampling(stored.executionSettings);
    const timezone = exportRequest.timezoneId;
    const delimiter = exportRequest.settings?.delimiter || undefined;
    if (
        (storedSettings?.timezone ?? undefined) === timezone &&
        (stored.delimiter || undefined) === delimiter
    ) {
        return storedSettings === stored.executionSettings
            ? stored
            : { ...stored, executionSettings: storedSettings };
    }

    const { timezone: _timezone, ...settings } = storedSettings ?? {};
    const executionSettings = { ...settings, ...(timezone ? { timezone } : {}) };
    const { delimiter: _delimiter, ...storedWithoutDelimiter } = stored;

    return {
        ...storedWithoutDelimiter,
        executionSettings: _isEmpty(executionSettings) ? undefined : executionSettings,
        ...(delimiter ? { delimiter } : {}),
    };
};

export const convertToImageExportRequest = (
    exportRequest: IExportDefinitionVisualizationObjectRequestPayload,
    title?: string,
): ImageExportRequest => {
    if (exportRequest.format === "PNG") {
        const { dashboard, widget, filters, parametersByTab } = exportRequest.content;
        if (!widget || !dashboard) {
            throw new UnexpectedError("Export definition must have a widget or dashboard");
        }
        const timezoneId = exportRequest.timezoneId;
        const isMetadataFilled = title || filters || parametersByTab || timezoneId;
        const metadataObj = isMetadataFilled
            ? {
                  metadata: {
                      ...(filters
                          ? {
                                filters: convertSdkFiltersToTiger(filters),
                            }
                          : {}),
                      ...(parametersByTab ? { parametersByTab } : {}),
                      // metadata copy for the headless render — see "Export timezone channels" above
                      ...(timezoneId ? { timezoneId } : {}),
                      ...(title ? { title } : {}),
                  },
              }
            : {};

        return {
            dashboardId: dashboard,
            fileName: exportRequest.fileName,
            format: exportRequest.format,
            widgetIds: [widget],
            ...(timezoneId ? { timezoneId } : {}),
            ...metadataObj,
        };
    }
    throw new UnexpectedError("Export definition must be a PNG format");
};

export const convertToSlidesExportRequest = (
    exportRequest: IExportDefinitionRequestPayload,
    title?: string,
): SlidesExportRequest => {
    const format = exportRequest.format === "PDF_SLIDES" ? "PDF" : exportRequest.format;

    if (format !== "PDF" && format !== "PPTX") {
        throw new UnexpectedError("Export definition must be a PDF or PPTX format");
    }

    if (isExportDefinitionDashboardRequestPayload(exportRequest)) {
        const { filters, filtersByTab, dashboard, parametersByTab } = exportRequest.content;

        // Convert filtersByTab to API format
        const filtersByTabObj = filtersByTab
            ? Object.entries(filtersByTab).reduce<Record<string, unknown[]>>((acc, [tabId, tabFilters]) => {
                  acc[tabId] = convertSdkFiltersToTiger(tabFilters) ?? [];
                  return acc;
              }, {})
            : undefined;

        const timezoneId = exportRequest.timezoneId;
        const isMetadataFilled = title || filters || filtersByTab || parametersByTab || timezoneId;
        const metadataObj = isMetadataFilled
            ? {
                  metadata: {
                      ...(filters
                          ? {
                                filters: convertSdkFiltersToTiger(filters),
                            }
                          : {}),
                      ...(filtersByTabObj ? { filtersByTab: filtersByTabObj } : {}),
                      ...(parametersByTab ? { parametersByTab } : {}),
                      // metadata copy for the headless render — see "Export timezone channels" above
                      ...(timezoneId ? { timezoneId } : {}),
                      ...(title ? { title } : {}),
                  },
              }
            : {};

        return {
            fileName: exportRequest.fileName,
            format,
            dashboardId: dashboard,
            ...(exportRequest.templateId ? { templateId: exportRequest.templateId } : {}),
            ...(timezoneId ? { timezoneId } : {}),
            ...metadataObj,
        };
    }

    const { filters, widget, dashboard, parametersByTab } = exportRequest.content;

    if (!widget) {
        throw new UnexpectedError("Export definition must have a widget");
    }

    return {
        fileName: exportRequest.fileName,
        format,
        dashboardId: dashboard,
        widgetIds: [widget],
        ...(exportRequest.templateId ? { templateId: exportRequest.templateId } : {}),
        ...(exportRequest.timezoneId ? { timezoneId: exportRequest.timezoneId } : {}),
        metadata: {
            widget,
            ...(filters ? { filters: convertSdkFiltersToTiger(filters) } : {}),
            ...(parametersByTab ? { parametersByTab } : {}),
            // metadata copy for the headless render — see "Export timezone channels" above
            ...(exportRequest.timezoneId ? { timezoneId: exportRequest.timezoneId } : {}),
            ...(title ? { title } : {}),
        },
    };
};

export const convertToVisualExportRequest = (
    exportRequest: IExportDefinitionDashboardRequestPayload,
    title?: string,
): VisualExportRequest => {
    const { filters, filtersByTab, dashboard, parametersByTab } = exportRequest.content;

    // Convert filtersByTab to API format
    const filtersByTabObj = filtersByTab
        ? Object.entries(filtersByTab).reduce<Record<string, unknown[]>>((acc, [tabId, tabFilters]) => {
              acc[tabId] = convertSdkFiltersToTiger(tabFilters) ?? [];
              return acc;
          }, {})
        : undefined;

    const timezoneId = exportRequest.timezoneId;
    const isMetadataFilled = title || filters || filtersByTab || parametersByTab || timezoneId;
    const metadataObj = isMetadataFilled
        ? {
              metadata: {
                  ...(filters
                      ? {
                            filters: convertSdkFiltersToTiger(filters),
                        }
                      : {}),
                  ...(filtersByTabObj ? { filtersByTab: filtersByTabObj } : {}),
                  ...(parametersByTab ? { parametersByTab } : {}),
                  // metadata copy for the headless render — see "Export timezone channels" above
                  ...(timezoneId ? { timezoneId } : {}),
                  ...(title ? { title } : {}),
              },
          }
        : {};

    return {
        fileName: exportRequest.fileName,
        dashboardId: dashboard,
        ...(timezoneId ? { timezoneId } : {}),
        ...metadataObj,
    };
};

export const convertToDashboardTabularExportRequest = (
    exportRequest: IExportDefinitionDashboardRequestPayload,
): DashboardTabularExportRequestV2 => {
    const { filters, filtersByTab, parametersByTab, dashboard } = exportRequest.content;
    if (
        exportRequest.format === "XLSX" &&
        isExportDefinitionDashboardRequestPayload(exportRequest) &&
        dashboard != null
    ) {
        const { mergeHeaders, exportInfo } = exportRequest.settings ?? {};

        // Convert filtersByTab to API format (dashboardTabsFiltersOverrides)
        const dashboardTabsFiltersOverrides = filtersByTab
            ? Object.entries(filtersByTab).reduce<Record<string, ITigerFilterContextItem[]>>(
                  (acc, [tabId, tabFilters]) => {
                      acc[tabId] = convertSdkFiltersToTiger(tabFilters);
                      return acc;
                  },
                  {},
              )
            : undefined;

        return {
            fileName: exportRequest.fileName,
            format: "XLSX",
            dashboardId: dashboard,
            settings: {
                ...(mergeHeaders ? { mergeHeaders } : {}),
                ...(exportInfo ? { exportInfo } : {}),
            },
            dashboardFiltersOverride: filters ? convertSdkFiltersToTiger(filters) : undefined,
            dashboardTabsFiltersOverrides,
            dashboardTabsParametersOverrides: parametersByTab,
            ...(exportRequest.timezoneId
                ? { executionSettings: { timezone: exportRequest.timezoneId } }
                : {}),
        };
    }
    throw new UnexpectedError("Export definition must be dashboard and XLSX");
};

const STORED_ONLY_TABULAR_SETTINGS = [
    "pageSize",
    "pageOrientation",
    "pdfPageSize",
    "pdfTableStyle",
    "pdfTopLeftContent",
    "pdfTopRightContent",
    "showFilters",
] as const satisfies ReadonlyArray<keyof TabularExportSettings>;

// A tabular export loaded from the backend keeps its stored settings, also those the SDK settings do not model.
function storedOnlyTabularSettings(settings: object | undefined): TabularExportSettings {
    const stored = (settings ?? {}) as TabularExportSettings;
    return Object.fromEntries(
        STORED_ONLY_TABULAR_SETTINGS.filter((key) => stored[key] !== undefined).map((key) => [
            key,
            stored[key],
        ]),
    ) as TabularExportSettings;
}

function isDateFilterWithoutDataSet(item: FilterContextItem): boolean {
    if (isDashboardDateFilter(item)) {
        return !item.dateFilter.dataSet;
    }
    if (isDashboardAbsoluteGranularityDateFilter(item)) {
        return !item.dashboardAbsoluteGranularityDateFilter.dataSet;
    }
    if (isDashboardParameterizedDateFilter(item)) {
        return !item.dashboardParameterizedDateFilter.dataSet;
    }
    return false;
}

// A tabular export has no widget, so the backend cannot give a date data set to a date filter.
function convertToVisualizationObjectFilters(
    filters: IFilter[] | FilterContextItem[] | undefined,
    fileName: string,
): IFilter[] | FilterContextItem[] | undefined {
    if (!filters?.length || !isFilterContextItems(filters)) {
        return filters;
    }

    const items = filters.filter((item) => !isNoopAllTimeDashboardDateFilter(item));
    if (items.some(isDateFilterWithoutDataSet)) {
        throw new NotSupported(
            `The attachment "${fileName}" has a date filter without a date data set, and the date data set of its widget is not known.`,
        );
    }

    return filterContextItemsToDashboardFiltersByWidget(items);
}

export const convertToTabularExportRequest = (
    exportRequest: IExportDefinitionRequestPayload,
    title?: string,
    { convertDashboardFilters = false }: { convertDashboardFilters?: boolean } = {},
): TabularExportRequest => {
    if (
        (exportRequest.format === "CSV" || exportRequest.format === "XLSX") &&
        isExportDefinitionVisualizationObjectRequestPayload(exportRequest)
    ) {
        const { visualizationObject, widget, dashboard, parametersByTab } = exportRequest.content;
        const filters = convertDashboardFilters
            ? convertToVisualizationObjectFilters(exportRequest.content.filters, exportRequest.fileName)
            : exportRequest.content.filters;
        const { mergeHeaders, orientation, exportInfo, grandTotalsPosition, delimiter } =
            exportRequest.settings ?? {};
        const filtersObj = filters
            ? { visualizationObjectCustomFilters: convertSdkFiltersToTiger(filters) }
            : {};

        // A viz-object export executes one visualization, so its parametersByTab carries only the
        // widget's owning tab; collapse that single bucket into the flat execution field.
        const flatParameters = Object.values(parametersByTab ?? {}).flat();
        const parametersObj = flatParameters.length
            ? { visualizationObjectCustomParameters: flatParameters }
            : {};

        return {
            fileName: exportRequest.fileName,
            format: exportRequest.format,
            visualizationObject,
            ...filtersObj,
            ...parametersObj,
            relatedDashboardId: dashboard,
            ...(exportRequest.timezoneId
                ? { executionSettings: { timezone: exportRequest.timezoneId } }
                : {}),
            settings: {
                ...storedOnlyTabularSettings(exportRequest.settings),
                ...(delimiter ? { delimiter } : {}),
                ...(mergeHeaders ? { mergeHeaders } : {}),
                ...(orientation ? { pdfPageSize: orientation } : {}),
                ...(exportInfo ? { exportInfo } : {}),
                ...(grandTotalsPosition ? { grandTotalsPosition } : {}),
            },
            metadata: {
                widget,
                // The execution field above is flat and loses tab keys; persist the tab-keyed map so
                // reopening the schedule can rebuild the per-tab parameter UI. Backend ignores metadata.
                ...(parametersByTab ? { parametersByTab } : {}),
                ...(title ? { title } : {}),
            },
        };
    }
    throw new UnexpectedError("Export definition must be CSV or XLSX tabular");
};

// Tabular exports accept the parameterized date filter and the absolute date filter with granularity too.
function isTabularExportFilterContextItem(
    item: ITigerFilter | ITigerFilterContextItem,
): item is ITigerFilterContextItem {
    return isTigerFilterContextItemOfAnyType(item) || "dashboardParameterizedDateFilter" in item;
}

export const convertVisualizationToDashboardTabularExportRequest = (
    exportRequest: IExportDefinitionVisualizationObjectRequestPayload,
): DashboardTabularExportRequestV2 => {
    const { dashboard, widget, filters, parametersByTab } = exportRequest.content;

    if (!dashboard || !widget) {
        throw new UnexpectedError(
            "XLSX/PDF_TABULAR export definition must contain dashboard and widget identifiers",
        );
    }

    if (exportRequest.format !== "XLSX" && exportRequest.format !== "PDF_TABULAR") {
        throw new UnexpectedError("Only XLSX and PDF_TABULAR formats are supported for tabular exports");
    }

    const { mergeHeaders, exportInfo, pageSize, orientation } = exportRequest.settings ?? {};
    const resolvedPageOrientation: "PORTRAIT" | "LANDSCAPE" =
        orientation === "landscape" ? "LANDSCAPE" : "PORTRAIT";

    const settings =
        exportRequest.format === "PDF_TABULAR"
            ? {
                  pageSize: pageSize ?? "A4",
                  pageOrientation: resolvedPageOrientation,
                  exportInfo: exportInfo ?? true,
              }
            : {
                  ...(mergeHeaders ? { mergeHeaders } : {}),
                  ...(exportInfo ? { exportInfo } : {}),
              };

    return {
        fileName: exportRequest.fileName,
        format: exportRequest.format === "PDF_TABULAR" ? "PDF" : "XLSX",
        dashboardId: dashboard,
        widgetIds: [widget],
        dashboardFiltersOverride: convertSdkFiltersToTiger(filters)?.filter(isTabularExportFilterContextItem),
        dashboardTabsParametersOverrides: parametersByTab,
        ...(exportRequest.timezoneId ? { executionSettings: { timezone: exportRequest.timezoneId } } : {}),
        settings,
    };
};

export const convertExportDefinitionRequestPayload = (
    exportRequest: IExportDefinitionRequestPayload,
    title?: string,
): TabularExportRequest | VisualExportRequest => {
    if (isExportDefinitionDashboardRequestPayload(exportRequest)) {
        const { filters, filtersByTab, dashboard, parametersByTab } = exportRequest.content;

        // Convert filtersByTab to API format
        const filtersByTabObj = filtersByTab
            ? Object.entries(filtersByTab).reduce<Record<string, unknown[]>>((acc, [tabId, tabFilters]) => {
                  acc[tabId] = convertSdkFiltersToTiger(tabFilters) ?? [];
                  return acc;
              }, {})
            : undefined;

        const timezoneId = exportRequest.timezoneId;
        const isMetadataFilled = title || filters || filtersByTab || parametersByTab || timezoneId;
        const metadataObj = isMetadataFilled
            ? {
                  metadata: {
                      ...(filters
                          ? {
                                filters: convertSdkFiltersToTiger(filters),
                            }
                          : {}),
                      ...(filtersByTabObj ? { filtersByTab: filtersByTabObj } : {}),
                      ...(parametersByTab ? { parametersByTab } : {}),
                      // metadata copy for the headless render — see "Export timezone channels" above
                      ...(timezoneId ? { timezoneId } : {}),
                      ...(title ? { title } : {}),
                  },
              }
            : {};

        return {
            fileName: exportRequest.fileName,
            dashboardId: dashboard,
            ...(timezoneId ? { timezoneId } : {}),
            ...metadataObj,
        } as VisualExportRequest;
    }

    const { mergeHeaders, orientation, grandTotalsPosition, delimiter } = exportRequest.settings ?? {};
    const { visualizationObject, filters, widget, dashboard, parametersByTab } = exportRequest.content;
    const filtersObj = filters ? { visualizationObjectCustomFilters: convertSdkFiltersToTiger(filters) } : {};

    // A viz-object export executes one visualization, so its parametersByTab carries only the
    // widget's owning tab; collapse that single bucket into the flat execution field.
    const flatParameters = Object.values(parametersByTab ?? {}).flat();
    const parametersObj = flatParameters.length
        ? { visualizationObjectCustomParameters: flatParameters }
        : {};

    return {
        fileName: exportRequest.fileName,
        format: exportRequest.format,
        visualizationObject,
        ...filtersObj,
        ...parametersObj,
        relatedDashboardId: dashboard,
        ...(exportRequest.timezoneId ? { executionSettings: { timezone: exportRequest.timezoneId } } : {}),
        settings: {
            ...(delimiter ? { delimiter } : {}),
            ...(mergeHeaders ? { mergeHeaders } : {}),
            ...(orientation ? { pdfPageSize: orientation } : {}),
            ...(grandTotalsPosition ? { grandTotalsPosition } : {}),
        },
        metadata: {
            widget,
            // The execution field above is flat and loses tab keys; persist the tab-keyed map so
            // reopening the schedule can rebuild the per-tab parameter UI. Backend ignores metadata.
            ...(parametersByTab ? { parametersByTab } : {}),
            ...(title ? { title } : {}),
        },
    } as TabularExportRequest;
};

export const convertExportDefinitionMdObject = (
    exportDefinition: IExportDefinitionMetadataObjectDefinition,
    identifier: string,
): JsonApiExportDefinitionInDocument => {
    const postDefinition = convertExportDefinitionMdObjectDefinition(exportDefinition);

    return {
        data: {
            ...postDefinition.data,
            id: identifier,
        },
    };
};
