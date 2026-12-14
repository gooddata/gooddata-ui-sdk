// (C) 2020-2026 GoodData Corporation

import { v4 as uuid } from "uuid";

import {
    type AutomationAutomationImageExport,
    type AutomationAutomationSlidesExport,
    type AutomationAutomationTabularExport,
    type AutomationAutomationVisualExport,
    type AutomationDashboardExportSettings,
    type ITigerFilter,
    type ITigerFilterContextItem,
    type JsonApiAutomationInAttributesDashboardTabularExportsInner,
    type JsonApiAutomationInAttributesRawExportsInner,
    type JsonApiExportDefinitionOutIncludes,
    type JsonApiExportDefinitionOutWithLinks,
    type TabularExportRequest,
    type VisualExportRequest,
} from "@gooddata/api-client-tiger";
import {
    type FilterContextItem,
    type IDashboardExportParameter,
    type IExportDefinitionDashboardRequestPayload,
    type IExportDefinitionDashboardSettings,
    type IExportDefinitionMetadataObject,
    type IExportDefinitionRequestPayload,
    type IExportDefinitionVisualizationObjectRequestPayload,
    type IExportDefinitionVisualizationObjectSettings,
    idRef,
} from "@gooddata/sdk-model";
import { _isEmpty } from "@gooddata/util";

import { convertTigerToSdkFilters, isTigerStoredFilters } from "../shared/storedFilterConverter.js";

import { convertFilter } from "./afm/FilterConverter.js";
import { type IIncludedWithUserIdentifier, convertUserIdentifier } from "./UsersConverter.js";

type AutomationDashboardExportPageOrientation = NonNullable<
    AutomationDashboardExportSettings["pageOrientation"]
>;

const mapPageOrientationToLegacyOrientation = (
    value?: AutomationDashboardExportPageOrientation,
): "portrait" | "landscape" | undefined => {
    if (value === "PORTRAIT") {
        return "portrait";
    }
    if (value === "LANDSCAPE") {
        return "landscape";
    }
    return undefined;
};

const normalizeExportDefinitionSettings = (
    settings?: AutomationDashboardExportSettings,
): IExportDefinitionVisualizationObjectSettings | IExportDefinitionDashboardSettings | undefined => {
    if (!settings) {
        return undefined;
    }
    const { pageOrientation, ...rest } = settings;
    const orientation = mapPageOrientationToLegacyOrientation(pageOrientation);

    return {
        ...rest,
        ...(orientation ? { orientation } : {}),
    };
};

type MetadataObjectDefinition<T extends ITigerFilter | ITigerFilterContextItem = ITigerFilterContextItem> = {
    widget?: string;
    visualizationObject?: string;
    dashboard?: string;
    title?: string;
    filters?: T[];
    filtersByTab?: Record<string, ITigerFilterContextItem[]>;
    parametersByTab?: Record<string, IDashboardExportParameter[]>;
};

// Accepts either ITigerFilterContextItem (our manual wire shape, used in the toBackend direction
// where we control the localIdentifier) or the BE-generated DashboardFilter (which allows a missing
// localIdentifier on the MVF). The runtime helper matches structurally so the wider input works.
const convertTigerToDashboardFilters = (
    filters: ITigerFilterContextItem[] | undefined,
): FilterContextItem[] | undefined => convertTigerToSdkFilters(filters);

export const wrapExportDefinition = (
    requestPayload: IExportDefinitionRequestPayload,
    metadata?: MetadataObjectDefinition,
): IExportDefinitionMetadataObject => {
    const id = uuid();
    return {
        type: "exportDefinition",
        id,
        uri: id,
        ref: idRef(id, "exportDefinition"),
        title: metadata?.title ?? requestPayload.fileName,
        description: "",
        tags: [],
        requestPayload,
        production: true,
        deprecated: false,
        unlisted: false,
    };
};

