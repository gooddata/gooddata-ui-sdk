// (C) 2021-2026 GoodData Corporation

import { type SagaIterator } from "redux-saga";
import { all, call, put } from "redux-saga/effects";

import { type IDateFilterConfigsQueryResult, type IUserWorkspaceSettings } from "@gooddata/sdk-backend-spi";
import {
    type IColorPalette,
    type IDateFilterConfig,
    type ISeparators,
    type ISettings,
} from "@gooddata/sdk-model";
import { type ILocale, resolveLocale } from "@gooddata/sdk-ui";

import { defaultDateFilterConfig } from "../../../../_staging/dateFilterConfig/defaultConfig.js";
import {
    FallbackToDefault,
    getValidDateFilterConfig,
    validateDateFilterConfig,
} from "../../../../_staging/dateFilterConfig/validation.js";
import { stripUserAndWorkspaceProps } from "../../../../_staging/settings/conversion.js";
import { type InitializeDashboard } from "../../../commands/dashboard.js";
import { tabsActions } from "../../../store/tabs/index.js";
import {
    type DashboardConfig,
    type DashboardContext,
    type ResolvedDashboardConfig,
    isResolvedConfig,
} from "../../../types/commonTypes.js";
import { type PromiseFnReturnType } from "../../../types/sagas.js";
import { loadAutomationsData } from "../common/loadAutomationsData.js";

import { type ILoadedCatalog, loadCatalog } from "./loadCatalog.js";
import { onDateFilterConfigValidationError } from "./onDateFilterConfigValidationError.js";
import { sanitizeUnfinishedFeatureSettings } from "./sanitizeUnfinishedFeatureSettings.js";

function loadDateFilterConfig({
    backend,
    workspace,
}: DashboardContext): Promise<IDateFilterConfigsQueryResult | undefined> {
    return backend
        .workspace(workspace)
        .dateFilterConfigs()
        .withLimit(1)
        .query()
        .catch((e) => {
            console.warn(
                "An error has occurred while loading date filter config. Will fall back to default date filter config.",
                e,
            );

            return undefined;
        });
}

function loadSettingsForCurrentUser({
    backend,
    workspace,
}: DashboardContext): Promise<IUserWorkspaceSettings> {
    return backend.workspace(workspace).settings().getSettingsForCurrentUser();
}

///
async function loadCustomDateFilterConfig({
    backend,
    workspace,
}: DashboardContext): Promise<IDateFilterConfig | undefined> {
    const customDateFilterConfig = await backend
        .workspace(workspace)
        .dateFilterConfigs()
        .withLimit(1)
        .queryCustomDateFilterConfig();

    if (!customDateFilterConfig.items[0]) {
        return undefined;
    }

    const configValidation = validateDateFilterConfig(customDateFilterConfig.items[0]);

    const validConfig = !FallbackToDefault.includes(configValidation);

    return validConfig ? customDateFilterConfig.items[0] : undefined;
}

function loadColorPalette({ backend, workspace }: DashboardContext): Promise<IColorPalette> {
    return backend.workspace(workspace).styling().getColorPalette();
}

function* resolveDateFilterConfig(ctx: DashboardContext, config: DashboardConfig, cmd: InitializeDashboard) {
    if (config.dateFilterConfig) {
        return config.dateFilterConfig;
    } else if (config?.settings?.dateFilterConfig) {
        return config.settings.dateFilterConfig;
    }

    const customDateFilterConfig: PromiseFnReturnType<typeof loadCustomDateFilterConfig> = yield call(
        loadCustomDateFilterConfig,
        ctx,
    );

    if (customDateFilterConfig) {
        return customDateFilterConfig;
    } else {
        const result: PromiseFnReturnType<typeof loadDateFilterConfig> = yield call(
            loadDateFilterConfig,
            ctx,
        );

        if ((result?.totalCount ?? 0) > 1) {
            yield call(onDateFilterConfigValidationError, ctx, "TOO_MANY_CONFIGS", cmd.correlationId);
        }

        const firstConfig = result?.items[0];

        if (!firstConfig) {
            yield call(onDateFilterConfigValidationError, ctx, "NO_CONFIG", cmd.correlationId);
        }

        return result?.items[0] ?? defaultDateFilterConfig;
    }
}

type UserSettings = {
    locale: ILocale;
    separators: ISeparators;
    settings: ISettings;
};

/**
 * Resolves locale, separators and settings.
 *
 * When the config specifies all three, the backend is not called and `config.settings` replace the backend
 * settings entirely. Otherwise `config.settings` are merged over the backend settings.
 */
function resolveUserSettings(ctx: DashboardContext, config: DashboardConfig): Promise<UserSettings> {
    if (config.settings && config.locale && config.separators) {
        return Promise.resolve({
            locale: config.locale,
            separators: config.separators,
            settings: config.settings,
        });
    }

    return loadSettingsForCurrentUser(ctx).then((res) => ({
        locale: config.locale ?? resolveLocale(res.locale),
        separators: config.separators ?? res.separators,
        settings: { ...stripUserAndWorkspaceProps(res), ...config.settings },
    }));
}

function resolveColorPalette(ctx: DashboardContext, config: DashboardConfig): Promise<IColorPalette> {
    if (config.colorPalette) {
        return Promise.resolve(config.colorPalette);
    }

    return loadColorPalette(ctx);
}

/**
 * Loads all essential dashboard configuration from the backend if needed. The load command may specify their
 * own inline config - if that is the case the config is bounced back immediately. Otherwise, the necessary
 * backend queries and post-processing is done.
 */
