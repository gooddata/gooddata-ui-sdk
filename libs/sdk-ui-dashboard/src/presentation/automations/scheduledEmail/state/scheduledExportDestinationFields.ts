// (C) 2026 GoodData Corporation

import {
    type IAutomationMetadataObjectDefinition,
    type INotificationChannelIdentifier,
    type INotificationChannelMetadataObject,
    type NotificationChannelDestinationType,
} from "@gooddata/sdk-model";

import { useScheduledEmailDialogContext } from "../../contexts/ScheduledEmailDialogContext.js";

import { useScheduledExportDraft } from "./ScheduledExportDraftContext.js";

/**
 * Which fields of the scheduled-export dialog a destination shows.
 */
export interface IScheduledExportDestinationFields {
    /**
     * A destination without recipients saves the schedule with no recipients and with an empty
     * subject and message, whatever the hidden fields hold. The backend runs it for its creator.
     */
    recipients: boolean;
    subject: boolean;
    message: boolean;
    evaluationMode: boolean;
}

const ALL_FIELDS: IScheduledExportDestinationFields = {
    recipients: true,
    subject: true,
    message: true,
    evaluationMode: true,
};

const FIELDS_BY_DESTINATION_TYPE: Record<
    NotificationChannelDestinationType,
    IScheduledExportDestinationFields
> = {
    smtp: ALL_FIELDS,
    webhook: ALL_FIELDS,
    inPlatform: { ...ALL_FIELDS, subject: false, message: false },
    s3: { recipients: false, subject: false, message: false, evaluationMode: false },
    sftp: { recipients: false, subject: false, message: false, evaluationMode: false },
};

type NotificationChannels = INotificationChannelIdentifier[] | INotificationChannelMetadataObject[];

/**
 * The fields the given destination shows; all of them for a destination missing from the list.
 */
export function getScheduledExportDestinationFields(
    notificationChannels: NotificationChannels,
    notificationChannelId: string | undefined,
): IScheduledExportDestinationFields {
    const channel = notificationChannels.find(({ id }) => id === notificationChannelId);
    return channel ? FIELDS_BY_DESTINATION_TYPE[channel.destinationType] : ALL_FIELDS;
}

/**
 * The destination a new schedule starts on: the first one with recipients, else the first one.
 * The dialog's destinations arrive by title, A to Z, so "first" is the first the person sees.
 */
export function getDefaultNotificationChannelId(
    notificationChannels: NotificationChannels,
): string | undefined {
    const withRecipients = notificationChannels.find(
        ({ destinationType }) => FIELDS_BY_DESTINATION_TYPE[destinationType].recipients,
    );
    return (withRecipients ?? notificationChannels[0])?.id;
}

/**
 * The fields the destination selected in the scheduled-export draft shows.
 */
export function useScheduledExportDestinationFields(): IScheduledExportDestinationFields {
    const { notificationChannels } = useScheduledEmailDialogContext();
    const { editedAutomation } = useScheduledExportDraft();
    return getScheduledExportDestinationFields(notificationChannels, editedAutomation.notificationChannel);
}

/**
 * The automation as it is saved to the given destination.
 */
export function toSavedAutomation<T extends IAutomationMetadataObjectDefinition>(
    automation: T,
    fields: IScheduledExportDestinationFields,
): T {
    if (fields.recipients) {
        return automation;
    }
    return {
        ...automation,
        recipients: [],
        details: { ...automation.details, subject: "", message: "" },
    };
}
