// (C) 2026 GoodData Corporation

import { type IUserSettings, type IUserSettingsService } from "@gooddata/sdk-backend-spi";
import { type IDateFormatOverrideSetting, type ISeparators, type ObjRef } from "@gooddata/sdk-model";

/**
 * Base class for user settings decorators. Delegates every method of the decorated
 * `IUserSettingsService`; subclasses override the methods they customize.
 *
 * @alpha
 */
export abstract class DecoratedUserSettingsService implements IUserSettingsService {
    protected constructor(protected readonly decorated: IUserSettingsService) {}

    public getSettings(): Promise<IUserSettings> {
        return this.decorated.getSettings();
    }

    public setLocale(locale: string): Promise<void> {
        return this.decorated.setLocale(locale);
    }

    public deleteLocale(): Promise<void> {
        return this.decorated.deleteLocale();
    }

    public setMetadataLocale(locale: string): Promise<void> {
        return this.decorated.setMetadataLocale(locale);
    }

    public setFormatLocale(locale: string): Promise<void> {
        return this.decorated.setFormatLocale(locale);
    }

    public deleteFormatLocale(): Promise<void> {
        return this.decorated.deleteFormatLocale();
    }

    public setSeparators(separators: ISeparators): Promise<void> {
        return this.decorated.setSeparators(separators);
    }

    public setTheme(theme: string | ObjRef): Promise<void> {
        return this.decorated.setTheme(theme);
    }

    public deleteTheme(): Promise<void> {
        return this.decorated.deleteTheme();
    }

    public setColorPalette(colorPalette: string | ObjRef): Promise<void> {
        return this.decorated.setColorPalette(colorPalette);
    }

    public deleteColorPalette(): Promise<void> {
        return this.decorated.deleteColorPalette();
    }

    public setDateFormatOverride(override: IDateFormatOverrideSetting): Promise<void> {
        return this.decorated.setDateFormatOverride(override);
    }

    public deleteDateFormatOverride(): Promise<void> {
        return this.decorated.deleteDateFormatOverride();
    }

    public getDateFormatOverride(): Promise<IDateFormatOverrideSetting | undefined> {
        return this.decorated.getDateFormatOverride();
    }
}
