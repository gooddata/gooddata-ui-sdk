// (C) 2026 GoodData Corporation

// @vitest-environment node

import { describe, expect, it } from "vitest";

import { type IAnalyticalBackend } from "@gooddata/sdk-backend-spi";
import { type INotificationChannelMetadataObject, idRef } from "@gooddata/sdk-model";

import {
    IN_PLATFORM_CHANNEL,
    S3_CHANNEL,
    SMTP_CHANNEL,
    WEBHOOK_CHANNEL,
    backendWithNotificationChannels,
} from "../../../tests/NotificationChannels.test.helpers.js";
import { type DashboardContext } from "../../../types/commonTypes.js";

import { loadNotificationChannelsCount } from "./loadNotificationChannelsCount.js";

function ctxFor(backend: IAnalyticalBackend): DashboardContext {
    return { backend, workspace: "workspace", dashboardRef: idRef("dashboard"), filterContextRef: undefined };
}

const ALL_CHANNELS = [S3_CHANNEL, SMTP_CHANNEL, WEBHOOK_CHANNEL, IN_PLATFORM_CHANNEL];

async function countFor(
    channels: INotificationChannelMetadataObject[],
    enableS3NotificationChannel: boolean,
    enableNotificationChannelIdentifiers = false,
) {
    const { backend, requestedTypes } = backendWithNotificationChannels(channels);
    const count = await loadNotificationChannelsCount(ctxFor(backend), {
        enableS3NotificationChannel,
        enableNotificationChannelIdentifiers,
    });
    return { count, requestedTypes };
}

describe("loadNotificationChannelsCount", () => {
    it.each([
        ["full channels", false],
        ["identifiers", true],
    ])(
        "counts email, webhook and notification panel channels while S3 is off (%s)",
        async (_, enableNotificationChannelIdentifiers) => {
            const { count, requestedTypes } = await countFor(
                ALL_CHANNELS,
                false,
                enableNotificationChannelIdentifiers,
            );

            expect(requestedTypes).toEqual([["smtp", "webhook", "inPlatform"]]);
            expect(count).toBe(3);
        },
    );

    it.each([
        ["full channels", false],
        ["identifiers", true],
    ])(
        "also counts S3 channels with the same single request while S3 is on (%s)",
        async (_, enableNotificationChannelIdentifiers) => {
            const { count, requestedTypes } = await countFor(
                ALL_CHANNELS,
                true,
                enableNotificationChannelIdentifiers,
            );

            expect(requestedTypes).toEqual([["smtp", "webhook", "inPlatform", "s3"]]);
            expect(count).toBe(4);
        },
    );

    it("counts nothing for an organization without destinations", async () => {
        const { count } = await countFor([], true);

        expect(count).toBe(0);
    });
});
