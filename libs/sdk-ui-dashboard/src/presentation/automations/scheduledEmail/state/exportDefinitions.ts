// (C) 2019-2026 GoodData Corporation

import {
    type DashboardAttachmentType,
    type FilterContextItem,
    type IAutomationMetadataObjectDefinition,
    type IDashboardExportParameter,
    type IExportDefinitionMetadataObjectDefinition,
    type IExportDefinitionVisualizationObjectContent,
    type IExportDefinitionVisualizationObjectSettings,
    type IFilter,
    type IInsight,
    type IWidget,
    type WidgetAttachmentType,
    insightProperties,
    isExportDefinitionDashboardRequestPayload,
    isExportDefinitionVisualizationObjectRequestPayload,
} from "@gooddata/sdk-model";
import { _isEqual } from "@gooddata/util";

import { setExportParametersByTab } from "../../../../_staging/automation/index.js";

/**
 * Rebuilds the export definitions and re-applies the parameter wire (fresh definitions carry no
 * `content.parametersByTab`). The wire is passed in rather than read off `automation` so it survives
 * a rebuild from zero definitions — see `latestParametersWireRef`.
 */
export function withRebuiltExportDefinitions(
    automation: IAutomationMetadataObjectDefinition,
    exportDefinitions: NonNullable<IAutomationMetadataObjectDefinition["exportDefinitions"]>,
    parametersByTab: Record<string, IDashboardExportParameter[]> | undefined,
): IAutomationMetadataObjectDefinition {
    const next = { ...automation, exportDefinitions };
    return parametersByTab ? setExportParametersByTab(next, parametersByTab) : next;
}

type AutomationExportDefinition = NonNullable<
    IAutomationMetadataObjectDefinition["exportDefinitions"]
>[number];

/**
 * Whether the export definition belongs to the object the dialog is opened for: the widget with the
 * given identifier, or the dashboard when there is none. An automation can hold more objects than that one.
 */
export function isExportDefinitionOfDialogObject(
    { requestPayload }: AutomationExportDefinition,
    widgetId: string | undefined,
): boolean {
    return widgetId
        ? isExportDefinitionVisualizationObjectRequestPayload(requestPayload) &&
              requestPayload.content.widget === widgetId
        : isExportDefinitionDashboardRequestPayload(requestPayload);
}

/**
 * Sets the formats of one object of the automation: its export definitions of other formats are removed
 * and the missing ones are created. The export definitions of the other objects stay as they are, and
 * the parameter wire is applied only to the definitions of this object.
 */
export function withObjectExportFormats<TFormat extends DashboardAttachmentType | WidgetAttachmentType>(
    automation: IAutomationMetadataObjectDefinition,
    isOfObject: (exportDefinition: AutomationExportDefinition) => boolean,
    formats: TFormat[],
    createExportDefinitions: (formats: TFormat[]) => IExportDefinitionMetadataObjectDefinition[],
    parametersByTab: Record<string, IDashboardExportParameter[]> | undefined,
): IAutomationMetadataObjectDefinition {
    const current = automation.exportDefinitions ?? [];
    const selectedFormats = new Set<string>(formats);
    const objectFormats = new Set<string>(
        current.filter(isOfObject).map((exportDefinition) => exportDefinition.requestPayload.format),
    );
    const withParameters = (exportDefinitions: AutomationExportDefinition[]) =>
        withRebuiltExportDefinitions(automation, exportDefinitions, parametersByTab).exportDefinitions ?? [];

    const kept = current.flatMap((exportDefinition) => {
        if (!isOfObject(exportDefinition)) {
            return [exportDefinition];
        }
        return selectedFormats.has(exportDefinition.requestPayload.format)
            ? withParameters([exportDefinition])
            : [];
    });
    const added = createExportDefinitions(formats.filter((format) => !objectFormats.has(format)));

    return { ...automation, exportDefinitions: [...kept, ...withParameters(added)] };
}

/**
 * Applies the export-content timezone to every export definition of the automation. Undefined
 * removes the timezone so the backend derives it at run time from the stored dashboard; widget
 * exports, for which the backend cannot read the dashboard, get `widgetExportsDefaultTimezoneId`.
 */
