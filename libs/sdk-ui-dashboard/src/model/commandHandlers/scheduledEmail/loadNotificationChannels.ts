// (C) 2021-2026 GoodData Corporation

import {
    type INotificationChannelIdentifier,
    type INotificationChannelMetadataObject,
} from "@gooddata/sdk-model";

import { getDestinationTypesToLoad } from "../../store/notificationChannels/notificationChannelsDestinationTypes.js";
import { type DashboardContext } from "../../types/commonTypes.js";

export function loadNotificationChannels(
    ctx: DashboardContext,
    enableNotificationChannelIdentifiers: boolean,
    enableS3NotificationChannel: boolean,
): Promise<INotificationChannelIdentifier[] | INotificationChannelMetadataObject[]> {
    const { backend } = ctx;

    const typesToLoad = getDestinationTypesToLoad(enableS3NotificationChannel);

    if (enableNotificationChannelIdentifiers) {
        return backend
            .organizations()
            .getCurrentOrganization()
            .then((organization) => {
                return organization
                    .notificationChannels()
                    .getNotificationChannelsQuery()
                    .withTypes(typesToLoad)
                    .queryAllIdentifiers();
            });
    }

    return backend
        .organizations()
        .getCurrentOrganization()
        .then((organization) => {
            return organization
                .notificationChannels()
                .getNotificationChannelsQuery()
                .withTypes(typesToLoad)
                .queryAll();
        });
}
