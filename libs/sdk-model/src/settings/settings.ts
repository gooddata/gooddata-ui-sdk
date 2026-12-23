// (C) 2026 GoodData Corporation

import { _isEmpty } from "@gooddata/util";

import type { IDateFilterConfig } from "../dateFilterConfig/index.js";

/**
 * Describes metric format override configuration.
 *
 * @alpha
 */
export interface IMetricFormatOverrideSetting {
    /**
     * Mapping of metric type to custom format string.
     * When undefined or null, backend defaults are used.
     */
    formats?: Record<string, string> | null;
}

/**
 * Date granularities that a custom date format can be set for.
 *
 * @remarks
 * The values are the backend granularity names, not the `GDC.time.*` names of
 * {@link DateAttributeGranularity}. Calendar granularities come first, then the numbered ones.
 * Fiscal granularities have no custom format.
 *
 * @alpha
 */
export const DATE_FORMAT_OVERRIDE_GRANULARITIES = [
    "YEAR",
    "QUARTER",
    "MONTH",
    "WEEK",
    "DAY",
    "HOUR",
    "MINUTE",
    "SECOND",
    "WEEK_OF_YEAR",
    "DAY_OF_WEEK",
    "DAY_OF_MONTH",
    "DAY_OF_YEAR",
    "MONTH_OF_YEAR",
    "QUARTER_OF_YEAR",
    "HOUR_OF_DAY",
    "MINUTE_OF_HOUR",
    "SECOND_OF_MINUTE",
] as const;

/**
 * Date granularity that a custom date format can be set for.
 *
 * @remarks
 * One of {@link DATE_FORMAT_OVERRIDE_GRANULARITIES}.
 *
 * @alpha
 */
export type DateFormatOverrideGranularity = (typeof DATE_FORMAT_OVERRIDE_GRANULARITIES)[number];

/**
 * Describes custom date format configuration.
 *
 * @alpha
 */
export interface IDateFormatOverrideSetting {
    /**
     * Mapping of date granularity to an ICU date pattern.
     *
     * @remarks
     * A granularity without a pattern uses the pattern of the effective format locale.
     * An empty map hides the patterns inherited from a higher level.
     */
    formats: Partial<Record<DateFormatOverrideGranularity, string>>;
}

/**
 * Scope of an export template referenced by the default export template setting.
 *
 * @remarks
 * The discriminator makes the scope of the referenced template explicit: `"workspaceExportTemplate"`
 * points to a workspace-level template, `"exportTemplate"` to an organization-level template.
 *
 * @beta
 */
export type ExportTemplateType = "workspaceExportTemplate" | "exportTemplate";

/**
 * Default export template setting.
 *
 * @remarks
 * Selects the export template applied to slide exports when none is explicitly requested.
 *
 * @beta
 */
export interface IDefaultExportTemplate {
    /**
     * Identifier of the export template to use as the default.
     *
     * @remarks
     * Matches the backend `DEFAULT_EXPORT_TEMPLATE` setting content field name (`id`).
     */
    id: string;

    /**
     * Scope of the referenced export template.
     */
    type: ExportTemplateType;
}

/**
 * Indicates current platform edition.
 *
 * @public
 */
export type PlatformEdition = "free" | "growth" | "enterprise";

/**
 * Settings for regional number formatting
 *
 * @public
 */
export interface ISeparators {
    /**
     * Thousand separator (e.g. " " or ",")
     */
    thousand: string;

    /**
     * Decimal separator (e.g. "," or ".")
     */
    decimal: string;
}

/**
 * Determines whether the given object is an instance of {@link ISeparators}.
 * @param obj - object to check
 *
 * @public
 */
export function isSeparators(obj: unknown): obj is ISeparators {
    return !_isEmpty(obj) && !!(obj as ISeparators).decimal && !!(obj as ISeparators).thousand;
}

/**
 * @public
 */
export interface ILlmEndpoint {
    /**
     * Unique identifier of the LLM endpoint.
     */
    id: string;
    /**
     * Type of the LLM endpoint.
     */
    type: "llmEndpoint";
}

/**
 * @public
 */
export interface ILlmActiveProvider {
    /**
     * Unique identifier of the LLM endpoint.
     */
    id: string;
    /**
     * Type of the LLM endpoint.
     */
    type: "llmProvider";

    /**
     * Name of the LLM provider.
     */
    defaultModelId: string;
}

/**
 * AI rate limit configuration. Caps how many AI chat messages a user can send
 * within a rolling time window.
 *
 * @public
 */
export interface IAiRateLimit {
    /**
     * Maximum number of AI interactions allowed within the time window. Must be a positive integer.
     */
    maxInteractions: number;

    /**
     * Length of the rolling time window in hours. Must be a positive integer.
     */
    timeWindowHours: number;
}

/**
 * Configuration of WhiteLabeling.
 *
 * @public
 */
export interface IWhiteLabeling {
    /**
     * (De)/Activate whiteLabeling
     */
    enabled: boolean;

    /**
     * Whitelabeling favicon url
     */
    faviconUrl?: string;

