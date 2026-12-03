// (C) 2026 GoodData Corporation

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";

import { useLocation } from "react-router";

import { isNotAuthenticated } from "@gooddata/sdk-backend-spi";
import { type ILocale, isLocale } from "@gooddata/sdk-model";
import { type IEffectiveSettings, type IPlatformContext } from "@gooddata/sdk-pluggable-application-model";

import { getApplicationScopeFromPath, getWorkspaceIdFromPath } from "../loader/routing.js";
import { resolveAvailableWorkspaceApplications } from "../registry/pluggableApplicationsRegistry.js";

import { getBackend, reinitializeBackend } from "./backend.js";
import { EmbeddingOriginRejectedError, checkInjectedTokenOrigin } from "./checkInjectedTokenOrigin.js";
import { type ILoadPlatformContextCallbacks, loadPlatformContext } from "./loadPlatformContext.js";
import { waitForNotAuthenticatedGrace } from "./notAuthenticatedGrace.js";
import {
    type IBackendPlatformContext,
    type IPlatformContextLoadResult,
    type IRoutePlatformContext,
} from "./types.js";
import { useCurrentWorkspaceTitle } from "./useCurrentWorkspaceTitle.js";
import { useWorkspaceColorPalette } from "./useWorkspaceColorPalette.js";
import { useWorkspacePermissions } from "./useWorkspacePermissions.js";
import { useWorkspaceSettings } from "./useWorkspaceSettings.js";
import { useWorkspaceTheme } from "./useWorkspaceTheme.js";
import {
    type IInjectedApiToken,
    shouldWaitForInjectedApiToken,
    waitForInjectedApiToken,
} from "./waitForInjectedApiToken.js";

/**
 * Builds the platform context inside the host application.
 *
 * @remarks
 * This is intentionally host-owned and can evolve as host bootstrapping grows.
 *
 * @internal
 */
