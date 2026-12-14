// (C) 2022-2026 GoodData Corporation

import {
    type DefaultSmtp,
    type JsonApiNotificationChannelIdentifierOut,
    type JsonApiNotificationChannelOut,
    type JsonApiNotificationChannelOutAttributesAllowedRecipientsEnum,
    type JsonApiNotificationChannelOutAttributesDashboardLinkVisibilityEnum,
    type JsonApiNotificationChannelOutAttributesDestinationTypeEnum,
    type S3AccessKeyAuth,
    type Smtp,
    type Webhook,
} from "@gooddata/api-client-tiger";
import {
    type IInPlatformNotificationChannelMetadataObject,
    type INotificationChannelIdentifier,
    type INotificationChannelMetadataObject,
    type IS3Auth,
    type IS3NotificationChannelMetadataObject,
    type ISmtpNotificationChannelMetadataObject,
    type IWebhookNotificationChannelMetadataObject,
    type NotificationChannelAllowedRecipients,
    type NotificationChannelDashboardLinkVisibility,
    type NotificationChannelDestinationType,
    assertNever,
} from "@gooddata/sdk-model";

/**
 * Converts a notification channel identifier from backend to SDK model.
 * @internal
 */
export function convertNotificationChannelIdentifierFromBackend(
    channel: JsonApiNotificationChannelIdentifierOut,
): INotificationChannelIdentifier | undefined {
    if (!channel.attributes?.destinationType) {
        return undefined;
    }
    const destinationType = convertJsonApiNotificationChannelOutAttributesDestinationTypeEnum(
        channel.attributes.destinationType,
    );
    if (!destinationType) {
        return undefined;
    }
    return {
        type: "notificationChannel",
        destinationType,
        id: channel.id,
        title: channel.attributes?.name ?? undefined,
        description: channel.attributes?.description ?? undefined,
        allowedRecipients: convertAllowedRecipientsFromBackend(channel.attributes?.allowedRecipients),
    };
}

export const convertJsonApiNotificationChannelOutAttributesDestinationTypeEnum = (
    destinationType: JsonApiNotificationChannelOutAttributesDestinationTypeEnum,
): NotificationChannelDestinationType | undefined => {
    switch (destinationType) {
        case "DEFAULT_SMTP":
        case "SMTP":
            return "smtp";
        case "IN_PLATFORM":
            return "inPlatform";
        case "WEBHOOK":
            return "webhook";
        case "S3":
            return "s3";
    }
};

/**
 * Converts notification channel from backend to SDK model.
 *
 * If unknown notification channel type is encountered, the function returns `undefined`.
 *
 * @internal
 */
export function convertNotificationChannelFromBackend(
    channel: JsonApiNotificationChannelOut,
): INotificationChannelMetadataObject | undefined {
    const destinationType = channel.attributes?.destinationType;

    switch (destinationType) {
        case "WEBHOOK": {
            return convertWebhookNotificationChannelFromBackend(channel);
        }
        case "SMTP": {
            return convertCustomSmtpNotificationChannelFromBackend(channel);
        }
        case "DEFAULT_SMTP": {
            return convertDefaultSmtpNotificationChannelFromBackend(channel);
        }
        case "IN_PLATFORM": {
            return convertInPlatformNotificationChannelFromBackend(channel);
        }
        case "S3": {
            return convertS3NotificationChannelFromBackend(channel);
        }
        case undefined:
        case null:
            return undefined;
        default:
            assertNever(destinationType);
            return undefined;
    }
}

function convertSharedNotificationChannelPropertiesFromBackend(
    channel: JsonApiNotificationChannelOut,
): Pick<
    INotificationChannelMetadataObject,
    | "id"
    | "type"
    | "title"
    | "description"
    | "customDashboardUrl"
    | "allowedRecipients"
    | "tags"
    | "dashboardLinkVisibility"
> {
    return {
        type: "notificationChannel",
        id: channel.id,
        title: channel.attributes?.name ?? undefined,
        description: channel.attributes?.description ?? undefined,
        customDashboardUrl: channel.attributes?.customDashboardUrl,
        dashboardLinkVisibility: convertDashboardLinkVisibility(channel.attributes?.dashboardLinkVisibility),
        allowedRecipients: convertAllowedRecipientsFromBackend(channel.attributes?.allowedRecipients),
        tags: [],
    };
}

function convertInPlatformNotificationChannelFromBackend(
    channel: JsonApiNotificationChannelOut,
): IInPlatformNotificationChannelMetadataObject {
    const shared = convertSharedNotificationChannelPropertiesFromBackend(channel);

    return {
        ...shared,
        destinationType: "inPlatform",
    };
}

