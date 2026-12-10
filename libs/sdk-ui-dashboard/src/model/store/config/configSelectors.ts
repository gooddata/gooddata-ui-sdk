// (C) 2021-2026 GoodData Corporation

import { createSelector } from "@reduxjs/toolkit";
import { invariant } from "ts-invariant";

import {
    type DashboardFiltersApplyMode,
    type IActiveCalendars,
    type IColorPalette,
    type IDateFilterConfig,
    type ISeparators,
    type ISettings,
    type PlatformEdition,
    type WeekStart,
    resolveCsvDelimiter,
    resolveWeekStart,
} from "@gooddata/sdk-model";
import { type ILocale } from "@gooddata/sdk-ui";
import { type AttributeFilterAvailableSelectionType } from "@gooddata/sdk-ui-filters";

import {
    type IDashboardFocusObject,
    type ObjectAvailabilityConfig,
    type ResolvedDashboardConfig,
} from "../../types/commonTypes.js";
import { type DashboardSelector, type DashboardState } from "../types.js";

const selectSelf = createSelector(
    (state: DashboardState) => state,
    (state) => state.config,
);

/**
 * Returns dashboard's config.
 *
 * @remarks
 * It is expected that the selector is called only after the config state
 * is correctly initialized. Invocations before initialization lead to invariant errors.
 *
 * @public
 */
export const selectConfig: DashboardSelector<ResolvedDashboardConfig> = createSelector(
    selectSelf,
    (configState) => {
        invariant(configState.config, "attempting to access uninitialized config state");

        return configState.config;
    },
);

/**
 * Returns workspace-level configuration for the of the date filter options and presets.
 *
 * @remarks
 * Note: this configuration SHOULD be further augmented by the dashboard-level overrides to obtain
 * the effective date filter configuration.
 *
 * @public
 */
export const selectDateFilterConfig: DashboardSelector<IDateFilterConfig> = createSelector(
    selectConfig,
    (state) => {
        return state.dateFilterConfig ?? undefined;
    },
);

/**
 * Returns settings that are in effect for the current dashboard.
 *
 * @public
 */
export const selectSettings: DashboardSelector<ISettings> = createSelector(selectConfig, (state) => {
    return state.settings ?? undefined;
});

/**
 * Returns locale to use for internationalization of the dashboard.
 *
 * @public
 */
export const selectLocale: DashboardSelector<ILocale> = createSelector(selectConfig, (state) => {
    return state.locale ?? undefined;
});

/**
 * Returns timezone
 *
 * @public
 */
export const selectTimezone: DashboardSelector<string | undefined> = createSelector(selectConfig, (state) => {
    return state.settings?.timezone ?? undefined;
});

/**
 * Returns number separators to use when rendering numeric values on charts or KPIs.
 *
 * @public
 */
export const selectSeparators: DashboardSelector<ISeparators> = createSelector(selectConfig, (state) => {
    return state.separators ?? undefined;
});

/**
 * Returns the color palette for dashboard charts.
 *
 * @public
 */
export const selectColorPalette: DashboardSelector<IColorPalette> = createSelector(selectConfig, (state) => {
    return state.colorPalette ?? undefined;
});

/**
 * Returns the object availability configuration for this dashboard.
 *
 * @remarks
 * Only objects that match the availability criteria can appear in selections where user has pick
 * an object to use for some purpose (for instance metric for KPI or date dataset to filter by).
 *
 * @public
 */
export const selectObjectAvailabilityConfig: DashboardSelector<ObjectAvailabilityConfig> = createSelector(
    selectConfig,
    (state) => {
        return state.objectAvailability ?? undefined;
    },
);

/**
 * Returns Mapbox token.
 *
 * @internal
 */
export const selectMapboxToken: DashboardSelector<string | undefined> = createSelector(
    selectConfig,
    (state) => {
        return state.mapboxToken ?? undefined;
    },
);

/**
 * Returns AgGrid token.
 *
 * @internal
 */
