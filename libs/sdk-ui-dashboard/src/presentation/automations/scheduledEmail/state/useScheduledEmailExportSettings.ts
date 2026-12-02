// (C) 2019-2026 GoodData Corporation

import { type Dispatch, type SetStateAction, useCallback, useRef } from "react";

import {
    type DashboardAttachmentType,
    type FilterContextItem,
    type IAutomationMetadataObjectDefinition,
    type IDashboardExportParameter,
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
import { useScheduledEmailDialogContext } from "../../contexts/ScheduledEmailDialogContext.js";
import { useExportTimezones } from "../hooks/useExportTimezones.js";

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
    effectiveDashboardFilters,
    effectiveDashboardFiltersByTab,
    effectiveWidgetFilters,
    effectiveWidgetFiltersWithInsight,
    defaultPdfPageSize,
    scheduleTimezone,
}: IUseScheduledEmailExportSettingsProps): IScheduledEmailExportSettings {
    const { dashboardId, dashboardTitle } = useScheduledEmailDialogContext();

    const { exportTimezoneId: defaultExportTimezoneId } = useExportTimezones(!!widget && !!insight);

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

    const onXlsxSettingsChange = useCallback(
        (settings: IExportDefinitionVisualizationObjectSettings) => {
            setEditedAutomation((s) => ({
                ...s,
                exportDefinitions: s.exportDefinitions?.map((exportDefinition) => {
                    if (
                        exportDefinition.requestPayload.format !== "XLSX" ||
                        !isExportDefinitionOfDialogObject(exportDefinition, widgetId)
                    ) {
                        return exportDefinition;
                    }

                    const nextSettings = {
                        ...exportDefinition.requestPayload?.settings,
                        mergeHeaders: settings.mergeHeaders,
                        exportInfo: settings.exportInfo,
                    };

                    return {
                        ...exportDefinition,
                        requestPayload: {
                            ...exportDefinition.requestPayload,
                            settings: nextSettings,
                        },
                    };
                }),
            }));
        },
        [setEditedAutomation, widgetId],
    );

    const onPdfSettingsChange = useCallback(
        (settings: IExportDefinitionVisualizationObjectSettings) => {
            setEditedAutomation((s) => ({
                ...s,
                exportDefinitions: s.exportDefinitions?.map((exportDefinition) => {
                    if (
                        exportDefinition.requestPayload.format !== "PDF_TABULAR" ||
                        !isExportDefinitionOfDialogObject(exportDefinition, widgetId)
                    ) {
                        return exportDefinition;
                    }

                    const nextSettings = {
                        ...exportDefinition.requestPayload?.settings,
                        pageSize: settings.pageSize,
                        orientation: settings.orientation ?? "portrait",
                        exportInfo: settings.exportInfo,
                    };

                    return {
                        ...exportDefinition,
                        requestPayload: {
                            ...exportDefinition.requestPayload,
                            settings: nextSettings,
                        },
                    };
                }),
            }));
        },
        [setEditedAutomation, widgetId],
    );

    const onCsvSettingsChange = useCallback(
        (settings: IExportDefinitionVisualizationObjectSettings) => {
            setEditedAutomation((s) => ({
                ...s,
                exportDefinitions: s.exportDefinitions?.map((exportDefinition) => {
                    if (
                        exportDefinition.requestPayload.format !== "CSV" ||
                        !isExportDefinitionOfDialogObject(exportDefinition, widgetId)
                    ) {
                        return exportDefinition;
                    }

                    const { delimiter: _delimiter, ...restSettings } =
                        exportDefinition.requestPayload.settings ?? {};
                    const nextSettings =
                        settings.delimiter === undefined
                            ? restSettings
                            : { ...restSettings, delimiter: settings.delimiter };

                    return {
                        ...exportDefinition,
                        requestPayload: {
                            ...exportDefinition.requestPayload,
                            settings: nextSettings,
                        },
                    };
                }),
            }));
        },
        [setEditedAutomation, widgetId],
    );

    const onCsvRawSettingsChange = useCallback(
        (settings: IExportDefinitionVisualizationObjectSettings) => {
            setEditedAutomation((s) => ({
                ...s,
                exportDefinitions: s.exportDefinitions?.map((exportDefinition) => {
                    if (
                        exportDefinition.requestPayload.format !== "CSV_RAW" ||
                        !isExportDefinitionOfDialogObject(exportDefinition, widgetId)
                    ) {
                        return exportDefinition;
                    }

                    const { delimiter: _delimiter, ...restSettings } =
                        exportDefinition.requestPayload.settings ?? {};
                    const nextSettings =
                        settings.delimiter === undefined
                            ? restSettings
                            : { ...restSettings, delimiter: settings.delimiter };

                    return {
                        ...exportDefinition,
                        requestPayload: {
                            ...exportDefinition.requestPayload,
                            settings: nextSettings,
                        },
                    };
                }),
            }));
        },
        [setEditedAutomation, widgetId],
    );

    const onSlidesTemplateIdChange = useCallback(
        (templateId: string | undefined, format: "PPTX" | "PDF_SLIDES" | "PDF") => {
            setEditedAutomation((s) => ({
                ...s,
                exportDefinitions: s.exportDefinitions?.map((exportDefinition) => {
                    if (
                        exportDefinition.requestPayload.format !== format ||
                        !isExportDefinitionOfDialogObject(exportDefinition, widgetId)
                    ) {
                        return exportDefinition;
                    }

                    return {
                        ...exportDefinition,
                        requestPayload: {
                            ...exportDefinition.requestPayload,
                            templateId,
                        },
                    };
                }),
            }));
        },
        [setEditedAutomation, widgetId],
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
    };
}
