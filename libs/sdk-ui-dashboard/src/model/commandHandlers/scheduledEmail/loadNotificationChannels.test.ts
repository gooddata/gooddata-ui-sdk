// (C) 2026 GoodData Corporation

// @vitest-environment node

import { describe, expect, it } from "vitest";

import { type IAnalyticalBackend } from "@gooddata/sdk-backend-spi";
import { idRef } from "@gooddata/sdk-model";

import {
    IN_PLATFORM_CHANNEL,
    S3_CHANNEL,
    SFTP_CHANNEL,
    SMTP_CHANNEL,
    WEBHOOK_CHANNEL,
    backendWithNotificationChannels,
} from "../../tests/NotificationChannels.test.helpers.js";
import { type DashboardContext } from "../../types/commonTypes.js";

import { loadNotificationChannels } from "./loadNotificationChannels.js";

function ctxFor(backend: IAnalyticalBackend): DashboardContext {
    return { backend, workspace: "workspace", dashboardRef: idRef("dashboard"), filterContextRef: undefined };
}

// the API answers in its own order, S3 first here
const ORGANIZATION_CHANNELS = [S3_CHANNEL, SMTP_CHANNEL, WEBHOOK_CHANNEL, IN_PLATFORM_CHANNEL];

describe("loadNotificationChannels", () => {
    it.each([
        ["full channels", false],
        ["identifiers", true],
    ])(
        "asks for email, webhook and notification panel channels only while S3 is off (%s)",
        async (_, enableNotificationChannelIdentifiers) => {
            const { backend, requestedTypes } = backendWithNotificationChannels(ORGANIZATION_CHANNELS);

            const channels = await loadNotificationChannels(ctxFor(backend), {
                enableNotificationChannelIdentifiers,
            });

            expect(requestedTypes).toEqual([["smtp", "webhook", "inPlatform"]]);
            expect(channels.map((channel) => channel.id)).toEqual([
                SMTP_CHANNEL.id,
                WEBHOOK_CHANNEL.id,
                IN_PLATFORM_CHANNEL.id,
            ]);
        },
    );

    it.each([
        ["full channels", false],
        ["identifiers", true],
    ])(
        "also asks for S3 channels while S3 is on and keeps the API order (%s)",
        async (_, enableNotificationChannelIdentifiers) => {
            const { backend, requestedTypes } = backendWithNotificationChannels(ORGANIZATION_CHANNELS);

            const channels = await loadNotificationChannels(ctxFor(backend), {
                enableNotificationChannelIdentifiers,
                enableS3NotificationChannel: true,
            });

            expect(requestedTypes).toEqual([["smtp", "webhook", "inPlatform", "s3"]]);
            expect(channels.map((channel) => channel.id)).toEqual(
                ORGANIZATION_CHANNELS.map((channel) => channel.id),
            );
        },
    );

    it.each([
        ["full channels", false],
        ["identifiers", true],
    ])(
        "also asks for SFTP channels while SFTP is on, last after S3 (%s)",
        async (_, enableNotificationChannelIdentifiers) => {
            const { backend, requestedTypes } = backendWithNotificationChannels([
                ...ORGANIZATION_CHANNELS,
                SFTP_CHANNEL,
            ]);

            const channels = await loadNotificationChannels(ctxFor(backend), {
                enableNotificationChannelIdentifiers,
                enableS3NotificationChannel: true,
                enableSftpNotificationChannel: true,
            });

            // The e2e recordings match this filter as an exact string, so the order is part of the test.
            expect(requestedTypes).toEqual([["smtp", "webhook", "inPlatform", "s3", "sftp"]]);
            expect(channels.map((channel) => channel.id)).toContain(SFTP_CHANNEL.id);
        },
    );
});
