// (C) 2019-2026 GoodData Corporation

import stringify from "json-stable-stringify";

import {
    DEFAULT_ABSOLUTE_DATE_FILTER_GRANULARITIES,
    type IAbsoluteDateFilterPreset,
    type IDashboardDateFilterConfig,
    type IDateFilterConfig,
    type IRelativeDateFilterPreset,
} from "@gooddata/sdk-model";
import { _uniqBy } from "@gooddata/util";

import { sanitizeDateFilterOption } from "./sanitization.js";

type NonArrayFilterOptionKey = "absoluteForm" | "relativeForm" | "allTime" | "emptyValues";

type DashboardConfigMerger = (
    dashboardConfig: IDashboardDateFilterConfig,
) => (projectConfig: IDateFilterConfig) => IDateFilterConfig;

/**
 * Merges presets so that presets that are semantically unique are de-duplicated.
 */
const mergePresets = <T extends IAbsoluteDateFilterPreset | IRelativeDateFilterPreset>(
    projectPresets: T[],
    dashboardPresets: T[],
): T[] => {
    const merged = [...(projectPresets || []), ...(dashboardPresets || [])].map(sanitizeDateFilterOption);

    return _uniqBy(merged, stringify);
};

const addPresets: DashboardConfigMerger = (dashboardConfig) => (projectConfig) => {
    if (!dashboardConfig.addPresets) {
        return projectConfig;
    }

    const absolutePresets = mergePresets(
        projectConfig?.absolutePresets ?? [],
        dashboardConfig.addPresets?.absolutePresets ?? [],
    );
    const relativePresets = mergePresets(
        projectConfig?.relativePresets ?? [],
        dashboardConfig.addPresets?.relativePresets ?? [],
    );

    return {
        ...projectConfig,
        ...(absolutePresets.length ? { absolutePresets } : null),
        ...(relativePresets.length ? { relativePresets } : null),
    };
};

const hideNonArrayOptionType =
    (key: NonArrayFilterOptionKey): DashboardConfigMerger =>
    (dashboardConfig) =>
    (projectConfig) => {
        const configKey = projectConfig[key];

        if (!configKey) {
            return projectConfig;
        }

        if (!configKey.visible || !dashboardConfig.hideOptions) {
            return projectConfig;
        }

        return dashboardConfig.hideOptions?.includes(configKey.localIdentifier)
            ? {
                  ...projectConfig,
                  [key]: {
                      ...projectConfig[key],
                      visible: false,
                  },
              }
            : projectConfig;
    };

const hideAllTime = hideNonArrayOptionType("allTime");

const hideEmptyValues = hideNonArrayOptionType("emptyValues");

const hideAbsoluteForm = hideNonArrayOptionType("absoluteForm");

const hideRelativeForm = hideNonArrayOptionType("relativeForm");

const shouldHideRelativePreset = (
    preset: IRelativeDateFilterPreset,
    dashboardConfig: IDashboardDateFilterConfig,
): boolean => {
    const hideForGranularity = dashboardConfig.hideGranularities?.includes(preset.granularity);
    const hideForId = dashboardConfig.hideOptions?.includes(preset.localIdentifier);

    return hideForGranularity || hideForId || false;
};

const hideAbsolutePresets: DashboardConfigMerger = (dashboardConfig) => (projectConfig) => {
    if (!projectConfig.absolutePresets?.length || !dashboardConfig.hideOptions) {
        return projectConfig;
    }

    const absolutePresets = projectConfig.absolutePresets.map((preset) =>
        dashboardConfig.hideOptions?.includes(preset.localIdentifier)
            ? {
                  ...preset,
                  visible: false,
              }
            : preset,
    );

    return {
        ...projectConfig,
        absolutePresets,
    };
};

const hideRelativePresets: DashboardConfigMerger = (dashboardConfig) => (projectConfig) => {
    const canDashboardConfigHideRelativePreset =
        dashboardConfig.hideOptions || dashboardConfig.hideGranularities;

    if (!projectConfig.relativePresets?.length || !canDashboardConfigHideRelativePreset) {
        return projectConfig;
    }

    const relativePresets = projectConfig.relativePresets.map((preset) =>
        shouldHideRelativePreset(preset, dashboardConfig)
            ? {
                  ...preset,
                  visible: false,
              }
            : preset,
    );

    return {
        ...projectConfig,
        relativePresets,
    };
};