export const selectAgGridToken: DashboardSelector<string | undefined> = createSelector(
    selectConfig,
    (state) => {
        return state.agGridToken ?? undefined;
    },
);

/**
 * Returns max zoom level for GeoChart map.
 *
 * @internal
 */
export const selectMaxZoomLevel: DashboardSelector<number | null | undefined> = createSelector(
    selectConfig,
    (state) => {
        return state.maxZoomLevel;
    },
);

/**
 * Returns week start day
 *
 * @internal
 */
export const selectWeekStart: DashboardSelector<WeekStart> = createSelector(selectConfig, (state) =>
    resolveWeekStart(state.settings),
);

/**
 * Returns the CSV delimiter an export uses when it does not set its own, resolved from
 * the workspace and organization settings.
 *
 * @internal
 */
export const selectInheritedCsvDelimiter: DashboardSelector<string> = createSelector(selectConfig, (state) =>
    resolveCsvDelimiter(state.settings),
);

/**
 * Returns whether the Dashboard is executed in read-only mode.
 *
 * @remarks
 * Read-only mode disables any interactions that can alter the backend data.
 *
 * @public
 */
export const selectIsReadOnly: DashboardSelector<boolean> = createSelector(selectConfig, (state) => {
    return state.isReadOnly ?? false;
});

/**
 * Returns whether the Dashboard is executed in embedded context.
 *
 * @remarks
 * In embedded mode, some interactions may be disabled.
 *
 * @public
 */
export const selectIsEmbedded: DashboardSelector<boolean> = createSelector(selectConfig, (state) => {
    return state.isEmbedded ?? false;
});

/**
 * Returns whether the Dashboard is rendered in the export mode.
 * In export mode, some components can be hidden, or rendered differently.
 *
 * @public
 */
export const selectIsExport: DashboardSelector<boolean> = createSelector(selectConfig, (state) => {
    return state.isExport ?? false;
});

/**
 * Returns custom export metadata.
 *
 * @beta
 */
export const selectExportMetadata: DashboardSelector<Record<string, string> | undefined> = createSelector(
    selectConfig,
    (state) => {
        return state.exportMetadata;
    },
);

/**
 * Returns whether the Dashboard is white labeled.
 *
 * @internal
 */
export const selectIsWhiteLabeled: DashboardSelector<boolean> = createSelector(selectConfig, (state) => {
    return state.isWhiteLabeled ?? false;
});

/**
 * Returns whether the default drills configured on the widgets or implicit drills (eg. drill down) are disabled.
 * This option does not affect drilling enabled by drillableItems.
 *
 * @public
 */
export const selectDisableDefaultDrills: DashboardSelector<boolean> = createSelector(
    selectConfig,
    (state) => {
        return state.disableDefaultDrills ?? false;
    },
);

/**
 * Returns whether filter values in drill events should be resolved.
 *
 * @public
 */
export const selectEnableFilterValuesResolutionInDrillEvents: DashboardSelector<boolean> = createSelector(
    selectConfig,
    (state) => {
        return state.enableFilterValuesResolutionInDrillEvents ?? false;
    },
);

/**
 * Returns whether the save as new button is hidden.
 *
 * @internal
 */
export const selectIsSaveAsNewButtonHidden: DashboardSelector<boolean> = createSelector(
    selectConfig,
    (state) => {
        return state.hideSaveAsNewButton ?? false;
    },
);

//
// FEATURE FLAGS
//

/**
 * Returns date format.
 *
 * @public
 */
export const selectDateFormat: DashboardSelector<string | undefined> = createSelector(
    selectConfig,
    (state) => {
        return state.settings?.responsiveUiDateFormat ?? undefined;
    },
);

/**
 * Returns current platform edition.
 *
 * @public
 */
export const selectPlatformEdition: DashboardSelector<PlatformEdition> = createSelector(
    selectConfig,
    (state) => {
        return state.settings?.platformEdition ?? "enterprise";
    },
);

/**
 * Returns whether dashboard-level parameter controls are enabled.
 *
 * @alpha
 */
