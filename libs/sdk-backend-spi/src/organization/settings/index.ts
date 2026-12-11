// (C) 2022-2026 GoodData Corporation

import {
    type DashboardFiltersApplyMode,
    type IActiveCalendars,
    type IAiRateLimit,
    type IAlertDefault,
    type IDateFormatOverrideSetting,
    type IDefaultExportTemplate,
    type IFiscalYear,
    type IMetricFormatOverrideSetting,
    type IOpenAiConfig,
    type ISeparators,
    type ISettings,
    type IWhiteLabeling,
} from "@gooddata/sdk-model";

/**
 * Lists of origins that can exchange postMessages with embedded applications.
 *
 * @alpha
 */
export interface IOrganizationEmbeddingOrigins {
    /**
     * List set on the organization. `undefined` when the organization has no list of its own.
     */
    origins?: string[];

    /**
     * List that applies when the organization has no list of its own.
     * `undefined` when the backend does not return it.
     */
    defaultOrigins?: string[];
}

/**
 * This service provides access to organization settings
 *
 * @public
 */
export interface IOrganizationSettingsService {
    /**
     * Sets whiteLabeling for organization.
     *
     * @param whiteLabeling - describes whitelabeling setting for logoUrl, faviconUrl etc.
     *
     * @returns promise
     */
    setWhiteLabeling(whiteLabeling: IWhiteLabeling): Promise<void>;

    /**
     * Sets locale for organization.
     *
     * @param locale - IETF BCP 47 Code locale ID, for example "en-US", "cs-CZ", etc.
     *
     * @returns promise
     */
    setLocale(locale: string): Promise<void>;

    /**
     * Sets metadata locale for organization.
     *
     * @param locale - IETF BCP 47 Code locale ID, for example "en-US", "cs-CZ", etc.
     *
     * @returns promise
     */
    setMetadataLocale(locale: string): Promise<void>;

    /**
     * Sets format locale for organization.
     *
     * @param locale - IETF BCP 47 Code locale ID, for example "en-US", "cs-CZ", etc.
     *
     * @returns promise
     */
    setFormatLocale(locale: string): Promise<void>;

    /**
     * Deletes the format locale of the organization, so the inherited value applies.
     *
     * @returns promise
     */
    deleteFormatLocale(): Promise<void>;

    /**
     * Set separators for the organization
     *
     * @param separators - separators for the organization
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
     * Deletes active LLM endpoint for the organization.
     *
     * @returns promise
     */
    deleteActiveLlmEndpoint(): Promise<void>;

    /**
     * Set active LLM provider for the organization.
     *
     * @param provider - id of the LLM provider to set as active for the organization.
     * @param defaultModelId - id of the default model to use for the provider.
     */
    setActiveLlmProvider(provider: string, defaultModelId: string): Promise<void>;

    /**
     * Deletes active LLM provider for the organization.
     */
    deleteActiveLlmProvider(): Promise<void>;

    /**
     * Sets timezone for organization.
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
     * Sets date format for organization.
     *
     * @param dateFormat - the format based on the ICU standard, for example: "en-US", "cs-CZ", etc.
     *
     * @returns promise
     */
    setDateFormat(dateFormat: string): Promise<void>;

    /**
     * Sets attachment size limit sent to email for organization.
     *
     * @param size - the size in bytes.
     *
     * @returns promise
     */
    setAttachmentSizeLimit(size: number): Promise<void>;

    /**
     * Sets the default CSV delimiter for exports in the organization.
     *
     * @param delimiter - single character delimiter to use for CSV exports.
     *
     * @returns promise
     * @alpha
     */
    setExportCsvCustomDelimiter(delimiter: string): Promise<void>;

    /**
     * Clears the organization CSV delimiter configuration so the default (comma) is used.
     *
     * @returns promise
     * @alpha
     */
    deleteExportCsvCustomDelimiter(): Promise<void>;

    /**
     * Sets first day of week for organization.
     *
     * @param weekStart - "Sunday | "Monday"
     *
     * @returns promise
     */
    setWeekStart(weekStart: string): Promise<void>;

    /**
     * Sets fiscal calendar for organization.
     *
     * @param fiscalYear - fiscal year configuration including month offset and optional prefixes.
     *
     * @returns promise
     */
    setFiscalCalendar(fiscalYear: IFiscalYear): Promise<void>;

