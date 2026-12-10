// (C) 2024-2026 GoodData Corporation

import { createSelector } from "@reduxjs/toolkit";

import {
    type INotificationChannelIdentifier,
    type INotificationChannelMetadataObject,
} from "@gooddata/sdk-model";

// import { GoodDataSdkError } from "@gooddata/sdk-ui";
import { type DashboardSelector, type DashboardState } from "../types.js";

import { ALERT_DESTINATION_TYPES } from "./notificationChannelsDestinationTypes.js";
import { sortNotificationChannelsByTitle } from "./notificationChannelTitle.js";

const selectSelf = createSelector(
    (state: DashboardState) => state,
    (state) => state.notificationChannels,
);

/**
 * Returns organization notification channels by title, A to Z. A channel with a missing or empty
 * title sorts by its id.
 *
 * @alpha
 */
export const selectNotificationChannels: DashboardSelector<
    INotificationChannelIdentifier[] | INotificationChannelMetadataObject[]
> = createSelector(selectSelf, (state) => {
    return sortNotificationChannelsByTitle(state.notificationChannels);
});

/**
 * Returns notification channels suitable for scheduled exports.
 *
 * @alpha
 */
export const selectNotificationChannelsWithoutInPlatform: DashboardSelector<
    INotificationChannelIdentifier[] | INotificationChannelMetadataObject[]
> = createSelector(selectNotificationChannels, (notificationChannels) => {
    return notificationChannels.filter((channel) => channel.destinationType !== "inPlatform");
});

/**
 * Returns notification channels suitable for scheduled exports.
 *
 * @alpha
 */
export const selectNotificationChannelsCountWithoutInPlatform: DashboardSelector<number> = createSelector(
    selectNotificationChannelsWithoutInPlatform,
    (notificationChannels) => {
        return notificationChannels.length;
    },
);

/**
 * Returns organization notification channels count, Amazon S3 channels included when the
 * `enableS3NotificationChannel` feature flag is on.
 *
 * @alpha
 */
export const selectNotificationChannelsCount: DashboardSelector<number> = createSelector(
    selectSelf,
    (state) => {
        return state.notificationChannelsCount;
    },
);

/**
 * Returns the organization notification channels that alerts offer: all except Amazon S3 ones.
 *
 * @internal
 */
export const selectAlertNotificationChannels: DashboardSelector<
    INotificationChannelIdentifier[] | INotificationChannelMetadataObject[]
> = createSelector(selectNotificationChannels, (notificationChannels) => {
    return notificationChannels.filter((channel) =>
        ALERT_DESTINATION_TYPES.includes(channel.destinationType),
    );
});

/**
 * Returns the count of organization notification channels that alerts offer: all except Amazon S3 ones.
 *
 * @internal
 */
export const selectAlertNotificationChannelsCount: DashboardSelector<number> = createSelector(
    selectAlertNotificationChannels,
    (notificationChannels) => {
        return notificationChannels.length;
    },
);
