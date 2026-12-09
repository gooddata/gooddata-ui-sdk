// (C) 2022-2026 GoodData Corporation

import { describe, expect, it } from "vitest";

import {
    type IS3DestinationConfiguration,
    type IS3NotificationChannelMetadataObjectDefinition,
} from "@gooddata/sdk-model";

import { convertNotificationChannelFromBackend } from "./fromBackend/NotificationChannelsConvertor.js";
import {
    convertNotificationChannelToBackend,
    convertNotificationChannelTypesToBackend,
} from "./toBackend/NotificationChannelsConvertor.js";

const s3Config: IS3DestinationConfiguration = {
    bucket: "acme-exports",
    region: "eu-west-1",
    prefix: "gooddata/exports",
    auth: {
        type: "accessKey",
        accessKeyId: "AKIAIOSFODNN7EXAMPLE",
        secretAccessKey: "secret",
        hasSecretAccessKey: true,
    },
};

const s3Channel = (
    destinationConfig: IS3DestinationConfiguration,
): IS3NotificationChannelMetadataObjectDefinition => ({
    type: "notificationChannel",
    destinationType: "s3",
    title: "Exports",
    sendInPlatformNotifications: false,
    allowedRecipients: "creator",
    destinationConfig,
});

describe("NotificationChannelsConvertor", () => {
    it("should convert webhook to notification channel", () => {
        const data = convertNotificationChannelToBackend({
            id: "id",
            type: "notificationChannel",
            destinationType: "webhook",
            title: "name",
            sendInPlatformNotifications: false,
            destinationConfig: {
                token: "token",
                secretKey: "secret",
                endpoint: "endpoint",
            },
            customDashboardUrl: "dashboardUrl",
        });

        expect(data).toEqual({
            attributes: {
                name: "name",
                inPlatformNotification: "DISABLED",
                destination: {
                    type: "WEBHOOK",
                    token: "token",
                    secretKey: "secret",
                    url: "endpoint",
                },
                customDashboardUrl: "dashboardUrl",
            },
            id: "id",
            type: "notificationChannel",
        });
    });

    it("should convert webhook from notification channel", () => {
        const data = convertNotificationChannelFromBackend({
            id: "id",
            type: "notificationChannel",
            attributes: {
                name: "name",
                description: "description",
                destinationType: "WEBHOOK",
                inPlatformNotification: "ENABLED",
                destination: {
                    type: "WEBHOOK",
                    url: "endpoint",
                    token: "token",
                    hasToken: true,
                    hasSecretKey: true,
                },
                allowedRecipients: "CREATOR",
                customDashboardUrl: "dashboardUrl",
            },
        });

        expect(data).toEqual({
            id: "id",
            type: "notificationChannel",
            destinationType: "webhook",
            title: "name",
            description: "description",
            sendInPlatformNotifications: true,
            destinationConfig: {
                endpoint: "endpoint",
                token: "token",
                hasToken: true,
                hasSecretKey: true,
            },
            customDashboardUrl: "dashboardUrl",
            tags: [],
            allowedRecipients: "creator",
        });
    });
    it("normalizes nullable signing fields from backend", () => {
        const data = convertNotificationChannelFromBackend({
            id: "id",
            type: "notificationChannel",
            attributes: {
                destinationType: "WEBHOOK",
                destination: { type: "WEBHOOK", secretKey: null, hasSecretKey: null },
            },
        });
        expect(data).toEqual(
            expect.objectContaining({
                destinationConfig: expect.objectContaining({ secretKey: undefined, hasSecretKey: undefined }),
            }),
        );
    });

    it("should convert a new S3 channel for creation", () => {
        const data = convertNotificationChannelToBackend(s3Channel(s3Config));

        expect(data).toEqual({
            type: "notificationChannel",
            attributes: {
                name: "Exports",
                allowedRecipients: "CREATOR",
                inPlatformNotification: "DISABLED",
                destination: {
                    type: "S3",
                    bucket: "acme-exports",
                    region: "eu-west-1",
                    prefix: "gooddata/exports",
                    auth: {
                        type: "ACCESS_KEY",
                        accessKeyId: "AKIAIOSFODNN7EXAMPLE",
                        secretAccessKey: "secret",
                    },
                },
            },
        });
    });

    it.each(["", undefined])(
        "should leave out the S3 base path and endpoint %j when the backend replaces the destination",
        (value) => {
            const data = convertNotificationChannelToBackend(
                s3Channel({ ...s3Config, prefix: value, endpoint: value }),
                "replace",
            );

            expect(data.attributes?.destination).not.toHaveProperty("prefix");
            expect(data.attributes?.destination).not.toHaveProperty("endpoint");
        },
    );

    it.each(["", undefined])(
        "should remove the stored S3 base path and endpoint %j when the backend merges the destination",
        (value) => {
            const data = convertNotificationChannelToBackend(
                s3Channel({ ...s3Config, prefix: value, endpoint: value }),
                "merge",
            );

            expect(data.attributes?.destination).toMatchObject({ prefix: "", endpoint: "" });
        },
    );

    it.each(["replace", "merge"] as const)("should keep an S3 endpoint in %s mode", (mode) => {
        const data = convertNotificationChannelToBackend(
            s3Channel({ ...s3Config, endpoint: "https://s3.example.com" }),
            mode,
        );

        expect(data.attributes?.destination).toMatchObject({ endpoint: "https://s3.example.com" });
    });

    it("should omit the S3 secret the caller has not retyped", () => {
        const data = convertNotificationChannelToBackend(
            s3Channel({
                ...s3Config,
                prefix: undefined,
                auth: { type: "accessKey", accessKeyId: "key", hasSecretAccessKey: true },
            }),
            "merge",
        );

        expect(data.attributes?.destination).toEqual({
            type: "S3",
            bucket: "acme-exports",
            region: "eu-west-1",
            prefix: "",
            endpoint: "",
            auth: { type: "ACCESS_KEY", accessKeyId: "key" },
        });
    });

    it("should ask the backend for S3 channels", () => {
        expect(convertNotificationChannelTypesToBackend(["s3"])).toEqual(["S3"]);
    });
});