const hideRelativeFormGranularities: DashboardConfigMerger = (dashboardConfig) => (projectConfig) => {
    if (!projectConfig.relativeForm?.visible || !dashboardConfig.hideGranularities) {
        return projectConfig;
    }

    const granularities = projectConfig.relativeForm.availableGranularities.filter(
        (granularity) => !(dashboardConfig.hideGranularities?.includes(granularity) ?? false),
    );

    const { relativeForm, ...projectConfigWithoutRelativeForm } = projectConfig;

    return granularities.length > 0
        ? {
              ...projectConfig,
              relativeForm: {
                  ...relativeForm,
                  availableGranularities: granularities,
              },
          }
        : projectConfigWithoutRelativeForm;
};

const hideAbsoluteFormGranularities: DashboardConfigMerger = (dashboardConfig) => (projectConfig) => {
    if (
        !projectConfig.absoluteForm?.visible ||
        !projectConfig.absoluteForm.availableGranularities?.length ||
        !dashboardConfig.hideGranularities
    ) {
        return projectConfig;
    }

    const granularities = projectConfig.absoluteForm.availableGranularities.filter(
        (granularity) => !(dashboardConfig.hideGranularities?.includes(granularity) ?? false),
    );

    const { absoluteForm, ...projectConfigWithoutAbsoluteForm } = projectConfig;

    return granularities.length > 0
        ? {
              ...projectConfig,
              absoluteForm: {
                  ...absoluteForm,
                  availableGranularities: granularities,
              },
          }
        : projectConfigWithoutAbsoluteForm;
};

/**
 * Establishes the absolute form's granularity baseline from the feature flag, before any dashboard-level
 * merging happens.
 *
 * TODO: MC-5360: Backend doesn't support absolute form granularities yet. Therefore, we are using the
 * granularities from the relative form as a temporary solution. This should be replaced in the future.
 *
 * @param config - date filter config
 * @param isAbsoluteDateFilterGranularityEnabled - whether the absolute date filter granularity feature is enabled
 * @param isWeekEnabled - whether the week granularity is offered
 */
export function deriveAbsoluteFormGranularitiesFromRelativeForm(
    config: IDateFilterConfig,
    isAbsoluteDateFilterGranularityEnabled: boolean,
    isWeekEnabled: boolean,
): IDateFilterConfig {
    if (!isAbsoluteDateFilterGranularityEnabled || !config.absoluteForm) {
        return config;
    }

    const relativeGranularities = config.relativeForm?.availableGranularities ?? [];
    const availableGranularities = DEFAULT_ABSOLUTE_DATE_FILTER_GRANULARITIES.filter(
        (granularity) =>
            relativeGranularities.includes(granularity) &&
            (isWeekEnabled || granularity !== "GDC.time.week_us"),
    );

    return {
        ...config,
        absoluteForm: {
            ...config.absoluteForm,
            availableGranularities,
        },
    };
}

/**
 * Merges the date filter config with the dashboard-level overrides. The overrides may hide some presets
 * or add custom presets. This function addresses all that and returns the final merged Date Filter Config.
 *
 * @param config - date filter config
 * @param dashboardOverrides - dashboard-level overrides.
 */
export function mergeDateFilterConfigs(
    config: IDateFilterConfig,
    dashboardOverrides: IDashboardDateFilterConfig,
): IDateFilterConfig {
    return [
        addPresets(dashboardOverrides),
        hideAllTime(dashboardOverrides),
        hideEmptyValues(dashboardOverrides),
        hideAbsoluteForm(dashboardOverrides),
        hideAbsoluteFormGranularities(dashboardOverrides),
        hideRelativeForm(dashboardOverrides),
        hideRelativeFormGranularities(dashboardOverrides),
        hideAbsolutePresets(dashboardOverrides),
        hideRelativePresets(dashboardOverrides),
    ].reduce((acc, fn) => fn(acc), config);
}