    /**
     * Company logo url
     */
    logoUrl?: string;

    /**
     * Whitelabeling of Apple touch icon url
     */
    appleTouchIconUrl?: string;
}

/**
 * Alert Default
 *
 * @public
 */
export interface IAlertDefault {
    /**
     * Default evaluation frequency
     */
    defaultCron: string;
    /**
     * Default timezone
     */
    defaultTimezone: string;
}

/**
 * Configuration of integration of OpenAI.
 *
 * @alpha
 */
export interface IOpenAiConfig {
    /**
     * OpenAI organization ID
     */
    org: string;

    /**
     * OpenAI API token
     */
    token: string;
}

/**
 * Values of Dashboard Filters Apply Mode setting. Used for organization and workspace.
 * INDIVIDUAL mean that each filter has its own apply button.
 * ALL_AT_ONCE mean that there is a single apply button for all dashboard filters.
 *
 * @public
 */
export type DashboardFiltersApplyMode = { mode: "INDIVIDUAL" } | { mode: "ALL_AT_ONCE" };

/**
 * Week start day
 *
 * @public
 */
export type WeekStart = "Sunday" | "Monday";

/**
 * Fiscal year that starts in a month of the standard calendar.
 *
 * @public
 */
export interface IFiscalYearMonthOffset {
    /**
     * Month offset from January (0 = January, 1 = February, ..., -1 = December of previous year, etc.)
     */
    monthOffset: number;
    /**
     * Prefix for fiscal year labels (e.g. "FY")
     */
    yearPrefix?: string;
    /**
     * Prefix for fiscal quarter labels (e.g. "Q")
     */
    quarterPrefix?: string;
    /**
     * Prefix for fiscal month/period labels (e.g. "P")
     */
    monthPrefix?: string;
}

/**
 * Fiscal year defined by a custom fiscal calendar of the workspace.
 * The labels use the prefixes defined by the calendar itself.
 *
 * @public
 */
export interface IFiscalYearDefaultCalendar {
    /**
     * Identifier of the custom fiscal calendar to use.
     */
    defaultCalendar: string;
}

/**
 * Fiscal year calendar configuration: either a month offset, or a custom fiscal calendar.
 * Use {@link isFiscalYearMonthOffset} and {@link isFiscalYearDefaultCalendar} to tell them apart.
 *
 * @public
 */
export type IFiscalYear = IFiscalYearMonthOffset | IFiscalYearDefaultCalendar;

/**
 * Determines whether the fiscal year is defined by a month offset.
 *
 * @param fiscalYear - fiscal year configuration to check
 *
 * @public
 */
export function isFiscalYearMonthOffset(fiscalYear: unknown): fiscalYear is IFiscalYearMonthOffset {
    return typeof (fiscalYear as IFiscalYearMonthOffset | undefined)?.monthOffset === "number";
}

/**
 * Determines whether the fiscal year is defined by a custom fiscal calendar.
 *
 * @param fiscalYear - fiscal year configuration to check
 *
 * @public
 */
export function isFiscalYearDefaultCalendar(fiscalYear: unknown): fiscalYear is IFiscalYearDefaultCalendar {
    const defaultCalendar = (fiscalYear as IFiscalYearDefaultCalendar | undefined)?.defaultCalendar;
    return typeof defaultCalendar === "string" && defaultCalendar !== "";
}

/**
 * Calendar type
 *
 * @public
 */
export type CalendarType = "STANDARD" | "FISCAL";

/**
 * Who can view a newly created object.
 * RESTRICTED means only its creator.
 * WORKSPACE means also all workspace users, with view access.
 *
 * @alpha
 */
export type ObjectVisibility = "RESTRICTED" | "WORKSPACE";

/**
 * Active calendars configuration
 *
 * @public
 */
export interface IActiveCalendars {
    /**
     * Which calendar type is the default
     */
    default: CalendarType;
    /**
     * Whether standard calendar is enabled
     */
    standard: boolean;
    /**
     * Whether fiscal calendar is enabled
     */
    fiscal: boolean;
}

/**
 * @beta
 */
export type EarlyAccessFeatureContext = "WORKSPACE" | "ORGANIZATION";

/**
 * @beta
 */
export type EarlyAccessFeatureStatus = "EXPERIMENTAL" | "BETA";

/**
 * @beta
 */
export interface IEarlyAccessFeatureConfig {
    title: string;
    description: string;
    docs?: string;
    earlyAccess: string;
    context: EarlyAccessFeatureContext;
    status: EarlyAccessFeatureStatus;
}

/**
 * @beta
 */
export interface IEarlyAccessFeaturesConfig {
    features: IEarlyAccessFeatureConfig[];
    /**
     * Retired early-access values eligible for removal when organization or workspace settings are saved.
     * Values still present in either active feature catalog are preserved. Omit to disable cleanup for this catalog.
     */
    retiredEarlyAccessValues?: string[];
}

/**
 * @alpha
 */