export const selectEnableParameters: DashboardSelector<boolean> = createSelector(selectConfig, (state) => {
    return state.settings?.enableParameters ?? false;
});

/**
 * Returns whether we should disable the underline in KPIs when they are drillable.
 *
 * @internal
 */
export const selectDisableKpiDashboardHeadlineUnderline: DashboardSelector<boolean> = createSelector(
    selectConfig,
    (state) => {
        return !!(state.settings?.disableKpiDashboardHeadlineUnderline ?? false);
    },
);

/**
 * Returns whether unfinished features are allowed.
 *
 * @internal
 */
export const selectAllowUnfinishedFeatures: DashboardSelector<boolean> = createSelector(
    selectConfig,
    (state) => state.allowUnfinishedFeatures || false,
);

/**
 * Returns whether creating new insight from dashboard is enabled.
 *
 * @internal
 */
export const selectAllowCreateInsightRequest: DashboardSelector<boolean> = createSelector(
    selectConfig,
    (state) => {
        return state.allowCreateInsightRequest ?? false;
    },
);

/**
 * Returns whether the per-visualization permissions are on.
 *
 * @internal
 */
export const selectEnableVisualizationPermissions: DashboardSelector<boolean> = createSelector(
    selectConfig,
    (state) => !!state.settings?.enableVisualizationPermissions,
);

/**
 * Returns whether the dashboard opens visualizations in the embedded Analytical Designer.
 *
 * @alpha
 */
export const selectEnableInsightEditing: DashboardSelector<boolean> = createSelector(
    selectConfig,
    (state) => state.enableInsightEditing ?? false,
);

/**
 * Returns the header actions of the embedded Analytical Designer that the host hides or displays.
 *
 * @internal
 */
export const selectInsightEditorConfig: DashboardSelector<ResolvedDashboardConfig["insightEditorConfig"]> =
    createSelector(selectConfig, (state) => state.insightEditorConfig);

/**
 * Returns whether the dashboard is in AI mode.
 *
 * @internal
 */
export const selectIsAiMode: DashboardSelector<boolean> = createSelector(selectConfig, (state) => {
    return !!state.aiMode;
});

/**
 * Returns whether AI generates the dashboard.
 *
 * @internal
 */
export const selectIsAiGenerating: DashboardSelector<boolean> = createSelector(selectConfig, (state) => {
    return state.aiMode === "generating";
});

/**
 * Returns whether AI is waiting for user input before it can continue.
 *
 * @internal
 */
export const selectIsAiWaiting: DashboardSelector<boolean> = createSelector(selectConfig, (state) => {
    return state.aiMode === "waiting";
});

/**
 * Returns whether AI is building the dashboard with dashboard interaction disabled.
 *
 * @internal
 */
export const selectIsAiBuilding: DashboardSelector<boolean> = createSelector(selectConfig, (state) => {
    return state.aiMode === "building";
});

/**
 * Returns whether AI is generating the dashboard or waiting for user input.
 *
 * @internal
 */
export const selectIsAiLoading: DashboardSelector<boolean> = createSelector(
    selectIsAiGenerating,
    selectIsAiWaiting,
    selectIsAiBuilding,
    (isAiGenerating, isAiWaiting, isAiBuilding) => isAiGenerating || isAiWaiting || isAiBuilding,
);

/**
 * Returns whether dependent filters are enabled.
 *
 * @internal
 */
export const selectIsKPIDashboardDependentFiltersEnabled: DashboardSelector<boolean> = () => true;

/**
 * Returns whether new KD dependent filters are enabled.
 *
 * @internal
 */
export const selectEnableKDDependentFilters: DashboardSelector<boolean> = () => true;

/**
 * Returns whether KD dependent filters are enabled.
 *
 * @internal
 */
export const selectIsKDDependentFiltersEnabled: DashboardSelector<boolean> = createSelector(
    selectEnableKDDependentFilters,
    selectIsKPIDashboardDependentFiltersEnabled,
    (enableKDDependentFilters, isKPIDashboardDependentFiltersEnabled) => {
        return enableKDDependentFilters || isKPIDashboardDependentFiltersEnabled;
    },
);

