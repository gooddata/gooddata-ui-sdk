// (C) 2023-2026 GoodData Corporation

import { type ITigerClientBase } from "@gooddata/api-client-tiger";
import {
    AutomationApi_TestExistingNotificationChannel,
    AutomationApi_TestNotificationChannel,
} from "@gooddata/api-client-tiger/endpoints/automation";
import {
    EntitiesApi_CreateEntityNotificationChannels,
    EntitiesApi_DeleteEntityNotificationChannels,
    EntitiesApi_GetEntityNotificationChannels,
    EntitiesApi_PatchEntityNotificationChannels,
    EntitiesApi_UpdateEntityNotificationChannels,
} from "@gooddata/api-client-tiger/endpoints/entitiesObjects";
import {
    type INotificationChannelsQuery,
    type IOrganizationNotificationChannelService,
    NotSupported,
    UnexpectedError,
} from "@gooddata/sdk-backend-spi";
import {
    type INotificationChannelExternalRecipient,
    type INotificationChannelMetadataObject,
    type INotificationChannelMetadataObjectDefinition,
    type INotificationChannelTestResponse,
    type IS3NotificationChannelMetadataObject,
    type ISmtpNotificationChannelMetadataObject,
    type IWebhookNotificationChannelMetadataObject,
    type ToNotificationChannelMetadataObject,
    assertNever,
} from "@gooddata/sdk-model";

import { convertNotificationChannelFromBackend } from "../../convertors/fromBackend/NotificationChannelsConvertor.js";
import { convertNotificationChannelToBackend } from "../../convertors/toBackend/NotificationChannelsConvertor.js";
import { type TigerAuthenticatedCallGuard } from "../../types/index.js";

import { NotificationChannelsQuery } from "./notificationChannelsQuery.js";

export class OrganizationNotificationChannelService implements IOrganizationNotificationChannelService {
    constructor(public readonly authCall: TigerAuthenticatedCallGuard) {}

    /**
     * Test notification channel
     * This method will test the notification channel by sending a test notification to the destination.
     *
     * @param channel - definition of the notification channel
     * @param externalRecipients - external recipients of the test result
     * @returns Promise resolved with the response from the test.
     *
     * @beta
     */
    public testNotificationChannel = async (
        channel: INotificationChannelMetadataObject | INotificationChannelMetadataObjectDefinition,
        externalRecipients?: INotificationChannelExternalRecipient[],
    ): Promise<INotificationChannelTestResponse> => {
        const convertedChannel = convertNotificationChannelToBackend(
            channel,
            "id" in channel && channel.id ? "merge" : "replace",
        );

        const destination = convertedChannel.attributes?.destination;
        if (!destination) {
            throw new UnexpectedError("Cannot test notification channel with empty destination.");
        }

        // The response leaves `cause` out: the client is generated from the automation staging API,
        // whose test response carries no `errorDetails` yet. Regenerating the client once it does is
        // what fills the cause in, so nothing is mapped here meanwhile.
        if ("id" in channel && channel.id) {
            return this.authCall(async (client: ITigerClientBase) => {
                const result = await AutomationApi_TestExistingNotificationChannel(
                    client.axios,
                    client.basePath,
                    {
                        notificationChannelId: channel.id,
                        automationTestDestinationRequest: {
                            destination,
                            externalRecipients,
                        },
                    },
                );
                return result.data;
            });
        }

        return this.authCall(async (client: ITigerClientBase) => {
            const result = await AutomationApi_TestNotificationChannel(client.axios, client.basePath, {
                automationTestDestinationRequest: {
                    destination,
                    externalRecipients,
                },
            });
            return result.data;
        });
    };

    /**
     * Get notification channel by id
     * @param id - id of the notification channel
     * @returns Promise resolved with notification channel.
     *
     * @beta
     */
    public getNotificationChannel(id: string): Promise<INotificationChannelMetadataObject> {
        return this.authCall(async (client: ITigerClientBase) => {
            const result = await EntitiesApi_GetEntityNotificationChannels(client.axios, client.basePath, {
                id,
            });
            const convertedChannel = convertNotificationChannelFromBackend(result.data.data);
            if (!convertedChannel) {
                throw new UnexpectedError(`Notification channel with id ${id} not found`);
            }
            return convertedChannel;
        });
    }