    /**
     * Sets active calendars configuration for organization.
     *
     * @param calendars - configuration for which calendars are enabled and which is the default.
     *
     * @returns promise
     */
    setActiveCalendars(calendars: IActiveCalendars): Promise<void>;

    /**
     * Sets theme for organization.
     *
     * @param themeId - ID of the theme to apply to workspaces in organization.
     *
     * @returns promise
     */
    setTheme(themeId: string): Promise<void>;

    /**
     * Sets alert default
     *
     * @param value - describes parameters for alerting.
     *
     * @returns promise
     */
    setAlertDefault(value: IAlertDefault): Promise<void>;

    /**
     * Sets color palette for organization.
     *
     * @param colorPaletteId - ID of the color palette to apply to charts in organization.
     *
     * @returns promise
     */
    setColorPalette(colorPaletteId: string): Promise<void>;

    /**
     * Sets OpenAI configuration for organization.
     *
     * @param config - describes parameters for OpenAI integration.
     *
     * @returns promise
     * @alpha
     */
    setOpenAiConfig(config: IOpenAiConfig): Promise<void>;

    /**
     * Sets DashboardFiltersApplyMode configuration for organization.
     *
     * @param dashboardFiltersApplyMode - describes new mode for applying dashboard filters.
     *
     * @returns promise
     * @alpha
     */
    setDashboardFiltersApplyMode(dashboardFiltersApplyMode: DashboardFiltersApplyMode): Promise<void>;

    /**
     * Sets the default export template applied to slide exports when none is explicitly requested.
     *
     * @param value - identifier and scope of the export template to use as the default.
     *
     * @returns promise
     * @beta
     */
    setDefaultExportTemplate(value: IDefaultExportTemplate): Promise<void>;

    /**
     * Deletes the default export template setting from the organization, reverting to the built-in default.
     *
     * @returns promise
     * @beta
     */
    deleteDefaultExportTemplate(): Promise<void>;

    /**
     * Sets enable AI on data setting for organization.
     *
     * @param enabled - whether to enable sending aggregated data to LLM.
     *
     * @returns promise
     * @alpha
     */
    setEnableAiOnData(enabled: boolean): Promise<void>;

    /**
     * Sets AI rate limit for the organization.
     *
     * @param value - max interactions and rolling time window for AI chat.
     *
     * @returns promise
     * @alpha
     */
    setAiRateLimit(value: IAiRateLimit): Promise<void>;

    /**
     * Deletes AI rate limit override for the organization, reverting to the platform default.
     *
     * @returns promise
     * @alpha
     */
    deleteAiRateLimit(): Promise<void>;

    /**
     * Returns the AI rate limit value owned by the organization (without resolving inherited defaults).
     * Returns `undefined` when the organization has no override.
     *
     * @returns promise
     * @alpha
     */
    getAiRateLimit(): Promise<IAiRateLimit | undefined>;

    /**
     * Sets how many days AI Assistant conversations are retained for the organization.
     *
     * @param days - retention period in days.
     *
     * @returns promise
     * @alpha
     */
    setConversationRetentionDays(days: number): Promise<void>;

    /**
     * Returns the conversation retention period in days owned by the organization (without resolving
     * inherited defaults). Returns `undefined` when the organization has no override.
     *
     * @returns promise
     * @alpha
     */
    getConversationRetentionDays(): Promise<number | undefined>;

    /**
     * Sets whether organization admins may read the AI conversations of the organization's users.
     * Turning it off hides the conversations from admins and deletes nothing.
     *
     * @param enabled - whether the conversation explorer is enabled.
     *
     * @returns promise
     * @alpha
     */
    setConversationExplorer(enabled: boolean): Promise<void>;

    /**
     * Returns the metadata locale set on the organization (without resolving inherited defaults).
     * Returns `undefined` when the organization has none.
     *
     * @returns promise
     * @alpha
     */
    getMetadataLocale(): Promise<string | undefined>;

    /**
     * Returns the data locale set on the organization (without resolving inherited defaults).
     * Returns `undefined` when the organization has none.
     *
     * @returns promise
     * @alpha
     */
    getDataLocale(): Promise<string | undefined>;

