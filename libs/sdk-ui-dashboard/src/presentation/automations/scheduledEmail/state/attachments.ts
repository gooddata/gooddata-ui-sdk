// (C) 2026 GoodData Corporation

import {
    type IAutomationMetadataObjectDefinition,
    type IExportDefinitionVisualizationObjectSettings,
    type IInsight,
    type ObjRef,
    insightVisualizationType,
    isExportDefinitionVisualizationObjectRequestPayload,
} from "@gooddata/sdk-model";
import {
    DASHBOARD_EXPORT_OBJECT_KEY,
    getExportDefinitionObjectKey,
    getWidgetExportObjectKey,
} from "@gooddata/sdk-ui-ext";

import { type IScheduledEmailDialogAttachmentWidget } from "../../contexts/ScheduledEmailDialogContext.js";
import {
    ALL_DASHBOARD_ATTACHMENTS,
    ALL_WIDGET_ATTACHMENTS,
    type IWidgetAttachmentRules,
    SLIDE_DASHBOARD_ATTACHMENTS,
    TABULAR_DASHBOARD_ATTACHMENTS,
    getWidgetAttachmentRestrictions,
    partitionAttachments,
} from "../DefaultScheduledEmailDialog/components/Attachments/attachmentFormats.js";
import {
    type IScheduledEmailDialogAttachment,
    type IScheduledEmailDialogAttachmentChange,
    type ScheduledEmailDialogAttachmentFormat,
} from "../types.js";

type AutomationExportDefinition = NonNullable<
    IAutomationMetadataObjectDefinition["exportDefinitions"]
>[number];

type SlidesTemplateFormat = "PPTX" | "PDF_SLIDES" | "PDF";

const SLIDES_TEMPLATE_FORMATS: SlidesTemplateFormat[] = ["PPTX", "PDF_SLIDES", "PDF"];

/**
 * Id of the dashboard attachment of a scheduled export.
 */
export const DASHBOARD_ATTACHMENT_ID = DASHBOARD_EXPORT_OBJECT_KEY;

/**
 * Id of the attachment of the widget with the given identifier.
 */
export const getWidgetAttachmentId = getWidgetExportObjectKey;

/**
 * Id of the attachment an export definition belongs to, the same object key the schedule lists and
 * the telemetry use.
 */
export const getExportDefinitionAttachmentId = getExportDefinitionObjectKey;

/**
 * Returns the export definition with the settings of its format applied; a format without settings
 * is returned as it is.
 */
export function withExportDefinitionSettings(
    exportDefinition: AutomationExportDefinition,
    settings: IExportDefinitionVisualizationObjectSettings,
): AutomationExportDefinition {
    const { requestPayload } = exportDefinition;
    switch (requestPayload.format) {
        case "XLSX":
            return {
                ...exportDefinition,
                requestPayload: {
                    ...requestPayload,
                    settings: {
                        ...requestPayload.settings,
                        mergeHeaders: settings.mergeHeaders,
                        exportInfo: settings.exportInfo,
                    },
                },
            };
        case "PDF_TABULAR":
            return {
                ...exportDefinition,
                requestPayload: {
                    ...requestPayload,
                    settings: {
                        ...requestPayload.settings,
                        pageSize: settings.pageSize,
                        orientation: settings.orientation ?? "portrait",
                        exportInfo: settings.exportInfo,
                    },
                },
            };
        case "CSV":
        case "CSV_RAW": {
            const { delimiter: _delimiter, ...restSettings } = requestPayload.settings ?? {};
            return {
                ...exportDefinition,
                requestPayload: {
                    ...requestPayload,
                    settings:
                        settings.delimiter === undefined
                            ? restSettings
                            : { ...restSettings, delimiter: settings.delimiter },
                },
            };
        }
        default:
            return exportDefinition;
    }
}

/**
 * Returns the export definition with the given export template.
 */
export function withExportDefinitionTemplateId(
    exportDefinition: AutomationExportDefinition,
    templateId: string | undefined,
): AutomationExportDefinition {
    return {
        ...exportDefinition,
        requestPayload: {
            ...exportDefinition.requestPayload,
            templateId,
        },
    };
}

/**
 * Applies the settings and export templates of a change to the export definitions of one object.
 */