/**
 * Returns whether share button is hidden.
 *
 * @internal
 */
export const selectIsShareButtonHidden: DashboardSelector<boolean> = createSelector(selectConfig, (state) => {
    return state.hideShareButton ?? false;
});

/**
 * Returns whether the add tab button should be hidden in edit mode.
 *
 * @alpha
 */
export const selectIsAddTabButtonHidden: DashboardSelector<boolean> = createSelector(
    selectConfig,
    (state) => {
        return state.hideAddTabButton ?? false;
    },
);

/**
 * Returns whether cross filtering is disabled by config
 *
 * @internal
 */
export const selectIsDisabledCrossFiltering: DashboardSelector<boolean> = createSelector(
    selectConfig,
    (state) => {
        return state.disableCrossFiltering ?? false;
    },
);

/**
 * Returns whether kda is disabled by config
 *
 * @internal
 */
export const selectIsDisabledKda: DashboardSelector<boolean> = createSelector(selectConfig, () => {
    //TODO: SHA Connect to dashboard config
    return false;
});

/**
 * Returns whether user filter reset is disabled by config
 *
 * @internal
 */
export const selectIsDisableUserFilterReset: DashboardSelector<boolean> = createSelector(
    selectConfig,
    (state) => {
        return state.disableUserFilterReset ?? false;
    },
);

/**
 * Returns whether the unrelated data datasets are shown.
 *
 * @internal
 */
export const selectEnableUnavailableItemsVisibility: DashboardSelector<boolean> = createSelector(
    selectConfig,
    (state) => {
        return state.settings?.showHiddenCatalogItems ?? false;
    },
);

/**
 * Returns whether attribute filter displays duplicated values when filter uses secondary label value.
 *
 * @internal
 */
export const selectEnableImmediateAttributeFilterDisplayAsLabelMigration: DashboardSelector<boolean> =
    createSelector(selectConfig, (state) => {
        return state.settings?.enableImmediateAttributeFilterDisplayAsLabelMigration ?? false;
    });

/**
 * Returns whether computed attributes are enabled. When on, computed attributes are loaded into
 * the dashboard catalog and offered wherever an attribute can be picked (e.g. attribute filters).
 *
 * Unlike most config selectors this one tolerates an uninitialized config and answers false: it
 * is read by the KDA dialog, which can render (e.g. from the chatbot) while its dashboard store
 * is still initializing.
 *
 * @alpha
 */
export const selectEnableComputedAttributes: DashboardSelector<boolean> = createSelector(
    selectSelf,
    (configState) => {
        return configState.config?.settings?.enableComputedAttributes ?? false;
    },
);

/**
 * Returns whether measure value (numeric) filter is enabled in dashboards.
 *
 * @alpha
 */
export const selectEnableMeasureValueFilterKD: DashboardSelector<boolean> = createSelector(
    selectConfig,
    (state) => {
        return state.settings?.enableMeasureValueFilterKD ?? true;
    },
);

const AVAILABLE_ATTRIBUTE_FILTER_SELECTION_TYPES: AttributeFilterAvailableSelectionType[] = [
    "elements",
    "arbitrary",
    "match",
];

/**
 * Returns available attribute filter modes.
 *
 * @alpha
 */
export const selectAvailableAttributeFilterSelectionTypes: DashboardSelector<
    AttributeFilterAvailableSelectionType[]
> = () => AVAILABLE_ATTRIBUTE_FILTER_SELECTION_TYPES;

/**
 * Returns whether semantic search is enabled.
 *
 * @internal
 */
export const selectEnableSemanticSearch: DashboardSelector<boolean> = createSelector(
    selectConfig,
    (state) => {
        return state.settings?.enableSemanticSearch ?? false;
    },
);

/**
 * Returns whether smart search in catalog is enabled.
 *
 * @internal
 */
