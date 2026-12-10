// (C) 2026 GoodData Corporation

import {
    type INotificationChannelIdentifier,
    type INotificationChannelMetadataObject,
} from "@gooddata/sdk-model";

type NotificationChannels = INotificationChannelIdentifier[] | INotificationChannelMetadataObject[];

/**
 * The title a destination is shown with: its own title, or its id when it has none or an empty one.
 */
export function getNotificationChannelTitle(channel: { id: string; title?: string }): string {
    return channel.title || channel.id;
}

/**
 * The destinations by the title they are shown with, A to Z, as the destination management list
 * orders them. The order the API returns them in is nobody's choice, so an Amazon S3 destination
 * could lead the list by accident. The given list is left alone.
 */
export function sortNotificationChannelsByTitle(
    notificationChannels: NotificationChannels,
): NotificationChannels {
    return [...notificationChannels].sort((a, b) =>
        getNotificationChannelTitle(a).localeCompare(getNotificationChannelTitle(b)),
    );
}
