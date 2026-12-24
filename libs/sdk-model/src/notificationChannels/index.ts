// (C) 2024-2026 GoodData Corporation

import {
    type IMdObject,
    type ToMdObjectDefinition,
    isMdObject,
    isMdObjectDefinition,
} from "../ldm/metadata/next.js";

/**
 * Type of the destination of the notification channel, where the notifications are to be sent.
 *
 * @beta
 */
export type NotificationChannelDestinationType = "webhook" | "smtp" | "inPlatform" | "s3" | "sftp";

/**
 * Visibility of the dashboard link in the email notification.
 *
 * Hidden - the link is not visible
 * Visible - the link is visible for all
 * InternalOnly - the link is visible only for internal users
 *
 * @beta
 */
export type NotificationChannelDashboardLinkVisibility = "hidden" | "visible" | "internalOnly";

/**
 * Lightweight identifier object for notification channel.
 * @beta
 */
export interface INotificationChannelIdentifier {
    type: "notificationChannel";
    destinationType: NotificationChannelDestinationType;
    id: string;
    title?: string;
    description?: string;
    allowedRecipients?: NotificationChannelAllowedRecipients;
}

/**
 * Allowed recipients of notifications from this channel.
 *
 * Creator - only the creator of the report.
 * Internal - all users within the organization.
 * @beta
 */
export type NotificationChannelAllowedRecipients = "creator" | "internal" | "external";

/**
 * Shared base interface for all notification channel metadata objects.
 *
 * @beta
 */
export interface INotificationChannelMetadataObjectBase {
    type: "notificationChannel";

    /**
     * Type of the destination of the notification channel.
     */
    destinationType: NotificationChannelDestinationType;

    /**
     * Allowed recipients of notifications from this channel.
     *
     * If creator is specified, the notification will be sent to the creator of the report only.
     * If internal is specified, the notification will be sent to all internal users.
     */
    allowedRecipients?: NotificationChannelAllowedRecipients;

    /**
     * Custom dashboard url that is going to be used in the notification.
     * If not specified it is going to be deduced based on the context. Allowed placeholders are \{workspaceId\}, \{dashboardId\}.
     */
    customDashboardUrl?: string;

    /**
     * Dashboard link visibility.
     */
    dashboardLinkVisibility?: NotificationChannelDashboardLinkVisibility;
}

/**
 * Metadata object for webhook notification channel.
 *
 * @beta
 */
export interface IWebhookNotificationChannelMetadataObject
    extends INotificationChannelMetadataObjectBase, IMdObject {
    type: "notificationChannel";
    destinationType: "webhook";

    /**
     * Send also in-platform notifications for this channel.
     */
    sendInPlatformNotifications: boolean;

    /**
     * Configuration of the webhook, where the notifications are to be sent.
     */
    destinationConfig?: IWebhookDestinationConfiguration;
}

/**
 * Metadata object definition for webhook notification channel.
 * @beta
 */
export type IWebhookNotificationChannelMetadataObjectDefinition =
    ToMdObjectDefinition<IWebhookNotificationChannelMetadataObject>;

/**
 * @beta
 */
export interface IWebhookDestinationConfiguration {
    /**
     * URL of the webhook endpoint.
     */
    endpoint?: string;

    /**
     * Optional bearer token. An empty string disables bearer authentication.
     */
    token?: string;

    /**
     * Flag indicating whether the webhook has setup a token.
     */
    hasToken?: boolean;

    /**
     * Optional shared secret used to sign outgoing webhooks. An empty string disables signing.
     * Omit the value and set `hasSecretKey` to true to preserve a stored secret when updating the channel.
     */
    secretKey?: string;

    /**
     * Flag indicating whether the webhook has a stored signing secret.
     */
    hasSecretKey?: boolean;
}

/**
 * @beta
 */
export interface ISmtpNotificationChannelMetadataObject
    extends INotificationChannelMetadataObjectBase, IMdObject {
    type: "notificationChannel";
    destinationType: "smtp";

    /**
     * Send also in-platform notifications for this channel.
     */
    sendInPlatformNotifications: boolean;

    /**
     * Configuration of the SMTP, where the notifications are to be sent.
     */
    destinationConfig?: ISmtpDestinationConfiguration;
}

/**
 * Metadata object definition for SMTP notification channel.
 * @beta
 */
export type ISmtpNotificationChannelMetadataObjectDefinition =
    ToMdObjectDefinition<ISmtpNotificationChannelMetadataObject>;

/**
 * Configuration of the SMTP, where the notifications are to be sent.
 * Custom SMTP - custom SMTP server.
 * Default SMTP - default SMTP server (users in organization).
 * @beta
 */
export type ISmtpDestinationConfiguration =
    | ICustomSmtpDestinationConfiguration
    | IDefaultSmtpDestinationConfiguration;

/**
 * @beta
 */
