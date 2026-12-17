// (C) 2019-2026 GoodData Corporation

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

import { type IUserWorkspaceSettings, type IWorkspaceSettings } from "../../common/settings.js";

/**
 * This service provides access to settings for a particular workspace.
 *
 * @public
 */
export interface IWorkspaceSettingsService {
    /**
     * Sets alert default
     *
     * @param value - describes parameters for alerting.
     *
     * @returns promise
     */
    setAlertDefault(value: IAlertDefault): Promise<void>;

    /**
     * Returns effective workspace settings with all inherited values resolved.
     *
     * @remarks
     * The returned settings include values inherited from organization and system defaults,
     * not just those directly set at the workspace level. User-specific overrides are excluded.
     *
     * @returns promise of resolved workspace settings
     */
    getSettings(): Promise<IWorkspaceSettings>;

    /**
     * Asynchronously queries feature flags taking into account settings from both the workspace and the current user.
     *
     * @returns promise of user/workspace settings
     */
    getSettingsForCurrentUser(): Promise<IUserWorkspaceSettings>;

    /**
     * Sets locale for current workspace.
     *
     * @param locale - IETF BCP 47 Code locale ID, for example "en-US", "cs-CZ", etc.
     *
     * @returns promise
     */
    setLocale(locale: string): Promise<void>;

    /**
     * Sets metadata locale for current workspace.
     *
     * @param locale - IETF BCP 47 Code locale ID, for example "en-US", "cs-CZ", etc.
     *
     * @returns promise
     */
    setMetadataLocale(locale: string): Promise<void>;

    /**
     * Sets format locale for current workspace.
     *
     * @param locale - IETF BCP 47 Code locale ID, for example "en-US", "cs-CZ", etc.
     *
     * @returns promise
     */
    setFormatLocale(locale: string): Promise<void>;

    /**
     * Deletes the format locale of the current workspace, so the inherited value applies.
     *
     * @returns promise
     */
    deleteFormatLocale(): Promise<void>;

    /**
     * Gets the format locale stored on the current workspace itself, without the inherited value.
     *
     * @returns promise with the locale, or undefined when the current workspace has none
     * @alpha
     */
    getFormatLocale(): Promise<string | undefined>;

    /**
     * Set separators for the current workspace
     *
     * @param separators - separators for the current workspace
     *
     * @returns promise
     */
    setSeparators(separators: ISeparators): Promise<void>;

    /**
     * Set active LLM endpoint for the organization.
     *
     * @param endpoint - id of the LLM endpoint to set as active for the organization.
     *
     * @returns promise
     */
    setActiveLlmEndpoint(endpoint: string): Promise<void>;

    /**
     * Set active LLM provider for the organization.
     *
     * @param provider - id of the LLM provider to set as active for the organization.
     * @param defaultModelId - id of the default model to set as active for the organization.
     *
     * @returns promise
     *
     */
    setActiveLlmProvider(provider: string, defaultModelId: string): Promise<void>;

    /**
     * Sets timezone for current workspace.
     *
     * @param timezone - the value based on IANA time zone database naming convention.
     * for example: "America/Los_Angeles", etc.
     *
     * @returns promise
     */
    setTimezone(timezone: string): Promise<void>;

    /**
     * Sets whether end users may change the timezone in Analytical Designer and, by default, on dashboards.
     *
     * @param enabled - whether end users may change the timezone
     *
     * @returns promise
     * @alpha
     */
    setEnableTimezoneChange(enabled: boolean): Promise<void>;

    /**
     * Sets date format for current workspace.
     *
     * @param dateFormat - the format based on the ICU standard, for example: "en-US", "cs-CZ", etc.
     *
     * @returns promise
     */
    setDateFormat(dateFormat: string): Promise<void>;

    /**
     * Sets first day of week for current workspace.
     *
     * @param weekStart - "Sunday | "Monday"
     *
     * @returns promise
     */
    setWeekStart(weekStart: string): Promise<void>;

