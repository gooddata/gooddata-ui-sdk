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

type AttachmentSettingsChange = Pick<IScheduledEmailDialogAttachmentChange, "settings" | "slidesTemplateIds">;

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
    change: AttachmentSettingsChange,
): IAutomationMetadataObjectDefinition {
    if (!change.settings && !change.slidesTemplateIds) {
        return automation;
    }
    return {
        ...automation,
        exportDefinitions: automation.exportDefinitions?.map((exportDefinition) =>
            isOfObject(exportDefinition)
                ? withExportDefinitionChangeSettings(exportDefinition, change)
                : exportDefinition,
        ),
    };
}

/**
 * Returns the export definition with the settings and the export template a change holds for its format.
 */
export function withExportDefinitionChangeSettings(
    exportDefinition: AutomationExportDefinition,
    { settings, slidesTemplateIds }: AttachmentSettingsChange,
): AutomationExportDefinition {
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
}

function getWidgetFormatRestrictions(
    insight: IInsight | undefined,
    { rules, isDataExportSupported, storesFilters }: AttachmentFormatRulesInput,
) {
    const { excluded, notOffered } = getWidgetAttachmentRestrictions({
        ...rules,
        // an unknown insight restricts nothing here: such a widget offers only its saved formats
        isTabularPdfSupported: !insight || insightVisualizationType(insight) === "table",
        isDataExportSupported: !insight || isDataExportSupported(insight),
    });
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

type AttachmentFormatRulesInput = Pick<
    IScheduledEmailDialogAttachmentsInput,
    "rules" | "isDataExportSupported" | "storesFilters"
>;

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
    input: IScheduledEmailDialogAttachmentsInput,
): IAttachmentObject {
    if (id === DASHBOARD_ATTACHMENT_ID) {
        return { type: "dashboard", title: input.dashboardTitle, canAddFormats: true, order: -1 };
    }

    const { index, attachmentWidget, dialogWidget, insight } = findAttachmentWidget(id, input);
    const fallbackTitle = exportDefinitions[0].title || exportDefinitions[0].requestPayload.fileName;

    return {
        type: "widget",
        widgetRef: attachmentWidget?.widget.ref ?? dialogWidget?.ref,
        title: attachmentWidget?.widget.title || dialogWidget?.title || fallbackTitle,
        insight,
        canAddFormats: !!insight,
        order: index >= 0 ? index : dialogWidget && !input.attachmentWidgets ? 0 : Number.MAX_SAFE_INTEGER,
    };
}

/**
 * Finds the widget of an attachment among the widgets of the dashboard, with its position there, and
 * in the widget the dialog is opened for.
 */
function findAttachmentWidget(
    id: string,
    {
        dialogWidget,
        attachmentWidgets,
    }: Pick<IScheduledEmailDialogAttachmentsInput, "dialogWidget" | "attachmentWidgets">,
) {
    const index =
        attachmentWidgets?.findIndex(({ widget }) => getWidgetAttachmentId(widget.identifier) === id) ?? -1;
    const attachmentWidget = index >= 0 ? attachmentWidgets?.[index] : undefined;
    const matchingDialogWidget =
        dialogWidget && getWidgetAttachmentId(dialogWidget.identifier) === id ? dialogWidget : undefined;
    return {
        index,
        attachmentWidget,
        dialogWidget: matchingDialogWidget,
        insight: attachmentWidget?.insight ?? matchingDialogWidget?.insight,
    };
}

function newAttachment(
    id: string,
    exportDefinitions: AutomationExportDefinition[],
    object: IAttachmentObject,
    input: IScheduledEmailDialogAttachmentsInput,
): IScheduledEmailDialogAttachment {
    const { rules, defaultPdfPageSize } = input;
    const formats = exportDefinitions.map(({ requestPayload }) => requestPayload.format);
    const { all, excluded, notOffered } =
        object.type === "dashboard"
            ? {
                  all: ALL_DASHBOARD_ATTACHMENTS as ScheduledEmailDialogAttachmentFormat[],
                  excluded: rules.isSlidesExportEnabled ? [] : SLIDE_DASHBOARD_ATTACHMENTS,
                  notOffered: rules.isTabularExportEnabled ? [] : TABULAR_DASHBOARD_ATTACHMENTS,
              }
            : getWidgetFormatRestrictions(object.insight, input);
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

/**
 * The formats, format settings and export templates a widget starts with when it is added to a
 * scheduled export. It copies them from the most recently added widget, or from the last of the given
 * attachments whose widget is on the dashboard when that one is not among them, and leaves out the
 * formats it is not offered. With no format left, or with no widget to copy, it starts as Snapshot
 * (.png). The dashboard is never copied from.
 */
export function getAddedWidgetAttachmentChange(
    attachmentId: string,
    attachments: IScheduledEmailDialogAttachment[],
    lastAddedAttachmentId: string | undefined,
    input: Omit<IScheduledEmailDialogAttachmentsInput, "exportDefinitions">,
): IScheduledEmailDialogAttachmentChange {
    // only a widget of the dashboard has a reference: one that left it is listed last and is not copied
    const widgets = attachments.filter(({ widgetRef }) => widgetRef);
    const source = widgets.find(({ id }) => id === lastAddedAttachmentId) ?? widgets.at(-1);
    const { all, excluded, notOffered } = getWidgetFormatRestrictions(
        findAttachmentWidget(attachmentId, input).insight,
        input,
    );
    const offered = partitionAttachments({ all, selected: [], excluded, notOffered }).available;
    const formats = offered.filter((format) => source?.formats.includes(format));
    if (!source || formats.length === 0) {
        return { formats: ["PNG"] };
    }

    const { settings, slidesTemplateIds } = source;
    const has = (format: ScheduledEmailDialogAttachmentFormat) => formats.includes(format);
    // a new export already inherits the delimiter and uses the default template
    return {
        formats,
        settings: {
            ...(has("XLSX") ? { XLSX: settings.XLSX } : {}),
            ...(has("PDF_TABULAR") ? { PDF_TABULAR: settings.PDF_TABULAR } : {}),
            ...(has("CSV") && settings.CSV.delimiter !== undefined ? { CSV: settings.CSV } : {}),
            ...(has("CSV_RAW") && settings.CSV_RAW.delimiter !== undefined
                ? { CSV_RAW: settings.CSV_RAW }
                : {}),
        },
        slidesTemplateIds: {
            ...(has("PPTX") && slidesTemplateIds.PPTX ? { PPTX: slidesTemplateIds.PPTX } : {}),
            ...(has("PDF") && slidesTemplateIds.PDF ? { PDF: slidesTemplateIds.PDF } : {}),
        },
    };
}