export type ICustomSmtpDestinationConfiguration = {
    /**
     * Custom SMTP server.
     */
    type: "customSmtp";

    /**
     * The email address that will appear as the sender of notifications.
     */
    senderEmail?: string;

    /**
     * The display name that will appear as the sender name in notifications.
     */
    senderDisplayName?: string;

    /**
     * The SMTP server address.
     */
    host?: string;

    /**
     * The SMTP server port.
     */
    port?: 25 | 465 | 587 | 2525;

    /**
     * The SMTP server username.
     */
    username?: string;

    /**
     * The SMTP server password.
     */
    password?: string;
};

/**
 * @beta
 */
export type IDefaultSmtpDestinationConfiguration = {
    /**
     * Type of the SMTP.
     */
    type: "defaultSmtp";

    /**
     * The email address that will appear as the sender of notifications.
     * Note: This setting is currently not used. All notifications are sent from no-reply\@gooddata.com
     */
    senderEmail?: string;

    /**
     * The display name that will appear as the sender name in notifications.
     * Note: This setting is currently not used. All notifications show "GoodData" as the sender name.
     */
    senderDisplayName?: string;
};

/**
 * @beta
 */
export interface IInPlatformNotificationChannelMetadataObject
    extends INotificationChannelMetadataObjectBase, IMdObject {
    type: "notificationChannel";
    destinationType: "inPlatform";
}

/**
 * Metadata object definition for SMTP notification channel.
 * @beta
 */
export type IInPlatformNotificationChannelMetadataObjectDefinition =
    ToMdObjectDefinition<IInPlatformNotificationChannelMetadataObject>;

/**
 * Metadata object for Amazon S3 notification channel.
 *
 * @beta
 */
export interface IS3NotificationChannelMetadataObject
    extends INotificationChannelMetadataObjectBase, IMdObject {
    type: "notificationChannel";
    destinationType: "s3";

    /**
     * Send also in-platform notifications for this channel.
     */
    sendInPlatformNotifications: boolean;

    /**
     * Configuration of the bucket, where the exported files are to be written.
     */
    destinationConfig?: IS3DestinationConfiguration;
}

/**
 * Metadata object definition for Amazon S3 notification channel.
 * @beta
 */
export type IS3NotificationChannelMetadataObjectDefinition =
    ToMdObjectDefinition<IS3NotificationChannelMetadataObject>;

/**
 * Configuration of the bucket, where the exported files are to be written.
 *
 * @remarks
 * An update writes the whole configuration, so a prefix or endpoint left out removes the stored one.
 * Only a secret access key left out is kept, see {@link IS3AccessKeyAuth}.
 *
 * @beta
 */
export interface IS3DestinationConfiguration {
    /**
     * Name of the bucket.
     */
    bucket: string;

    /**
     * Region of the bucket.
     */
    region: string;

    /**
     * Key prefix under which all files are written. No leading or trailing slash.
     * Leave it out to write into the root of the bucket.
     */
    prefix?: string;

    /**
     * Endpoint of an S3-compatible store. Leave it out for Amazon S3.
     */
    endpoint?: string;

    /**
     * Credentials used to write into the bucket.
     */
    auth: IS3Auth;
}

/**
 * Authentication of the Amazon S3 notification channel.
 *
 * @beta
 */
export type IS3Auth = IS3AccessKeyAuth;

/**
 * Authentication with the access key of an IAM user.
 *
 * @beta
 */
export interface IS3AccessKeyAuth {
    /**
     * Type of the authentication.
     */
    type: "accessKey";

    /**
     * The access key ID.
     */
    accessKeyId: string;

    /**
     * The secret access key. The backend never returns it.
     * Omit the value and set `hasSecretAccessKey` to true to preserve a stored secret when updating the channel.
     * The backend keeps the stored secret only while the bucket, the endpoint and the access key ID stay the same.
     * An update that changes any of them without the secret fails, so ask the user for the secret again.
     */
    secretAccessKey?: string;

    /**
     * Flag indicating whether the channel has a stored secret access key.
     */
    hasSecretAccessKey?: boolean;
}

/**
 * Metadata object for SFTP notification channel.
 *
 * @beta
 */
export interface ISftpNotificationChannelMetadataObject
    extends INotificationChannelMetadataObjectBase, IMdObject {
    type: "notificationChannel";
    destinationType: "sftp";

    /**
     * Send also in-platform notifications for this channel.
     */
    sendInPlatformNotifications: boolean;

    /**
     * Configuration of the server, where the exported files are to be written.
     */
    destinationConfig?: ISftpDestinationConfiguration;
}

/**
 * Metadata object definition for SFTP notification channel.
 * @beta
 */
export type ISftpNotificationChannelMetadataObjectDefinition =
    ToMdObjectDefinition<ISftpNotificationChannelMetadataObject>;

/**
 * Configuration of the server, where the exported files are to be written.
 *
 * @remarks
 * An update writes the whole configuration, so a path left out removes the stored one.
 * Only a password left out is kept, see {@link ISftpPasswordAuth}.
 *
 * @beta
 */
export interface ISftpDestinationConfiguration {
    /**
     * Host name of the server.
     */
    host: string;

    /**
     * Port the server listens on.
     */
    port: number;

    /**
     * User the files are written as.
     */
    username: string;

    /**
     * Path under which all files are written. No leading or trailing slash.
     * Leave it out to write into the home directory of the user.
     */
    path?: string;

