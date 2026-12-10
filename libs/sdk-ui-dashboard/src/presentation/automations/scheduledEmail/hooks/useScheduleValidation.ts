// (C) 2024-2026 GoodData Corporation

import {
    type IAutomationMetadataObjectDefinition,
    isExportDefinitionDashboardRequestPayload,
    isExportDefinitionVisualizationObjectRequestPayload,
} from "@gooddata/sdk-model";

import { useAutomationsContext } from "../../contexts/AutomationsContext.js";

/**
 * Whether the widgets the schedule sends still exist. With multiple attachments the edited schedule
 * counts, so removing the attachment of a deleted widget clears the error.
 */
export const useScheduleValidation = (
    storedSchedule: IAutomationMetadataObjectDefinition,
    editedSchedule: IAutomationMetadataObjectDefinition = storedSchedule,
) => {
    const {
        widgetExistsByRef,
        widgetLocalIdToTabIdMap,
        features: { enableScheduledExportMultipleAttachments },
    } = useAutomationsContext();
    const schedule = enableScheduledExportMultipleAttachments ? editedSchedule : storedSchedule;

    const isDashboardSchedule = schedule.exportDefinitions?.some((exportDefinition) =>
        isExportDefinitionDashboardRequestPayload(exportDefinition.requestPayload),
    );
    const widgetLocalIds =
        schedule.exportDefinitions?.flatMap(({ requestPayload }) =>
            isExportDefinitionVisualizationObjectRequestPayload(requestPayload) &&
            requestPayload.content.widget
                ? [requestPayload.content.widget]
                : [],
        ) ?? [];

    // Schedules created via API may not reference any widget — that's acceptable.
    // We only flag an error when a widget was explicitly referenced but no longer exists on the dashboard.
    // With multiple attachments every widget counts; otherwise only the first one does, and not with the dashboard.
    const checkedWidgetLocalIds = enableScheduledExportMultipleAttachments
        ? widgetLocalIds
        : isDashboardSchedule
          ? []
          : widgetLocalIds.slice(0, 1);

    // with multiple attachments a widget may sit on a tab other than the open one
    const isValid = checkedWidgetLocalIds.every(
        (identifier) =>
            (enableScheduledExportMultipleAttachments &&
                Object.hasOwn(widgetLocalIdToTabIdMap, identifier)) ||
            widgetExistsByRef({ identifier }),
    );

    return {
        isValid,
    };
};
