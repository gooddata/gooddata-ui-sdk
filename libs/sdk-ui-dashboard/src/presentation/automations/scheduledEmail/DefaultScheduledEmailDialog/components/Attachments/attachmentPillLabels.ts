// (C) 2026 GoodData Corporation

import { type IntlShape, type MessageDescriptor, defineMessages } from "react-intl";

import { type IconType } from "@gooddata/sdk-ui-kit";

import {
    type IScheduledEmailDialogAttachment,
    type ScheduledEmailDialogAttachmentFormat,
} from "../../../types.js";

const formatMessages = defineMessages({
    widgetPng: { id: "scheduledEmail.attachmentFormat.widget.png" },
    widgetPptx: { id: "scheduledEmail.attachmentFormat.widget.pptx" },
    widgetPdf: { id: "scheduledEmail.attachmentFormat.widget.pdf" },
    widgetPdfTabular: { id: "scheduledEmail.attachmentFormat.widget.pdfTabular" },
    widgetXlsx: { id: "scheduledEmail.attachmentFormat.widget.formattedXLSX" },
    widgetCsv: { id: "scheduledEmail.attachmentFormat.widget.formattedCSV" },
    widgetCsvRaw: { id: "scheduledEmail.attachmentFormat.widget.rawCSV" },
    dashboardPdf: { id: "scheduledEmail.attachmentFormat.dashboard.pdf" },
    dashboardPdfSlides: { id: "scheduledEmail.attachmentFormat.dashboard.pdfSlides" },
    dashboardPptx: { id: "scheduledEmail.attachmentFormat.dashboard.pptx" },
    dashboardXlsx: { id: "scheduledEmail.attachmentFormat.dashboard.formattedXLSX" },
});

const WIDGET_FORMAT_MESSAGES: Partial<Record<ScheduledEmailDialogAttachmentFormat, MessageDescriptor>> = {
    PNG: formatMessages.widgetPng,
    PPTX: formatMessages.widgetPptx,
    PDF: formatMessages.widgetPdf,
    PDF_TABULAR: formatMessages.widgetPdfTabular,
    XLSX: formatMessages.widgetXlsx,
    CSV: formatMessages.widgetCsv,
    CSV_RAW: formatMessages.widgetCsvRaw,
};

const DASHBOARD_FORMAT_MESSAGES: Partial<Record<ScheduledEmailDialogAttachmentFormat, MessageDescriptor>> = {
    PDF: formatMessages.dashboardPdf,
    PDF_SLIDES: formatMessages.dashboardPdfSlides,
    PPTX: formatMessages.dashboardPptx,
    XLSX: formatMessages.dashboardXlsx,
};

const FORMAT_EXTENSIONS: Record<ScheduledEmailDialogAttachmentFormat, string> = {
    PNG: ".png",
    PPTX: ".pptx",
    PDF: ".pdf",
    PDF_TABULAR: ".pdf",
    PDF_SLIDES: ".pdf",
    XLSX: ".xlsx",
    CSV: ".csv",
    CSV_RAW: ".csv",
    HTML: ".html",
};

/**
 * The name of a format of the attachment, for example "Formatted data (.xlsx)".
 */
export function getAttachmentFormatLabel(
    intl: IntlShape,
    type: IScheduledEmailDialogAttachment["type"],
    format: ScheduledEmailDialogAttachmentFormat,
): string {
    const message = (type === "dashboard" ? DASHBOARD_FORMAT_MESSAGES : WIDGET_FORMAT_MESSAGES)[format];
    return message ? intl.formatMessage(message) : FORMAT_EXTENSIONS[format];
}

/**
 * The tag of an attachment pill: the extension of its only format, for example "(.pdf)", or the
 * number of its formats, for example "(2)".
 */
export function getAttachmentTag(formats: ScheduledEmailDialogAttachmentFormat[]): string | undefined {
    if (formats.length === 0) {
        return undefined;
    }
    return formats.length === 1 ? `(${FORMAT_EXTENSIONS[formats[0]]})` : `(${formats.length})`;
}