    /**
     * The server key the user verified.
     *
     * @remarks
     * Left out until the user verifies the key that the server showed, and the form requires it before
     * it saves. Not a secret: the backend returns it. The backend keeps a stored password only while
     * the host, the port, the username and this key stay the same.
     */
    hostKey?: ISftpHostKey;

    /**
     * Credentials used to sign in to the server.
     */
    auth: ISftpAuth;
}

/**
 * Public key the server identifies itself with.
 *
 * @example
 * ```ts
 * { type: "ssh-ed25519", fingerprint: "SHA256:7GvEm..." }
 * ```
 *
 * @beta
 */
export interface ISftpHostKey {
    /**
     * Algorithm of the key, as the server names it.
     */
    type: string;

    /**
     * Fingerprint of the key.
     */
    fingerprint: string;
}

/**
 * Authentication of the SFTP notification channel.
 *
 * @beta
 */
export type ISftpAuth = ISftpPasswordAuth;

/**
 * Authentication with the password of the user.
 *
 * @beta
 */
export interface ISftpPasswordAuth {
    /**
     * Type of the authentication.
     */
    type: "password";

    /**
     * The password. The backend never returns it.
     * Omit the value and set `hasPassword` to true to preserve a stored password when updating the channel.
     * The backend keeps the stored password only while the host, the port, the username and the host
     * key stay the same. An update that changes any of them without the password fails, so ask the
     * user for the password again.
     */
    password?: string;

    /**
     * Flag indicating whether the channel has a stored password.
     */
    hasPassword?: boolean;
}

/**
 * @beta
 */
export type INotificationChannelMetadataObject =
    | IWebhookNotificationChannelMetadataObject
    | ISmtpNotificationChannelMetadataObject
    | IInPlatformNotificationChannelMetadataObject
    | IS3NotificationChannelMetadataObject
    | ISftpNotificationChannelMetadataObject;

/**
 * Type guard checking whether input is an instance of {@link INotificationChannelMetadataObject}.
 *
 * @beta
 */
export function isNotificationChannelMetadataObject(obj: unknown): obj is INotificationChannelMetadataObject {
    return isMdObject(obj) && (obj as INotificationChannelMetadataObject).type === "notificationChannel";
}

/**
 * @beta
 */
export type INotificationChannelMetadataObjectDefinition =
    | IWebhookNotificationChannelMetadataObjectDefinition
    | ISmtpNotificationChannelMetadataObjectDefinition
    | IInPlatformNotificationChannelMetadataObjectDefinition
    | IS3NotificationChannelMetadataObjectDefinition
    | ISftpNotificationChannelMetadataObjectDefinition;

/**
 * Type guard checking whether input is an instance of {@link INotificationChannelMetadataObjectDefinition}.
 *
 * @beta
 */
export function isNotificationChannelMetadataObjectDefinition(
    obj: unknown,
): obj is INotificationChannelMetadataObjectDefinition {
    return (
        isMdObjectDefinition(obj) &&
        (obj as INotificationChannelMetadataObjectDefinition).type === "notificationChannel"
    );
}

/**
 * Utility type to transform {@link INotificationChannelMetadataObjectDefinition} to relevant {@link INotificationChannelMetadataObject}.
 *
 * @beta
 */
export type ToNotificationChannelMetadataObject<T extends INotificationChannelMetadataObjectDefinition> =
    T extends IWebhookNotificationChannelMetadataObjectDefinition
        ? IWebhookNotificationChannelMetadataObject
        : T extends ISmtpNotificationChannelMetadataObjectDefinition
          ? ISmtpNotificationChannelMetadataObject
          : T extends IInPlatformNotificationChannelMetadataObjectDefinition
            ? IInPlatformNotificationChannelMetadataObject
            : T extends IS3NotificationChannelMetadataObjectDefinition
              ? IS3NotificationChannelMetadataObject
              : T extends ISftpNotificationChannelMetadataObjectDefinition
                ? ISftpNotificationChannelMetadataObject
                : never;

/**
 * @beta
 */
export interface INotificationChannelTestResponse {
    /**
     * Flag indicating whether the test was successful.
     */
    successful: boolean;
    /**
     * Optional error message in case the test was not successful.
     */
    error?: string;
    /**
     * What made the test fail, when the backend names it.
     *
     * @remarks
     * Left out otherwise, and then only the error message speaks.
     */
    cause?: INotificationChannelTestCause;
}

/**
 * The cause the backend names for a failed test of a notification channel.
 *
 * @remarks
 * A caller that knows the code can offer the user a way out of it, such as verifying the key an SFTP
 * server showed. A code it does not know leaves the error message of the response to speak.
 *
 * @beta
 */
export interface INotificationChannelTestCause {
    /**
     * Code of the cause, such as `"SFTP_HOST_KEY_UNVERIFIED"`.
     */
    code: string;

    /**
     * The key the SFTP server showed, for the codes that carry one.
     */
    hostKey?: ISftpHostKey;
}

/**
 * @alpha
 */
export interface INotificationChannelExternalRecipient {
    /**
     * E-mail address identifying external recipient.
     */
    email: string;
}