export interface IProductionFeatureConfig {
    title: string;
    description: string;
    docs?: string;
    earlyAccess: string;
    /**
     * Expect global rollout date in ISO-8601 calendar date format (YYYY-MM-DD)
     */
    globalRollout: string;
}

/**
 * @alpha
 */
export interface IProductionFeaturesConfig {
    features?: IProductionFeatureConfig[];
    /**
     * Retired early-access values eligible for removal when organization or workspace settings are saved.
     * Values still present in either active feature catalog are preserved. Omit to disable cleanup for this catalog.
     */
    retiredEarlyAccessValues?: string[];
}

/**
 * Setting properties are used to customize platform behavior for end users.
 * These are permanent setting options that are intended to remain, unlike feature-flag-based settings.
 *
 * On the Panther/Tiger platform, each setting is backed by a metadata object with a unique setting type
 * registered in the backend.
 *
 * @public
 */
export interface IPermanentSettings {
    /**
     * Represents whiteLabeling configuration
     */
    whiteLabeling?: IWhiteLabeling;

    /**
     * Represents alert default configuration
     */
    alertDefault?: IAlertDefault;

    /**
     * Represents configuration for OpenAI integration
     * @alpha
     */
    openAiConfig?: IOpenAiConfig;

    /**
     * Represents configuration for Dashboard Filters Apply Mode
     * @alpha
     */
    dashboardFiltersApplyMode?: DashboardFiltersApplyMode;

    /**
     * Default export template applied to slide exports when none is explicitly requested.
     * @beta
     */
    defaultExportTemplate?: IDefaultExportTemplate;

    /**
     * Indicates current platform edition.
     */
    platformEdition?: PlatformEdition;

    /**
     * Early access features configuration.
     * @beta
     */
    earlyAccessFeatures?: IEarlyAccessFeaturesConfig;

    /**
     * Week start day
     */
    weekStart?: WeekStart;

    /**
     * Fiscal year calendar configuration
     */
    fiscalYear?: IFiscalYear;

    /**
     * Active calendars configuration
     */
    activeCalendars?: IActiveCalendars;

    /**
     * URL schemes that drills to URL may open besides https, http, mailto and tel.
     * The organization administrator sets them. The schemes javascript, vbscript and data are never allowed.
     *
     * @alpha
     */
    additionalDrillUrlSchemes?: { schemes: string[] };

    /**
     * Locale code to use for metadata.
     */
    metadataLocale?: string;

    /**
     * Locale code to use for data values.
     */
    dataLocale?: string;

    /**
     * Locale code to use for date formatting.
     */
    formatLocale?: string;

    /**
     * Indicates the format in which the dates will be displayed
     */
    responsiveUiDateFormat?: string;

    /**
     * IANA identifier of time zone in which the platform metadata are stored.
     */
    metadataTimeZone?: string;

    /**
     * Timezone
     */
    timezone?: string;

    /**
     * AI rate limit configuration: max interactions per rolling time window.
     */
    aiRateLimit?: IAiRateLimit;

    /**
     * Whether organization admins may read the AI conversations of the organization's users in AI Hub.
     * Set only on the organization.
     * @alpha
     */
    conversationExplorer?: boolean;

    /**
     * How many days AI conversations are kept after their last activity. 0 means conversations are not kept.
     * @alpha
     */
    conversationRetentionDays?: number;

    /**
     * Metric format override configuration.
     * @alpha
     */
    metricFormatOverride?: IMetricFormatOverrideSetting;

    /**
     * Resolved currency format override from metricFormatOverride.formats["CURRENCY"].
     * This is a convenience property normalized during settings resolution.
     * @alpha
     */
    currencyFormatOverride?: string | null;

    /**
     * Custom date format configuration.
     * @alpha
     */
    dateFormatOverride?: IDateFormatOverrideSetting;

    /**
     * LLM endpoint id as default for the platform.
     */
    llmEndpoint?: ILlmEndpoint;

    /**
     * LLM provider id as default for the platform.
     */
    activeLlmProvider?: ILlmActiveProvider;

    /**
     * Attachment size limit in bytes (null for no limit).
     */
    attachmentSizeLimit?: number | null;

    /**
     * If true, non-TLS endpoints may be used for FlexConnect.
     * Otherwise, only TLS-enabled endpoints may be used.
     */
    allowUnsafeFlexConnectEndpoints?: boolean;

    /**
     * Enable automation evaluation mode.
     */
    enableAutomationEvaluationMode?: boolean;

    /**
     * Maximum zoom level applied to geo visualizations.
     *
     * @remarks
     * Null or undefined means that zoom is unrestricted
     * and default chart settings will be applied.
     */
    maxZoomLevel?: number | null;

    /**
     * Override the default timeout for polling for the export results.
     */
    exportResultPollingTimeoutSeconds?: number;

    /**
     * Default delimiter to use for CSV exports when not overridden by request.
     */
    exportCsvCustomDelimiter?: string;

    /**
     * Who can view a newly created metric. Applies only with `enableMetricPermissions`.
     * The backend treats an unset value as RESTRICTED.
     * @alpha
     */
    defaultMetricVisibility?: ObjectVisibility;