const objectTypeMessages = defineMessages({
    dashboard: { id: "scheduledEmail.attachments.objectType.dashboard" },
    visualization: { id: "scheduledEmail.attachments.objectType.visualization" },
    area: { id: "scheduledEmail.attachments.objectType.area" },
    bar: { id: "scheduledEmail.attachments.objectType.bar" },
    bubble: { id: "scheduledEmail.attachments.objectType.bubble" },
    bullet: { id: "scheduledEmail.attachments.objectType.bullet" },
    column: { id: "scheduledEmail.attachments.objectType.column" },
    combo: { id: "scheduledEmail.attachments.objectType.combo" },
    dependencywheel: { id: "scheduledEmail.attachments.objectType.dependencywheel" },
    donut: { id: "scheduledEmail.attachments.objectType.donut" },
    funnel: { id: "scheduledEmail.attachments.objectType.funnel" },
    headline: { id: "scheduledEmail.attachments.objectType.headline" },
    heatmap: { id: "scheduledEmail.attachments.objectType.heatmap" },
    line: { id: "scheduledEmail.attachments.objectType.line" },
    pie: { id: "scheduledEmail.attachments.objectType.pie" },
    pushpin: { id: "scheduledEmail.attachments.objectType.pushpin" },
    pyramid: { id: "scheduledEmail.attachments.objectType.pyramid" },
    repeater: { id: "scheduledEmail.attachments.objectType.repeater" },
    sankey: { id: "scheduledEmail.attachments.objectType.sankey" },
    scatter: { id: "scheduledEmail.attachments.objectType.scatter" },
    table: { id: "scheduledEmail.attachments.objectType.table" },
    treemap: { id: "scheduledEmail.attachments.objectType.treemap" },
    waterfall: { id: "scheduledEmail.attachments.objectType.waterfall" },
    xirr: { id: "scheduledEmail.attachments.objectType.xirr" },
});

interface IVisualizationTypeMeta {
    icon: IconType;
    message: MessageDescriptor;
}

const VISUALIZATION_TYPES: Partial<Record<string, IVisualizationTypeMeta>> = {
    area: { icon: "visualizationArea", message: objectTypeMessages.area },
    bar: { icon: "visualizationBar", message: objectTypeMessages.bar },
    bubble: { icon: "visualizationBubble", message: objectTypeMessages.bubble },
    bullet: { icon: "visualizationBullet", message: objectTypeMessages.bullet },
    column: { icon: "visualizationColumn", message: objectTypeMessages.column },
    combo: { icon: "visualizationCombo", message: objectTypeMessages.combo },
    combo2: { icon: "visualizationCombo", message: objectTypeMessages.combo },
    dependencywheel: { icon: "visualizationDependencywheel", message: objectTypeMessages.dependencywheel },
    donut: { icon: "visualizationDonut", message: objectTypeMessages.donut },
    funnel: { icon: "visualizationFunnel", message: objectTypeMessages.funnel },
    headline: { icon: "visualizationHeadline", message: objectTypeMessages.headline },
    heatmap: { icon: "visualizationHeatmap", message: objectTypeMessages.heatmap },
    line: { icon: "visualizationLine", message: objectTypeMessages.line },
    pie: { icon: "visualizationPie", message: objectTypeMessages.pie },
    pushpin: { icon: "visualizationPushpin", message: objectTypeMessages.pushpin },
    pushpinnext: { icon: "visualizationPushpin", message: objectTypeMessages.pushpin },
    pyramid: { icon: "visualizationPyramid", message: objectTypeMessages.pyramid },
    repeater: { icon: "visualizationRepeater", message: objectTypeMessages.repeater },
    sankey: { icon: "visualizationSankey", message: objectTypeMessages.sankey },
    scatter: { icon: "visualizationScatter", message: objectTypeMessages.scatter },
    table: { icon: "visualizationTable", message: objectTypeMessages.table },
    tablenext: { icon: "visualizationTable", message: objectTypeMessages.table },
    treemap: { icon: "visualizationTreemap", message: objectTypeMessages.treemap },
    waterfall: { icon: "visualizationWaterfall", message: objectTypeMessages.waterfall },
    xirr: { icon: "visualizationXirr", message: objectTypeMessages.xirr },
};

/**
 * The icon of an attachment pill: the dashboard icon, or the chart type of the widget.
 */
export function getAttachmentIcon({
    type,
    visualizationType,
}: Pick<IScheduledEmailDialogAttachment, "type" | "visualizationType">): IconType {
    if (type === "dashboard") {
        return "dashboard";
    }
    return (visualizationType && VISUALIZATION_TYPES[visualizationType]?.icon) || "visualization";
}

/**
 * The spoken type of an attachment, for example "dashboard" or "line chart".
 */
export function getAttachmentTypeName(
    intl: IntlShape,
    { type, visualizationType }: IScheduledEmailDialogAttachment,
): string {
    if (type === "dashboard") {
        return intl.formatMessage(objectTypeMessages.dashboard);
    }
    const message =
        (visualizationType && VISUALIZATION_TYPES[visualizationType]?.message) ||
        objectTypeMessages.visualization;
    return intl.formatMessage(message);
}
