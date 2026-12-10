// (C) 2026 GoodData Corporation

import { type Dispatch, type SetStateAction, useCallback, useState } from "react";

import {
    type IAutomationMetadataObject,
    type IAutomationMetadataObjectDefinition,
    type IWidget,
    isExportDefinitionDashboardRequestPayload,
    isExportDefinitionVisualizationObjectRequestPayload,
} from "@gooddata/sdk-model";

import { getExportDefinitionsTimezone, withExportDefinitionsTimezone } from "../state/exportDefinitions.js";
import { type IScheduleTimezoneState } from "../state/types.js";
import { type IScheduleTimezoneSelection } from "../types.js";

import { useExportTimezones } from "./useExportTimezones.js";

export interface IUseScheduleTimezoneProps {
    scheduledExportToEdit?: IAutomationMetadataObject;
    widget?: IWidget;
    setEditedAutomation: Dispatch<SetStateAction<IAutomationMetadataObjectDefinition>>;
    /**
     * Whether the widget exports follow the dashboard's time zone, as with multiple attachments: a
     * schedule without a dashboard export whose widget exports carry the default of widget exports
     * then reads as Default, and a schedule at Default whose widget exports miss the dashboard's
     * configured time zone is stale.
     */
    widgetExportsFollowDashboard?: boolean;
}

/**
 * Owns the "Time zone" section state of the scheduled-email dialog.
 *
 * The selection (see {@link IScheduleTimezoneSelection}) decides what is baked into the export
 * definitions: backend-derivable values are displayed but not saved, everything else stores the
 * concrete timezone.
 * Widget schedules always show a concrete resolved timezone (no Default option); dashboard
 * schedules offer the Default option. The cron `schedule.timezone` is a different concept (when
 * the schedule fires) and is never touched here.
 */
export function useScheduleTimezone({
    scheduledExportToEdit,
    widget,
    setEditedAutomation,
    widgetExportsFollowDashboard = false,
}: IUseScheduleTimezoneProps): IScheduleTimezoneState {
    const isWidget = !!widget;
    const {
        isTimezoneFeatureEnabled,
        canSelectScheduleTimezone,
        initialSelection,
        defaultResolvedTimezone,
        widgetExportsDefaultTimezoneId,
        isWidgetExportsDefaultTimezoneDetected,
    } = useExportTimezones(isWidget);
    const defaultTimezoneOfWidgetExports = isWidget ? undefined : widgetExportsDefaultTimezoneId;

    const storedExportTimezoneId = getExportDefinitionsTimezone(scheduledExportToEdit, widget?.identifier);
    // without a dashboard export, the widget exports of a schedule at Default carry the default of widget exports
    const storedTimezoneId =
        widgetExportsFollowDashboard &&
        !isWidget &&
        storedExportTimezoneId === defaultTimezoneOfWidgetExports &&
        !scheduledExportToEdit?.exportDefinitions?.some(({ requestPayload }) =>
            isExportDefinitionDashboardRequestPayload(requestPayload),
        )
            ? undefined
            : storedExportTimezoneId;

    const [selection, setSelection] = useState<IScheduleTimezoneSelection>(() => {
        if (!scheduledExportToEdit) {
            return initialSelection;
        }
        if (storedTimezoneId) {
            return { id: storedTimezoneId, shouldSave: true };
        }
        // an edited schedule without a stored timezone: widget schedules still present the
        // currently resolved timezone (they have no Default), dashboard schedules sit at Default
        return isWidget ? initialSelection : { id: undefined, shouldSave: false };
    });

    // A widget schedule must carry any dashboard-scoped timezone in its definitions (the backend
    // cannot derive it). An edited widget schedule without a stored timezone while a
    // dashboard-scoped one is effective is therefore structurally stale — same category as
    // filters that no longer exist on the dashboard — and is repaired through the
    // apply-current-state confirmation flow, never silently. Deliberately not gated by the
    // section's visibility: the repair matters even when the dashboard forbids the view-mode
    // override and the dialog shows no Time zone section.
    const widgetScheduleTimezoneIsStale =
        isTimezoneFeatureEnabled &&
        isWidget &&
        !!scheduledExportToEdit &&
        !storedTimezoneId &&
        initialSelection.shouldSave &&
        !!initialSelection.id;
    // at Default, widget exports that follow the dashboard must carry its configured timezone
    // (a timezone detected from the browser differs per viewer, so only a missing one is outdated then)
    const widgetExportsTimezoneIsStale =
        isTimezoneFeatureEnabled &&
        widgetExportsFollowDashboard &&
        !isWidget &&
        !storedTimezoneId &&
        !!defaultTimezoneOfWidgetExports &&
        !!scheduledExportToEdit?.exportDefinitions?.some(
            ({ requestPayload }) =>
                isExportDefinitionVisualizationObjectRequestPayload(requestPayload) &&
                (!requestPayload.timezoneId ||
                    (!isWidgetExportsDefaultTimezoneDetected &&
                        requestPayload.timezoneId !== defaultTimezoneOfWidgetExports)),
        );
    const scheduleTimezoneIsStale = widgetScheduleTimezoneIsStale || widgetExportsTimezoneIsStale;

    // Both handlers are published on the actions context, so they hold their identity across
    // draft edits; they depend on the selection's primitive fields because `initialSelection`
    // is rebuilt on every render.
    const { id: initialSelectionId, shouldSave: initialSelectionShouldSave } = initialSelection;

    const applyCurrentScheduleTimezone = useCallback(() => {
        if (widgetExportsTimezoneIsStale) {
            setEditedAutomation((s) =>
                withExportDefinitionsTimezone(s, undefined, defaultTimezoneOfWidgetExports),
            );
            return;
        }
        if (!widgetScheduleTimezoneIsStale) {
            return;
        }
        setSelection({ id: initialSelectionId, shouldSave: initialSelectionShouldSave });
        setEditedAutomation((s) => withExportDefinitionsTimezone(s, initialSelectionId));
    }, [
        widgetExportsTimezoneIsStale,
        widgetScheduleTimezoneIsStale,
        defaultTimezoneOfWidgetExports,
        initialSelectionId,
        initialSelectionShouldSave,
        setEditedAutomation,
    ]);

    const onScheduleTimezoneChange = useCallback(
        (timezoneId: string | undefined) => {
            const nextSelection: IScheduleTimezoneSelection =
                timezoneId === undefined
                    ? { id: undefined, shouldSave: false }
                    : { id: timezoneId, shouldSave: true };
            setSelection(nextSelection);
            if (canSelectScheduleTimezone) {
                setEditedAutomation((s) =>
                    withExportDefinitionsTimezone(s, nextSelection.id, defaultTimezoneOfWidgetExports),
                );
            }
        },
        [canSelectScheduleTimezone, setEditedAutomation, defaultTimezoneOfWidgetExports],
    );

    return {
        isTimezoneFeatureEnabled,
        canSelectScheduleTimezone,
        scheduleTimezoneSelection: selection,
        defaultResolvedTimezone,
        onScheduleTimezoneChange,
        scheduleTimezoneIsStale,
        applyCurrentScheduleTimezone,
        scheduleTimezone: {
            active: canSelectScheduleTimezone || !!storedTimezoneId,
            timezoneId: selection.shouldSave ? selection.id : undefined,
        },
    };
}