    /**
     * Sets fiscal calendar for current workspace.
     *
     * @param fiscalYear - fiscal year configuration: either a month offset or the identifier of a custom
     *  fiscal calendar (`defaultCalendar`), with optional prefixes. Use `isFiscalYearMonthOffset` and
     *  `isFiscalYearDefaultCalendar` from `@gooddata/sdk-model` to tell them apart. A custom calendar can
     *  be set only when custom fiscal calendars are enabled.
     *
     * @returns promise
     */
    setFiscalCalendar(fiscalYear: IFiscalYear): Promise<void>;

    /**
     * Sets active calendars configuration for current workspace.
     *
     * @param calendars - configuration for which calendars are enabled and which is the default.
     *
     * @returns promise
     */
    setActiveCalendars(calendars: IActiveCalendars): Promise<void>;

    /**
     * Sets DashboardFiltersApplyMode configuration for workspace. Default is taken from organization setting.
     *
     * @param dashboardFiltersApplyMode - describes new mode for applying dashboard filters.
     *
     * @returns promise
     * @alpha
     */
    setDashboardFiltersApplyMode(dashboardFiltersApplyMode: DashboardFiltersApplyMode): Promise<void>;

    /**
     * Clears DashboardFiltersApplyMode configuration for workspace
     * so default value from organization is used.
     *
     * @returns promise
     * @alpha
     */
    deleteDashboardFiltersApplyMode(): Promise<void>;

    /**
     * Sets the default export template applied to slide exports in this workspace when none is explicitly
     * requested. Default is taken from organization setting.
     *
     * @param value - identifier and scope of the export template to use as the default.
     *
     * @returns promise
     * @beta
     */
    setDefaultExportTemplate(value: IDefaultExportTemplate): Promise<void>;

    /**
     * Clears the default export template configuration for workspace so the value inherited from the
     * organization (or the built-in default) is used.
     *
     * @returns promise
     * @beta
     */
    deleteDefaultExportTemplate(): Promise<void>;

    /**
     * Sets enable AI on data setting for current workspace.
     *
     * @param enabled - whether to enable sending aggregated data to LLM.
     *
     * @returns promise
     * @alpha
     */
    setEnableAiOnData(enabled: boolean): Promise<void>;

    /**
     * Sets AI rate limit override for the current workspace.
     *
     * @param value - max interactions and rolling time window for AI chat.
     *
     * @returns promise
     * @alpha
     */
    setAiRateLimit(value: IAiRateLimit): Promise<void>;

    /**
     * Deletes AI rate limit override for the current workspace, reverting to the organization/platform default.
     *
     * @returns promise
     * @alpha
     */
    deleteAiRateLimit(): Promise<void>;

    /**
     * Returns the AI rate limit value owned by the workspace (without resolving inherited defaults).
     * Returns `undefined` when the workspace has no override.
     *
     * @returns promise
     * @alpha
     */
    getAiRateLimit(): Promise<IAiRateLimit | undefined>;

    /**
     * Sets how many days AI Assistant conversations are retained for the workspace and the child workspaces that
     * inherit from it.
     *
     * @param days - retention period in days.
     *
     * @returns promise
     * @alpha
     */
    setConversationRetentionDays(days: number): Promise<void>;

    /**
     * Deletes the conversation retention of the current workspace, so it inherits the value of its parent
     * workspace or the organization.
     *
     * @returns promise
     * @alpha
     */
    deleteConversationRetentionDays(): Promise<void>;

    /**
     * Returns the conversation retention set on the workspace itself, without resolving inherited values.
     * Returns `undefined` when the workspace inherits it.
     *
     * @returns promise
     * @alpha
     */
    getConversationRetentionDays(): Promise<number | undefined>;

    /**
     * Gets enable drill to URL by default setting value for workspace.
     *
     * @remarks
     * Returns the workspace-owned value only, not the resolved/inherited value.
     * Returns `undefined` if no workspace override exists (inherits from organization).
     *
     * @returns promise of workspace-owned setting value, or undefined if not set
     * @alpha
     */
    getEnableDrillToUrlByDefault(): Promise<boolean | undefined>;

    /**
     * Gets CSV delimiter setting value for workspace.
     *
     * @remarks
     * Returns the workspace-owned value only, not the resolved/inherited value.
     * Returns `undefined` if no workspace override exists (inherits from organization).
     *
     * @returns promise of workspace-owned setting value, or undefined if not set
     * @alpha
     */
    getExportCsvCustomDelimiter(): Promise<string | undefined>;

