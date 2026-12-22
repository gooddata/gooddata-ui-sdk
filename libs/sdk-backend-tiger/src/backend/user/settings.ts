// (C) 2020-2026 GoodData Corporation

import { type JsonApiUserSettingInAttributesTypeEnum } from "@gooddata/api-client-tiger";
import { ActionsApi_ResolveAllSettingsWithoutWorkspace } from "@gooddata/api-client-tiger/endpoints/actions";
import {
    EntitiesApi_CreateEntityUserSettings,
    EntitiesApi_DeleteEntityUserSettings,
    EntitiesApi_GetAllEntitiesUserSettings,
    EntitiesApi_UpdateEntityUserSettings,
} from "@gooddata/api-client-tiger/endpoints/entitiesObjects";
import { ProfileApi_GetCurrent } from "@gooddata/api-client-tiger/endpoints/profile";
import { type IUserSettings, type IUserSettingsService } from "@gooddata/sdk-backend-spi";
import { type ISettings, type ObjRef } from "@gooddata/sdk-model";

import { unwrapSettingContent } from "../../convertors/fromBackend/SettingsConverter.js";
import { type TigerAuthenticatedCallGuard, type TigerSettingsType } from "../../types/index.js";
import { TigerFeaturesService, pickContext } from "../features/index.js";
import { activeStylingContent } from "../settings/activeStyling.js";
import { mapTypeToKey } from "../settings/mapping.js";
import { invalidateSettingsResponses, trackSettingsResponse } from "../settings/responseCacheCoherence.js";
import { TigerSettingsService } from "../settings/settings.js";
import { DefaultUserSettings } from "../uiSettings.js";

export class TigerUserSettingsService
    extends TigerSettingsService<IUserSettings>
    implements IUserSettingsService
{
    private tigerFeatureService: TigerFeaturesService;
    constructor(private readonly authCall: TigerAuthenticatedCallGuard) {
        super();
        this.tigerFeatureService = new TigerFeaturesService(this.authCall);
    }

    public override async getSettings(): Promise<IUserSettings> {
        return this.authCall(async (client) => {
            const profile = await ProfileApi_GetCurrent(client.axios);
            const context = pickContext(undefined, profile.organizationId, profile.entitlements);
            const features = await this.tigerFeatureService.getFeatures(profile, context);
            // The org-level read hits the same endpoint with excludeUserSettings; the scope keeps them apart.
            const { data } = await trackSettingsResponse(client.axios, "user:withUser", (requestOptions) =>
                ActionsApi_ResolveAllSettingsWithoutWorkspace(
                    client.axios,
                    client.basePath,
                    {},
                    requestOptions,
                ),
            );
            const resolvedSettings = data.reduce(
                (result: ISettings, setting) => ({
                    ...result,
                    [mapTypeToKey(setting.type, setting.id)]: unwrapSettingContent(setting.content),
                }),
                {},
            );

            return {
                ...DefaultUserSettings,
                ...features,
                ...resolvedSettings,
                userId: profile.userId,
            };
        });
    }

    public async setTheme(theme: string | ObjRef): Promise<void> {
        return this.setSetting(
            "ACTIVE_THEME",
            activeStylingContent(theme, "theme", undefined, this.authCall),
        );
    }

    public async deleteLocale(): Promise<void> {
        return this.deleteSettingByType("LOCALE");
    }

    public async deleteTheme(): Promise<void> {
        return this.deleteSettingByType("ACTIVE_THEME");
    }

    public async setColorPalette(colorPalette: string | ObjRef): Promise<void> {
        return this.setSetting(
            "ACTIVE_COLOR_PALETTE",
            activeStylingContent(colorPalette, "colorPalette", undefined, this.authCall),
        );
    }

    public async deleteColorPalette(): Promise<void> {
        return this.deleteSettingByType("ACTIVE_COLOR_PALETTE");
    }

    protected override async getSettingByType(type: TigerSettingsType) {
        return this.authCall(async (client) => {
            const profile = await ProfileApi_GetCurrent(client.axios);
            return EntitiesApi_GetAllEntitiesUserSettings(client.axios, client.basePath, {
                userId: profile.userId,
                filter: `type==${type}`,
            });
        });
    }

    protected override async updateSetting(
        type: JsonApiUserSettingInAttributesTypeEnum,
        id: string,
        content: any,
    ): Promise<any> {
        const result = await this.authCall(async (client) => {
            const profile = await ProfileApi_GetCurrent(client.axios);
            return EntitiesApi_UpdateEntityUserSettings(client.axios, client.basePath, {
                id,
                userId: profile.userId,
                jsonApiUserSettingInDocument: {
                    data: {
                        type: "userSetting",
                        id,
                        attributes: {
                            content,
                            type,
                        },
                    },
                },
            });
        });
        await invalidateSettingsResponses(this.authCall);
        return result;
    }

    protected override async createSetting(
        type: JsonApiUserSettingInAttributesTypeEnum,
        id: string,
        content: any,
    ): Promise<any> {
        const result = await this.authCall(async (client) => {
            const profile = await ProfileApi_GetCurrent(client.axios);
            return EntitiesApi_CreateEntityUserSettings(client.axios, client.basePath, {
                userId: profile.userId,
                jsonApiUserSettingInDocument: {
                    data: {
                        type: "userSetting",
                        id,
                        attributes: {
                            content,
                            type,
                        },
                    },
                },
            });
        });
        await invalidateSettingsResponses(this.authCall);
        return result;
    }

    protected override async deleteSettingByType(type: TigerSettingsType): Promise<any> {
        const settings = await this.getSettingByType(type);
        let deleted = false;
        try {
            for (const setting of settings.data.data) {
                await this.authCall(async (client) => {
                    const profile = await ProfileApi_GetCurrent(client.axios);
                    return EntitiesApi_DeleteEntityUserSettings(client.axios, client.basePath, {
                        userId: profile.userId,
                        id: setting.id,
                    });
                });
                deleted = true;
            }
        } finally {
            // A failure partway still leaves earlier deletions persisted — invalidate for those.
            if (deleted) {
                await invalidateSettingsResponses(this.authCall);
            }
        }
    }
}