export const selectEnableCatalogSmartSearchResults: DashboardSelector<boolean> = createSelector(
    selectConfig,
    (state) => {
        return state.settings?.enableCatalogSmartSearchResults ?? false;
    },
);

/**
 * Returns dashboard focus object.
 *
 * @beta
 */
export const selectFocusObject: DashboardSelector<IDashboardFocusObject> = createSelector(
    selectConfig,
    (state) => {
        return state.focusObject ?? {};
    },
);

/**
 * Returns whether open automation on load is enabled.
 *
 * @internal
 */
export const selectOpenAutomationOnLoad: DashboardSelector<boolean> = createSelector(
    selectConfig,
    (state) => {
        return state.openAutomationOnLoad ?? false;
    },
);

/**
 * Returns whether anomaly detection alert is enabled.
 *
 * @internal
 */
export const selectEnableAnomalyDetectionAlert: DashboardSelector<boolean> = createSelector(
    selectConfig,
    (state) => {
        return state.settings?.enableAnomalyDetectionAlert ?? false;
    },
);

/**
 *
 *
 * @internal
 */
export const selectEnableDashboardTabularExport: DashboardSelector<boolean> = createSelector(
    selectConfig,
    (state) => {
        return state.settings?.enableDashboardTabularExport ?? false;
    },
);

/**
 *
 *
 * @internal
 */
export const selectEnableOrchestratedTabularExports: DashboardSelector<boolean> = createSelector(
    selectConfig,
    (state) => {
        return state.settings?.enableOrchestratedTabularExports ?? false;
    },
);

/**
 * Returns whether dynamic height of the dashboard section description fields in dashboard edit mode is enabled.
 *
 * @internal
 */
export const selectEnableDashboardDescriptionDynamicHeight: DashboardSelector<boolean> = createSelector(
    selectConfig,
    (state) => {
        return state.settings?.enableDashboardDescriptionDynamicHeight ?? false;
    },
);

/**
 * @internal
 */
export const selectEnableSlideshowExports: DashboardSelector<boolean> = createSelector(
    selectConfig,
    (state) => {
        return state.settings?.enableSlidesExport ?? false;
    },
);

/**
 * @internal
 */
export const selectEnableExportTemplateSelection: DashboardSelector<boolean> = createSelector(
    selectConfig,
    (state) => {
        return state.settings?.enableExportTemplateSelection ?? true;
    },
);

/**
 * Returns whether rich text widget filter configuration is enabled.
 *
 * @alpha
 */
export const selectEnableRichTextWidgetFilterConfiguration: DashboardSelector<boolean> = createSelector(
    selectConfig,
    (state) => {
        return state.settings?.enableRichTextWidgetFilterConfiguration ?? false;
    },
);

/**
 * Returns whether dashboard-level date dataset configuration for section headers is enabled.
 *
 * @alpha
 */
export const selectEnableDashboardSectionHeadersDateDataSet: DashboardSelector<boolean> = createSelector(
    selectConfig,
    (state) => {
        return state.settings?.enableDashboardSectionHeadersDateDataSet ?? false;
    },
);

/**
 * Setting of dashboard filters apply mode. The value is resolved in the following order:
 * If set on workspace level, workspace setting is used.
 * If not set on workspace level, organization setting is used.
 * If none of them are set, INDIVIDIAL mode is default.
 * @alpha
 */
export const selectDashboardFiltersApplyMode: DashboardSelector<DashboardFiltersApplyMode> = createSelector(
    selectConfig,
    (state) => {
        return state.settings?.dashboardFiltersApplyMode ?? { mode: "INDIVIDUAL" };
    },
);

/**
 * Setting set to ALL_AT_ONCE
 * @internal
 */
export const selectIsApplyFiltersAllAtOnceEnabledAndSet: DashboardSelector<boolean> = createSelector(
    selectDashboardFiltersApplyMode,
    (dashboardFiltersApplyMode) => {
        return dashboardFiltersApplyMode.mode === "ALL_AT_ONCE";
    },
);

/**
 * @internal
 */
