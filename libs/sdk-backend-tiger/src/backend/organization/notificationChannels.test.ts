// (C) 2026 GoodData Corporation

import axios from "axios";
import { describe, expect, it } from "vitest";

import {
    type IS3DestinationConfiguration,
    type IS3NotificationChannelMetadataObject,
    type ISftpNotificationChannelMetadataObject,
    type IWebhookDestinationConfiguration,
    type IWebhookNotificationChannelMetadataObject,
} from "@gooddata/sdk-model";

import { OrganizationNotificationChannelService } from "./notificationChannels.js";

const webhook: IWebhookNotificationChannelMetadataObject = {
    type: "notificationChannel",
    destinationType: "webhook",
    id: "webhook-id",
    title: "Webhook",
    sendInPlatformNotifications: false,
    destinationConfig: { endpoint: "https://receiver.example" },
};

function createService(responseData: unknown) {
    const requests: { method: string | undefined; url: string | undefined; body: unknown }[] = [];
    const client = {
        basePath: "https://backend.example",
        setApiToken: () => undefined,
        axios: axios.create({
            adapter: async (config) => {
                requests.push({ method: config.method, url: config.url, body: JSON.parse(config.data) });
                return { data: responseData, status: 200, statusText: "OK", headers: {}, config };
            },
        }),
    };
    return {
        service: new OrganizationNotificationChannelService((call) =>
            call(client, { getPrincipal: async () => ({ userId: "user" }) }),
        ),
        requests,
    };
}

const response = {
    data: {
        id: webhook.id,
        type: "notificationChannel",
        attributes: {
            name: webhook.title,
            destinationType: "WEBHOOK",
            destination: { type: "WEBHOOK", url: "https://receiver.example", hasSecretKey: true },
        },
    },
};

const updateCases: {
    name: string;
    config: IWebhookDestinationConfiguration;
    expectedConfig?: IWebhookDestinationConfiguration;
    method: string;
}[] = [
    { name: "preserves a signing-only secret", config: { hasSecretKey: true }, method: "patch" },
    { name: "preserves a bearer token", config: { hasToken: true }, method: "patch" },
    { name: "preserves both credentials", config: { hasToken: true, hasSecretKey: true }, method: "patch" },
    {
        name: "replaces token while preserving secret",
        config: { token: "new-token", hasSecretKey: true },
        method: "patch",
    },
    {
        name: "replaces secret while preserving token",
        config: { hasToken: true, secretKey: "new-secret" },
        method: "patch",
    },
    {
        name: "disables token while preserving secret",
        config: { token: "", hasToken: false, hasSecretKey: true },
        method: "patch",
    },
    {
        name: "disables secret while preserving token",
        config: { secretKey: "", hasSecretKey: false, hasToken: true },
        method: "patch",
    },
    {
        name: "replaces both explicit values despite presence flags",
        config: { token: "new-token", secretKey: "new-secret", hasToken: true, hasSecretKey: true },
        method: "put",
    },
    {
        name: "preserves whitespace in explicit credentials",
        config: { token: " bearer-token ", secretKey: " signing-secret " },
        method: "put",
    },
    {
        name: "disables both explicit values despite presence flags",
        config: { token: "", secretKey: "", hasToken: true, hasSecretKey: true },
        expectedConfig: { hasToken: true, hasSecretKey: true },
        method: "put",
    },
    {
        name: "omits unconfigured credentials",
        config: { hasToken: false, hasSecretKey: false },
        method: "put",
    },
];