export const convertDashboardTabularExportRequest = (
    exportRequest: JsonApiAutomationInAttributesDashboardTabularExportsInner,
): IExportDefinitionDashboardRequestPayload | IExportDefinitionVisualizationObjectRequestPayload => {
    const {
        requestPayload: {
            fileName,
            format,
            dashboardId,
            settings,
            dashboardFiltersOverride,
            dashboardTabsFiltersOverrides,
            dashboardTabsParametersOverrides,
            widgetIds,
        },
    } = exportRequest;
    const timezoneId = exportRequest.requestPayload.executionSettings?.timezone ?? undefined;

    const normalizedSettings = normalizeExportDefinitionSettings(settings);

    if (widgetIds && widgetIds.length > 0) {
        const widgetId = widgetIds[0];

        return {
            type: "visualizationObject",
            fileName,
            format: format === "PDF" ? "PDF_TABULAR" : format,
            settings: normalizedSettings,
            ...(timezoneId ? { timezoneId } : {}),
            content: {
                dashboard: dashboardId,
                visualizationObject: widgetId ?? "",
                widget: widgetId,
                filters: convertTigerToDashboardFilters(dashboardFiltersOverride),
                parametersByTab: dashboardTabsParametersOverrides,
            },
        };
    }

    // Convert dashboardTabsFiltersOverrides to filtersByTab
    const filtersByTab = dashboardTabsFiltersOverrides
        ? Object.entries(dashboardTabsFiltersOverrides).reduce<Record<string, FilterContextItem[]>>(
              (acc, [tabId, tabFilters]) => {
                  acc[tabId] = convertTigerToDashboardFilters(tabFilters) ?? [];
                  return acc;
              },
              {},
          )
        : undefined;

    return {
        type: "dashboard",
        fileName,
        format,
        settings: normalizedSettings,
        ...(timezoneId ? { timezoneId } : {}),
        content: {
            dashboard: dashboardId,
            filters: convertTigerToDashboardFilters(dashboardFiltersOverride),
            filtersByTab,
            parametersByTab: dashboardTabsParametersOverrides,
        },
    };
};

export const convertVisualExportRequest = (
    exportRequest: AutomationAutomationVisualExport,
): IExportDefinitionDashboardRequestPayload => {
    const {
        requestPayload: { fileName, dashboardId, metadata: metadataObj },
    } = exportRequest;

    const metadata = metadataObj as MetadataObjectDefinition | undefined;
    const filters = convertTigerToSdkFilters(metadata?.filters);
    const filtersObj = metadata?.filters ? { filters } : {};

    // Convert filtersByTab from metadata
    const filtersByTab = metadata?.filtersByTab
        ? Object.entries(metadata.filtersByTab).reduce<Record<string, FilterContextItem[]>>(
              (acc, [tabId, tabFilters]) => {
                  acc[tabId] = convertTigerToSdkFilters(tabFilters) ?? [];
                  return acc;
              },
              {},
          )
        : undefined;
    const filtersByTabObj = filtersByTab ? { filtersByTab } : {};
    const parametersByTabObj = metadata?.parametersByTab ? { parametersByTab: metadata.parametersByTab } : {};
    const timezoneId = exportRequest.requestPayload.timezoneId ?? undefined;

    return {
        type: "dashboard",
        fileName,
        format: "PDF",
        ...(timezoneId ? { timezoneId } : {}),
        content: {
            dashboard: dashboardId,
            ...filtersObj,
            ...filtersByTabObj,
            ...parametersByTabObj,
        },
    };
};

export const convertToRawExportRequest = (
    exportRequest: JsonApiAutomationInAttributesRawExportsInner,
): IExportDefinitionVisualizationObjectRequestPayload => {
    const {
        requestPayload: { fileName, execution, metadata, delimiter },
    } = exportRequest;
    const metadataObj = (metadata ?? {}) as MetadataObjectDefinition<ITigerFilter>;
    const filters = execution?.filters?.map(convertFilter);
    const metadataFilters = convertTigerToSdkFilters(metadataObj?.filters);
    const resolvedFilters = metadataFilters && metadataFilters.length > 0 ? metadataFilters : filters;
    const filtersObj = resolvedFilters && resolvedFilters.length > 0 ? { filters: resolvedFilters } : {};
    const timezoneId = exportRequest.requestPayload.executionSettings?.timezone ?? undefined;
    return {
        type: "visualizationObject",
        fileName,
        format: "CSV_RAW",
        ...(delimiter ? { settings: { delimiter } } : {}),
        ...(timezoneId ? { timezoneId } : {}),
        content: {
            visualizationObject: metadataObj.visualizationObject ?? "",
            widget: metadataObj.widget ?? "",
            ...(metadataObj.dashboard ? { dashboard: metadataObj.dashboard } : {}),
            ...filtersObj,
            ...(metadataObj.parametersByTab ? { parametersByTab: metadataObj.parametersByTab } : {}),
        },
    };
};

