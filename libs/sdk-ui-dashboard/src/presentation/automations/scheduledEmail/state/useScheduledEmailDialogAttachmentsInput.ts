// (C) 2026 GoodData Corporation

import { useMemo } from "react";

import { type IInsight } from "@gooddata/sdk-model";
import { getInsightVisualizationMeta } from "@gooddata/sdk-ui-ext";

import { useAutomationsContext } from "../../contexts/AutomationsContext.js";
import { useScheduledEmailDialogContext } from "../../contexts/ScheduledEmailDialogContext.js";
import { getDefaultPdfPageSize } from "../utils/pdfPageSize.js";

import { type IScheduledEmailDialogAttachmentsInput } from "./attachments.js";
import { useScheduledEmailScopeWidget } from "./useScheduledEmailScopeWidget.js";

/**
 * What the dialog decides about the attachments of a scheduled export: the objects that can be
 * attached, the rules of the formats offered for them, and whether the schedule stores its filters,
 * which the schedule of a single widget always does. The draft adds the export definitions.
 *
 * @param storeFilters - whether the dialog is set to save the filters with the schedule
 * @internal
 */
export function useScheduledEmailDialogAttachmentsInput(
    storeFilters: boolean,
): Omit<IScheduledEmailDialogAttachmentsInput, "exportDefinitions"> {
    const {
        settings,
        features: { enableSlideshowExports, canExportTabular },
    } = useAutomationsContext();
    const { dashboardTitle, widget, widgetTitle, insight, attachmentWidgets } =
        useScheduledEmailDialogContext();
    const { widget: scopeWidget, insight: scopeInsight } = useScheduledEmailScopeWidget();
    const storesFilters = (!!scopeWidget && !!scopeInsight) || storeFilters;

    return useMemo(
        () => ({
            dashboardTitle,
            dialogWidget: widget
                ? {
                      identifier: widget.identifier,
                      ref: widget.ref,
                      title: widgetTitle ?? widget.title,
                      insight,
                  }
                : undefined,
            attachmentWidgets,
            rules: {
                isSlidesExportEnabled: enableSlideshowExports,
                isAccessibilityModeEnabled: settings?.enableAccessibilityMode === true,
                isRawExportEnabled: settings?.enableRawExports === true,
                isTabularExportEnabled: canExportTabular,
            },
            isDataExportSupported: (widgetInsight: IInsight) =>
                getInsightVisualizationMeta(widgetInsight, settings).supportsExport,
            storesFilters,
            defaultPdfPageSize: getDefaultPdfPageSize(settings?.formatLocale),
        }),
        [
            dashboardTitle,
            widget,
            widgetTitle,
            insight,
            attachmentWidgets,
            enableSlideshowExports,
            settings,
            canExportTabular,
            storesFilters,
        ],
    );
}