export const selectEnableExecutionCancelling: DashboardSelector<boolean> = createSelector(
    selectConfig,
    (state) => {
        return state.settings?.enableExecutionCancelling ?? false;
    },
);

/**
 * Returns whether snapshot export accessibility is enabled.
 *
 * @internal
 */
export const selectEnableSnapshotExportAccessibility: DashboardSelector<boolean> = createSelector(
    selectConfig,
    (state) => {
        return Boolean(state.settings?.enableSnapshotExportAccessibility);
    },
);

/**
 * Returns whether the early loading export status signal in export mode is enabled.
 *
 * @internal
 */
export const selectEnableExportTimeoutFix: DashboardSelector<boolean> = createSelector(
    selectConfig,
    (state) => {
        return Boolean(state.settings?.enableExportTimeoutFix);
    },
);

/**
 * Selector for the export to document storage and send scheduled exports to notification channels feature flag
 *
 * @internal
 */
export const selectEnableExportToDocumentStorage: DashboardSelector<boolean> = createSelector(
    selectConfig,
    (state) => {
        return Boolean(state.settings?.enableExportToDocumentStorage);
    },
);

/**
 * Selector for the Amazon S3 notification channels feature flag
 *
 * @internal
 */
export const selectEnableS3NotificationChannel: DashboardSelector<boolean> = createSelector(
    selectConfig,
    (state) => {
        return Boolean(state.settings?.enableS3NotificationChannel);
    },
);

/**
 * Returns the external recipient from the dashboard config
 *
 * @internal
 */
export const selectExternalRecipient: DashboardSelector<string | undefined> = createSelector(
    selectConfig,
    (state) => {
        return state.externalRecipient;
    },
);

/**
 * Returns whether notification channel identifiers are enabled.
 *
 * @internal
 */
export const selectEnableNotificationChannelIdentifiers: DashboardSelector<boolean> = createSelector(
    selectConfig,
    (state) => {
        return Boolean(state.settings?.enableNotificationChannelIdentifiers);
    },
);

/**
 * Selector for the dashboard share link in the share dialog feature flag
 *
 * @internal
 */
export const selectEnableDashboardShareDialogLink: DashboardSelector<boolean> = createSelector(
    selectConfig,
    (state) => {
        return Boolean(state.settings?.enableDashboardShareDialogLink);
    },
);

/**
 * Selector for the dashboard object availability (OLP partial rendering) feature flag
 *
 * @internal
 */
export const selectEnableDashboardPartialRendering: DashboardSelector<boolean> = createSelector(
    selectConfig,
    (state) => {
        return Boolean(state.settings?.enableDashboardPartialRendering);
    },
);

/**
 * Selector for the alert once per interval feature flag
 *
 * @internal
 */
export const selectEnableAlertOncePerInterval: DashboardSelector<boolean> = createSelector(
    selectConfig,
    (state) => {
        return Boolean(state.settings?.enableAlertOncePerInterval);
    },
);

/**
 * Selector for the automation evaluation mode feature flag
 *
 * @internal
 */
export const selectEnableAutomationEvaluationMode: DashboardSelector<boolean> = createSelector(
    selectConfig,
    (state) => {
        return Boolean(state.settings?.enableAutomationEvaluationMode);
    },
);

/**
 * Selector for the feature flag of several attachments in one scheduled export
 *
 * @internal
 */
export const selectEnableScheduledExportMultipleAttachments: DashboardSelector<boolean> = createSelector(
    selectConfig,
    (state) => {
        return Boolean(state.settings?.enableScheduledExportMultipleAttachments);
    },
);

/**
 * Selector for the snapshot export feature flag
 *
 * @internal
 */
export const selectEnableSnapshotExport: DashboardSelector<boolean> = createSelector(
    selectConfig,
    (state) => {
        return state.settings?.enableSnapshotExport ?? true;
    },
);

/**
 * Selector for the accessible mode feature flag
 *
 * @internal
 */
export const selectEnableAccessibilityMode: DashboardSelector<boolean> = createSelector(
    selectConfig,
    (state) => {
        return Boolean(state.settings?.enableAccessibilityMode);
    },
);

