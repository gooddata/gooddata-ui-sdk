// (C) 2019-2026 GoodData Corporation

import { useCallback, useRef, useState } from "react";

import { type IntlShape, useIntl } from "react-intl";

import {
    type IAutomationMetadataObject,
    type IAutomationMetadataObjectDefinition,
    type IExportDefinitionMetadataObject,
    type IExportDefinitionMetadataObjectDefinition,
    isAllValuesAttributeFilter,
    isAllValuesDashboardAttributeFilter,
    isExportDefinitionDashboardRequestPayload,
    isExportDefinitionVisualizationObjectRequestPayload,
} from "@gooddata/sdk-model";
import { type GoodDataSdkError } from "@gooddata/sdk-ui";
import { _omit } from "@gooddata/util";

import { useAutomationsContext } from "../../contexts/AutomationsContext.js";
import { useScheduledEmailDialogContext } from "../../contexts/ScheduledEmailDialogContext.js";

import { isExportDefinitionOfDialogObject } from "./exportDefinitions.js";
import { withOldAbsoluteDateFiltersAsDays } from "./scheduledExportDateFilters.js";
import {
    getScheduledExportDestinationFields,
    toSavedAutomation,
} from "./scheduledExportDestinationFields.js";
import { useScheduledExportDraft } from "./ScheduledExportDraftContext.js";
import {
    type HasDialogWrittenExportFilters,
    useHasDialogWrittenExportFilters,
} from "./ScheduledExportFilterWritesContext.js";
import { type IScheduledEmailSaveState, type IUseSaveScheduledEmailCallbacks } from "./types.js";

/**
 * Saves the scheduled-export dialog's draft: creates a new schedule or updates the edited one after
 * sanitizing it, keeps a 400 response's detail as an in-dialog error message, and routes everything
 * else to the matching callback. For a notification channel without recipients (Amazon S3), the
 * schedule is saved without recipients and with an empty subject and message.
 *
 * Reads the draft from the scheduled-export state contexts, so it throws outside them.
 *
 * @beta
 */
export function useSaveScheduledEmailToBackend({
    onCreateSuccess,
    onCreateError,
    onUpdateSuccess,
    onUpdateError,
}: IUseSaveScheduledEmailCallbacks): IScheduledEmailSaveState {
    const intl = useIntl();
    const [savingErrorMessage, setSavingErrorMessage] = useState<string | undefined>(undefined);
    const [isSavingScheduledEmail, setIsSavingScheduledEmail] = useState(false);

    const { createScheduledEmail, saveScheduledEmail, notificationChannels, widget, attachmentWidgets } =
        useScheduledEmailDialogContext();
    const {
        features: { enableScheduledExportMultipleAttachments },
    } = useAutomationsContext();
    const widgetId = widget?.identifier;
    const attachmentIdsKey = enableScheduledExportMultipleAttachments
        ? (attachmentWidgets ?? []).map((a) => a.widget.identifier).join("\u0000")
        : undefined;
    const { editedAutomation } = useScheduledExportDraft();
    const hasDialogWrittenExportFilters = useHasDialogWrittenExportFilters();
    const submitInFlight = useRef(false);

    const handleCreateScheduledEmail = useCallback(
        async (scheduledEmail: IAutomationMetadataObject | IAutomationMetadataObjectDefinition) => {
            if (submitInFlight.current) {
                return;
            }
            submitInFlight.current = true;
            setSavingErrorMessage(undefined);
            setIsSavingScheduledEmail(true);
            try {
                const sanitizedAutomation = sanitizeAutomation(scheduledEmail, intl, {
                    widgetId,
                    attachmentIdsKey,
                }) as IAutomationMetadataObjectDefinition;
                const created = await createScheduledEmail(sanitizedAutomation);
                onCreateSuccess?.(created);
            } catch (error: any) {
                /**
                 * Handle 400 error separately as it contains a detailed error message
                 * to be shown in the dialog without closing it
                 */
                if (error?.cause?.response?.status === 400) {
                    setSavingErrorMessage(error.cause.response.data?.detail);
                } else {
                    onCreateError?.(error as GoodDataSdkError);
                }
            } finally {
                submitInFlight.current = false;
                setIsSavingScheduledEmail(false);
            }
        },
        [createScheduledEmail, intl, widgetId, attachmentIdsKey, onCreateSuccess, onCreateError],
    );

    const handleUpdateScheduledEmail = useCallback(
        async (scheduledEmail: IAutomationMetadataObject | IAutomationMetadataObjectDefinition) => {
            if (submitInFlight.current) {
                return;
            }
            submitInFlight.current = true;
            setSavingErrorMessage(undefined);
            setIsSavingScheduledEmail(true);
            try {
                const sanitizedAutomation = sanitizeAutomation(scheduledEmail, intl, {
                    widgetId,
                    attachmentIdsKey,
                    hasDialogWrittenExportFilters,
                }) as IAutomationMetadataObject;
                const saved = await saveScheduledEmail(sanitizedAutomation);
                onUpdateSuccess?.(saved);
            } catch (error: any) {
                /**
                 * Handle 400 error separately as it contains a detailed error message
                 * to be shown in the dialog without closing it
                 */
                if (error?.cause?.response?.status === 400) {
                    setSavingErrorMessage(error.cause.response.data?.detail);
                } else {
                    onUpdateError?.(error as GoodDataSdkError);
                }
            } finally {
                submitInFlight.current = false;
                setIsSavingScheduledEmail(false);
            }
        },
        [
            saveScheduledEmail,
            intl,
            widgetId,
            attachmentIdsKey,
            hasDialogWrittenExportFilters,
            onUpdateSuccess,
            onUpdateError,
        ],
    );

    const handleSaveScheduledEmail = useCallback((): void => {
        const automation = toSavedAutomation(
            editedAutomation,
            getScheduledExportDestinationFields(notificationChannels, editedAutomation.notificationChannel),
        );
        if (automation.id) {
            void handleUpdateScheduledEmail(automation);
        } else {
            void handleCreateScheduledEmail(automation);
        }
    }, [editedAutomation, notificationChannels, handleUpdateScheduledEmail, handleCreateScheduledEmail]);

    return { handleSaveScheduledEmail, isSavingScheduledEmail, savingErrorMessage };
}

