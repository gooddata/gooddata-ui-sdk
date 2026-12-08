// (C) 2019-2026 GoodData Corporation

import { type Dispatch, type SetStateAction, useCallback, useRef } from "react";

import {
    type DashboardAttachmentType,
    type FilterContextItem,
    type IAutomationMetadataObjectDefinition,
    type IDashboardExportParameter,
    type IExportDefinitionMetadataObjectDefinition,
    type IExportDefinitionVisualizationObjectSettings,
    type IFilter,
    type IInsight,
    type IWidget,
    type WidgetAttachmentType,
    isExportDefinitionDashboardRequestPayload,
} from "@gooddata/sdk-model";

import {
    getAutomationExportParametersByTab,
    setExportParametersByTab,
} from "../../../../_staging/automation/index.js";
import {
    type IScheduledEmailDialogAttachmentWidget,
    useScheduledEmailDialogContext,
} from "../../contexts/ScheduledEmailDialogContext.js";
import { getAppliedDashboardFilters, getAppliedWidgetFilters } from "../../shared/filters/index.js";
import { ALL_DASHBOARD_ATTACHMENTS } from "../DefaultScheduledEmailDialog/components/Attachments/attachmentFormats.js";
import { useExportTimezones } from "../hooks/useExportTimezones.js";
import {
    type IScheduledEmailDialogAttachmentChange,
    type ScheduledEmailDialogAttachmentFormat,
} from "../types.js";

import {
    DASHBOARD_ATTACHMENT_ID,
    getExportDefinitionAttachmentId,
    getWidgetAttachmentId,
    withExportDefinitionSettings,
    withExportDefinitionTemplateId,
    withObjectExportSettings,
} from "./attachments.js";
import {
    isExportDefinitionOfDialogObject,
    newDashboardExportDefinitionMetadataObjectDefinition,
    newWidgetExportDefinitionMetadataObjectDefinition,
    withObjectExportFormats,
} from "./exportDefinitions.js";
import { type IScheduledEmailExportSettings } from "./types.js";

export interface IUseScheduledEmailExportSettingsProps {
    editedAutomation: IAutomationMetadataObjectDefinition;
    setEditedAutomation: Dispatch<SetStateAction<IAutomationMetadataObjectDefinition>>;
    insight?: IInsight;
    widget?: IWidget;
    storeFilters?: boolean;
    /**
     * The filters selected in the dialog; the filters of a new export of a widget other than the
     * dialog's own are derived from them.
     */
    editedAutomationFilters?: FilterContextItem[];
    /**
     * The filters selected in the dialog per dashboard tab, when the dialog edits them per tab; they
     * replace {@link IUseScheduledEmailExportSettingsProps.editedAutomationFilters} for a widget on that tab.
     */
    editedAutomationFiltersByTab?: Record<string, FilterContextItem[]>;
    /**
     * The current dashboard filters the dialog's widget ignores, which
     * {@link IUseScheduledEmailExportSettingsProps.editedAutomationFilters} leave out; a new export of
     * another widget still applies them.
     */
    filtersIgnoredByDialogWidget?: FilterContextItem[];
    effectiveDashboardFilters: FilterContextItem[] | undefined;
    effectiveDashboardFiltersByTab: Record<string, FilterContextItem[]> | undefined;
    effectiveWidgetFilters: IFilter[];
    effectiveWidgetFiltersWithInsight: IFilter[];
    defaultPdfPageSize?: IExportDefinitionVisualizationObjectSettings["pageSize"];
    /**
     * Live value of the "Schedule time zone" section. When active, it replaces the store-derived
     * defaults for export definitions created by attachment changes.
     */
    scheduleTimezone?: { active: boolean; timezoneId: string | undefined };
}

/**
 * Owns the scheduled export's attachment write path: the per-tab export-parameter wire, which is
 * held outside the automation so it survives an export-definition rebuild, and every handler that
 * rebuilds or patches export definitions and therefore captures that wire.
 *
 * The handlers change only the export definitions of the object the dialog is opened for (the widget,
 * or the dashboard without one). A schedule can hold more objects; their definitions are left as they are.
 *
 * The wire must exist once per dialog, so this hook is called once, by the state provider, and its
 * handlers are published on the actions context. What the attachment section *displays* is a pure
 * function of the draft and is derived per consumer in {@link useScheduledExportAttachments}.
 *
 * @internal
 */