/**
 * Returns the timeout to use when polling for export results (in milliseconds).
 *
 * @alpha
 */
export const selectExportResultPollingTimeout: DashboardSelector<number | undefined> = createSelector(
    selectConfig,
    (state) => {
        if (state.settings?.exportResultPollingTimeoutSeconds) {
            return state.settings.exportResultPollingTimeoutSeconds * 1000;
        }
        return undefined;
    },
);

/**
 * Selects whether drill to URL is enabled by default.
 * Works with ENABLE_DRILL_TO_URL_BY_DEFAULT setting type.
 * Can be overridden by insight config.
 *
 * @alpha
 */
export const selectEnableDrillToUrlByDefault: DashboardSelector<boolean> = createSelector(
    selectConfig,
    (state) => {
        return state.settings?.enableDrillToUrlByDefault ?? false;
    },
);

/**
 * Returns whether fiscal calendars feature flag is enabled.
 *
 * @alpha
 */
export const selectEnableFiscalCalendars: DashboardSelector<boolean> = createSelector(
    selectConfig,
    (state) => {
        return state.settings?.enableFiscalCalendars ?? true;
    },
);

/**
 * Returns whether second-level date granularities are enabled.
 *
 * @alpha
 */
export const selectEnableSecondGranularities: DashboardSelector<boolean> = createSelector(
    selectConfig,
    (state) => {
        return state.settings?.enableSecondGranularities ?? true;
    },
);

/**
 * Returns the active calendars configuration from workspace settings.
 * Controls which calendar types (standard/fiscal) are available.
 *
 * @alpha
 */
export const selectActiveCalendars: DashboardSelector<IActiveCalendars | undefined> = createSelector(
    selectConfig,
    selectEnableFiscalCalendars,
    (state, ffEnabled) => {
        const activeCalendars = state.settings?.activeCalendars;
        if (!ffEnabled) {
            return activeCalendars ? { ...activeCalendars, fiscal: false } : undefined;
        }
        if (!activeCalendars) {
            return undefined;
        }
        // If no calendar type is enabled, default to standard
        const hasAnyCalendarEnabled = Object.entries(activeCalendars).some(([_, value]) => value === true);
        if (!hasAnyCalendarEnabled) {
            return { ...activeCalendars, standard: true };
        }
        return activeCalendars;
    },
);

/**
 * Returns whether dashboard filter group feature is enabled.
 *
 * @alpha
 */
export const selectEnableDashboardFilterGroups: DashboardSelector<boolean> = createSelector(
    selectConfig,
    (state) => {
        return state.settings?.enableDashboardFilterGroups ?? true;
    },
);

/**
 * Returns whether visualization filtering by tags is enabled.
 *
 * @internal
 */
export const selectEnableVisualizationFilteringByTags: DashboardSelector<boolean> = createSelector(
    selectConfig,
    (state) => {
        return state.settings?.enableVisualizationFilteringByTags ?? false;
    },
);

/**
 * Returns whether the dashboard density setting is enabled.
 *
 * @internal
 */
export const selectEnableDashboardDensitySetting: DashboardSelector<boolean> = createSelector(
    selectConfig,
    (state) => {
        return state.settings?.enableDashboardDensitySetting ?? false;
    },
);

/**
 * Returns whether end users may change the timezone in Analytical Designer and, by default, on dashboards.
 *
 * @alpha
 */
export const selectEnableTimezoneChange: DashboardSelector<boolean> = createSelector(
    selectConfig,
    (state) => {
        return state.settings?.enableTimezoneChange ?? false;
    },
);

/**
 * Returns whether dashboard persistent filters across tabs feature flag is enabled.
 *
 * @alpha
 */
export const selectEnableDashboardPersistentFiltersAcrossTabs: DashboardSelector<boolean> = createSelector(
    selectConfig,
    (state) => {
        return state.settings?.enableDashboardPersistentFiltersAcrossTabs ?? false;
    },
);