    /**
     * Who can view a newly created visualization. Applies only with `enableVisualizationPermissions`.
     * The backend treats an unset value as RESTRICTED.
     * @alpha
     */
    defaultVisualizationVisibility?: ObjectVisibility;

    /**
     * When true, granting ANALYZE on the workspace also grants the MANAGE_VISUALIZATIONS workspace
     * permission, and revoking ANALYZE revokes it. Changing the setting leaves stored grants as they are.
     * @alpha
     */
    grantManageVisualizationsWithAnalyze?: boolean;

    /**
     * Headline component will not be underlined when it is set up with drilling.
     */
    disableKpiDashboardHeadlineUnderline?: boolean;

    /**
     * Indicates whether unavailable data items are visible in the settings API
     * only available on Tiger/Panther
     */
    showHiddenCatalogItems?: boolean;

    /**
     * Indicates whether the catalog groups in analytical designer are expanded by default.
     */
    ADCatalogGroupsExpanded?: boolean;

    /**
     * Date filter configuration.
     * @alpha
     */
    dateFilterConfig?: IDateFilterConfig;

    /**
     * Restrict access to Base UI applications.
     */
    restrictBaseUi?: boolean;
}

/**
 * Setting properties are used to gate features that are in development or in various stages of rollout.
 * Each property will be retired in a future version of the SDK once the feature has been rolled out to
 * all users and is considered stable enough that there is no longer a need to roll it back or disable
 * it easily.
 *
 * On the Panther platform, each setting is controlled by FeatureHub and is registered as a feature flag
 * in the backend so that it can be configured for GoodData.CN (Tiger).
 *
 * @public
 */
export interface IFeatureFlags {
    /**
     * Enables UI and API support for metric type selection and metric format overrides management.
     */
    enableMetricFormatOverrides?: boolean;

    /**
     * Enables custom date formats set by the date format override setting.
     */
    enableCustomDateFormat?: boolean;

    /**
     * Enables column-level (object-level) permissions: the backend enforces per-object
     * access rules on attributes, facts, labels and (with `enableComputedAttributes`) computed
     * attributes, and the UI for managing that access
     * (e.g. the catalog share dialog) becomes available.
     */
    enableColumnLevelPermissions?: boolean;

    /**
     * Enables metric-level (object-level) permissions: the backend enforces per-object
     * access rules on metrics, and the UI for managing that access (e.g. the catalog
     * share dialog) becomes available for metrics.
     */
    enableMetricPermissions?: boolean;

    /**
     * Shows the CREATE_VISUALIZATION workspace permission in user management.
     */
    enableCreateVisualizationWorkspacePermission?: boolean;

    /**
     * Enables object-level permissions for visualizations. Shared with the backend, which enforces them.
     * Also offers the MANAGE_VISUALIZATIONS workspace permission in user management.
     */
    enableVisualizationPermissions?: boolean;

    /**
     * Enables Highcharts accessibility features.
     */
    enableHighchartsAccessibility?: boolean;

    /**
     * Enables accessible chart tooltips with improved readability and persistence for disabled users.
     */
    enableAccessibleChartTooltip?: boolean;

    /**
     * Indicates whether the Radar Chart is available in AD.
     */
    enableRadarChart?: boolean;

    /**
     * Indicates whether the Mekko Chart is available in AD.
     */
    enableMekkoChart?: boolean;

    /**
     * Indicates whether the Embed dashboard button is available in KPI dashboards.
     */
    enableEmbedButtonInKD?: boolean;

    /**
     * Indicates whether the Embed button/dialog is available in AD.
     */
    enableEmbedButtonInAD?: boolean;

    /**
     * Enable ranking filter to be used together with measure value filters (MVF).
     *
     * @remarks
     * Defaults to false when not provided by the backend.
     */
    enableRankingWithMvf?: boolean;

    /**
     * Enable the "Limit to N results" (strict limit of rows) option in the ranking filter.
     *
     * @remarks
     * Defaults to false when not provided by the backend.
     */
    enableRankingStrictLimit?: boolean;

    /**
     * Enable picking the ranked metric for a ranking filter from the catalog (referenced by ObjRef),
     * in addition to metrics present in the insight buckets.
     *
     * @remarks
     * Defaults to false when not provided by the backend.
     */
    enableImprovedRankingFilter?: boolean;

    enableDataSection?: boolean;
    enableMySqlDataSource?: boolean;
    enableMariaDbDataSource?: boolean;
    enableOracleDataSource?: boolean;
    enableOidcAuth?: boolean;
    enableMotherDuckDataSource?: boolean;
    enableStarrocksDataSource?: boolean;
    enableSingleStoreDataSource?: boolean;
    enableDenodoDataSource?: boolean;
    enableTrinoDataSource?: boolean;

    /**
     * Enables the data source cache retention policy: the UI for viewing and setting how long
     * a data source's cached results are kept becomes available on the data source detail screen.
     */
    enableCacheRetentionPolicy?: boolean;