export function* resolveDashboardConfig(
    ctx: DashboardContext,
    cmd: InitializeDashboard,
): SagaIterator<ResolvedDashboardConfig> {
    const {
        payload: { config = {} },
    } = cmd;

    yield put(tabsActions.clearDateFilterConfigValidationWarning());

    if (isResolvedConfig(config)) {
        /*
         * Config coming in props is fully specified. There is nothing to do. Bail out immediately.
         * No backend settings are loaded, so `config.settings` are the only settings in effect.
         */
        if (config.allowUnfinishedFeatures || !config.settings) {
            return applyConfigDefaults(config);
        }
        return {
            ...applyConfigDefaults(config),
            settings: sanitizeUnfinishedFeatureSettings(config.settings),
        };
    }

    /*
     * Resolve the config values. The resolve* functions will take value from config if it is defined,
     * otherwise they will obtain the config from backend.
     *
     * Note: the user settings include locale, separators and the ISettings that should be in effect
     * for the current user in the context of the workspace.
     */

    const [dateFilterConfig, settings, colorPalette]: [
        PromiseFnReturnType<typeof resolveDateFilterConfig>,
        PromiseFnReturnType<typeof resolveUserSettings>,
        PromiseFnReturnType<typeof resolveColorPalette>,
    ] = yield all([
        call(resolveDateFilterConfig, ctx, config, cmd),
        call(resolveUserSettings, ctx, config),
        call(resolveColorPalette, ctx, config),
    ]);

    const [validDateFilterConfig, configValidation] = getValidDateFilterConfig(
        dateFilterConfig,
        settings.settings,
    );

    if (configValidation !== "Valid") {
        yield call(onDateFilterConfigValidationError, ctx, configValidation, cmd.correlationId);
    }

    const configWithDefaults = applyConfigDefaults(config);

    return {
        ...configWithDefaults,
        locale: settings.locale,
        separators: settings.separators,
        dateFilterConfig: validDateFilterConfig,
        settings: configWithDefaults.allowUnfinishedFeatures
            ? settings.settings
            : sanitizeUnfinishedFeatureSettings(settings.settings),
        colorPalette,
        // Prefer explicit config tokens, otherwise fall back to tokens available in backend settings
        mapboxToken: config.mapboxToken ?? (settings.settings?.["mapboxToken"] as string | undefined),
        agGridToken: config.agGridToken ?? (settings.settings?.["agGridToken"] as string | undefined),
        maxZoomLevel:
            config.maxZoomLevel === undefined
                ? (settings.settings?.maxZoomLevel as number | null | undefined)
                : config.maxZoomLevel,
        isWhiteLabeled: config.isWhiteLabeled ?? settings.settings?.whiteLabeling?.enabled ?? false,
    };
}

const CONFIG_DEFAULTS: Required<
    Pick<
        DashboardConfig,
        | "objectAvailability"
        | "isReadOnly"
        | "isEmbedded"
        | "isExport"
        | "isWhiteLabeled"
        | "disableDefaultDrills"
        | "enableFilterValuesResolutionInDrillEvents"
        | "menuButtonItemsVisibility"
        | "allowUnfinishedFeatures"
        | "allowCreateInsightRequest"
        | "enableInsightEditing"
        | "insightEditorConfig"
        | "initialRenderMode"
        | "hideSaveAsNewButton"
        | "hideShareButton"
        | "disableCrossFiltering"
        | "disableUserFilterReset"
        | "enablePersistentFiltersAcrossTabs"
        | "widgetsOverlay"
        | "hideAddTabButton"
    >
> &
    Pick<DashboardConfig, "externalRecipient"> = {
    objectAvailability: {},
    isReadOnly: false,
    isEmbedded: false,
    isExport: false,
    isWhiteLabeled: false,
    disableDefaultDrills: false,
    enableFilterValuesResolutionInDrillEvents: false,
    menuButtonItemsVisibility: {},
    allowUnfinishedFeatures: false,
    allowCreateInsightRequest: false,
    enableInsightEditing: false,
    insightEditorConfig: {},
    initialRenderMode: "view",
    hideSaveAsNewButton: false,
    hideShareButton: false,
    disableCrossFiltering: false,
    disableUserFilterReset: false,
    enablePersistentFiltersAcrossTabs: true,
    widgetsOverlay: {},
    externalRecipient: undefined,
    hideAddTabButton: false,
};

function applyConfigDefaults<T extends DashboardConfig>(config: T) {
    return {
        ...CONFIG_DEFAULTS,
        ...config,
    };
}

/**
 * Resolves dashboard config, followed by the backend calls whose shape depends on the resolved
 * feature flags.
 */
export function* resolveDashboardConfigAndFeatureFlagDependentCalls(
    ctx: DashboardContext,
    cmd: InitializeDashboard,
    options?: { loadCatalog?: boolean },
): SagaIterator<{
    resolvedConfig: ResolvedDashboardConfig;
    additionalData: {
        notificationChannelsCount: number;
        workspaceAutomationsCount: number;
    };
    loadedCatalog: ILoadedCatalog | undefined;
}> {
    const resolvedConfig: ResolvedDashboardConfig = yield call(resolveDashboardConfig, ctx, cmd);
    const [additionalData, loadedCatalog] = yield all([
        call(loadAutomationsData, ctx, resolvedConfig.settings),
        // The catalog load sits here, after the config resolution, only because its
        // computed-attributes part must know the enableComputedAttributes setting before issuing
        // the request (a backend with the setting off refuses the listing with a 400). Once the
        // setting is removed, move loadCatalog back to the init handler's parallel batch.
        ...(options?.loadCatalog
            ? [call(loadCatalog, ctx, cmd, resolvedConfig.settings?.enableComputedAttributes ?? false)]
            : []),
    ]);

    return {
        resolvedConfig,
        additionalData,
        loadedCatalog,
    };
}