    /**
     * Returns the lists of origins that can exchange postMessages with embedded applications:
     * the list of the organization and the list that applies when the organization has none.
     *
     * @remarks
     * User has to have the organization MANAGE permission to read it.
     *
     * @returns promise
     * @alpha
     */
    getEmbeddingOrigins(): Promise<IOrganizationEmbeddingOrigins>;

    /**
     * Sets the list of origins that can exchange postMessages with embedded applications.
     *
     * @remarks
     * Each entry is `*` or `http[s]://host[:port]`. The host can contain `*` wildcards,
     * for example `https://*.example.com`. An empty list blocks all origins.
     *
     * @param origins - list of allowed origins
     * @returns promise
     * @alpha
     */
    setEmbeddingOrigins(origins: string[]): Promise<void>;

    /**
     * Sets enable drill to URL by default configuration for organization.
     *
     * @param enabled - whether to enable drill to URL by default for dashboard widgets.
     *
     * @returns promise
     * @alpha
     */
    setEnableDrillToUrlByDefault(enabled: boolean): Promise<void>;

    /**
     * Sets enable partial data results configuration for organization.
     *
     * @remarks
     * When enabled, executions that reach a row/column/cell limit return partial data (with limit-break
     * metadata) instead of failing. Workspaces inherit this value unless they override it.
     *
     * @param enabled - whether to allow partial data results for executions.
     *
     * @returns promise
     * @alpha
     */
    setEnablePartialDataResults(enabled: boolean): Promise<void>;

    /**
     * Sets enable null joins configuration for organization.
     *
     * @remarks
     * When enabled, generated SQL joins coalesce null values before comparing join keys. Workspaces inherit
     * this value unless they override it.
     *
     * @param enabled - whether to enable null value matching in SQL joins.
     *
     * @returns promise
     * @alpha
     */
    setEnableNullJoins(enabled: boolean): Promise<void>;

    /**
     * Sets enable query tags setting for organization.
     *
     * @param enabled - whether to enable query tags for this organization.
     *
     * @returns promise
     * @alpha
     */
    setEnableQueryTags(enabled: boolean): Promise<void>;

    /**
     * Deletes theme from organization settings returning workspace styling to default.
     *
     * @returns promise
     */
    deleteTheme(): Promise<void>;

    /**
     * Deletes color palette from organization settings returning chart colors to default.
     *
     * @returns promise
     */
    deleteColorPalette(): Promise<void>;

    /**
     * Sets metric format override for organization.
     *
     * @param override - mapping of metric types to custom format strings.
     *
     * @returns promise
     */
    setMetricFormatOverride(override: IMetricFormatOverrideSetting): Promise<void>;

    /**
     * Sets custom date format for organization.
     *
     * @param override - mapping of date granularities to ICU date patterns.
     *
     * @returns promise
     * @alpha
     */
    setDateFormatOverride(override: IDateFormatOverrideSetting): Promise<void>;

    /**
     * Deletes custom date format from organization settings, returning to the format of the format
     * locale.
     *
     * @returns promise
     * @alpha
     */
    deleteDateFormatOverride(): Promise<void>;

    /**
     * Gets the custom date format stored on the organization itself, without the inherited value.
     *
     * @returns promise with the custom date format, or undefined when the organization has none
     * @alpha
     */
    getDateFormatOverride(): Promise<IDateFormatOverrideSetting | undefined>;

    /**
     * Sets the maximum zoom level allowed for geo visualizations in the organization.
     *
     * @param level - maximum zoom level, or null to clear the limit.
     *
     * @returns promise
     */
    setMaxZoomLevel(level: number | null): Promise<void>;

    /**
     * Sets the geo icon sprite sheet URL for the organization.
     *
     * @param url - URL of the Mapbox sprite sheet (without file extension).
     *
     * @returns promise
     * @alpha
     */
    setGeoIconSheet(url: string): Promise<void>;

    /**
     * Deletes the geo icon sprite sheet setting from the organization.
     *
     * @returns promise
     * @alpha
     */
    deleteGeoIconSheet(): Promise<void>;

    /**
     * Returns effective organization settings with all defaults resolved.
     *
     * @remarks
     * The returned settings include system defaults, not just those directly set
     * at the organization level. User-specific overrides are excluded.
     * User has to have an organization level permission to access them.
     *
     * @returns promise of resolved settings
     */
    getSettings(): Promise<ISettings>;
}