    /**
     * Enables SPSS (.sav) files in GDSTORAGE data sources: the file uploader accepts them next to
     * CSV files and names its texts after files instead of CSV files.
     *
     * @remarks
     * Defaults to false when not provided by the backend.
     */
    enableSavFileStorage?: boolean;

    /**
     * Enable Semantic Search in the UI.
     */
    enableSemanticSearch?: boolean;

    /**
     * Enable Catalog smart search results in the UI.
     */
    enableCatalogSmartSearchResults?: boolean;

    /**
     * Enable GenAI catalog quality checker in Analytics Catalog.
     */
    enableGenAICatalogQualityChecker?: boolean;

    /**
     * Enable the GenAI dashboard builder skill.
     */
    enableGenAiDashboardBuilderSkill?: boolean;

    /**
     * Enable the GenAI right panel, including the dashboard edit mode UI that goes with it.
     */
    enableGenAiRightPanel?: boolean;

    /**
     * Enable certification indicators in Analytics Catalog.
     */
    enableCertification?: boolean;

    /**
     * Allow sending aggregated data to LLM.
     */
    enableAiOnData?: boolean;

    /**
     * Enable system account filtering.
     */
    enableSystemAccountFiltering?: boolean;

    /**
     * Enable the use of default SMTP in destinations.
     */
    enableDefaultSmtp?: boolean;

    /**
     * Enable fine-tuning options for visualization in AD configuration panel.
     */
    enableVisualizationFineTuning?: boolean;

    /**
     * Enable dashboard tabular export
     */
    enableDashboardTabularExport?: boolean;

    /**
     * Enable orchestrated tabular exports
     */
    enableOrchestratedTabularExports?: boolean;

    /**
     * Enable dynamic height of the dashboard section description fields in dashboard edit mode.
     */
    enableDashboardDescriptionDynamicHeight?: boolean;

    /**
     * Enables tracking events to Amplitude.
     *
     * @deprecated The Amplitude integration was removed and nothing reads this setting. It will be
     * removed in the next major version.
     */
    enableAmplitudeTracker?: boolean;

    /**
     * Enable slideshow exports settings from server
     */
    enableSlidesExport?: boolean;

    /**
     * Enable insights export of raw data when limit is reached.
     */
    enableRawExports?: boolean;

    /**
     * Enable export template selection for slide exports.
     * When enabled, the user can choose which export template to apply
     * when exporting dashboards or widgets as slides.
     */
    enableExportTemplateSelection?: boolean;

    /**
     * Enable the slide deck export templates settings UI in organization and workspace settings.
     * When enabled, the export templates setting item is shown; otherwise it is hidden.
     */
    enableExportTemplatesSettingUi?: boolean;

    /**
     * Enable rich text widget filter configuration.
     * Allows users to configure date and attribute filter settings for rich text widgets.
     * @alpha
     */
    enableRichTextWidgetFilterConfiguration?: boolean;

    /**
     * Enable dashboard-level date dataset configuration for section headers.
     * Allows users to select which date dataset to use for filtering metrics in section header rich text.
     * @alpha
     */
    enableDashboardSectionHeadersDateDataSet?: boolean;

    /**
     * When enabled, dashboards are stored using the V3 analytical-dashboard model — tabs-only,
     * no root-level layout / filter configs / parameters. This reduces payload size for large
     * dashboards but breaks readability for SDK versions that only know V2 root-level properties.
     * Opt-in for customers who do not consume dashboards via legacy SDK readers.
     * @alpha
     */
    enableAnalyticalDashboardVersion3?: boolean;

    /**
     * Enable execution cancelling.
     */
    enableExecutionCancelling?: boolean;

    /**
     * Enable immediate attribute filter displayAsLabel migration information propagation right upon the load of the component.
     */
    enableImmediateAttributeFilterDisplayAsLabelMigration?: boolean;

    /**
     * Enables workspace settings link in account menu of the user in every app header.
     */
    enableWorkspaceSettingsAppHeaderMenuItem?: boolean;

    /**
     * Enable accessibility enhancements for snapshot export.
     */
    enableSnapshotExportAccessibility?: boolean;

    /**
     * Enable emitting of the early loading export status signal in export mode,
     * before any dashboard data is loaded.
     */
    enableExportTimeoutFix?: boolean;

    /**
     * Enable widget export to PDF.
     */
    enableWidgetExportPdf?: boolean;

    /**
     * Enable export to document storage.
     */
    enableExportToDocumentStorage?: boolean;

    /**
     * Enable notification channel identifiers
     */
    enableNotificationChannelIdentifiers?: boolean;

    /**
     * Enable Amazon S3 notification channels.
     */
    enableS3NotificationChannel?: boolean;

    /**
     * Enable SFTP notification channels.
     */
    enableSftpNotificationChannel?: boolean;

    /**
     * Enable dashboard share dialog link
     */
    enableDashboardShareDialogLink?: boolean;