export const convertImageExportRequest = (
    exportRequest: AutomationAutomationImageExport,
): IExportDefinitionVisualizationObjectRequestPayload => {
    const {
        requestPayload: { fileName, dashboardId, metadata, format, widgetIds },
    } = exportRequest;

    const tigerMetadata = metadata as MetadataObjectDefinition<ITigerFilter> | undefined;
    const timezoneId = exportRequest.requestPayload.timezoneId ?? undefined;

    return {
        type: "visualizationObject",
        fileName,
        format,
        ...(timezoneId ? { timezoneId } : {}),
        content: {
            visualizationObject: widgetIds?.[0] ?? "",
            widget: widgetIds?.[0] ?? "",
            dashboard: dashboardId,
            filters: convertTigerToSdkFilters(tigerMetadata?.filters),
            ...(tigerMetadata?.parametersByTab ? { parametersByTab: tigerMetadata.parametersByTab } : {}),
        },
    };
};

export const convertSlidesExportRequest = (
    exportRequest: AutomationAutomationSlidesExport,
): IExportDefinitionVisualizationObjectRequestPayload | IExportDefinitionDashboardRequestPayload => {
    const {
        requestPayload: { fileName, format, dashboardId, widgetIds, metadata, templateId },
    } = exportRequest;
    const timezoneId = exportRequest.requestPayload.timezoneId ?? undefined;

    if (Array.isArray(widgetIds) && widgetIds.length > 0) {
        const tigerMetadata = metadata as MetadataObjectDefinition<ITigerFilter> | undefined;

        return {
            type: "visualizationObject",
            fileName,
            format,
            ...(templateId ? { templateId } : {}),
            ...(timezoneId ? { timezoneId } : {}),
            content: {
                visualizationObject: widgetIds?.[0] ?? "",
                dashboard: dashboardId,
                widget: tigerMetadata?.widget ?? widgetIds[0],
                filters: convertTigerToSdkFilters(tigerMetadata?.filters),
                ...(tigerMetadata?.parametersByTab ? { parametersByTab: tigerMetadata.parametersByTab } : {}),
            },
        };
    }

    const metadataObj = metadata as MetadataObjectDefinition | undefined;
    const filters = convertTigerToSdkFilters(metadataObj?.filters);

    // Convert filtersByTab from metadata
    const filtersByTab = metadataObj?.filtersByTab
        ? Object.entries(metadataObj.filtersByTab).reduce<Record<string, FilterContextItem[]>>(
              (acc, [tabId, tabFilters]) => {
                  acc[tabId] = convertTigerToSdkFilters(tabFilters) ?? [];
                  return acc;
              },
              {},
          )
        : undefined;

    return {
        type: "dashboard",
        fileName,
        format: format === "PDF" ? "PDF_SLIDES" : format,
        ...(templateId ? { templateId } : {}),
        ...(timezoneId ? { timezoneId } : {}),
        content: {
            dashboard: dashboardId,
            filters,
            filtersByTab,
            ...(metadataObj?.parametersByTab ? { parametersByTab: metadataObj.parametersByTab } : {}),
        },
    } as IExportDefinitionDashboardRequestPayload;
};

export const convertTabularExportRequest = (
    exportRequest: AutomationAutomationTabularExport,
): IExportDefinitionVisualizationObjectRequestPayload => {
    const {
        requestPayload: {
            fileName,
            metadata: metadataObj,
            format,
            visualizationObject,
            relatedDashboardId,
            visualizationObjectCustomFilters,
            settings,
        },
    } = exportRequest;
    const metadata = metadataObj as MetadataObjectDefinition<ITigerFilter> | undefined;
    const timezoneId = exportRequest.requestPayload.executionSettings?.timezone ?? undefined;

    if (visualizationObjectCustomFilters && !isTigerStoredFilters(visualizationObjectCustomFilters)) {
        throw new Error("Invalid visualizationObjectCustomFilters format");
    }

    return {
        type: "visualizationObject",
        fileName,
        format,
        settings,
        ...(timezoneId ? { timezoneId } : {}),
        content: {
            visualizationObject: visualizationObject ?? "",
            filters: convertTigerToSdkFilters(visualizationObjectCustomFilters),
            dashboard: relatedDashboardId,
            widget: metadata?.widget,
            ...(metadata?.parametersByTab ? { parametersByTab: metadata.parametersByTab } : {}),
        },
    };
};