export function withExportDefinitionsTimezone(
    automation: IAutomationMetadataObjectDefinition,
    timezoneId: string | undefined,
    widgetExportsDefaultTimezoneId?: string,
): IAutomationMetadataObjectDefinition {
    if (!automation.exportDefinitions?.length) {
        return automation;
    }
    return {
        ...automation,
        exportDefinitions: automation.exportDefinitions.map((definition) => {
            // a shallow copy mutated in place: rest-destructuring the payload union would lose
            // the member TypeScript correlates with `definition` and force a cast
            const requestPayload = { ...definition.requestPayload };
            const definitionTimezoneId =
                timezoneId ??
                (isExportDefinitionVisualizationObjectRequestPayload(requestPayload)
                    ? widgetExportsDefaultTimezoneId
                    : undefined);
            if (definitionTimezoneId) {
                requestPayload.timezoneId = definitionTimezoneId;
            } else {
                delete requestPayload.timezoneId;
            }
            return { ...definition, requestPayload };
        }),
    };
}

/**
 * The export-content timezone stored with the automation, read from the export definitions of the
 * dialog's object (see {@link isExportDefinitionOfDialogObject}), else from the first one. Widget
 * exports of a dashboard schedule at Default carry a timezone that the dashboard exports do not.
 */
export function getExportDefinitionsTimezone(
    automation: IAutomationMetadataObjectDefinition | undefined,
    dialogWidgetId?: string,
): string | undefined {
    const exportDefinitions = automation?.exportDefinitions ?? [];
    const dialogObjectDefinition = exportDefinitions.find((exportDefinition) =>
        isExportDefinitionOfDialogObject(exportDefinition, dialogWidgetId),
    );
    return (dialogObjectDefinition ?? exportDefinitions[0])?.requestPayload.timezoneId;
}

export function newDashboardExportDefinitionMetadataObjectDefinition({
    dashboardId,
    dashboardTitle,
    dashboardFilters,
    filtersByTab,
    format,
    templateId,
    timezoneId,
}: {
    dashboardId: string;
    dashboardTitle: string;
    dashboardFilters?: FilterContextItem[];
    filtersByTab?: Record<string, FilterContextItem[]>;
    format: DashboardAttachmentType;
    templateId?: string;
    timezoneId?: string;
}): IExportDefinitionMetadataObjectDefinition {
    // Use filtersByTab if provided, otherwise fall back to simple filters
    const filtersObj = filtersByTab
        ? { filtersByTab }
        : dashboardFilters
          ? { filters: dashboardFilters }
          : {};

    const settingsObj = format === "XLSX" ? { settings: { mergeHeaders: true, exportInfo: true } } : {};

    return {
        type: "exportDefinition",
        title: dashboardTitle,
        requestPayload: {
            type: "dashboard",
            fileName: dashboardTitle,
            format,
            content: {
                dashboard: dashboardId,
                ...filtersObj,
            },
            ...settingsObj,
            ...(templateId ? { templateId } : {}),
            ...(timezoneId ? { timezoneId } : {}),
        },
    };
}

/**
 * The filters a widget export of the given format stores. The chosen list is stored as given, an
 * empty one included: a widget export without filters falls back to the dashboard's stored filters,
 * including the restricted ones the schedule left out.
 */
export function widgetExportFilters(
    format: WidgetAttachmentType,
    filters: {
        dashboardFilters: FilterContextItem[] | undefined;
        widgetFilters: IFilter[] | undefined;
        widgetFiltersWithInsight: IFilter[] | undefined;
    },
): IFilter[] | FilterContextItem[] | undefined {
    if (format === "CSV") {
        // insight filters merged on the frontend
        return filters.widgetFiltersWithInsight;
    }
    if (format === "CSV_RAW") {
        // insight filters merged on the backend
        return filters.widgetFilters;
    }
    // the backend merges the insight filters
    return filters.dashboardFilters;
}