export function useLoadPlatformContext(): IPlatformContextLoadResult<IPlatformContext> {
    const backendContext = useSyncExternalStore(
        BackendPlatformContextProvider.subscribe,
        BackendPlatformContextProvider.getResult,
    );

    const { pathname } = useLocation();

    const applicationScope = getApplicationScopeFromPath(pathname);
    const workspaceId = getWorkspaceIdFromPath(pathname);
    const backend = backendContext.state === "ready" ? getBackend() : undefined;
    const workspacePermissionsState = useWorkspacePermissions(backend, workspaceId);
    const workspaceSettingsState = useWorkspaceSettings(backend, workspaceId);
    const workspaceColorPaletteState = useWorkspaceColorPalette(backend, workspaceId);
    const workspaceThemeState = useWorkspaceTheme(backend, workspaceId);
    const workspaceTitleState = useCurrentWorkspaceTitle(backend, workspaceId);

    const [lastReady, setLastReady] = useState<
        { workspaceId: string | undefined; result: IPlatformContextLoadResult<IPlatformContext> } | undefined
    >(undefined);

    const result = useMemo<IPlatformContextLoadResult<IPlatformContext>>(() => {
        if (backendContext.state !== "ready") {
            return backendContext;
        }

        // Block rendering until workspace permissions, settings AND theme are available when inside a
        // workspace route. The theme is gated so content never paints with the bootstrap/default theme
        // first and then re-themes once the workspace theme resolves (the visible theme flash, LX-2608).
        // Only `loading`/`idle` block; `forbidden`/`error` are terminal, so a missing or failed theme
        // still renders (falling back to the bootstrap theme below) rather than hanging on the loader.
        const permissionsLoading =
            workspacePermissionsState.state === "loading" || workspacePermissionsState.state === "idle";
        const settingsLoading =
            workspaceSettingsState.state === "loading" || workspaceSettingsState.state === "idle";
        const themeLoading = workspaceThemeState.state === "loading" || workspaceThemeState.state === "idle";
        // Apps may read the title only at mount (KD export variables), so a later one would be lost.
        const titleLoading =
            workspaceTitleState.status === "loading" || workspaceTitleState.status === "pending";

        if (
            workspaceId !== undefined &&
            (permissionsLoading || settingsLoading || themeLoading || titleLoading)
        ) {
            return { state: "loading" };
        }

        // Surface fetch failures so the user sees an error rather than a silent 404
        if (workspaceId !== undefined && workspacePermissionsState.state === "error") {
            return { state: "error", error: workspacePermissionsState.error };
        }
        if (workspaceId !== undefined && workspaceSettingsState.state === "error") {
            return { state: "error", error: workspaceSettingsState.error };
        }

        const workspacePermissions =
            workspacePermissionsState.state === "ready" ? workspacePermissionsState.permissions : undefined;
        const workspaceSettings =
            workspaceSettingsState.state === "ready" ? workspaceSettingsState.settings : undefined;
        const colorPalette =
            workspaceColorPaletteState.state === "ready"
                ? workspaceColorPaletteState.colorPalette
                : undefined;
        const workspaceTheme = workspaceThemeState.state === "ready" ? workspaceThemeState.theme : undefined;
        const currentWorkspaceTitle =
            workspaceTitleState.status === "success" ? workspaceTitleState.result : undefined;
        const effectiveTheme = workspaceTheme ?? backendContext.ctx.theme;

        const settings: IEffectiveSettings = workspaceSettings ?? backendContext.ctx.userSettings;

        const preferredLocale: ILocale | undefined = isLocale(settings.locale) ? settings.locale : undefined;

        const routeCtx: IRoutePlatformContext = {
            currentApplicationScope: applicationScope,
            currentWorkspaceId: workspaceId,
            currentWorkspaceTitle,
            workspacePermissions,
            workspaceSettings,
            colorPalette,
            settings,
            preferredLocale,
        };

        const ctx: IPlatformContext = { ...backendContext.ctx, ...routeCtx, theme: effectiveTheme };

        return {
            state: "ready",
            ctx: { ...ctx, availableApplications: resolveAvailableWorkspaceApplications(ctx) },
        };
    }, [
        backendContext,
        applicationScope,
        workspaceId,
        workspacePermissionsState,
        workspaceSettingsState,
        workspaceColorPaletteState,
        workspaceThemeState,
        workspaceTitleState,
    ]);

    // Remember the last COMMITTED result in state (an effect never runs for a discarded
    // render, so an abandoned concurrent render cannot leak its context into the fallback).
    useEffect(() => {
        if (result.state === "ready") {
            setLastReady({ workspaceId, result });
        } else if (result.state === "error") {
            setLastReady(undefined);
        }
    }, [result, workspaceId]);

    // Fallback served while the same workspace's data refreshes: the previous workspace-scoped
    // values merged over the CURRENT backend context, so a refreshed auth reaches the mounted
    // app immediately instead of waiting for every workspace request to finish.
    const refreshingFallback = useMemo<IPlatformContextLoadResult<IPlatformContext> | undefined>(() => {
        if (
            backendContext.state !== "ready" ||
            lastReady === undefined ||
            lastReady.workspaceId !== workspaceId ||
            lastReady.result.state !== "ready" ||
            // A different principal or organization must never see the previous principal's
            // permissions/settings, even for the duration of the refresh — fall through to
            // the loader instead of merging across principals.
            lastReady.result.ctx.user?.login !== backendContext.ctx.user?.login ||
            lastReady.result.ctx.organization?.id !== backendContext.ctx.organization?.id
        ) {
            return undefined;
        }
        const {
            currentApplicationScope,
            currentWorkspaceId,
            currentWorkspaceTitle,
            workspacePermissions,
            workspaceSettings,
            colorPalette,
            settings,
            preferredLocale,
            theme,
        } = lastReady.result.ctx;
        // Resolved again rather than carried over: the applications are derived from the CURRENT
        // backend context (registry, entitlements, organization permissions), which a refresh may
        // have changed even though the workspace-scoped values below are still the previous ones.
        const ctx: IPlatformContext = {
            ...backendContext.ctx,
            currentApplicationScope,
            currentWorkspaceId,
            currentWorkspaceTitle,
            workspacePermissions,
            workspaceSettings,
            colorPalette,
            settings,
            preferredLocale,
            theme,
        };
        return {
            state: "ready",
            ctx: { ...ctx, availableApplications: resolveAvailableWorkspaceApplications(ctx) },
        };
    }, [backendContext, lastReady, workspaceId]);

    // Keep the previously rendered context while the same workspace's data refreshes (backend
    // re-creation after a token refresh, reload-platform-context requests). Returning "loading"
    // here would swap the whole HostUiContainer for a loader, unmounting the mounted app and
    // cancelling its in-flight work; the refreshed context is pushed via handle.updateContext
    // instead. A workspace change must NOT reuse the old context (permissions/theme belong to
    // the previous workspace), so it still falls through to the loader.
    if (result.state === "loading" && refreshingFallback !== undefined) {
        return refreshingFallback;
    }

    return result;
}

/**
 * Subscribable provider of the host's backend platform context (org / user / settings).
 *
 * @internal
 */
export interface IBackendPlatformContextProvider {
    setCallbacks(callbacks: ILoadPlatformContextCallbacks): void;
    getResult: () => Readonly<IPlatformContextLoadResult<IBackendPlatformContext>>;
    subscribe: (listener: () => void) => () => void;
    load: () => Promise<void>;
}

/**
 * @internal - exported for testing
 */
