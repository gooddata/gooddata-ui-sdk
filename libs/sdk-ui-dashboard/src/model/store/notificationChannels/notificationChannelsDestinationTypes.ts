// (C) 2026 GoodData Corporation

import {
    type IFeatureFlags,
    type ISettings,
    type NotificationChannelDestinationType,
} from "@gooddata/sdk-model";

/**
 * The destination types alerts offer. Scheduled exports offer these too and, with its feature flag
 * on, every flagged type in {@link DESTINATION_TYPE_FLAGS}.
 */
export const ALERT_DESTINATION_TYPES: NotificationChannelDestinationType[] = [
    "smtp",
    "webhook",
    "inPlatform",
];

/**
 * The feature flag each destination type waits for, or undefined for a type loaded unconditionally.
 *
 * @remarks
 * The key order is the order the types reach the backend filter. Recorded e2e requests match that
 * filter as an exact string, so a new type goes last.
 */
const DESTINATION_TYPE_FLAGS: Record<NotificationChannelDestinationType, keyof IFeatureFlags | undefined> = {
    smtp: undefined,
    webhook: undefined,
    inPlatform: undefined,
    s3: "enableS3NotificationChannel",
    sftp: "enableSftpNotificationChannel",
};

/**
 * The destination types the dashboard loads: every type that alerts or scheduled exports offer.
 */
export function getDestinationTypesToLoad(
    settings: ISettings | undefined,
): NotificationChannelDestinationType[] {
    const types = Object.keys(DESTINATION_TYPE_FLAGS) as NotificationChannelDestinationType[];
    return types.filter((type) => {
        const flag = DESTINATION_TYPE_FLAGS[type];
        return flag === undefined || Boolean(settings?.[flag]);
    });
}