export const convertExportDefinitionMdObject = (
    exportDefinitionOut: JsonApiExportDefinitionOutWithLinks,
    included: JsonApiExportDefinitionOutIncludes[] = [],
): IExportDefinitionMetadataObject => {
    const { id, attributes, links, relationships = {} } = exportDefinitionOut;
    const { createdBy, modifiedBy } = relationships;
    const {
        title = "",
        description = "",
        tags = [],
        requestPayload,
        createdAt,
        modifiedAt,
    } = attributes ?? {};
    const request = convertExportDefinitionRequestPayload(
        requestPayload as VisualExportRequest | TabularExportRequest,
    );

    return {
        type: "exportDefinition",
        id,
        uri: links?.self ?? id,
        ref: idRef(id, "exportDefinition"),
        title,
        description,
        tags,
        requestPayload: request,
        created: createdAt ?? undefined,
        updated: modifiedAt ?? undefined,
        createdBy: convertUserIdentifier(createdBy, included as IIncludedWithUserIdentifier[]),
        updatedBy: convertUserIdentifier(modifiedBy, included as IIncludedWithUserIdentifier[]),
        production: true,
        deprecated: false,
        unlisted: false,
    };
};

const convertExportDefinitionRequestPayload = (
    exportRequest: VisualExportRequest | TabularExportRequest,
): IExportDefinitionRequestPayload => {
    if (isTabularRequest(exportRequest)) {
        const timezoneId = exportRequest.executionSettings?.timezone ?? undefined;
        const { widget, parametersByTab } = (exportRequest.metadata as MetadataObjectDefinition) ?? {};

        const filters = exportRequest.visualizationObjectCustomFilters as ITigerFilter[] | undefined;
        const filtersObj = filters ? { filters: convertTigerToSdkFilters(filters) } : {};

        const { mergeHeaders, pdfPageSize, pageOrientation, delimiter } = exportRequest.settings ?? {};
        const orientation =
            pdfPageSize === "portrait" || pdfPageSize === "landscape"
                ? pdfPageSize
                : (mapPageOrientationToLegacyOrientation(pageOrientation) ?? "portrait");
        const settings: IExportDefinitionVisualizationObjectSettings = {
            ...(exportRequest.format === "PDF" ? { orientation } : {}),
            ...(mergeHeaders ? { mergeHeaders } : {}),
            ...(delimiter ? { delimiter } : {}),
        };
        const settingsObj = _isEmpty(settings) ? {} : { settings };

        return {
            type: "visualizationObject",
            fileName: exportRequest.fileName,
            format: exportRequest.format,
            ...(timezoneId ? { timezoneId } : {}),
            content: {
                visualizationObject: exportRequest.visualizationObject ?? "",
                dashboard: exportRequest.relatedDashboardId ?? "",
                widget,
                ...filtersObj,
                ...(parametersByTab ? { parametersByTab } : {}),
            },
            ...settingsObj,
        };
    } else {
        const timezoneId = exportRequest.timezoneId ?? undefined;
        const metadata = exportRequest.metadata as MetadataObjectDefinition | undefined;
        const filters = convertTigerToSdkFilters(metadata?.filters);
        const filtersObj = filters ? { filters } : {};

        // Convert filtersByTab from metadata
        const filtersByTab = metadata?.filtersByTab
            ? Object.entries(metadata.filtersByTab).reduce<Record<string, FilterContextItem[]>>(
                  (acc, [tabId, tabFilters]) => {
                      acc[tabId] = convertTigerToSdkFilters(tabFilters) ?? [];
                      return acc;
                  },
                  {},
              )
            : undefined;
        const filtersByTabObj = filtersByTab ? { filtersByTab } : {};
        const parametersByTabObj = metadata?.parametersByTab
            ? { parametersByTab: metadata.parametersByTab }
            : {};

        return {
            type: "dashboard",
            fileName: exportRequest.fileName,
            format: "PDF",
            ...(timezoneId ? { timezoneId } : {}),
            content: {
                dashboard: exportRequest.dashboardId,
                ...filtersObj,
                ...filtersByTabObj,
                ...parametersByTabObj,
            },
        };
    }
};

const isTabularRequest = (
    request: VisualExportRequest | TabularExportRequest,
): request is TabularExportRequest => {
    return !_isEmpty(request) && typeof (request as TabularExportRequest).visualizationObject === "string";
};