    /**
     * Enables partial rendering of dashboards that reference objects the user cannot access: the
     * unavailable references are detected and reported to the dashboard instead of being dropped.
     */
    enableDashboardPartialRendering?: boolean;

    /**
     * Enable production features
     *
     * @alpha
     */
    productionFeatures?: IProductionFeaturesConfig;

    /**
     * Enable pre-aggregation datasets support in LDM Modeler.
     */
    enablePreAggregationDatasets?: boolean;

    /**
     * Enable new pivot table
     */
    enableNewPivotTable?: boolean;

    /**
     * Enable the new pie/donut data label styles (inside/outside) and adaptive auto mode.
     */
    enableDonutDataLabels?: boolean;

    /**
     * Enable conditional formatting for the pivot table
     */
    enableConditionalFormatting?: boolean;

    /**
     * Enables semantic-layer conditional formatting (S7/F1-2660): authoring rules on a catalog object
     * (label, metric, fact, or date dataset) via the catalog item detail view's Conditional Formatting
     * row, and inheriting/rendering those rules in a pivot table — independent of
     * {@link IFeatureFlags.enableConditionalFormatting}, which only gates an insight's own authored
     * rules.
     */
    enableSemanticConditionalFormatting?: boolean;

    /**
     * Enable new geo pushpin chart
     */
    enableNewGeoPushpin?: boolean;

    /**
     * Enable geo area labels.
     */
    enableGeoArea?: boolean;

    /**
     * Enable HLL catalog filtering.
     * When true, attributes without sourceColumn are hidden from the catalog.
     */
    enableHLL?: boolean;

    /**
     * Enables geo accessibility enhancements introduced for map canvas, legend semantics,
     * live announcements, and alternate table view.
     */
    enableGeoChartA11yImprovements?: boolean;

    /**
     * Enables tabular exports of multi-layer geo charts with one sheet (XLSX) or file (CSV)
     * per layer.
     */
    enableGeoLayersExport?: boolean;

    /**
     * Enables viewport configuration for geo charts (custom viewport + pan/zoom navigation controls).
     */
    enableGeoChartsViewportConfig?: boolean;

    /**
     * Enables analytical designer recommendation for geo charts when locations contain conflicting segment values.
     */
    enableGeoSegmentConflictRecommendation?: boolean;

    /**
     * Enable basemap selection in geo chart configuration.
     */
    enableGeoBasemapConfig?: boolean;

    /**
     * Enable Geo collections management UI.
     */
    enableCustomGeoCollection?: boolean;

    /**
     * Enable satellite/hybrid basemap option in geo chart configuration.
     */
    enableGeoSatelliteBasemapOption?: boolean;

    /**
     * Enable geo pushpin icon sprite sheet configuration UI.
     */
    enableGeoPushpinIcon?: boolean;

    /**
     * Enable GenAI memory feature
     */
    enableGenAIMemory?: boolean;

    /**
     * Enable organization-level AI memory inherited into workspaces
     */
    enableOrgLevelAIMemory?: boolean;

    /**
     * Enable the admin toggle that controls whether organization/workspace data can be sent to LLMs.
     */
    enableAIDataSetting?: boolean;

    /**
     * AI Chat search limit
     */
    aiChatSearchLimit?: number;

    /**
     * Enable snapshot export
     */
    enableSnapshotExport?: boolean;

    /**
     * Enable accessibility mode
     */
    enableAccessibilityMode?: boolean;

    /**
     * This setting enables drills into URL in pivot table charts by default on all available attributes.
     * Renders table cells as hyperlinks.
     */
    enableDrillToUrlByDefault?: boolean;

    /**
     * This setting allows executions that reach a row/column/cell limit to return the partial data that was
     * computed (along with limit-break metadata) instead of failing with an error.
     */
    enablePartialDataResults?: boolean;

    /**
     * This setting controls whether end users may change the timezone in Analytical Designer and, by default,
     * on dashboards.
     */
    enableTimezoneChange?: boolean;

    /**
     * This setting controls whether generated SQL joins coalesce null values before comparing join keys.
     */
    enableNullJoins?: boolean;

    /**
     * This setting controls whether debugging information in SQL queries is enabled.
     */
    enableQueryTags?: boolean;

    /**
     * Enable anomaly detection alert
     */
    enableAnomalyDetectionAlert?: boolean;

    /**
     * Enable anomaly detection in visualization
     */
    enableAnomalyDetectionVisualization?: boolean;

    /**
     * Enable custom tooltip configuration.
     * @alpha
     */
    enableCustomTooltip?: boolean;

    /**
     * Enable alert once per interval
     */
    enableAlertOncePerInterval?: boolean;

    /**
     * Enable fiscal calendars configuration.
     */
    enableFiscalCalendars?: boolean;

    /**
     * Enable fiscal calendars defined in the logical data model by a mapping table.
     */
    enableCustomFiscalCalendars?: boolean;

    /**
     * Enable second-level date granularities (second, minute of day, second of day, second of minute)
     * in the UI apps. Gates the UI surfacing only; the backend must also support time granularities and
     * the date dimension must expose the corresponding attributes.
     */
    enableSecondGranularities?: boolean;