export function newWidgetExportDefinitionMetadataObjectDefinition({
    insight,
    widget,
    dashboardId,
    format,
    widgetFilters,
    widgetFiltersWithInsight,
    dashboardFilters,
    defaultPdfPageSize,
    defaultCsvDelimiter,
    timezoneId,
}: {
    insight: IInsight;
    widget: IWidget;
    dashboardId: string;
    format: WidgetAttachmentType;
    widgetFilters: IFilter[] | undefined;
    widgetFiltersWithInsight: IFilter[] | undefined;
    dashboardFilters: FilterContextItem[] | undefined;
    defaultPdfPageSize?: IExportDefinitionVisualizationObjectSettings["pageSize"];
    defaultCsvDelimiter?: string;
    /**
     * Effective dashboard timezone baked into the definition. Unlike dashboard export definitions,
     * widget exports always carry it when defined — the backend does not load the dashboard object
     * for widget exports, so it has no access to the dashboard's timezone configuration.
     */
    timezoneId?: string;
}): IExportDefinitionMetadataObjectDefinition {
    const widgetTitle = widget.title;

    const filters = widgetExportFilters(format, {
        dashboardFilters,
        widgetFilters,
        widgetFiltersWithInsight,
    });

    const grandTotalsPosition = insightProperties(insight)?.["controls"]?.["grandTotalsPosition"];

    const pdfSettings: IExportDefinitionVisualizationObjectSettings = {
        pageSize: defaultPdfPageSize ?? "A4",
        orientation: "portrait",
        exportInfo: true,
        ...(grandTotalsPosition ? { grandTotalsPosition } : {}),
    };

    const xlsxSettings: IExportDefinitionVisualizationObjectSettings = {
        mergeHeaders: true,
        exportInfo: true,
        ...(grandTotalsPosition ? { grandTotalsPosition } : {}),
    };

    const csvSettings: IExportDefinitionVisualizationObjectSettings = {
        ...(defaultCsvDelimiter ? { delimiter: defaultCsvDelimiter } : {}),
        ...(grandTotalsPosition ? { grandTotalsPosition } : {}),
    };
    const hasCsvSettings = Object.keys(csvSettings).length > 0;

    const settingsObj =
        format === "XLSX"
            ? { settings: xlsxSettings }
            : format === "PDF_TABULAR"
              ? { settings: pdfSettings }
              : (format === "CSV" || format === "CSV_RAW") && hasCsvSettings
                ? { settings: csvSettings }
                : {};

    return {
        type: "exportDefinition",
        title: widgetTitle,
        requestPayload: {
            type: "visualizationObject",
            fileName: widgetTitle,
            format: format,
            content: {
                visualizationObject: insight.insight.identifier,
                widget: widget.identifier,
                dashboard: dashboardId,
                ...(filters ? { filters } : {}),
            },
            ...settingsObj,
            ...(timezoneId ? { timezoneId } : {}),
        },
    };
}

type RawExportQueryInputs = Pick<IExportDefinitionVisualizationObjectContent, "filters" | "parametersByTab">;

function getRawExportQueryInputsByWidget(
    automation: IAutomationMetadataObjectDefinition | undefined,
): Map<string, RawExportQueryInputs> {
    const inputsByWidget = new Map<string, RawExportQueryInputs>();
    for (const { requestPayload } of automation?.exportDefinitions ?? []) {
        if (
            isExportDefinitionVisualizationObjectRequestPayload(requestPayload) &&
            requestPayload.format === "CSV_RAW" &&
            requestPayload.content.widget &&
            !inputsByWidget.has(requestPayload.content.widget)
        ) {
            const { filters, parametersByTab } = requestPayload.content;
            inputsByWidget.set(requestPayload.content.widget, { filters, parametersByTab });
        }
    }
    return inputsByWidget;
}

/**
 * The widgets whose raw CSV exports get a newly prepared execution when the schedule is saved: the
 * widget the dialog is opened for, every widget whose raw export was added in the dialog, and, with
 * `includeChangedQueryInputs`, every widget whose raw export got other filters or parameters. Any
 * other raw export keeps the execution stored with it.
 */
export function getRawExportWidgetIdsToPrepare(
    automation: IAutomationMetadataObjectDefinition,
    storedAutomation: IAutomationMetadataObjectDefinition | undefined,
    dialogWidgetId: string | undefined,
    includeChangedQueryInputs = false,
): string[] {
    const storedInputs = getRawExportQueryInputsByWidget(storedAutomation);
    const changedWidgetIds = [...getRawExportQueryInputsByWidget(automation)].flatMap(([widgetId, inputs]) =>
        !storedInputs.has(widgetId) ||
        (includeChangedQueryInputs && !_isEqual(storedInputs.get(widgetId), inputs))
            ? [widgetId]
            : [],
    );
    return [...new Set([...(dialogWidgetId ? [dialogWidgetId] : []), ...changedWidgetIds])];
}