    /**
     * Create new notification channel
     *
     * @param notificationChannel - definition of the notification channel
     * @returns Promise resolved with created notification channel.
     *
     * @beta
     */
    public createNotificationChannel<T extends INotificationChannelMetadataObjectDefinition>(
        notificationChannel: T,
    ): Promise<ToNotificationChannelMetadataObject<T>> {
        return this.authCall(async (client: ITigerClientBase) => {
            const channel = await EntitiesApi_CreateEntityNotificationChannels(
                client.axios,
                client.basePath,
                {
                    jsonApiNotificationChannelPostOptionalIdDocument: {
                        data: convertNotificationChannelToBackend(notificationChannel),
                    },
                },
            );
            const convertedChannel = convertNotificationChannelFromBackend(
                channel.data.data,
            ) as ToNotificationChannelMetadataObject<T>;
            if (!convertedChannel) {
                throw new UnexpectedError(`Failed to create notification channel`);
            }
            return convertedChannel;
        });
    }

    /**
     * Update existing notification channel
     *
     * @param notificationChannel - definition of the notification channel
     * @returns Promise resolved with updated notification channel.
     *
     * @beta
     */
    public updateNotificationChannel<T extends INotificationChannelMetadataObject>(
        notificationChannel: T,
    ): Promise<T> {
        return this.authCall(async (client: ITigerClientBase) => {
            const destinationType = notificationChannel.destinationType;
            switch (destinationType) {
                case "smtp":
                    return this.updateSmtpNotificationChannel(notificationChannel) as unknown as T;
                case "webhook":
                    return this.updateWebhookNotificationChannel(notificationChannel) as unknown as T;
                case "s3":
                    return this.updateS3NotificationChannel(notificationChannel) as unknown as T;
                case "sftp":
                    throw new NotSupported("Updating an SFTP notification channel is not supported yet.");
                case "inPlatform": {
                    const channel = await EntitiesApi_UpdateEntityNotificationChannels(
                        client.axios,
                        client.basePath,
                        {
                            id: notificationChannel.id,
                            jsonApiNotificationChannelInDocument: {
                                data: convertNotificationChannelToBackend(notificationChannel),
                            },
                        },
                    );
                    const convertedChannel = convertNotificationChannelFromBackend(channel.data.data) as T;
                    if (!convertedChannel) {
                        throw new UnexpectedError(`Failed to update notification channel`);
                    }
                    return convertedChannel;
                }
                default:
                    assertNever(destinationType);
                    throw new UnexpectedError(`Unknown notification channel type: ${destinationType}`);
            }
        });
    }

    /**
     * Delete notification channel.
     *
     * @param id - id of the notification channel
     * @returns Promise resolved when the notification channel is deleted.
     *
     * @beta
     */
    public deleteNotificationChannel(id: string): Promise<void> {
        return this.authCall(async (client: ITigerClientBase) => {
            await EntitiesApi_DeleteEntityNotificationChannels(client.axios, client.basePath, { id });
        });
    }

    /**
     * Query notification channels
     *
     * @beta
     */
    public getNotificationChannelsQuery = (): INotificationChannelsQuery => {
        return new NotificationChannelsQuery(this.authCall);
    };

    //
    // PRIVATE METHODS
    //