export function withObjectExportSettings(
    automation: IAutomationMetadataObjectDefinition,
    isOfObject: (exportDefinition: AutomationExportDefinition) => boolean,
    {
        settings,
        slidesTemplateIds,
    }: Pick<IScheduledEmailDialogAttachmentChange, "settings" | "slidesTemplateIds">,
): IAutomationMetadataObjectDefinition {
    if (!settings && !slidesTemplateIds) {
        return automation;
    }
    return {
        ...automation,
        exportDefinitions: automation.exportDefinitions?.map((exportDefinition) => {
            if (!isOfObject(exportDefinition)) {
                return exportDefinition;
            }
            const { format } = exportDefinition.requestPayload;
            let next = exportDefinition;
            const formatSettings = settings && hasOwn(settings, format) ? settings[format] : undefined;
            if (formatSettings) {
                next = withExportDefinitionSettings(next, formatSettings);
            }
            if (slidesTemplateIds && isSlidesTemplateFormat(format) && hasOwn(slidesTemplateIds, format)) {
                next = withExportDefinitionTemplateId(next, slidesTemplateIds[format]);
            }
            return next;
        }),
    };
}

function getWidgetFormatRestrictions(storesFilters: boolean, rules: IWidgetAttachmentRules) {
    const { excluded, notOffered } = getWidgetAttachmentRestrictions(rules);
    return {
        all: ALL_WIDGET_ATTACHMENTS as ScheduledEmailDialogAttachmentFormat[],
        excluded,
        notOffered: storesFilters ? notOffered : [...notOffered, "CSV_RAW" as const],
    };
}

function hasOwn<T extends object>(obj: T, key: PropertyKey): key is keyof T {
    return Object.hasOwn(obj, key);
}

function isSlidesTemplateFormat(format: string): format is SlidesTemplateFormat {
    return (SLIDES_TEMPLATE_FORMATS as string[]).includes(format);
}

/**
 * What decides the attachments of a scheduled export and the formats offered for them.
 */
export interface IScheduledEmailDialogAttachmentsInput {
    exportDefinitions: AutomationExportDefinition[] | undefined;
    dashboardTitle: string;
    /**
     * The widget the dialog is opened for, with its insight.
     */
    dialogWidget?: { identifier: string; ref: ObjRef; title: string; insight?: IInsight };
    /**
     * The insight widgets of the dashboard in tab order and layout order.
     */
    attachmentWidgets?: IScheduledEmailDialogAttachmentWidget[];
    rules: Pick<
        IWidgetAttachmentRules,
        | "isSlidesExportEnabled"
        | "isAccessibilityModeEnabled"
        | "isRawExportEnabled"
        | "isTabularExportEnabled"
    >;
    /**
     * Whether a widget with the given insight supports data export (XLSX, CSV).
     */
    isDataExportSupported: (insight: IInsight) => boolean;
    /**
     * Whether the schedule stores its filters. Without them, raw data (.csv) is not offered for a
     * widget: a raw export runs the query saved with it, which would be the widget's query of the
     * moment, unsaved filter changes and cross-filtering included.
     */
    storesFilters: boolean;
    defaultPdfPageSize?: IExportDefinitionVisualizationObjectSettings["pageSize"];
}

interface IAttachmentObject {
    type: "dashboard" | "widget";
    widgetRef?: ObjRef;
    title: string;
    insight?: IInsight;
    /**
     * Whether new formats can be created for the object.
     */
    canAddFormats: boolean;
    order: number;
}

/**
 * The attachments of a scheduled export, one per object: the dashboard first, then the widgets in tab
 * order and layout order, then the exports that match no widget of the dashboard, in the order they
 * are stored.
 */
export function getScheduledEmailDialogAttachments(
    input: IScheduledEmailDialogAttachmentsInput,
): IScheduledEmailDialogAttachment[] {
    const definitionsByAttachment = new Map<string, AutomationExportDefinition[]>();
    for (const exportDefinition of input.exportDefinitions ?? []) {
        const id = getExportDefinitionAttachmentId(exportDefinition);
        definitionsByAttachment.set(id, [...(definitionsByAttachment.get(id) ?? []), exportDefinition]);
    }

    return [...definitionsByAttachment]
        .map(([id, exportDefinitions]) => ({
            id,
            exportDefinitions,
            object: resolveAttachmentObject(id, exportDefinitions, input),
        }))
        .sort((a, b) => a.object.order - b.object.order)
        .map(({ id, exportDefinitions, object }) => newAttachment(id, exportDefinitions, object, input));
}