    /**
     * Enable the metric-level date filter that shares its presets, forms and preset derivation with
     * the insight-level date filter in Analytical Designer.
     */
    enableImprovedMetricDateFilter?: boolean;

    /**
     * Enable dashboard filter groups.
     *
     * Filter group are items in a filter bar which groups regular attribute filters into a logical groups.
     * Groups are configured via dashboard metadata new tab property called filterGroupsConfig.
     */
    enableDashboardFilterGroups?: boolean;

    /**
     * Enable dashboard-level timezone configuration.
     *
     * When enabled, dashboard editors can configure the dashboard timezone in the dashboard
     * settings dialog. The configuration is stored in dashboard metadata as timezoneConfig.
     */
    enableDashboardTimezone?: boolean;

    /**
     * Enable measure value (numeric) filter in Dashboard app.
     */
    enableMeasureValueFilterKD?: boolean;
    /**
     * Enable filtering of visualizations by tags provided via URL.
     */
    enableVisualizationFilteringByTags?: boolean;

    /**
     * Enable dashboard density setting.
     *
     * When enabled, users can switch between "comfortable" and "compact" information density
     * in dashboard view mode.
     */
    enableDashboardDensitySetting?: boolean;

    /**
     * Enable search for dashboards in the left navigation panel.
     *
     * The catalog collection navigation ({@link IFeatureFlags.enableCatalogCollections}) is the
     * production-grade solution that replaces this search.
     */
    enableDashboardsSearch?: boolean;

    /**
     * Enable Analytical Catalog application.
     */
    enableAnalyticalCatalog?: boolean;

    /**
     * Enable agent-level instructions in the AI Hub agent builder.
     */
    enableAgentInstructions?: boolean;

    /**
     * Enable ad-hoc triggering of existing automations from the manage dialog.
     */
    enableAutomationTrigger?: boolean;

    /**
     * Enable several attachments (the dashboard and its widgets) in one scheduled export.
     */
    enableScheduledExportMultipleAttachments?: boolean;

    /**
     * Enable User Data Filters UI.
     */
    enableUserDataFiltersUi?: boolean;

    /**
     * Enable ai context setup.
     */
    enableAiContextSetup?: boolean;

    /**
     * Enable per-workspace opt-out from sharing data with the LLM. When this flag is on,
     * GenAI features that send data to the LLM (e.g. visualization summarization) require
     * the workspace setting `enableAiOnData` to be set to true.
     */
    enableGenAiAgenticDataShareOptOut?: boolean;

    /**
     * Enable parameters feature.
     */
    enableParameters?: boolean;

    /**
     * Enable inline as-code metric editing in the analytics catalog.
     * When off, creating or editing a metric from the catalog redirects to the standalone metric editor.
     */
    enableAnalyticalCatalogMetricEditor?: boolean;

    /**
     * Enable inline as-code visualization editing in the analytics catalog.
     * When off, creating or opening a visualization from the catalog redirects to Analytical Designer.
     */
    enableAnalyticalCatalogVisualizationEditor?: boolean;

    /**
     * Enable date range parameters, which hold a named period that date filters can reference.
     */
    enableDateRangeParameters?: boolean;

    /**
     * Show the new organization Getting started page.
     */
    enableNewGettingStartedPage?: boolean;

    /**
     * Enable enhanced insight picker.
     */
    enableEnhancedInsightPicker?: boolean;

    /**
     * Enable deleting visualizations from the dashboard edit mode visualization list.
     */
    enableDashboardVisualizationDelete?: boolean;

    /**
     * Enable ai agentic suggestions.
     */
    enableAiAgenticSuggestions?: boolean;

    /**
     * Enable ai agentic multi-conversations.
     */
    enableAiAgenticMultiConversations?: boolean;

    /**
     * Enable the conversation explorer and its settings (conversation data retention) in AI Hub.
     */
    enableAiConversationExplorer?: boolean;

    /**
     * Enable the reasoning-effort selector in the AI Assistant chat input.
     */
    enableGenAiReasoningEffort?: boolean;

    /**
     * Enable interaction intelligence in AI Assistant.
     */
    enableGenAiInteractionIntelligence?: boolean;

    /**
     * Sub-flag under enableGenAiInteractionIntelligence. When true (and the parent
     * flag is also true), the interaction intelligence panel shows the timeline bar.
     */
    enableGenAiInteractionIntelligence_timeline?: boolean;

    /**
     * Enable Anthropic provider in LLM configuration.
     */
    enableAiLlmAnthropicProvider?: boolean;

    /**
     * Enable GoodData AI provider in LLM configuration.
     */
    enableAiLlmGooddataProvider?: boolean;

    /**
     * Enables Resizable Dashboard sidebar in edit mode.
     */
    enableDashboardSidebarResize?: boolean;

    /**
     * Enables horizontal scrolling confined to the dashboard canvas, with a synchronized ruler and
     * scrollbar in edit mode.
     *
     * @remarks
     * Disabled by default.
     */
    enableDashboardCanvasScroll?: boolean;

