// (C) 2023-2026 GoodData Corporation

import { createSelector } from "@reduxjs/toolkit";

import {
    type DashboardAttributeFilterConfigMode,
    DashboardAttributeFilterConfigModeValues,
    type DashboardAttributeFilterSelectionType,
    type IDashboardAttributeFilterConfig,
    type ObjRef,
} from "@gooddata/sdk-model";

import { selectIsInEditMode } from "../../renderMode/renderModeSelectors.js";
import { type DashboardSelector } from "../../types.js";
import { selectActiveTabLocalIdentifier, selectTabs } from "../tabsSelectors.js";
import { DEFAULT_TAB_ID } from "../tabsState.js";

const selectTabsArray = createSelector(selectTabs, (tabs) => [...(tabs ?? [])]);

/**
 * Returns attribute filter config overrides keyed by tab identifier.
 *
 * @internal
 */
export const selectAttributeFilterConfigsOverridesByTab: DashboardSelector<
    Record<string, IDashboardAttributeFilterConfig[]>
> = createSelector(selectTabsArray, (tabs) => {
    if (!tabs.length) {
        return {};
    }

    return tabs.reduce<Record<string, IDashboardAttributeFilterConfig[]>>((acc, tab) => {
        const identifier = tab.localIdentifier ?? DEFAULT_TAB_ID;
        acc[identifier] = tab.attributeFilterConfigs?.attributeFilterConfigs ?? [];
        return acc;
    }, {});
});

/**
 * Returns attribute filter configs that is specified on the loaded dashboard.
 *
 * The dashboard-level attribute filter configuration MAY contain overrides and additional configuration to apply
 * on top of the workspace-level attribute filter config. If the dashboard-level overrides are not specified, then
 * the workspace-level config should be taken as-is.
 *
 * @alpha
 */
export const selectAttributeFilterConfigsOverrides: DashboardSelector<IDashboardAttributeFilterConfig[]> =
    createSelector(
        selectAttributeFilterConfigsOverridesByTab,
        selectActiveTabLocalIdentifier,
        (overridesByTab, activeTabId) => {
            if (!overridesByTab || Object.keys(overridesByTab).length === 0) {
                return [];
            }

            const resolvedActiveTabId = activeTabId ?? Object.keys(overridesByTab)[0];

            return overridesByTab[resolvedActiveTabId] ?? [];
        },
    );

/**
 * Get a map of attribute filter modes directly from dashboard attribute filter configurations.
 *
 * @alpha
 */
export const selectAttributeFilterConfigsModeMap: DashboardSelector<
    Map<string, DashboardAttributeFilterConfigMode>
> = createSelector(selectAttributeFilterConfigsOverrides, (attributeFilterConfigs) => {
    return attributeFilterConfigs.reduce((map, config) => {
        map.set(config.localIdentifier, config.mode ?? DashboardAttributeFilterConfigModeValues.ACTIVE);
        return map;
    }, new Map());
});

/**
 * Get a map of attribute filter modes based on the current screen mode (edit or view).
 *
 * @remarks
 * The mode will always be active in edit mode; otherwise, the mode is taken from the dashboard attribute filter.
 *
 * @alpha
 */
export const selectEffectiveAttributeFiltersModeMap: DashboardSelector<
    Map<string, DashboardAttributeFilterConfigMode>
> = createSelector(
    selectIsInEditMode,
    selectAttributeFilterConfigsOverrides,
    (isInEditMode, attributeFilterConfigs) => {
        return attributeFilterConfigs.reduce((map, config) => {
            const mode =
                isInEditMode || !config.mode ? DashboardAttributeFilterConfigModeValues.ACTIVE : config.mode;
            map.set(config.localIdentifier, mode);
            return map;
        }, new Map());
    },
);

/**
 * Get a map of attribute filter displayAsLabels
 *
 * @alpha
 */
export const selectAttributeFilterConfigsDisplayAsLabelMap: DashboardSelector<Map<string, ObjRef>> =
    createSelector(selectAttributeFilterConfigsOverrides, (attributeFilterConfigs) => {
        return attributeFilterConfigs.reduce((map, config) => {
            map.set(config.localIdentifier, config.displayAsLabel);
            return map;
        }, new Map());
    });

/**
 * Get a map of attribute filter displayAsLabels keyed by tab identifier.
 *
 * @internal
 */
export const selectAttributeFilterConfigsDisplayAsLabelMapByTab: DashboardSelector<
    Record<string, Map<string, ObjRef>>
> = createSelector(selectAttributeFilterConfigsOverridesByTab, (overridesByTab) => {
    const result: Record<string, Map<string, ObjRef>> = {};

    for (const [tabId, configs] of Object.entries(overridesByTab)) {
        result[tabId] = configs.reduce((map, config) => {
            map.set(config.localIdentifier, config.displayAsLabel);
            return map;
        }, new Map());
    }

    return result;
});

/**
 * Get a map of attribute filter modes keyed by tab identifier.
 *
 * @remarks
 * Returns a record where each key is a tab identifier and the value is a Map of attribute filter modes
 * for that tab. Useful when you need to access filter modes for all tabs at once.
 *
 * @internal
 */
export const selectAttributeFilterConfigsModeMapByTab: DashboardSelector<
    Record<string, Map<string, DashboardAttributeFilterConfigMode>>
> = createSelector(selectAttributeFilterConfigsOverridesByTab, (overridesByTab) => {
    const result: Record<string, Map<string, DashboardAttributeFilterConfigMode>> = {};

    for (const [tabId, configs] of Object.entries(overridesByTab)) {
        result[tabId] = configs.reduce((map, config) => {
            map.set(config.localIdentifier, config.mode ?? DashboardAttributeFilterConfigModeValues.ACTIVE);
            return map;
        }, new Map<string, DashboardAttributeFilterConfigMode>());
    }

    return result;
});

/**
 * Get a map of attribute filter selection types keyed by tab identifier.
 *
 * @remarks
 * Returns a record where each key is a tab identifier and the value is a Map of attribute filter
 * `selectionType` values for that tab. Use when rendering filters for a specific tab (not only the active one).
 *
 * @internal
 */
export const selectAttributeFilterConfigsSelectionTypeMapByTab: DashboardSelector<
    Record<string, Map<string, DashboardAttributeFilterSelectionType | undefined>>
> = createSelector(selectAttributeFilterConfigsOverridesByTab, (overridesByTab) => {
    const result: Record<string, Map<string, DashboardAttributeFilterSelectionType | undefined>> = {};

    for (const [tabIdentifier, configs] of Object.entries(overridesByTab)) {
        result[tabIdentifier] = configs.reduce((map, config) => {
            map.set(config.localIdentifier, config.selectionType);
            return map;
        }, new Map<string, DashboardAttributeFilterSelectionType | undefined>());
    }

    return result;
});

/**
 * Get a map of attribute filter available modes from dashboard attribute filter configurations.
 *
 * @internal
 */
export const selectAttributeFilterConfigsSelectionTypeMap: DashboardSelector<
    Map<string, DashboardAttributeFilterSelectionType | undefined>
> = createSelector(selectAttributeFilterConfigsOverrides, (attributeFilterConfigs) => {
    return attributeFilterConfigs.reduce((map, config) => {
        map.set(config.localIdentifier, config.selectionType);
        return map;
    }, new Map<string, DashboardAttributeFilterSelectionType | undefined>());
});