function resolveAttachmentObject(
    id: string,
    exportDefinitions: AutomationExportDefinition[],
    { dashboardTitle, dialogWidget, attachmentWidgets }: IScheduledEmailDialogAttachmentsInput,
): IAttachmentObject {
    if (id === DASHBOARD_ATTACHMENT_ID) {
        return { type: "dashboard", title: dashboardTitle, canAddFormats: true, order: -1 };
    }

    const index =
        attachmentWidgets?.findIndex(({ widget }) => getWidgetAttachmentId(widget.identifier) === id) ?? -1;
    const attachmentWidget = index >= 0 ? attachmentWidgets?.[index] : undefined;
    const isDialogWidget = !!dialogWidget && getWidgetAttachmentId(dialogWidget.identifier) === id;
    const insight = attachmentWidget?.insight ?? (isDialogWidget ? dialogWidget.insight : undefined);
    const fallbackTitle = exportDefinitions[0].title || exportDefinitions[0].requestPayload.fileName;

    return {
        type: "widget",
        widgetRef: attachmentWidget?.widget.ref ?? (isDialogWidget ? dialogWidget.ref : undefined),
        title: attachmentWidget?.widget.title || (isDialogWidget ? dialogWidget.title : "") || fallbackTitle,
        insight,
        canAddFormats: !!insight && (isDialogWidget || !!attachmentWidget?.isOnActiveTab),
        order: index >= 0 ? index : isDialogWidget && !attachmentWidgets ? 0 : Number.MAX_SAFE_INTEGER,
    };
}

function newAttachment(
    id: string,
    exportDefinitions: AutomationExportDefinition[],
    object: IAttachmentObject,
    {
        rules,
        isDataExportSupported,
        storesFilters,
        defaultPdfPageSize,
    }: IScheduledEmailDialogAttachmentsInput,
): IScheduledEmailDialogAttachment {
    const formats = exportDefinitions.map(({ requestPayload }) => requestPayload.format);
    const { all, excluded, notOffered } =
        object.type === "dashboard"
            ? {
                  all: ALL_DASHBOARD_ATTACHMENTS as ScheduledEmailDialogAttachmentFormat[],
                  excluded: rules.isSlidesExportEnabled ? [] : SLIDE_DASHBOARD_ATTACHMENTS,
                  notOffered: rules.isTabularExportEnabled ? [] : TABULAR_DASHBOARD_ATTACHMENTS,
              }
            : getWidgetFormatRestrictions(storesFilters, {
                  ...rules,
                  // an unknown insight restricts nothing here: such a widget offers only its saved formats
                  isTabularPdfSupported:
                      !object.insight || insightVisualizationType(object.insight) === "table",
                  isDataExportSupported: !object.insight || isDataExportSupported(object.insight),
              });
    const { available, visibleSelected } = partitionAttachments<ScheduledEmailDialogAttachmentFormat>({
        all,
        selected: formats,
        excluded,
        notOffered,
    });
    const visibleFormats = all.filter((format) => visibleSelected.includes(format));
    const selectableFormats = object.canAddFormats
        ? all.filter((format) => available.includes(format) || visibleSelected.includes(format))
        : visibleFormats;

    const findSettings = (format: ScheduledEmailDialogAttachmentFormat) =>
        exportDefinitions.find(({ requestPayload }) => requestPayload.format === format)?.requestPayload
            .settings;
    const xlsx = findSettings("XLSX");
    const pdfPayload = exportDefinitions.find(
        ({ requestPayload }) => requestPayload.format === "PDF_TABULAR",
    )?.requestPayload;
    const pdf =
        pdfPayload && isExportDefinitionVisualizationObjectRequestPayload(pdfPayload)
            ? pdfPayload.settings
            : undefined;
    const csv = findSettings("CSV");
    const csvRaw = findSettings("CSV_RAW");
    const findTemplateId = (format: SlidesTemplateFormat) =>
        exportDefinitions.find(({ requestPayload }) => requestPayload.format === format)?.requestPayload
            .templateId;

    return {
        id,
        type: object.type,
        ...(object.widgetRef ? { widgetRef: object.widgetRef } : {}),
        title: object.title,
        visualizationType: object.insight ? insightVisualizationType(object.insight) : undefined,
        formats,
        visibleFormats,
        selectableFormats,
        settings: {
            XLSX: { mergeHeaders: xlsx?.mergeHeaders ?? true, exportInfo: xlsx?.exportInfo ?? true },
            PDF_TABULAR: {
                pageSize: pdf?.pageSize ?? defaultPdfPageSize ?? "A4",
                orientation: pdf?.orientation ?? "portrait",
                exportInfo: pdf?.exportInfo ?? true,
            },
            CSV: { delimiter: csv && "delimiter" in csv ? csv.delimiter : undefined },
            CSV_RAW: { delimiter: csvRaw && "delimiter" in csvRaw ? csvRaw.delimiter : undefined },
        },
        slidesTemplateIds: {
            PPTX: findTemplateId("PPTX"),
            PDF_SLIDES: findTemplateId("PDF_SLIDES"),
            PDF: findTemplateId("PDF"),
        },
    };
}