export function useScheduledEmailExportSettings({
    editedAutomation,
    setEditedAutomation,
    insight,
    widget,
    storeFilters,
    editedAutomationFilters,
    editedAutomationFiltersByTab,
    filtersIgnoredByDialogWidget,
    effectiveDashboardFilters,
    effectiveDashboardFiltersByTab,
    effectiveWidgetFilters,
    effectiveWidgetFiltersWithInsight,
    defaultPdfPageSize,
    scheduleTimezone,
}: IUseScheduledEmailExportSettingsProps): IScheduledEmailExportSettings {
    const { dashboardId, dashboardTitle, attachmentWidgets, hiddenFilters, commonDateFilterId } =
        useScheduledEmailDialogContext();

    const { exportTimezoneId: defaultExportTimezoneId, widgetExportsDefaultTimezoneId } = useExportTimezones(
        !!widget && !!insight,
    );

    // The live "Time zone" section value wins over the store-derived default for definitions
    // created while the dialog is open.
    const exportTimezoneId = scheduleTimezone?.active ? scheduleTimezone.timezoneId : defaultExportTimezoneId;

    // Holds the wire outside the automation so it survives a rebuild from zero export definitions —
    // with no definitions `setExportParametersByTab` has nowhere to store it.
    // Seeded from the stored wire.
    const latestParametersWireRef = useRef<Record<string, IDashboardExportParameter[]> | undefined>(
        getAutomationExportParametersByTab(editedAutomation),
    );

    // The user-edit path into `content.parametersByTab`: re-encoded wire in, every export definition
    // patched. Handed to `useAutomationExportParameters`, which owns when to call it. Definition
    // rebuilds preserve the wire separately via `withRebuiltExportDefinitions`.
    const setParametersWire = useCallback(
        (wire: Record<string, IDashboardExportParameter[]> | undefined) => {
            latestParametersWireRef.current = wire;
            setEditedAutomation((automation) => setExportParametersByTab(automation, wire));
        },
        [setEditedAutomation],
    );

    // Re-derived locally (not passed as a prop) so that the `isWidget` check below narrows
    // `widget`/`insight` via TS's aliased-condition control-flow analysis — this requires the boolean
    // to be declared from those exact variables in this same scope, same as in the parent.
    const isWidget = !!widget && !!insight;
    const widgetId = widget?.identifier;
    // a dashboard schedule at Default leaves the time zone to the backend, which cannot read the dashboard for widget exports
    const newWidgetExportTimezoneId =
        exportTimezoneId ?? (isWidget ? undefined : widgetExportsDefaultTimezoneId);

    const onDashboardAttachmentsChange = useCallback(
        (formats: DashboardAttachmentType[]): void => {
            setEditedAutomation((s) =>
                withObjectExportFormats(
                    s,
                    (exportDefinition) =>
                        isExportDefinitionDashboardRequestPayload(exportDefinition.requestPayload),
                    formats,
                    (formatsToAdd) =>
                        formatsToAdd.map((format) =>
                            newDashboardExportDefinitionMetadataObjectDefinition({
                                dashboardId: dashboardId!,
                                dashboardTitle,
                                dashboardFilters: storeFilters ? effectiveDashboardFilters : undefined,
                                filtersByTab: storeFilters ? effectiveDashboardFiltersByTab : undefined,
                                format,
                                timezoneId: exportTimezoneId,
                            }),
                        ),
                    latestParametersWireRef.current,
                ),
            );
        },
        [
            setEditedAutomation,
            dashboardId,
            dashboardTitle,
            storeFilters,
            effectiveDashboardFilters,
            effectiveDashboardFiltersByTab,
            exportTimezoneId,
        ],
    );

    const onWidgetAttachmentsChange = useCallback(
        (formats: WidgetAttachmentType[]): void => {
            if (!widgetId) {
                return;
            }
            setEditedAutomation((s) =>
                withObjectExportFormats(
                    s,
                    (exportDefinition) => isExportDefinitionOfDialogObject(exportDefinition, widgetId),
                    formats,
                    (formatsToAdd) =>
                        isWidget
                            ? formatsToAdd.map((format) =>
                                  newWidgetExportDefinitionMetadataObjectDefinition({
                                      insight,
                                      widget,
                                      dashboardId: dashboardId!,
                                      format,
                                      widgetFilters: effectiveWidgetFilters,
                                      widgetFiltersWithInsight: effectiveWidgetFiltersWithInsight,
                                      dashboardFilters: effectiveDashboardFilters,
                                      defaultPdfPageSize,
                                      timezoneId: exportTimezoneId,
                                  }),
                              )
                            : [],
                    latestParametersWireRef.current,
                ),
            );
        },
        [
            setEditedAutomation,
            widgetId,
            isWidget,
            insight,
            widget,
            dashboardId,
            effectiveWidgetFilters,
            effectiveWidgetFiltersWithInsight,
            effectiveDashboardFilters,
            defaultPdfPageSize,
            exportTimezoneId,
        ],
    );

    const updateDialogObjectDefinitions = useCallback(
        (
            format: ScheduledEmailDialogAttachmentFormat,
            update: (exportDefinition: ExportDefinition) => ExportDefinition,
        ) => {
            setEditedAutomation((s) => ({
                ...s,
                exportDefinitions: s.exportDefinitions?.map((exportDefinition) =>
                    exportDefinition.requestPayload.format === format &&
                    isExportDefinitionOfDialogObject(exportDefinition, widgetId)
                        ? update(exportDefinition)
                        : exportDefinition,
                ),
            }));
        },
        [setEditedAutomation, widgetId],
    );

    const onXlsxSettingsChange = useCallback(
        (settings: IExportDefinitionVisualizationObjectSettings) =>
            updateDialogObjectDefinitions("XLSX", (exportDefinition) =>
                withExportDefinitionSettings(exportDefinition, settings),
            ),
        [updateDialogObjectDefinitions],
    );

    const onPdfSettingsChange = useCallback(
        (settings: IExportDefinitionVisualizationObjectSettings) =>
            updateDialogObjectDefinitions("PDF_TABULAR", (exportDefinition) =>
                withExportDefinitionSettings(exportDefinition, settings),
            ),
        [updateDialogObjectDefinitions],
    );

    const onCsvSettingsChange = useCallback(
        (settings: IExportDefinitionVisualizationObjectSettings) =>
            updateDialogObjectDefinitions("CSV", (exportDefinition) =>
                withExportDefinitionSettings(exportDefinition, settings),
            ),
        [updateDialogObjectDefinitions],
    );

    const onCsvRawSettingsChange = useCallback(
        (settings: IExportDefinitionVisualizationObjectSettings) =>
            updateDialogObjectDefinitions("CSV_RAW", (exportDefinition) =>
                withExportDefinitionSettings(exportDefinition, settings),
            ),
        [updateDialogObjectDefinitions],
    );

    const onSlidesTemplateIdChange = useCallback(
        (templateId: string | undefined, format: "PPTX" | "PDF_SLIDES" | "PDF") =>
            updateDialogObjectDefinitions(format, (exportDefinition) =>
                withExportDefinitionTemplateId(exportDefinition, templateId),
            ),
        [updateDialogObjectDefinitions],
    );

    const createAttachmentExportDefinitions = useCallback(
        (
            attachmentId: string,
            formats: ScheduledEmailDialogAttachmentFormat[],
        ): IExportDefinitionMetadataObjectDefinition[] => {
            if (attachmentId === DASHBOARD_ATTACHMENT_ID) {
                return formats.filter(isDashboardAttachmentType).map((format) =>
                    newDashboardExportDefinitionMetadataObjectDefinition({
                        dashboardId: dashboardId!,
                        dashboardTitle,
                        dashboardFilters: storeFilters ? effectiveDashboardFilters : undefined,
                        filtersByTab: storeFilters ? effectiveDashboardFiltersByTab : undefined,
                        format,
                        timezoneId: exportTimezoneId,
                    }),
                );
            }

            const isDialogWidget = isWidget && getWidgetAttachmentId(widget.identifier) === attachmentId;
            const target = isDialogWidget
                ? {
                      widget,
                      insight,
                      dashboardFilters: effectiveDashboardFilters,
                      widgetFilters: effectiveWidgetFilters,
                      widgetFiltersWithInsight: effectiveWidgetFiltersWithInsight,
                  }
                : resolveOtherAttachmentWidget(attachmentId, {
                      attachmentWidgets,
                      storesFilters: isWidget || !!storeFilters,
                      editedAutomationFilters,
                      editedAutomationFiltersByTab,
                      filtersIgnoredByDialogWidget,
                      hiddenFilters,
                      commonDateFilterId,
                  });
            if (!target) {
                return [];
            }
            return formats.filter(isWidgetAttachmentType).map((format) =>
                newWidgetExportDefinitionMetadataObjectDefinition({
                    ...target,
                    dashboardId: dashboardId!,
                    format,
                    defaultPdfPageSize,
                    timezoneId: newWidgetExportTimezoneId,
                }),
            );
        },
        [
            dashboardId,
            dashboardTitle,
            storeFilters,
            effectiveDashboardFilters,
            effectiveDashboardFiltersByTab,
            exportTimezoneId,
            newWidgetExportTimezoneId,
            isWidget,
            widget,
            insight,
            effectiveWidgetFilters,
            effectiveWidgetFiltersWithInsight,
            defaultPdfPageSize,
            attachmentWidgets,
            editedAutomationFilters,
            editedAutomationFiltersByTab,
            filtersIgnoredByDialogWidget,
            hiddenFilters,
            commonDateFilterId,
        ],
    );

    const onAttachmentChange = useCallback(
        (
            attachmentId: string,
            { formats, settings, slidesTemplateIds }: IScheduledEmailDialogAttachmentChange,
        ) => {
            const isOfAttachment = (exportDefinition: ExportDefinition) =>
                getExportDefinitionAttachmentId(exportDefinition) === attachmentId;
            setEditedAutomation((s) =>
                withObjectExportSettings(
                    withObjectExportFormats(
                        s,
                        isOfAttachment,
                        formats,
                        (formatsToAdd) => createAttachmentExportDefinitions(attachmentId, formatsToAdd),
                        latestParametersWireRef.current,
                    ),
                    isOfAttachment,
                    { settings, slidesTemplateIds },
                ),
            );
        },
        [setEditedAutomation, createAttachmentExportDefinitions],
    );

    const onAttachmentRemove = useCallback(
        (attachmentId: string) => {
            setEditedAutomation((s) => ({
                ...s,
                exportDefinitions: s.exportDefinitions?.filter(
                    (exportDefinition) => getExportDefinitionAttachmentId(exportDefinition) !== attachmentId,
                ),
            }));
        },
        [setEditedAutomation],
    );

    return {
        setParametersWire,
        onDashboardAttachmentsChange,
        onWidgetAttachmentsChange,
        onXlsxSettingsChange,
        onPdfSettingsChange,
        onCsvSettingsChange,
        onCsvRawSettingsChange,
        onSlidesTemplateIdChange,
        onAttachmentChange,
        onAttachmentRemove,
    };
}

