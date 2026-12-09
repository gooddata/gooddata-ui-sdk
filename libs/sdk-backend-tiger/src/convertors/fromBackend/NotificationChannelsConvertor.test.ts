// (C) 2026 GoodData Corporation

import { describe, expect, it } from "vitest";

import { type JsonApiNotificationChannelOut, type S3 } from "@gooddata/api-client-tiger";

import {
    convertNotificationChannelFromBackend,
    convertNotificationChannelIdentifierFromBackend,
} from "./NotificationChannelsConvertor.js";

const s3Channel = (destination: S3): JsonApiNotificationChannelOut => ({
    id: "s3-channel",
    type: "notificationChannel",
    attributes: {
        name: "S3",
        destinationType: "S3",
        inPlatformNotification: "ENABLED",
        allowedRecipients: "CREATOR",
        destination,
    },
});

const fullDestination: S3 = {
    type: "S3",
    bucket: "acme-exports",
    region: "eu-west-1",
    prefix: "gooddata/exports",
    endpoint: "https://s3.example.com",
    auth: { type: "ACCESS_KEY", accessKeyId: "AKIAIOSFODNN7EXAMPLE", hasSecretAccessKey: true },
};

describe("NotificationChannelsConvertor", () => {
    it("should convert an S3 channel with every field set", () => {
        expect(convertNotificationChannelFromBackend(s3Channel(fullDestination))).toEqual({
            type: "notificationChannel",
            destinationType: "s3",
            id: "s3-channel",
            title: "S3",
            description: undefined,
            customDashboardUrl: undefined,
            dashboardLinkVisibility: undefined,
            allowedRecipients: "creator",
            sendInPlatformNotifications: true,
            tags: [],
            destinationConfig: {
                bucket: "acme-exports",
                region: "eu-west-1",
                prefix: "gooddata/exports",
                endpoint: "https://s3.example.com",
                auth: {
                    type: "accessKey",
                    accessKeyId: "AKIAIOSFODNN7EXAMPLE",
                    hasSecretAccessKey: true,
                },
            },
        });
    });

    it("should normalize nullable S3 fields to undefined", () => {
        const converted = convertNotificationChannelFromBackend(
            s3Channel({ ...fullDestination, prefix: undefined, endpoint: null }),
        );

        expect(converted).toMatchObject({
            destinationConfig: { prefix: undefined, endpoint: undefined },
        });
    });

    it("should keep a missing stored secret as false", () => {
        expect(
            convertNotificationChannelFromBackend(
                s3Channel({
                    ...fullDestination,
                    auth: { type: "ACCESS_KEY", accessKeyId: "key", hasSecretAccessKey: false },
                }),
            ),
        ).toMatchObject({
            destinationConfig: { auth: { hasSecretAccessKey: false } },
        });
    });

    it("should normalize an S3 destination without bucket, region and auth", () => {
        expect(convertNotificationChannelFromBackend(s3Channel({ type: "S3" }))).toMatchObject({
            destinationConfig: {
                bucket: "",
                region: "",
                auth: { type: "accessKey", accessKeyId: "", hasSecretAccessKey: false },
            },
        });
    });

    it("should convert an S3 channel identifier", () => {
        expect(
            convertNotificationChannelIdentifierFromBackend({
                id: "s3-channel",
                type: "notificationChannelIdentifier",
                attributes: { destinationType: "S3" },
            }),
        ).toMatchObject({ type: "notificationChannel", destinationType: "s3", id: "s3-channel" });
    });

    it("should convert a webhook channel identifier", () => {
        expect(
            convertNotificationChannelIdentifierFromBackend({
                id: "webhook-channel",
                type: "notificationChannelIdentifier",
                attributes: { destinationType: "WEBHOOK" },
            }),
        ).toMatchObject({ type: "notificationChannel", destinationType: "webhook", id: "webhook-channel" });
    });
});