export class BackendPlatformContextProviderClass implements IBackendPlatformContextProvider {
    private _loadingStateMemo: IPlatformContextLoadResult<IBackendPlatformContext> = { state: "loading" };

    private _result: IPlatformContextLoadResult<IBackendPlatformContext> = this._loadingStateMemo;
    private _abortController = new AbortController();
    private _listeners = new Set<() => void>();
    private _loadStarted = false;
    private _callbacks: ILoadPlatformContextCallbacks | undefined;
    // Set when the origin of the first token was rejected. The frame stays in the error state until
    // a reload, and does not post listeningForApiToken again: a parent that answers each such event
    // would make a request loop.
    private _rejectedEmbeddingOrigin: string | undefined;

    public setCallbacks(callbacks: ILoadPlatformContextCallbacks): void {
        this._callbacks = callbacks;
    }

    public getResult = (): Readonly<IPlatformContextLoadResult<IBackendPlatformContext>> => this._result;

    public subscribe = (listener: () => void): (() => void) => {
        if (!this._loadStarted) {
            void this.load();
        }
        this._listeners.add(listener);
        return () => this._listeners.delete(listener);
    };

    public load = async () => {
        this._loadStarted = true;
        this._abortController.abort();
        if (this._rejectedEmbeddingOrigin !== undefined) {
            return;
        }
        const keepCurrentContextMounted = this._result.state === "ready";
        if (!keepCurrentContextMounted) {
            this._setResult(this._loadingStateMemo);
        }
        this._abortController = new AbortController();
        const signal = this._abortController.signal;

        try {
            let injectedToken: IInjectedApiToken | undefined;
            if (shouldWaitForInjectedApiToken()) {
                injectedToken = await waitForInjectedApiToken(signal);
            }
            const ctx = await loadPlatformContext({
                signal,
                callbacks: this._callbacks,
            });
            // The flag is known only after the bootstrap, so the bootstrap runs with the token before
            // the check. It only reads data into the frame; nothing goes to the parent before it.
            const validatedOrigin = injectedToken
                ? await checkInjectedTokenOrigin(injectedToken, ctx.userSettings)
                : undefined;
            // The events go to the parent window, so only the origin of the parent can be their
            // target. For a token from another window, the module finds the parent origin itself.
            const embeddingParentOrigin = injectedToken?.isFromParent ? validatedOrigin : undefined;
            if (!signal.aborted) {
                this._setResult({
                    state: "ready",
                    ctx: embeddingParentOrigin ? { ...ctx, embeddingParentOrigin } : ctx,
                });
            }
        } catch (e) {
            if (e instanceof DOMException && e.name === "AbortError") {
                return;
            }
            if (e instanceof EmbeddingOriginRejectedError) {
                if (!signal.aborted) {
                    this._rejectEmbeddingOrigin(e);
                }
                return;
            }
            // The backend redirects to login on a 401. Keep the loader up so the error does not
            // flash before the browser leaves the page.
            if (isNotAuthenticated(e)) {
                await waitForNotAuthenticatedGrace(signal);
                if (signal.aborted) {
                    return;
                }
            }
            console.error("[host-runtime/platform-context] Failed to load platform context.", e);
            const message = e instanceof Error ? e.message : "Unknown platform context error.";
            if (!signal.aborted) {
                this._setResult({ state: "error", error: message });
            }
        }
    };

    private _rejectEmbeddingOrigin(error: EmbeddingOriginRejectedError): void {
        this._rejectedEmbeddingOrigin = error.origin;
        // Discard the token: the backend goes back to no credentials.
        reinitializeBackend();
        if (error.isCheckFailed) {
            console.warn(
                `[host-runtime/platform-context] The token from "${error.origin}" was not applied: could not check the origin against the embedding origins of the organization.`,
                error.cause,
            );
        } else {
            console.warn(
                `[host-runtime/platform-context] The token from "${error.origin}" was not applied: the origin is not in the embedding origins of the organization.`,
            );
        }
        this._setResult({ state: "error", error: error.message });
    }

    private _setResult(value: IPlatformContextLoadResult<IBackendPlatformContext>): void {
        this._result = value;
        this._listeners.forEach((listener) => listener());
    }
}

/**
 * @internal
 */
export const BackendPlatformContextProvider: IBackendPlatformContextProvider =
    new BackendPlatformContextProviderClass();

/**
 * Registers the host's platform-context lifecycle callbacks. Must be called once at
 * host boot before `<Root>` is rendered so the very first load can report telemetry
 * / errors back to the host application.
 *
 * @alpha
 */
export function registerPlatformContextCallbacks(callbacks: ILoadPlatformContextCallbacks): void {
    BackendPlatformContextProvider.setCallbacks(callbacks);
}
