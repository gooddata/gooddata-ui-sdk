// (C) 2026 GoodData Corporation

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { type Root as ReactRoot, createRoot } from "react-dom/client";
import { type NavigateFunction } from "react-router";

import {
    type GenAIChatEffort,
    type IGenAIUserContext,
    type PluggableApplicationRegistryItem,
} from "@gooddata/sdk-model";
import {
    type AiAssistantPresentation,
    type IAiAssistantAppEvent,
    type IAiAssistantChatEvent,
    type IAppHeaderOptions,
    type IHostNavigationRequest,
    type IPlatformContext,
    type IHostUiMountHandle,
} from "@gooddata/sdk-pluggable-application-model";
import { resolveLocale, useAutoupdateRef } from "@gooddata/sdk-ui";
import { GenAIAssistantMode } from "@gooddata/sdk-ui-gen-ai";
import { type ISequencedAppEvent } from "@gooddata/sdk-ui-gen-ai/internal";
import { _isEqual, _omit } from "@gooddata/util";

import { now } from "../debug.js";
import { getModuleMessageBroker, useHeadlessModules } from "../headless/useHeadlessModules.js";
import { setActiveHostHandle } from "../lib/hostNotifications.js";
import { getHostBasePath, getHostPathname } from "../loader/hostBasePath.js";
import { getAppLifecycleCallbacks } from "../loader/pluggableApplicationsLoader.js";
import { getActiveInternalApplication } from "../loader/routing.js";
import {
    HostChat,
    type IHostChatContext,
    type IHostChatLink,
    type IHostChatVisibility,
} from "../ui/HostChat.js";
import { HostIntlProvider } from "../ui/HostIntlProvider.js";

import "./HostUiContainer.scss";
import { PluggableApplicationRenderer } from "../ui/PluggableApplicationRenderer.js";
import {
    type IResolvedHostUiModule,
    rejectHostUiModuleOnContextChange,
    rejectHostUiModuleOnMountFailure,
    resolveHostUiModule,
} from "../ui/resolveHostUiModule.js";

import { HostErrorBoundary } from "./HostErrorBoundary.js";
import { runGuardedNavigation } from "./navigationGuard.js";

export interface IHostUiContainerProps {
    ctx: IPlatformContext;
    apps: PluggableApplicationRegistryItem[];
    pathname: string;
    routerNavigate: NavigateFunction;
    onError?: (error: string, context: string) => void;
}

const AI_APP_EVENT_QUEUE_LIMIT = 32;

/**
 * Mounts the host UI module into a container div, then renders the active
 * pluggable application into the host's app slot. Handles all lifecycle
 * updates (context, apps, pathname) via the host mount handle.
 */
