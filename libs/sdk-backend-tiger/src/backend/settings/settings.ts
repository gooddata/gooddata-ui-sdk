// (C) 2020-2026 GoodData Corporation

import { v4 as uuidv4 } from "uuid";

import { UnexpectedError } from "@gooddata/sdk-backend-spi";
import {
    type IAlertDefault,
    type IDateFormatOverrideSetting,
    type IMetricFormatOverrideSetting,
    type ISeparators,
} from "@gooddata/sdk-model";

import { unwrapSettingContent } from "../../convertors/fromBackend/SettingsConverter.js";
import { type TigerOrganizationSettingsType, type TigerSettingsType } from "../../types/index.js";

/**
 * Workspace setting types plus the types that exist only on the organization level.
 */
type TigerAnySettingsType = TigerSettingsType | TigerOrganizationSettingsType;
import { convertApiError } from "../../utils/errorHandling.js";

export class TigerSettingsService<T> {
    constructor() {}

    public getSettings(): Promise<T> {
        throw new UnexpectedError("This method needs to be implemented.");
    }

    public async setLocale(locale: string): Promise<void> {
        return this.setSetting("LOCALE", { value: locale });
    }

    public async setMetadataLocale(locale: string): Promise<void> {
        return this.setSetting("METADATA_LOCALE", { value: locale });
    }

    public async setFormatLocale(locale: string): Promise<void> {
        return this.setSetting("FORMAT_LOCALE", { value: locale });
    }

    public async deleteFormatLocale(): Promise<void> {
        return this.deleteSettingByType("FORMAT_LOCALE");
    }

    public async setSeparators(separators: ISeparators): Promise<void> {
        return this.setSetting("SEPARATORS", separators);
    }

    public async setAlertDefault(value: IAlertDefault): Promise<void> {
        return this.setSetting("ALERT", { value });
    }

    public async setMetricFormatOverride(override: IMetricFormatOverrideSetting): Promise<void> {
        return this.setSetting("METRIC_FORMAT_OVERRIDE", override);
    }

    public async setDateFormatOverride(override: IDateFormatOverrideSetting): Promise<void> {
        return this.setSetting("DATE_FORMAT_OVERRIDE", override);
    }

    public async deleteDateFormatOverride(): Promise<void> {
        return this.deleteSettingByType("DATE_FORMAT_OVERRIDE");
    }

    public async getDateFormatOverride(): Promise<IDateFormatOverrideSetting | undefined> {
        return (await this.getOwnSettingContent("DATE_FORMAT_OVERRIDE")) as
            | IDateFormatOverrideSetting
            | undefined;
    }

    /**
     * The content of the setting stored on this level, without the inherited value.
     */
    protected async getOwnSettingContent(type: TigerAnySettingsType): Promise<unknown> {
        try {
            const { data } = await this.getSettingByType(type);
            return unwrapSettingContent(data.data[0]?.attributes?.content);
        } catch (error: any) {
            throw convertApiError(error);
        }
    }

    protected async getOwnLocaleSetting(type: TigerAnySettingsType): Promise<string | undefined> {
        const locale = await this.getOwnSettingContent(type);
        return typeof locale === "string" && locale.length > 0 ? locale : undefined;
    }

    protected async setSetting(type: TigerAnySettingsType, content: any): Promise<void> {
        try {
            const { data } = await this.getSettingByType(type);
            const settings = data.data;

            if (settings.length === 0) {
                const id = uuidv4();
                await this.createSetting(type, id, content);
            } else {
                const record = settings[0];
                await this.updateSetting(record.attributes?.type ?? type, record.id, content);
            }
        } catch (error: any) {
            throw convertApiError(error);
        }
    }

    protected getSettingByType(_type: TigerAnySettingsType): any {
        throw new UnexpectedError("This method needs to be implemented.");
    }

    protected deleteSettingByType(_type: TigerAnySettingsType): any {
        throw new UnexpectedError("This method needs to be implemented.");
    }

    protected updateSetting(_type: TigerAnySettingsType, _id: string, _content: any): any {
        throw new UnexpectedError("This method needs to be implemented.");
    }

    protected createSetting(_type: TigerAnySettingsType, _id: string, _content: any): any {
        throw new UnexpectedError("This method needs to be implemented.");
    }
}