type ExportDefinition = NonNullable<IAutomationMetadataObjectDefinition["exportDefinitions"]>[number];

/**
 * The widget, insight and filters of a new export of a widget other than the dialog's own. Only a
 * widget on the open tab qualifies, because its filters and raw-export execution are resolved there.
 * The filters are the dialog's selection for the widget's tab, plus the filters the dialog's widget
 * ignores. Without stored filters, the export stores none.
 */
function resolveOtherAttachmentWidget(
    attachmentId: string,
    {
        attachmentWidgets,
        storesFilters,
        editedAutomationFilters,
        editedAutomationFiltersByTab,
        filtersIgnoredByDialogWidget,
        hiddenFilters,
        commonDateFilterId,
    }: {
        attachmentWidgets: IScheduledEmailDialogAttachmentWidget[] | undefined;
        storesFilters: boolean;
        editedAutomationFilters: FilterContextItem[] | undefined;
        editedAutomationFiltersByTab: Record<string, FilterContextItem[]> | undefined;
        filtersIgnoredByDialogWidget: FilterContextItem[] | undefined;
        hiddenFilters: FilterContextItem[];
        commonDateFilterId: string | undefined;
    },
) {
    const attachmentWidget = attachmentWidgets?.find(
        ({ widget, isOnActiveTab }) =>
            isOnActiveTab && getWidgetAttachmentId(widget.identifier) === attachmentId,
    );
    const insight = attachmentWidget?.insight;
    if (!attachmentWidget || !insight) {
        return undefined;
    }
    const selectedFilters = editedAutomationFiltersByTab?.[attachmentWidget.tabId] ?? [
        ...(editedAutomationFilters ?? []),
        ...(filtersIgnoredByDialogWidget ?? []),
    ];
    const appliedWidgetFilters = (mergeInsightFilters: boolean) =>
        storesFilters
            ? getAppliedWidgetFilters(
                  selectedFilters,
                  hiddenFilters,
                  attachmentWidget.widget,
                  insight,
                  commonDateFilterId,
                  mergeInsightFilters,
              )
            : undefined;
    return {
        widget: attachmentWidget.widget,
        insight,
        dashboardFilters: getAppliedDashboardFilters(selectedFilters, hiddenFilters, storesFilters),
        widgetFilters: appliedWidgetFilters(false),
        widgetFiltersWithInsight: appliedWidgetFilters(true),
    };
}

function isDashboardAttachmentType(format: string): format is DashboardAttachmentType {
    return (ALL_DASHBOARD_ATTACHMENTS as string[]).includes(format);
}

function isWidgetAttachmentType(format: string): format is WidgetAttachmentType {
    return format !== "PDF_SLIDES";
}