    /**
     * @internal
     */
    private updateSmtpNotificationChannel = async (
        smtp: ISmtpNotificationChannelMetadataObject,
    ): Promise<ISmtpNotificationChannelMetadataObject> => {
        //NOTE: If smtp has password but password is undefined, we need to patch the smtp
        // instead of updating it because we want to keep the password on the backend
        if (smtp.destinationConfig?.type === "customSmtp" && !smtp.destinationConfig?.password) {
            return this.authCall(async (client: ITigerClientBase) => {
                const channel = await EntitiesApi_PatchEntityNotificationChannels(
                    client.axios,
                    client.basePath,
                    {
                        id: smtp.id,
                        jsonApiNotificationChannelPatchDocument: {
                            data: convertNotificationChannelToBackend(smtp),
                        },
                    },
                );
                const convertedChannel = convertNotificationChannelFromBackend(
                    channel.data.data,
                ) as ISmtpNotificationChannelMetadataObject;
                if (!convertedChannel) {
                    throw new UnexpectedError(`Failed to update notification channel`);
                }
                return convertedChannel;
            });
        }

        return this.authCall(async (client: ITigerClientBase) => {
            const channel = await EntitiesApi_UpdateEntityNotificationChannels(
                client.axios,
                client.basePath,
                {
                    id: smtp.id,
                    jsonApiNotificationChannelInDocument: {
                        data: convertNotificationChannelToBackend(smtp),
                    },
                },
            );
            const convertedChannel = convertNotificationChannelFromBackend(
                channel.data.data,
            ) as ISmtpNotificationChannelMetadataObject;
            if (!convertedChannel) {
                throw new UnexpectedError(`Failed to update notification channel`);
            }
            return convertedChannel;
        });
    };

    /**
     * @internal
     */
    private updateS3NotificationChannel = async (
        s3: IS3NotificationChannelMetadataObject,
    ): Promise<IS3NotificationChannelMetadataObject> => {
        const auth = s3.destinationConfig?.auth;
        // PATCH preserves the stored secret access key that the caller has not retyped.
        const preserveSecret = auth?.hasSecretAccessKey === true && !auth.secretAccessKey;

        return this.authCall(async (client: ITigerClientBase) => {
            const channel = preserveSecret
                ? await EntitiesApi_PatchEntityNotificationChannels(client.axios, client.basePath, {
                      id: s3.id,
                      jsonApiNotificationChannelPatchDocument: {
                          data: convertNotificationChannelToBackend(s3, "merge"),
                      },
                  })
                : await EntitiesApi_UpdateEntityNotificationChannels(client.axios, client.basePath, {
                      id: s3.id,
                      jsonApiNotificationChannelInDocument: {
                          data: convertNotificationChannelToBackend(s3),
                      },
                  });

            const convertedChannel = convertNotificationChannelFromBackend(channel.data.data);
            if (convertedChannel?.destinationType !== "s3") {
                throw new UnexpectedError(`Failed to update notification channel`);
            }
            return convertedChannel;
        });
    };

    /**
     * @internal
     */
    private updateWebhookNotificationChannel = async (
        webhook: IWebhookNotificationChannelMetadataObject,
    ): Promise<IWebhookNotificationChannelMetadataObject> => {
        const config = webhook.destinationConfig;
        const preserveToken = config?.hasToken && config.token === undefined;
        const preserveSecretKey = config?.hasSecretKey && config.secretKey === undefined;

        // PATCH preserves write-only credentials that the caller has not changed.
        if (preserveToken || preserveSecretKey) {
            return this.authCall(async (client: ITigerClientBase) => {
                const channel = await EntitiesApi_PatchEntityNotificationChannels(
                    client.axios,
                    client.basePath,
                    {
                        id: webhook.id,
                        jsonApiNotificationChannelPatchDocument: {
                            data: convertNotificationChannelToBackend(webhook, "merge"),
                        },
                    },
                );

                const convertedChannel = convertNotificationChannelFromBackend(
                    channel.data.data,
                ) as IWebhookNotificationChannelMetadataObject;

                if (!convertedChannel) {
                    throw new UnexpectedError(`Failed to update notification channel`);
                }
                return convertedChannel;
            });
        }

        return this.authCall(async (client: ITigerClientBase) => {
            const channel = await EntitiesApi_UpdateEntityNotificationChannels(
                client.axios,
                client.basePath,
                {
                    id: webhook.id,
                    jsonApiNotificationChannelInDocument: {
                        data: convertNotificationChannelToBackend(webhook),
                    },
                },
            );

            const convertedChannel = convertNotificationChannelFromBackend(
                channel.data.data,
            ) as IWebhookNotificationChannelMetadataObject;

            if (!convertedChannel) {
                throw new UnexpectedError(`Failed to update notification channel`);
            }
            return convertedChannel;
        });
    };
}
