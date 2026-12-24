// (C) 2026 GoodData Corporation

import { InMemoryPaging, dummyBackend } from "@gooddata/sdk-backend-base";
import { type IAnalyticalBackend, type INotificationChannelsQuery } from "@gooddata/sdk-backend-spi";
import {
    type INotificationChannelMetadataObject,
    type NotificationChannelDestinationType,
} from "@gooddata/sdk-model";

export const SMTP_CHANNEL: INotificationChannelMetadataObject = {
    type: "notificationChannel",
    id: "smtp-channel",
    title: "Company SMTP",
    destinationType: "smtp",
    sendInPlatformNotifications: false,
};

export const WEBHOOK_CHANNEL: INotificationChannelMetadataObject = {
    type: "notificationChannel",
    id: "webhook-channel",
    title: "Ops webhook",
    destinationType: "webhook",
    sendInPlatformNotifications: false,
};

export const IN_PLATFORM_CHANNEL: INotificationChannelMetadataObject = {
    type: "notificationChannel",
    id: "in-platform-channel",
    title: "Notification panel",
    destinationType: "inPlatform",
};

export const S3_CHANNEL: INotificationChannelMetadataObject = {
    type: "notificationChannel",
    id: "s3-channel",
    title: "Finance S3",
    destinationType: "s3",
    sendInPlatformNotifications: false,
};

export const SFTP_CHANNEL: INotificationChannelMetadataObject = {
    type: "notificationChannel",
    id: "sftp-channel",
    title: "Finance exports",
    destinationType: "sftp",
    sendInPlatformNotifications: false,
};

/**
 * A backend whose organization holds the given notification channels. Each query answers with the
 * channels of the requested types and records those types in `requestedTypes`, one entry per query.
 */
export function backendWithNotificationChannels(channels: INotificationChannelMetadataObject[]): {
    backend: IAnalyticalBackend;
    requestedTypes: NotificationChannelDestinationType[][];
} {
    const requestedTypes: NotificationChannelDestinationType[][] = [];

    function newQuery(): INotificationChannelsQuery {
        let types: NotificationChannelDestinationType[] = [];
        const matching = () => {
            requestedTypes.push(types);
            return channels.filter((channel) => types.includes(channel.destinationType));
        };
        const query: INotificationChannelsQuery = {
            withSize: () => query,
            withPage: () => query,
            withSorting: () => query,
            withTypes: (requested) => {
                types = requested;
                return query;
            },
            query: async () => new InMemoryPaging(matching()),
            queryAll: async () => matching(),
            queryIdentifiers: async () => new InMemoryPaging(matching()),
            queryAllIdentifiers: async () => matching(),
        };
        return query;
    }

    const backend = dummyBackend();
    const organization = backend.organization("organization");
    const channelService = organization.notificationChannels();
    organization.notificationChannels = () => ({ ...channelService, getNotificationChannelsQuery: newQuery });
    backend.organizations = () => ({ getCurrentOrganization: async () => organization });

    return { backend, requestedTypes };
}
