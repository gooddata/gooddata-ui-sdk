// (C) 2019-2026 GoodData Corporation

import { useMemo } from "react";

import {
    isExportDefinitionDashboardRequestPayload,
    isExportDefinitionVisualizationObjectRequestPayload,
} from "@gooddata/sdk-model";

import { useAutomationsContext } from "../../contexts/AutomationsContext.js";
import { useScheduledEmailDialogContext } from "../../contexts/ScheduledEmailDialogContext.js";
import { getDefaultPdfPageSize } from "../utils/pdfPageSize.js";

import { isExportDefinitionOfDialogObject } from "./exportDefinitions.js";
import { useScheduledExportDraft } from "./ScheduledExportDraftContext.js";
import { type IScheduledExportAttachments } from "./types.js";

/**
 * Reads what the scheduled-export dialog's attachment section displays: the selected formats, which
 * export kinds are present, the per-format settings with their fallbacks, and the slides template
 * chosen per format.
 *
 * The formats, settings and templates are those of the object the dialog is opened for (the widget, or
 * the dashboard without one); a schedule can hold export definitions of other objects too.
 *
 * Derived per consumer rather than published on a context: every value is a pure function of the
 * draft and of workspace settings, and no consumer observes their identity. The handlers that
 * *change* attachments are on {@link useScheduledExportActions}, because they capture the stored
 * export-parameter wire, which must exist once per dialog.
 *
 * @beta
 */
export function useScheduledExportAttachments(): IScheduledExportAttachments {
    const { settings } = useAutomationsContext();
    const { widget } = useScheduledEmailDialogContext();
    const { editedAutomation } = useScheduledExportDraft();

    const defaultPdfPageSize = getDefaultPdfPageSize(settings?.formatLocale);
    const widgetId = widget?.identifier;

    const objectExportDefinitions = useMemo(
        () =>
            editedAutomation.exportDefinitions?.filter((exportDefinition) =>
                isExportDefinitionOfDialogObject(exportDefinition, widgetId),
            ),
        [editedAutomation.exportDefinitions, widgetId],
    );

    const selectedAttachments = useMemo(() => {
        return (
            objectExportDefinitions
                ?.map((exportDefinition) => exportDefinition.requestPayload.format)
                .filter(Boolean) ?? []
        );
    }, [objectExportDefinitions]);

    const isDashboardExportSelected =
        editedAutomation.exportDefinitions?.some((exportDefinition) =>
            isExportDefinitionDashboardRequestPayload(exportDefinition.requestPayload),
        ) ?? true;

    const isCsvExportSelected =
        editedAutomation.exportDefinitions?.some((exportDefinition) => {
            if (isExportDefinitionVisualizationObjectRequestPayload(exportDefinition.requestPayload)) {
                return exportDefinition.requestPayload.format === "CSV";
            }

            return false;
        }) ?? false;

    const isXlsxExportSelected =
        editedAutomation.exportDefinitions?.some((exportDefinition) => {
            if (isExportDefinitionVisualizationObjectRequestPayload(exportDefinition.requestPayload)) {
                return exportDefinition.requestPayload.format === "XLSX";
            }

            return false;
        }) ?? false;

    const xlsxExportSettings = objectExportDefinitions?.find(
        (exportDefinition) => exportDefinition.requestPayload.format === "XLSX",
    )?.requestPayload.settings;

    const xlsxSettings = {
        mergeHeaders: xlsxExportSettings?.mergeHeaders ?? true,
        exportInfo: xlsxExportSettings?.exportInfo ?? true,
    };

    const pdfVisualizationSettings = objectExportDefinitions?.find(
        (exportDefinition) =>
            isExportDefinitionVisualizationObjectRequestPayload(exportDefinition.requestPayload) &&
            exportDefinition.requestPayload.format === "PDF_TABULAR",
    )?.requestPayload.settings;
    const pdfTabularSettings =
        pdfVisualizationSettings && "pageSize" in pdfVisualizationSettings
            ? pdfVisualizationSettings
            : undefined;
    const pdfSettings = {
        pageSize: pdfTabularSettings?.pageSize ?? defaultPdfPageSize ?? "A4",
        orientation: pdfTabularSettings?.orientation ?? "portrait",
        exportInfo: pdfTabularSettings?.exportInfo ?? true,
    };

    const csvExportDefinition = objectExportDefinitions?.find(
        (exportDefinition) =>
            isExportDefinitionVisualizationObjectRequestPayload(exportDefinition.requestPayload) &&
            exportDefinition.requestPayload.format === "CSV",
    );
    const csvExportSettings =
        csvExportDefinition &&
        isExportDefinitionVisualizationObjectRequestPayload(csvExportDefinition.requestPayload)
            ? csvExportDefinition.requestPayload.settings
            : undefined;
    const csvSettings = {
        delimiter: csvExportSettings?.delimiter,
    };

    const csvRawExportDefinition = objectExportDefinitions?.find(
        (exportDefinition) =>
            isExportDefinitionVisualizationObjectRequestPayload(exportDefinition.requestPayload) &&
            exportDefinition.requestPayload.format === "CSV_RAW",
    );
    const csvRawExportSettings =
        csvRawExportDefinition &&
        isExportDefinitionVisualizationObjectRequestPayload(csvRawExportDefinition.requestPayload)
            ? csvRawExportDefinition.requestPayload.settings
            : undefined;
    const csvRawSettings = {
        delimiter: csvRawExportSettings?.delimiter,
    };

    const getTemplateIdForFormat = (format: "PPTX" | "PDF_SLIDES" | "PDF") =>
        objectExportDefinitions?.find((ed) => ed.requestPayload.format === format)?.requestPayload.templateId;
    const slidesTemplateIds = {
        PPTX: getTemplateIdForFormat("PPTX"),
        PDF_SLIDES: getTemplateIdForFormat("PDF_SLIDES"),
        PDF: getTemplateIdForFormat("PDF"),
    };

    return {
        selectedAttachments,
        isDashboardExportSelected,
        isCsvExportSelected,
        isXlsxExportSelected,
        xlsxSettings,
        pdfSettings,
        csvSettings,
        csvRawSettings,
        slidesTemplateIds,
    };
}