export function HostUiContainer({ ctx, apps, pathname, routerNavigate, onError }: IHostUiContainerProps) {
    const activeInternalApplication = useMemo(
        () => getActiveInternalApplication(apps, ctx, pathname),
        [apps, ctx, pathname],
    );

    const containerRef = useRef<HTMLDivElement>(null);
    const handleRef = useRef<IHostUiMountHandle>(undefined);
    const appRootRef = useRef<ReactRoot>(undefined);
    const [hostReady, setHostReady] = useState(false);
    const resolvedHostUiRef = useRef<IResolvedHostUiModule>(undefined);
    // Set when a remote UI module fails the secured-remote checks after mount. The mount effect then
    // replaces it with the default host UI, the same way the host unmounts a rejected application.
    const [useDefaultHostUi, setUseDefaultHostUi] = useState(false);
    // A rejected module is replaced by a second mount. The page still mounted its host UI only once.
    const hostUiMountReportedRef = useRef(false);
    const latestMountStateRef = useAutoupdateRef({ ctx, apps, pathname });
    useHeadlessModules(ctx);
    const onErrorRef = useAutoupdateRef(onError);
    const reportError = useCallback(
        (error: string, context: string) => onErrorRef.current?.(error, context),
        [onErrorRef],
    );

    // Mounted apps hot-apply only auth from updateContext — every other context field
    // (permissions, settings, entitlements, org permissions, …) is seeded into their stores
    // at mount only. A refresh that lands ANY content change outside auth must therefore
    // remount the app. Content comparison, not identity: every refresh produces new objects,
    // and remounting on each token refresh would defeat keeping the app mounted at all.
    // The color palette is also excluded: its load is not part of the platform-context gate,
    // so it legitimately arrives after the first ready context — a styling update, not a
    // reason to abort the mounted app.
    const [appContextEpoch, setAppContextEpoch] = useState(0);
    const prevAppContextRef = useRef(ctx);
    useEffect(() => {
        const prev = prevAppContextRef.current;
        prevAppContextRef.current = ctx;
        const epochFields = (c: IPlatformContext) => _omit(c, ["auth", "colorPalette"]);
        if (prev !== ctx && !_isEqual(epochFields(prev), epochFields(ctx))) {
            setAppContextEpoch((epoch) => epoch + 1);
        }
    }, [ctx]);

    const [headerOptions, setHeaderOptions] = useState<IAppHeaderOptions | undefined>(undefined);
    const [pageTitle, setPageTitle] = useState<string | undefined>(undefined);
    // Host-owned chat open-state, sourced from HostChat and forwarded to the active pluggable app.
    const [aiAssistantOpen, setAiAssistantOpen] = useState(false);
    const [aiAssistantOpensAs, setAiAssistantOpensAs] = useState<AiAssistantPresentation>("dialog");
    const onAiAssistantOpenChange = useCallback((open: boolean, opensAs: AiAssistantPresentation) => {
        setAiAssistantOpen(open);
        setAiAssistantOpensAs(opensAs);
    }, []);
    // Header chat-button state (visibility + open) pushed down to the host UI module so it can render
    // the header button to match the host-owned chat.
    const [chatButtonState, setChatButtonState] = useState({
        showChatItem: false,
        isOpen: false,
        mode: "docked" as GenAIAssistantMode,
        position: "right" as "left" | "right",
    });
    const onChatStateChange = useCallback(
        (state: {
            showChatItem: boolean;
            isOpen: boolean;
            mode: GenAIAssistantMode;
            position: "left" | "right";
        }) => {
            setChatButtonState((prev) =>
                prev.showChatItem === state.showChatItem &&
                prev.isOpen === state.isOpen &&
                prev.mode === state.mode &&
                prev.position === state.position
                    ? prev
                    : state,
            );
        },
        [],
    );
    // Open/close/toggle requests and tag scope driving the host's single chat (HostChat). Sources:
    // app events (via PluggableApplicationRenderer), the header chat button, and the header search.
    const [aiVisibility, setAiVisibility] = useState<IHostChatVisibility | null>(null);
    const [aiContext, setAiContext] = useState<IHostChatContext | null>(null);
    const aiVisibilitySeqRef = useRef(0);

    // A queue, not one slot: React batches two deliveries in one render, and the chat would see only
    // the last. The chat consumes by `seq` and never acknowledges, so the queue is bounded instead.
    const [aiAppEvents, setAiAppEvents] = useState<ReadonlyArray<ISequencedAppEvent>>([]);
    const forwardAiAssistantAppEvent = useCallback((event: IAiAssistantAppEvent) => {
        setAiAppEvents((previous) =>
            [...previous, { seq: (previous.at(-1)?.seq ?? 0) + 1, event }].slice(-AI_APP_EVENT_QUEUE_LIMIT),
        );
    }, []);

    const requestOpenAi = useCallback(
        (
            question?: string,
            agentId?: string,
            userContext?: IGenAIUserContext,
            appendToChat?: boolean,
            replaceUserContext?: boolean,
            effort?: GenAIChatEffort,
            conversationId?: string,
        ) => {
            setAiVisibility({
                kind: "open",
                agentId,
                question,
                userContext,
                appendToChat,
                replaceUserContext,
                effort,
                conversationId,
                seq: ++aiVisibilitySeqRef.current,
            });
        },
        [],
    );
    const requestCloseAi = useCallback(() => {
        setAiVisibility({ kind: "close", seq: ++aiVisibilitySeqRef.current });
    }, []);
    const requestToggleAi = useCallback(() => {
        setAiVisibility({ kind: "toggle", seq: ++aiVisibilitySeqRef.current });
    }, []);
    const setAiAssistantContext = useCallback((context: IHostChatContext) => {
        setAiContext(context);
    }, []);
    // The active app's chat-link handler, populated by PluggableApplicationRenderer (which holds the
    // app mount handle) and read by HostChat's chat so embedded apps can handle link clicks in-app.
    const appAiLinkClickRef = useRef<((link: IHostChatLink) => boolean) | undefined>(undefined);
    const onAppLinkClick = useCallback(
        (link: IHostChatLink) => appAiLinkClickRef.current?.(link) ?? false,
        [],
    );
    // The active app's chat-event handler, populated by PluggableApplicationRenderer (which holds the
    // app mount handle) and read by HostChat's chat so the app can react to the chat in-app.
    const appEventReceiveRef = useRef<((event: IAiAssistantChatEvent) => void) | undefined>(undefined);
    const onAppEventReceive = useCallback(
        (event: IAiAssistantChatEvent) => appEventReceiveRef.current?.(event),
        [],
    );
    const appNavigationRequestRef = useRef<((request: IHostNavigationRequest) => boolean) | undefined>(
        undefined,
    );
    const activeAppRef = useAutoupdateRef(activeInternalApplication);
    const onHeaderChange = useCallback(
        (appId: string, header: IAppHeaderOptions) => {
            if (activeAppRef.current?.id === appId) {
                setHeaderOptions(header);
            }
        },
        [activeAppRef],
    );
    const onDocumentTitleChange = useCallback(
        (appId: string, title: string | undefined) => {
            if (activeAppRef.current?.id === appId) {
                setPageTitle(title);
            }
        },
        [activeAppRef],
    );
    const openPricingDialog = useCallback(() => handleRef.current?.openPricingDialog?.(), []);

    // Stable navigation callbacks that always use the latest router navigate.
    // Both must stay stable: the host UI module captures them once at mount, so a changing dependency
    // would leave it calling a stale closure.
    const navigateRef = useAutoupdateRef(routerNavigate);
    // `replace` stays unguarded: it serves programmatic redirects, not user intent.
    const navigate = useCallback(
        (url: string) => {
            runGuardedNavigation({
                url,
                // The page's, not the router's: an application moving its own router leaves the host
                // router on the path it last navigated to.
                currentPathname: getHostPathname(),
                basePath: getHostBasePath(),
                guardRef: appNavigationRequestRef,
                navigate: (target) => void navigateRef.current(target),
            });
        },
        [navigateRef],
    );
    const replace = useCallback(
        (url: string) => {
            void navigateRef.current(url, { replace: true });
        },
        [navigateRef],
    );
    const navigationMountRef = useAutoupdateRef({
        navigate,
        replace,
        onChatToggleRequested: requestToggleAi,
        onAskAiAssistant: requestOpenAi,
    });

    // Mount the host UI once; obtain the app container for rendering active apps
    useEffect(() => {
        const container = containerRef.current;
        if (!container) {
            return;
        }

        let mounted = true;
        const mountStart = now();

        void resolveHostUiModule(latestMountStateRef.current.ctx, useDefaultHostUi).then((resolved) => {
            if (!mounted) {
                return;
            }

            const latestState = latestMountStateRef.current;
            // The context can change while the module loads, and the module was checked against the old one.
            if (rejectHostUiModuleOnContextChange(resolved, latestState.ctx, "rejected")) {
                setUseDefaultHostUi(true);
                return;
            }
            let handle: IHostUiMountHandle | undefined;
            let appContainer: HTMLElement;
            try {
                handle = resolved.hostUiModule.mount({
                    container,
                    ctx: latestState.ctx,
                    resolvedApplications: latestState.apps,
                    pathname: latestState.pathname,
                    navigate: navigationMountRef.current.navigate,
                    replace: navigationMountRef.current.replace,
                    onChatToggleRequested: navigationMountRef.current.onChatToggleRequested,
                    onAskAiAssistant: navigationMountRef.current.onAskAiAssistant,
                    onError: reportError,
                });
                appContainer = handle.getAppContainer();
            } catch (error) {
                if (!rejectHostUiModuleOnMountFailure(resolved, error)) {
                    throw error;
                }
                try {
                    handle?.unmount();
                } catch (unmountError) {
                    console.error("[host-runtime/host-ui] UI module unmount threw.", unmountError);
                }
                container.replaceChildren();
                setUseDefaultHostUi(true);
                return;
            }

            resolvedHostUiRef.current = resolved;
            handleRef.current = handle;
            appRootRef.current = createRoot(appContainer);
            setHostReady(true);

            if (!hostUiMountReportedRef.current) {
                hostUiMountReportedRef.current = true;
                getAppLifecycleCallbacks()?.onHostUiMounted?.(now() - mountStart);
            }

            // Replay the latest values in case they changed while the async host UI module was resolving.
            handle.updateContext?.(latestState.ctx);
            handle.updateApplications?.(latestState.apps);
            handle.updatePathname?.(latestState.pathname);

            // Route runtime notifications (e.g. new-deployment-available) to this UI;
            // any notifications queued during mount are flushed inside setActiveHostHandle.
            setActiveHostHandle(handle);
        });

        return () => {
            mounted = false;
            setActiveHostHandle(undefined);
            const appRoot = appRootRef.current;
            appRootRef.current = undefined;
            const handle = handleRef.current;
            handleRef.current = undefined;
            resolvedHostUiRef.current = undefined;
            // This cleanup runs synchronously inside the commit of the root that renders this
            // component, and unmount() is synchronous — doing it here re-enters React mid-render.
            queueMicrotask(() => {
                appRoot?.unmount();
                handle?.unmount();
            });
        };
        // Mount once, and again only to replace a rejected remote UI module; updates are pushed via handle
    }, [latestMountStateRef, navigationMountRef, reportError, useDefaultHostUi]);

    // Push updates when context, apps, or pathname change after initial mount
    useEffect(() => {
        if (!hostReady) {
            return;
        }
        const resolved = resolvedHostUiRef.current;
        if (resolved && rejectHostUiModuleOnContextChange(resolved, ctx, "unmounted")) {
            setHostReady(false);
            setUseDefaultHostUi(true);
            return;
        }
        handleRef.current?.updateContext?.(ctx);
    }, [hostReady, ctx]);

    useEffect(() => {
        if (!hostReady) {
            return;
        }
        handleRef.current?.updateApplications?.(apps);
    }, [hostReady, apps]);

    useEffect(() => {
        if (!hostReady) {
            return;
        }
        handleRef.current?.updatePathname?.(pathname);
    }, [hostReady, pathname]);

    // Push header options to the host UI whenever they change
    useEffect(() => {
        if (!hostReady) {
            return;
        }
        handleRef.current?.updateHeader?.(headerOptions);
    }, [hostReady, headerOptions]);

    // Push the active application's page title to the host UI whenever it changes
    useEffect(() => {
        if (!hostReady) {
            return;
        }
        handleRef.current?.updateDocumentTitle?.(pageTitle);
    }, [hostReady, pageTitle]);

    // Push the host-owned chat button state (visibility + open) to the host UI whenever it changes
    useEffect(() => {
        if (!hostReady) {
            return;
        }
        handleRef.current?.updateChatState?.(chatButtonState);
    }, [hostReady, chatButtonState]);

    // Track app navigation and page views when the active application changes.
    // Also clear header options on app switch so stale customizations don't leak.
    const prevAppIdRef = useRef<string | undefined>(undefined);
    useEffect(() => {
        const lifecycle = getAppLifecycleCallbacks();
        const activeId = activeInternalApplication?.id;
        if (activeId !== prevAppIdRef.current) {
            if (activeId) {
                lifecycle?.onAppNavigation?.(activeId, pathname);
                lifecycle?.onPageVisited?.(activeId);
            }
            prevAppIdRef.current = activeId;
            setHeaderOptions(undefined);
            setPageTitle(undefined);
            // Clear the previous app's AI context (tag scope + embedded presentation/placement) so it
            // does not leak into the next app, which may never emit its own aiAssistantContextChanged.
            setAiContext(null);
        }
    }, [activeInternalApplication, pathname]);

    // Render the active pluggable application into the host UI's app container
    useEffect(() => {
        if (!hostReady || !appRootRef.current) {
            return;
        }

        if (activeInternalApplication) {
            appRootRef.current.render(
                // Separate React tree — the host application's boundary cannot catch errors
                // thrown here, so the app slot carries its own. Keyed by app id: a caught
                // error would otherwise keep the fallback shown after navigating to another app.
                <HostErrorBoundary
                    key={`${activeInternalApplication.id}:${appContextEpoch}`}
                    resetKey={pathname}
                    onError={reportError}
                    locale={resolveLocale(ctx.preferredLocale)}
                >
                    <HostIntlProvider locale={resolveLocale(ctx.preferredLocale)}>
                        <PluggableApplicationRenderer
                            key={activeInternalApplication.id}
                            app={activeInternalApplication}
                            ctx={ctx}
                            pathname={pathname}
                            aiAssistantOpen={aiAssistantOpen}
                            aiAssistantOpensAs={aiAssistantOpensAs}
                            onOpenAiAssistant={requestOpenAi}
                            onCloseAiAssistant={requestCloseAi}
                            onAiAssistantContext={setAiAssistantContext}
                            onAiAssistantAppEvent={forwardAiAssistantAppEvent}
                            aiLinkClickHandlerRef={appAiLinkClickRef}
                            navigationRequestRef={appNavigationRequestRef}
                            aiEventReceiveRef={appEventReceiveRef}
                            onHeaderChange={onHeaderChange}
                            onDocumentTitleChange={onDocumentTitleChange}
                            onOpenPricingDialog={openPricingDialog}
                            getModuleMessageBroker={getModuleMessageBroker}
                        />
                    </HostIntlProvider>
                </HostErrorBoundary>,
            );
        } else {
            appRootRef.current.render(null);
        }
    }, [
        hostReady,
        activeInternalApplication,
        appContextEpoch,
        ctx,
        onHeaderChange,
        onDocumentTitleChange,
        openPricingDialog,
        pathname,
        aiAssistantOpen,
        aiAssistantOpensAs,
        reportError,
        requestOpenAi,
        requestCloseAi,
        setAiAssistantContext,
        forwardAiAssistantAppEvent,
    ]);

    return (
        <>
            <div ref={containerRef} className="gd-host-ui-container" />
            {/* Export rendering must not include the interactive chat — even though the chat is hidden
                from the chrome, GenAIChatDialog reopens from its persisted open-state on mount, so it
                would otherwise surface in the export. */}
            {hostReady && !ctx.isExportMode ? (
                <HostChat
                    ctx={ctx}
                    resolvedApplications={apps}
                    pathname={pathname}
                    activeAppId={activeInternalApplication?.id}
                    visibility={aiVisibility}
                    context={aiContext}
                    appEvents={aiAppEvents}
                    onOpenChange={onAiAssistantOpenChange}
                    onChatStateChange={onChatStateChange}
                    onAppLinkClick={onAppLinkClick}
                    onAppEventReceive={onAppEventReceive}
                />
            ) : null}
        </>
    );
}
