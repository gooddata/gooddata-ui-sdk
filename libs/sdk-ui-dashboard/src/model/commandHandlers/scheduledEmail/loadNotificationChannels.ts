// (C) 2021-2026 GoodData Corporation

import {
    type INotificationChannelIdentifier,
    type INotificationChannelMetadataObject,
    type ISettings,
} from "@gooddata/sdk-model";

import { getDestinationTypesToLoad } from "../../store/notificationChannels/notificationChannelsDestinationTypes.js";
import { type DashboardContext } from "../../types/commonTypes.js";

export function loadNotificationChannels(
    ctx: DashboardContext,
    settings: ISettings | undefined,
): Promise<INotificationChannelIdentifier[] | INotificationChannelMetadataObject[]> {
    const { backend } = ctx;

    const typesToLoad = getDestinationTypesToLoad(settings);

    if (settings?.enableNotificationChannelIdentifiers) {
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