    /**
     * Sets enable drill to URL by default setting for workspace. Default is taken from organization setting.
     *
     * @param enabled - whether to enable drill to URL by default for dashboard widgets.
     *
     * @returns promise
     * @alpha
     */
    setEnableDrillToUrlByDefault(enabled: boolean): Promise<void>;

    /**
     * Sets enable partial data results setting for workspace. Default is taken from organization setting.
     *
     * @remarks
     * When enabled, executions that reach a row/column/cell limit return partial data (with limit-break
     * metadata) instead of failing.
     *
     * @param enabled - whether to allow partial data results for executions in this workspace.
     *
     * @returns promise
     * @alpha
     */
    setEnablePartialDataResults(enabled: boolean): Promise<void>;

    /**
     * Sets enable null joins setting for workspace. Default is taken from organization setting.
     *
     * @remarks
     * When enabled, generated SQL joins coalesce null values before comparing join keys.
     *
     * @param enabled - whether to enable null value matching in SQL joins for this workspace.
     *
     * @returns promise
     * @alpha
     */
    setEnableNullJoins(enabled: boolean): Promise<void>;

    /**
     * Sets enable query tags setting for workspace. Default is taken from organization setting.
     *
     * @param enabled - whether to enable query tags for this workspace.
     *
     * @returns promise
     * @alpha
     */
    setEnableQueryTags(enabled: boolean): Promise<void>;

    /**
     * Sets default CSV delimiter for exports in workspace. Default is taken from organization setting.
     *
     * @param delimiter - single character delimiter to use for CSV exports.
     *
     * @returns promise
     * @alpha
     */
    setExportCsvCustomDelimiter(delimiter: string): Promise<void>;

    /**
     * Clears enable drill to URL by default configuration for workspace
     * so default value from organization is used.
     *
     * @returns promise
     * @alpha
     */
    deleteEnableDrillToUrlByDefault(): Promise<void>;

    /**
     * Clears workspace CSV delimiter configuration so default value from organization is used.
     *
     * @returns promise
     * @alpha
     */
    deleteExportCsvCustomDelimiter(): Promise<void>;

    /**
     * Sets color palette for current workspace.
     *
     * @param colorPaletteId - ID of the color palette to apply to charts in workspace.
     *
     * @returns promise
     */
    setColorPalette(colorPaletteId: string): Promise<void>;

    /**
     * Sets theme for current workspace.
     *
     * @param themeId - ID of the theme to apply to the current workspace.
     *
     * @returns promise
     */
    setTheme(themeId: string): Promise<void>;

    /**
     * Deletes theme from workspace settings returning workspace styling to default.
     *
     * @returns promise
     */
    deleteTheme(): Promise<void>;

    /**
     * Deletes color palette from workspace settings returning chart colors to default.
     *
     * @returns promise
     */
    deleteColorPalette(): Promise<void>;

    /**
     * Sets metric format override for the current workspace.
     *
     * @param override - mapping of metric types to custom format strings.
     *
     * @returns promise
     */
    setMetricFormatOverride(override: IMetricFormatOverrideSetting): Promise<void>;

    /**
     * Deletes metric format override from workspace settings,
     * returning to inherited organization-level format.
     *
     * @returns promise
     */
    deleteMetricFormatOverride(): Promise<void>;

    /**
     * Sets custom date format for the current workspace.
     *
     * @param override - mapping of date granularities to ICU date patterns.
     *
     * @returns promise
     * @alpha
     */
    setDateFormatOverride(override: IDateFormatOverrideSetting): Promise<void>;

    /**
     * Deletes custom date format from workspace settings, returning to the inherited format.
     *
     * @returns promise
     * @alpha
     */
    deleteDateFormatOverride(): Promise<void>;

    /**
     * Gets the custom date format stored on the current workspace itself, without the inherited value.
     *
     * @returns promise with the custom date format, or undefined when the current workspace has none
     * @alpha
     */
    getDateFormatOverride(): Promise<IDateFormatOverrideSetting | undefined>;
}
