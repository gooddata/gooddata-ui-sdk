// (C) 2021-2026 GoodData Corporation

import {
    type IUserWorkspaceSettings,
    type IWorkspaceSettings,
    type IWorkspaceSettingsService,
} from "@gooddata/sdk-backend-spi";
import {
    type DashboardFiltersApplyMode,
    type IActiveCalendars,
    type IAiRateLimit,
    type IAlertDefault,
    type IDateFormatOverrideSetting,
    type IDefaultExportTemplate,
    type IFiscalYear,
    type IMetricFormatOverrideSetting,
    type ISeparators,
} from "@gooddata/sdk-model";

/**
 * @alpha
 */
export abstract class DecoratedWorkspaceSettingsService implements IWorkspaceSettingsService {
    protected constructor(protected decorated: IWorkspaceSettingsService) {}

    async setAlertDefault(value: IAlertDefault): Promise<void> {
        return this.decorated.setAlertDefault(value);
    }

    async getSettings(): Promise<IWorkspaceSettings> {
        return this.decorated.getSettings();
    }

    async getSettingsForCurrentUser(): Promise<IUserWorkspaceSettings> {
        return this.decorated.getSettingsForCurrentUser();
    }

    async setLocale(locale: string): Promise<void> {
        return this.decorated.setLocale(locale);
    }

    async setMetadataLocale(locale: string): Promise<void> {
        return this.decorated.setMetadataLocale(locale);
    }

    async setFormatLocale(locale: string): Promise<void> {
        return this.decorated.setFormatLocale(locale);
    }

    async deleteFormatLocale(): Promise<void> {
        return this.decorated.deleteFormatLocale();
    }

    async setSeparators(separators: ISeparators): Promise<void> {
        return this.decorated.setSeparators(separators);
    }

    async setActiveLlmEndpoint(endpoint: string): Promise<void> {
        return this.decorated.setActiveLlmEndpoint(endpoint);
    }

    async setActiveLlmProvider(provider: string, defaultModelId: string): Promise<void> {
        return this.decorated.setActiveLlmProvider(provider, defaultModelId);
    }

    async setTimezone(timezone: string): Promise<void> {
        return this.decorated.setTimezone(timezone);
    }

    async setEnableTimezoneChange(enabled: boolean): Promise<void> {
        return this.decorated.setEnableTimezoneChange(enabled);
    }

    async setDateFormat(dateFormat: string): Promise<void> {
        return this.decorated.setDateFormat(dateFormat);
    }

    async setWeekStart(weekStart: string): Promise<void> {
        return this.decorated.setWeekStart(weekStart);
    }

    async setFiscalCalendar(fiscalYear: IFiscalYear): Promise<void> {
        return this.decorated.setFiscalCalendar(fiscalYear);
    }

    async setActiveCalendars(calendars: IActiveCalendars): Promise<void> {
        return this.decorated.setActiveCalendars(calendars);
    }

    async setDashboardFiltersApplyMode(dashboardFiltersApplyMode: DashboardFiltersApplyMode): Promise<void> {
        return this.decorated.setDashboardFiltersApplyMode(dashboardFiltersApplyMode);
    }

    async deleteDashboardFiltersApplyMode(): Promise<void> {
        return this.decorated.deleteDashboardFiltersApplyMode();
    }

    async setDefaultExportTemplate(value: IDefaultExportTemplate): Promise<void> {
        return this.decorated.setDefaultExportTemplate(value);
    }

    async deleteDefaultExportTemplate(): Promise<void> {
        return this.decorated.deleteDefaultExportTemplate();
    }

    async setEnableAiOnData(enabled: boolean): Promise<void> {
        return this.decorated.setEnableAiOnData(enabled);
    }

    async setAiRateLimit(value: IAiRateLimit): Promise<void> {
        return this.decorated.setAiRateLimit(value);
    }

    async deleteAiRateLimit(): Promise<void> {
        return this.decorated.deleteAiRateLimit();
    }

    async getAiRateLimit(): Promise<IAiRateLimit | undefined> {
        return this.decorated.getAiRateLimit();
    }

    async setConversationRetentionDays(days: number): Promise<void> {
        return this.decorated.setConversationRetentionDays(days);
    }

    async deleteConversationRetentionDays(): Promise<void> {
        return this.decorated.deleteConversationRetentionDays();
    }

    async getConversationRetentionDays(): Promise<number | undefined> {
        return this.decorated.getConversationRetentionDays();
    }

    async getEnableDrillToUrlByDefault(): Promise<boolean | undefined> {
        return this.decorated.getEnableDrillToUrlByDefault();
    }

    async getExportCsvCustomDelimiter(): Promise<string | undefined> {
        return this.decorated.getExportCsvCustomDelimiter();
    }

    async setEnableDrillToUrlByDefault(enabled: boolean): Promise<void> {
        return this.decorated.setEnableDrillToUrlByDefault(enabled);
    }

    async setEnablePartialDataResults(enabled: boolean): Promise<void> {
        return this.decorated.setEnablePartialDataResults(enabled);
    }

    async setEnableNullJoins(enabled: boolean): Promise<void> {
        return this.decorated.setEnableNullJoins(enabled);
    }

    async setEnableQueryTags(enabled: boolean): Promise<void> {
        return this.decorated.setEnableQueryTags(enabled);
    }

    async setExportCsvCustomDelimiter(delimiter: string): Promise<void> {
        return this.decorated.setExportCsvCustomDelimiter(delimiter);
    }

    async deleteEnableDrillToUrlByDefault(): Promise<void> {
        return this.decorated.deleteEnableDrillToUrlByDefault();
    }

    async deleteExportCsvCustomDelimiter(): Promise<void> {
        return this.decorated.deleteExportCsvCustomDelimiter();
    }

    async setTheme(themeId: string): Promise<void> {
        return this.decorated.setTheme(themeId);
    }

    async deleteTheme(): Promise<void> {
        return this.decorated.deleteTheme();
    }

    async deleteColorPalette(): Promise<void> {
        return this.decorated.deleteColorPalette();
    }

    async setColorPalette(colorPaletteId: string): Promise<void> {
        return this.decorated.setColorPalette(colorPaletteId);
    }

    async setMetricFormatOverride(override: IMetricFormatOverrideSetting): Promise<void> {
        return this.decorated.setMetricFormatOverride(override);
    }

    async deleteMetricFormatOverride(): Promise<void> {
        return this.decorated.deleteMetricFormatOverride();
    }

    async setDateFormatOverride(override: IDateFormatOverrideSetting): Promise<void> {
        return this.decorated.setDateFormatOverride(override);
    }

    async deleteDateFormatOverride(): Promise<void> {
        return this.decorated.deleteDateFormatOverride();
    }

    async getDateFormatOverride(): Promise<IDateFormatOverrideSetting | undefined> {
        return this.decorated.getDateFormatOverride();
    }

    async getFormatLocale(): Promise<string | undefined> {
        return this.decorated.getFormatLocale();
    }
}