describe("OrganizationNotificationChannelService webhook credentials", () => {
    it.each(updateCases)("$name", async ({ config, expectedConfig = config, method }) => {
        const { service, requests } = createService(response);
        const updated = await service.updateNotificationChannel({
            ...webhook,
            destinationConfig: { ...webhook.destinationConfig, ...config },
        });

        expect(updated.destinationConfig).toEqual(expect.objectContaining({ hasSecretKey: true }));
        expect(requests).toHaveLength(1);
        expect(requests[0]?.method).toBe(method);
        expect(requests[0]?.body).toEqual({
            data: expect.objectContaining({
                attributes: expect.objectContaining({
                    destination: { type: "WEBHOOK", url: "https://receiver.example", ...expectedConfig },
                }),
            }),
        });
    });

    it.each(updateCases)("tests the effective credential configuration when it $name", async ({ config }) => {
        const { service, requests } = createService({ successful: true });
        await expect(
            service.testNotificationChannel({
                ...webhook,
                destinationConfig: { ...webhook.destinationConfig, ...config },
            }),
        ).resolves.toEqual({ successful: true });
        expect(requests).toHaveLength(1);
        expect(requests[0]?.method).toBe("post");
        expect(requests[0]?.body).toEqual({
            destination: { type: "WEBHOOK", url: "https://receiver.example", ...config },
        });
        expect(requests[0]?.url).toContain(webhook.id);
    });

    it("passes the signing secret to a new-channel test", async () => {
        const { service, requests } = createService({ successful: true });
        await service.testNotificationChannel({
            type: "notificationChannel",
            destinationType: "webhook",
            title: "New webhook",
            sendInPlatformNotifications: false,
            destinationConfig: { endpoint: "https://receiver.example", secretKey: "shared-secret" },
        });
        expect(requests[0]?.body).toEqual({
            destination: { type: "WEBHOOK", url: "https://receiver.example", secretKey: "shared-secret" },
        });
    });

    it.each(["token", "secretKey"] as const)("omits an empty %s when creating a webhook", async (field) => {
        const { service, requests } = createService({
            data: {
                ...response.data,
                attributes: {
                    ...response.data.attributes,
                    destination: {
                        type: "WEBHOOK",
                        url: "https://receiver.example",
                        hasToken: false,
                        hasSecretKey: false,
                    },
                },
            },
        });
        const created = await service.createNotificationChannel({
            type: "notificationChannel",
            destinationType: "webhook",
            title: "New webhook",
            sendInPlatformNotifications: false,
            destinationConfig: { endpoint: "https://receiver.example", [field]: "" },
        });

        expect(created.destinationConfig).toEqual(
            expect.objectContaining({ hasToken: false, hasSecretKey: false }),
        );
        expect(requests[0]?.method).toBe("post");
        expect(requests[0]?.body).toEqual({
            data: expect.objectContaining({
                attributes: expect.objectContaining({
                    destination: { type: "WEBHOOK", url: "https://receiver.example" },
                }),
            }),
        });
    });

    it.each([
        {
            field: "token",
            config: { token: "", secretKey: "signing-secret" },
            expectedConfig: { secretKey: "signing-secret" },
        },
        {
            field: "secretKey",
            config: { token: "bearer-token", secretKey: "" },
            expectedConfig: { token: "bearer-token" },
        },
    ])(
        "omits an empty $field on PUT while keeping the other credential",
        async ({ config, expectedConfig }) => {
            const { service, requests } = createService(response);
            await service.updateNotificationChannel({
                ...webhook,
                destinationConfig: { ...webhook.destinationConfig, ...config },
            });

            expect(requests[0]?.method).toBe("put");
            expect(requests[0]?.body).toEqual({
                data: expect.objectContaining({
                    attributes: expect.objectContaining({
                        destination: { type: "WEBHOOK", url: "https://receiver.example", ...expectedConfig },
                    }),
                }),
            });
        },
    );

    it("omits empty credentials when testing a new webhook", async () => {
        const { service, requests } = createService({ successful: true });
        await service.testNotificationChannel({
            type: "notificationChannel",
            destinationType: "webhook",
            title: "New webhook",
            sendInPlatformNotifications: false,
            destinationConfig: { endpoint: "https://receiver.example", token: "", secretKey: "" },
        });

        expect(requests[0]?.body).toEqual({
            destination: { type: "WEBHOOK", url: "https://receiver.example" },
        });
    });
});