interface IExportFilterCleanupScope {
    widgetId: string | undefined;
    attachmentIdsKey: string | undefined;
    /**
     * With multiple attachments, limits the cleanup of a stored schedule to the exports whose filters
     * the dialog wrote. Undefined for a new schedule, whose exports the dialog wrote all.
     */
    hasDialogWrittenExportFilters?: HasDialogWrittenExportFilters;
}

function sanitizeAutomation(
    automationToSave: IAutomationMetadataObject | IAutomationMetadataObjectDefinition,
    intl: IntlShape,
    scope: IExportFilterCleanupScope,
) {
    const automation = {
        ...automationToSave,
    };

    if (!automation.title) {
        automation.title = intl.formatMessage({ id: "dialogs.schedule.email.title.placeholder" });
    }

    // We want to omit the cronDescription as it is a variable created on backend that cannot
    // be overriden and BE has hard time handling it with each PUT
    if (automation.schedule) {
        automation.schedule = _omit(automation.schedule, ["cronDescription"]);
    }

    /**
     * Remove noop filters from export definitions before saving to backend.
     * - "All time" date filters are not required for the execution and not even valid as AFM date granularity.
     *   They are added ad-hoc to be visible in the UI in useAutomationFiltersSelect hook,
     *   depending on whether they are ignored or not.
     * - "All values" attribute filters have no effect on execution and should not appear in notifications.
     * Only the definitions whose filters the dialog wrote are cleaned, the others pass through unchanged.
     */
    if (automation.exportDefinitions) {
        automation.exportDefinitions = removeNoopFiltersFromExportDefinitions(
            automation.exportDefinitions,
            scope,
        );
    }

    // Ensures every old absolute date filter of the schedule has the day granularity, in all its exports,
    // also those the dialog did not write.
    return withOldAbsoluteDateFiltersAsDays(automation);
}

/**
 * Whether the dialog wrote the filters of the export definition. With multiple attachments (`attachmentIds`
 * set) these are the dashboard exports and the exports of the attachment widgets, and of a stored schedule
 * only those that the dialog changed the filters of or added. Otherwise they are the exports of the dialog's
 * object, including a widget export stored without a widget.
 */
function isCleanedExportDefinition(
    exportDefinition: IExportDefinitionMetadataObject | IExportDefinitionMetadataObjectDefinition,
    widgetId: string | undefined,
    attachmentIds: Set<string> | undefined,
    hasDialogWrittenExportFilters: HasDialogWrittenExportFilters | undefined,
): boolean {
    const { requestPayload } = exportDefinition;
    if (attachmentIds) {
        const isWrittenByDialog = isExportDefinitionVisualizationObjectRequestPayload(requestPayload)
            ? !!requestPayload.content.widget && attachmentIds.has(requestPayload.content.widget)
            : isExportDefinitionDashboardRequestPayload(requestPayload);
        return isWrittenByDialog && (hasDialogWrittenExportFilters?.(exportDefinition) ?? true);
    }
    return (
        isExportDefinitionOfDialogObject(exportDefinition, widgetId) ||
        (!!widgetId &&
            isExportDefinitionVisualizationObjectRequestPayload(requestPayload) &&
            !requestPayload.content.widget)
    );
}

function removeNoopFiltersFromExportDefinitions<
    T extends IExportDefinitionMetadataObject | IExportDefinitionMetadataObjectDefinition,
>(
    exportDefinitions: T[],
    { widgetId, attachmentIdsKey, hasDialogWrittenExportFilters }: IExportFilterCleanupScope,
): T[] {
    const attachmentIds =
        attachmentIdsKey === undefined ? undefined : new Set(attachmentIdsKey.split("\u0000"));
    return exportDefinitions.map((exportDefinition) => {
        if (
            !isCleanedExportDefinition(
                exportDefinition,
                widgetId,
                attachmentIds,
                hasDialogWrittenExportFilters,
            )
        ) {
            return exportDefinition;
        }
        if (isExportDefinitionVisualizationObjectRequestPayload(exportDefinition.requestPayload)) {
            const filters = exportDefinition.requestPayload.content.filters;
            return {
                ...exportDefinition,
                requestPayload: {
                    ...exportDefinition.requestPayload,
                    content: {
                        ...exportDefinition.requestPayload.content,
                        filters: filters?.filter((filter) => {
                            // Strip noop "All values" attribute filters (handles both IFilter and FilterContextItem formats).
                            return (
                                !isAllValuesAttributeFilter(filter) &&
                                !isAllValuesDashboardAttributeFilter(filter)
                            );
                        }),
                    },
                },
            };
        } else if (isExportDefinitionDashboardRequestPayload(exportDefinition.requestPayload)) {
            return {
                ...exportDefinition,
                requestPayload: {
                    ...exportDefinition.requestPayload,
                    content: {
                        ...exportDefinition.requestPayload.content,
                        filters: exportDefinition.requestPayload.content.filters?.filter((filter) => {
                            // Strip noop "All values" attribute filters.
                            return !isAllValuesDashboardAttributeFilter(filter);
                        }),
                    },
                },
            };
        }
        return exportDefinition;
    });
}
