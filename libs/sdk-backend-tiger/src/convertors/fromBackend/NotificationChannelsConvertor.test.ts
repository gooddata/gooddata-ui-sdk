// (C) 2026 GoodData Corporation

import { describe, expect, it } from "vitest";

import { type JsonApiNotificationChannelOut } from "@gooddata/api-client-tiger";

import {
    convertNotificationChannelFromBackend,
    convertNotificationChannelIdentifierFromBackend,
} from "./NotificationChannelsConvertor.js";

const s3Channel: JsonApiNotificationChannelOut = {
    id: "s3-channel",
    type: "notificationChannel",
    attributes: {
        name: "S3",
        destinationType: "S3",
        destination: { type: "S3", bucket: "bucket" },
    },
};

describe("NotificationChannelsConvertor", () => {
    it("should skip a channel with a destination type the SDK does not support", () => {
        expect(convertNotificationChannelFromBackend(s3Channel)).toBeUndefined();
    });

    it("should skip a channel identifier with a destination type the SDK does not support", () => {
        expect(
            convertNotificationChannelIdentifierFromBackend({
                id: "s3-channel",
                type: "notificationChannelIdentifier",
                attributes: { destinationType: "S3" },
            }),
        ).toBeUndefined();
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
