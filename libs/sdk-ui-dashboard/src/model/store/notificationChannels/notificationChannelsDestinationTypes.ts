// (C) 2026 GoodData Corporation

import { type NotificationChannelDestinationType } from "@gooddata/sdk-model";

/**
 * The destination types alerts offer. Scheduled exports offer these too and, with
 * `enableS3NotificationChannel` on, Amazon S3.
 */
export const ALERT_DESTINATION_TYPES: NotificationChannelDestinationType[] = [
    "smtp",
    "webhook",
    "inPlatform",
];

/**
 * The destination types the dashboard loads: every type that alerts or scheduled exports offer.
 */
export function getDestinationTypesToLoad(
    enableS3NotificationChannel: boolean,
): NotificationChannelDestinationType[] {
    return enableS3NotificationChannel ? [...ALERT_DESTINATION_TYPES, "s3"] : ALERT_DESTINATION_TYPES;
}