const s3Config: IS3DestinationConfiguration = {
    bucket: "acme-exports",
    region: "eu-west-1",
    prefix: "gooddata/exports",
    auth: { type: "accessKey", accessKeyId: "AKIAIOSFODNN7EXAMPLE", hasSecretAccessKey: true },
};

const s3Channel = (destinationConfig: IS3DestinationConfiguration): IS3NotificationChannelMetadataObject => ({
    type: "notificationChannel",
    destinationType: "s3",
    id: "s3-id",
    title: "Exports",
    sendInPlatformNotifications: false,
    allowedRecipients: "creator",
    destinationConfig,
});

const s3Response = {
    data: {
        id: "s3-id",
        type: "notificationChannel",
        attributes: {
            name: "Exports",
            destinationType: "S3",
            allowedRecipients: "CREATOR",
            destination: {
                type: "S3",
                bucket: "acme-exports",
                region: "eu-west-1",
                auth: { type: "ACCESS_KEY", accessKeyId: "AKIAIOSFODNN7EXAMPLE", hasSecretAccessKey: true },
            },
        },
    },
};

describe("OrganizationNotificationChannelService S3 channels", () => {
    it("creates a channel with the typed secret and without an empty base path", async () => {
        const { service, requests } = createService(s3Response);
        const created = await service.createNotificationChannel({
            type: "notificationChannel",
            destinationType: "s3",
            title: "Exports",
            sendInPlatformNotifications: false,
            allowedRecipients: "creator",
            destinationConfig: {
                bucket: "acme-exports",
                region: "eu-west-1",
                prefix: "",
                auth: { type: "accessKey", accessKeyId: "AKIAIOSFODNN7EXAMPLE", secretAccessKey: "secret" },
            },
        });

        expect(created.destinationType).toBe("s3");
        expect(requests[0]?.method).toBe("post");
        expect(requests[0]?.body).toEqual({
            data: expect.objectContaining({
                attributes: expect.objectContaining({
                    allowedRecipients: "CREATOR",
                    destination: {
                        type: "S3",
                        bucket: "acme-exports",
                        region: "eu-west-1",
                        auth: {
                            type: "ACCESS_KEY",
                            accessKeyId: "AKIAIOSFODNN7EXAMPLE",
                            secretAccessKey: "secret",
                        },
                    },
                }),
            }),
        });
    });

    it("patches without the secret and clears the base path and endpoint when the secret is untouched", async () => {
        const { service, requests } = createService(s3Response);
        await service.updateNotificationChannel(s3Channel({ ...s3Config, prefix: undefined }));

        expect(requests[0]?.method).toBe("patch");
        expect(requests[0]?.body).toEqual({
            data: expect.objectContaining({
                attributes: expect.objectContaining({
                    destination: {
                        type: "S3",
                        bucket: "acme-exports",
                        region: "eu-west-1",
                        prefix: "",
                        endpoint: "",
                        auth: { type: "ACCESS_KEY", accessKeyId: "AKIAIOSFODNN7EXAMPLE" },
                    },
                }),
            }),
        });
    });

    it("puts the typed secret and omits the base path the caller cleared", async () => {
        const { service, requests } = createService(s3Response);
        await service.updateNotificationChannel(
            s3Channel({
                ...s3Config,
                prefix: "",
                auth: { ...s3Config.auth, secretAccessKey: "new-secret" },
            }),
        );

        expect(requests[0]?.method).toBe("put");
        expect(requests[0]?.body).toEqual({
            data: expect.objectContaining({
                attributes: expect.objectContaining({
                    destination: {
                        type: "S3",
                        bucket: "acme-exports",
                        region: "eu-west-1",
                        auth: {
                            type: "ACCESS_KEY",
                            accessKeyId: "AKIAIOSFODNN7EXAMPLE",
                            secretAccessKey: "new-secret",
                        },
                    },
                }),
            }),
        });
    });

    it("puts when the channel has no stored secret and none was typed", async () => {
        const { service, requests } = createService(s3Response);
        await service.updateNotificationChannel(
            s3Channel({ ...s3Config, auth: { ...s3Config.auth, hasSecretAccessKey: false } }),
        );

        expect(requests[0]?.method).toBe("put");
    });

    it.each(["patch", "put"] as const)("keeps an endpoint set through the API in a %s", async (method) => {
        const { service, requests } = createService(s3Response);
        const secret = method === "put" ? { secretAccessKey: "new-secret" } : {};
        await service.updateNotificationChannel(
            s3Channel({
                ...s3Config,
                endpoint: "https://s3.example.com",
                auth: { ...s3Config.auth, ...secret },
            }),
        );

        expect(requests[0]?.method).toBe(method);
        expect(requests[0]?.body).toEqual({
            data: expect.objectContaining({
                attributes: expect.objectContaining({
                    destination: expect.objectContaining({ endpoint: "https://s3.example.com" }),
                }),
            }),
        });
    });

    it("tests a new channel against the generic test endpoint", async () => {
        const { service, requests } = createService({ successful: true });
        await expect(
            service.testNotificationChannel({
                type: "notificationChannel",
                destinationType: "s3",
                title: "Exports",
                sendInPlatformNotifications: false,
                destinationConfig: {
                    bucket: "acme-exports",
                    region: "eu-west-1",
                    auth: { type: "accessKey", accessKeyId: "key", secretAccessKey: "secret" },
                },
            }),
        ).resolves.toEqual({ successful: true });

        expect(requests[0]?.method).toBe("post");
        expect(requests[0]?.url).not.toContain("s3-id");
        expect(requests[0]?.body).toEqual({
            destination: {
                type: "S3",
                bucket: "acme-exports",
                region: "eu-west-1",
                auth: { type: "ACCESS_KEY", accessKeyId: "key", secretAccessKey: "secret" },
            },
        });
    });

    it("tests an existing channel without the stored secret and without a stored endpoint", async () => {
        const { service, requests } = createService({ successful: true });
        await service.testNotificationChannel(s3Channel(s3Config));

        expect(requests[0]?.url).toContain("s3-id");
        expect(requests[0]?.body).toEqual({
            destination: {
                type: "S3",
                bucket: "acme-exports",
                region: "eu-west-1",
                prefix: "gooddata/exports",
                endpoint: "",
                auth: { type: "ACCESS_KEY", accessKeyId: "AKIAIOSFODNN7EXAMPLE" },
            },
        });
    });
});

describe("OrganizationNotificationChannelService SFTP channels", () => {
    const sftp: ISftpNotificationChannelMetadataObject = {
        type: "notificationChannel",
        destinationType: "sftp",
        id: "sftp-id",
        title: "Exports",
        sendInPlatformNotifications: false,
        allowedRecipients: "creator",
        destinationConfig: {
            host: "files.example.com",
            port: 22,
            username: "report_writer",
            hostKey: { type: "ssh-ed25519", fingerprint: "SHA256:7GvEm" },
            auth: { type: "password", password: "secret" },
        },
    };

    it("says that updating an SFTP channel is not supported and sends nothing", async () => {
        const { service, requests } = createService(response);

        await expect(service.updateNotificationChannel(sftp)).rejects.toThrow(
            "Updating an SFTP notification channel is not supported yet.",
        );
        expect(requests).toEqual([]);
    });

    it("says that testing an SFTP channel is not supported and sends nothing", async () => {
        const { service, requests } = createService(response);

        await expect(service.testNotificationChannel(sftp)).rejects.toThrow(
            "Writing an SFTP notification channel is not supported yet.",
        );
        expect(requests).toEqual([]);
    });
});