    /**
     * Enables collapsing the left sidebar on the workspace screens. Resizing it by drag is controlled
     * separately by {@link IFeatureFlags.enableDashboardSidebarResize}.
     */
    enableCollapsibleLeftSidebar?: boolean;

    /**
     * Enables per-series line style and weight configuration for line-based charts.
     */
    enableLineChartStyling?: boolean;

    /**
     * Enable persistent filters across tabs for dashboards.
     */
    enableDashboardPersistentFiltersAcrossTabs?: boolean;

    /**
     * Enable granularity selection for the absolute (static) date filter.
     */
    enableAbsoluteDateFilterGranularity?: boolean;

    /**
     * Enable the week granularity of the absolute (static) date filter. Without it, the week tab is hidden and
     * a stored filter of whole weeks is shown as the days it covers.
     */
    enableWeekForAbsoluteDateFilterGranularity?: boolean;

    /**
     * Enable computed attributes.
     */
    enableComputedAttributes?: boolean;

    /**
     * Enable the Business Briefing reports application.
     */
    enableBusinessBriefingReportsApp?: boolean;

    /**
     * Enable the templates and page layouts screens of the Business Briefing reports application.
     */
    enableReportsSubsections?: boolean;

    /**
     * Lay out Publisher visualizations on the page's design canvas and scale them with the page, as the
     * page's text and spacing are.
     */
    enablePublisherVisualizationScaling?: boolean;

    /**
     * Enables the reimplemented LDM modeler (React Flow canvas, details in a side drawer).
     */
    enableLdmModelerV2?: boolean;

    /**
     * Enable AI takeaways in the Business Briefing reports application: generating them and their instructions.
     *
     * @remarks
     * Disabled by default.
     */
    enableGenAiReportTakeaways?: boolean;

    /**
     * Enable the write and export postMessage commands for embedded dashboards and Analytical Designer.
     *
     * @remarks
     * Covers saveDashboard, saveAsDashboard, exportToPdf and openDeleteDashboardDialog in embedded
     * dashboards, and saveInsight, saveAsInsight and exportInsight in embedded Analytical Designer.
     * These commands are accepted from any parent origin, so the embedding organization must restrict
     * who may frame the application through the CSP frame-ancestors directive before this is enabled.
     *
     * Disabled by default.
     */
    enableEmbeddingWriteCommands?: boolean;

    /**
     * Enable the origin validation of postMessage communication in embedded dashboards and Analytical Designer.
     *
     * @remarks
     * When enabled, the embedded application accepts commands only from a parent origin that is in the
     * organization embedding allowlist, and sends events only to that validated origin instead of `*`.
     *
     * This flag is temporary. It will be removed when origin validation is always on.
     *
     * Disabled by default.
     */
    enableEmbeddingOriginValidation?: boolean;

    /**
     * Enable the embedding origins settings UI in organization settings.
     *
     * @remarks
     * The UI is shown only when both this flag and `enableEmbeddingOriginValidation` are enabled.
     * This lets the origin validation run in production before administrators can edit the allowlist.
     *
     * This flag is temporary. It will be removed when the settings UI is always shown.
     *
     * Disabled by default.
     */
    enableEmbeddingOriginValidationSettingsUi?: boolean;

    /**
     * Enable the live execution progress in Analytical Designer.
     *
     * @remarks
     * When enabled, Analytical Designer follows the backend progress of the visualization's computation,
     * shows it in place of the loading spinner and keeps the stats of the last load.
     *
     * Disabled by default.
     */
    enableExecutionProgress?: boolean;

    /**
     * Enable the localization overview in organization settings: settings split into subpages under an
     * expandable Settings group in the navigation, and the per-language usage overview.
     *
     * @remarks
     * Enabled by default.
     */
    enableLocalizationOverview?: boolean;

    /**
     * Enable translating the metadata of a workspace with AI in the workspace localization settings.
     *
     * @remarks
     * Disabled by default.
     */
    enableAiMetadataTranslation?: boolean;

    /**
     * Enable the option of setting user language in the user menu.
     */
    enableUserLanguageChange?: boolean;

    /**
     * Enable the localization validations on top of the localization overview: a status per language
     * and the checks behind it.
     *
     * @remarks
     * Takes effect only together with `enableLocalizationOverview`. Disabled by default.
     */
    enableLocalizationValidations?: boolean;

    /**
     * Enable the local feature flag override tool: a badge and a panel in the shell that store
     * flag overrides in the browser's localStorage.
     *
     * @remarks
     * Meant for developers and QA.
     */
    enableFeatureFlagOverrides?: boolean;

    /**
     * Enable catalog collections: admin-defined folder trees of catalog objects shown in built-in surfaces.
     */
    enableCatalogCollections?: boolean;

    /**
     * Enable setting the values of a workspace data filter when the filter is created.
     *
     * @remarks
     * Disabled by default.
     */
    enableWorkspaceDevelopmentFilter?: boolean;
}