function convertCustomSmtpNotificationChannelFromBackend(
    channel: JsonApiNotificationChannelOut,
): ISmtpNotificationChannelMetadataObject | undefined {
    const destination = channel.attributes?.destination as Smtp | undefined;
    const shared = convertSharedNotificationChannelPropertiesFromBackend(channel);

    return {
        ...shared,
        destinationType: "smtp",
        sendInPlatformNotifications: channel.attributes?.inPlatformNotification === "ENABLED",
        destinationConfig: destination
            ? {
                  type: "customSmtp",
                  senderEmail: destination.fromEmail,
                  senderDisplayName: destination.fromEmailName,
                  host: destination.host,
                  port: destination.port,
                  username: destination.username,
                  password: destination.password,
              }
            : undefined,
    };
}

function convertDefaultSmtpNotificationChannelFromBackend(
    channel: JsonApiNotificationChannelOut,
): ISmtpNotificationChannelMetadataObject | undefined {
    const destination = channel.attributes?.destination as DefaultSmtp | undefined;
    const shared = convertSharedNotificationChannelPropertiesFromBackend(channel);

    return {
        ...shared,
        destinationType: "smtp",
        sendInPlatformNotifications: channel.attributes?.inPlatformNotification === "ENABLED",
        destinationConfig: destination
            ? {
                  type: "defaultSmtp",
                  senderDisplayName: destination.fromEmailName,
                  senderEmail: destination.fromEmail,
              }
            : destination,
    };
}

function convertWebhookNotificationChannelFromBackend(
    channel: JsonApiNotificationChannelOut,
): IWebhookNotificationChannelMetadataObject | undefined {
    const destination = channel.attributes?.destination as Webhook | undefined;
    const shared = convertSharedNotificationChannelPropertiesFromBackend(channel);

    return {
        ...shared,
        destinationType: "webhook",
        sendInPlatformNotifications: channel.attributes?.inPlatformNotification === "ENABLED",
        destinationConfig: destination
            ? {
                  endpoint: destination.url,
                  token: destination.token ?? undefined,
                  hasToken: destination.hasToken ?? undefined,
                  secretKey: destination.secretKey ?? undefined,
                  hasSecretKey: destination.hasSecretKey ?? undefined,
              }
            : undefined,
    };
}

function convertS3NotificationChannelFromBackend(
    channel: JsonApiNotificationChannelOut,
): IS3NotificationChannelMetadataObject {
    const destination = channel.attributes?.destination;
    const shared = convertSharedNotificationChannelPropertiesFromBackend(channel);

    return {
        ...shared,
        destinationType: "s3",
        sendInPlatformNotifications: channel.attributes?.inPlatformNotification === "ENABLED",
        destinationConfig:
            destination?.type === "S3"
                ? {
                      bucket: destination.bucket ?? "",
                      region: destination.region ?? "",
                      prefix: destination.prefix ?? undefined,
                      endpoint: destination.endpoint ?? undefined,
                      auth: convertS3AuthFromBackend(destination.auth),
                  }
                : undefined,
    };
}

function convertS3AuthFromBackend(auth: S3AccessKeyAuth | undefined): IS3Auth {
    if (!auth) {
        return { type: "accessKey", accessKeyId: "", hasSecretAccessKey: false };
    }

    return {
        type: "accessKey",
        accessKeyId: auth.accessKeyId ?? "",
        hasSecretAccessKey: auth.hasSecretAccessKey ?? undefined,
    };
}

function convertAllowedRecipientsFromBackend(
    allowedRecipients: JsonApiNotificationChannelOutAttributesAllowedRecipientsEnum | undefined,
): NotificationChannelAllowedRecipients | undefined {
    if (!allowedRecipients) {
        return undefined;
    }

    switch (allowedRecipients) {
        case "CREATOR":
            return "creator";
        case "INTERNAL":
            return "internal";
        case "EXTERNAL":
            return "external";
        default:
            assertNever(allowedRecipients);
            return undefined;
    }
}

export function convertDashboardLinkVisibility(
    type?: JsonApiNotificationChannelOutAttributesDashboardLinkVisibilityEnum,
): NotificationChannelDashboardLinkVisibility | undefined {
    switch (type) {
        case "HIDDEN":
            return "hidden";
        case "ALL":
            return "visible";
        case "INTERNAL_ONLY":
            return "internalOnly";
        default:
            return undefined;
    }
}
