// (C) 2026 GoodData Corporation

import { useLayoutEffect, useRef, useState } from "react";

import { flushSync } from "react-dom";
import { type Root, createRoot } from "react-dom/client";

import { type IGenAIUserContext, type PluggableApplicationRegistryItem } from "@gooddata/sdk-model";
import {
    type IAppHeaderOptions,
    type IHostUiModule,
    type IHostUiMountHandle,
    type IHostUiMountOptions,
    type IHostUiNotification,
    type IPlatformContext,
} from "@gooddata/sdk-pluggable-application-model";
import { resolveLocale } from "@gooddata/sdk-ui";
import { GenAIAssistantMode } from "@gooddata/sdk-ui-gen-ai";

import { HostErrorBoundary } from "../components/HostErrorBoundary.js";

import { HostChrome } from "./HostChrome.js";
import "./DefaultHostUi.scss";
import { e } from "./hostChromeBem.js";

/** Host-owned chat button state pushed down from the runtime so the header button can match it. */
interface IChatButtonState {
    showChatItem: boolean;
    isOpen: boolean;
    mode?: GenAIAssistantMode;
    position?: "left" | "right";
}

// ---------------------------------------------------------------------------
// Bridge component that exposes React state setters to the imperative handle
// ---------------------------------------------------------------------------

interface IHostUiBridgeProps {
    initialCtx: IPlatformContext;
    initialApps: PluggableApplicationRegistryItem[];
    initialPathname: string;
    navigate: (url: string) => void;
    replace: (url: string) => void;
    onChatToggleRequested?: () => void;
    onAskAiAssistant?: (
        question: string,
        agentId?: string,
        userContext?: IGenAIUserContext,
        appendToChat?: boolean,
        replaceUserContext?: boolean,
    ) => void;
    onError?: (error: string, context: string) => void;
    onAppContainerReady: (el: HTMLElement) => void;
    onReady: (
        setCtx: (ctx: IPlatformContext) => void,
        setApps: (apps: PluggableApplicationRegistryItem[]) => void,
        setPathname: (pathname: string) => void,
        setHeaderOptions: (header: IAppHeaderOptions | undefined) => void,
        setNotification: (notification: IHostUiNotification | null) => void,
        setPageTitle: (pageTitle: string | undefined) => void,
        setChatState: (state: IChatButtonState) => void,
        openPricingDialog: () => void,
    ) => void;
}

function HostUiBridge({
    initialCtx,
    initialApps,
    initialPathname,
    navigate,
    replace,
    onChatToggleRequested,
    onAskAiAssistant,
    onError,
    onAppContainerReady,
    onReady,
}: IHostUiBridgeProps) {
    const [ctx, setCtx] = useState(initialCtx);
    const [apps, setApps] = useState(initialApps);
    const [pathname, setPathname] = useState(initialPathname);
    const [headerOptions, setHeaderOptions] = useState<IAppHeaderOptions | undefined>(undefined);
    const [notification, setNotification] = useState<IHostUiNotification | null>(null);
    const [pageTitle, setPageTitle] = useState<string | undefined>(undefined);
    // The host runtime owns the single chat instance (outside this UI module); it pushes the chat
    // button state here so the header button reflects the chat's availability and open-state.
    const [chatState, setChatState] = useState<IChatButtonState>({
        showChatItem: false,
        isOpen: false,
        mode: "docked",
        position: "right",
    });
    const appContainerRef = useRef<HTMLDivElement>(null);
    const openPricingDialogRef = useRef<(() => void) | undefined>(undefined);

    // Layout effect runs in the same synchronous commit as flushSync.
    useLayoutEffect(() => {
        onReady(
            setCtx,
            setApps,
            setPathname,
            setHeaderOptions,
            setNotification,
            setPageTitle,
            setChatState,
            () => openPricingDialogRef.current?.(),
        );
        if (appContainerRef.current) {
            onAppContainerReady(appContainerRef.current);
        }
        // Only call once on mount
        // oxlint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    return (
        // Inner boundary tracks the LIVE context locale (updateContext only reaches this
        // component's state); the mount-level boundary keeps the mount-time locale and
        // remains the last resort for a crash in this component itself.
        <HostErrorBoundary onError={onError} locale={resolveLocale(ctx.preferredLocale)}>
            <HostChrome
                ctx={ctx}
                resolvedApplications={apps}
                pathname={pathname}
                onNavigate={navigate}
                onReplace={replace}
                headerOptions={headerOptions}
                notification={notification}
                showChatItem={chatState.showChatItem}
                chatIsOpen={chatState.isOpen}
                chatMode={chatState.mode}
                chatPosition={chatState.position}
                onChatToggle={onChatToggleRequested}
                onAskAiAssistant={onAskAiAssistant}
                appPageTitle={pageTitle}
                openPricingDialogRef={openPricingDialogRef}
            >
                <div ref={appContainerRef} className={e("app-container")} />
            </HostChrome>
        </HostErrorBoundary>
    );
}

// ---------------------------------------------------------------------------
// Imperative mount function conforming to IHostUiModule
// ---------------------------------------------------------------------------

function mountDefaultHostUi(options: IHostUiMountOptions): IHostUiMountHandle {
    const {
        container,
        ctx,
        resolvedApplications,
        pathname,
        navigate,
        replace,
        onChatToggleRequested,
        onAskAiAssistant,
        onError,
    } = options;

    let reactRoot: Root | null = createRoot(container);
    let appContainer: HTMLElement | null = null;

    let updateCtxFn: ((ctx: IPlatformContext) => void) | null = null;
    let updateAppsFn: ((apps: PluggableApplicationRegistryItem[]) => void) | null = null;
    let updatePathnameFn: ((pathname: string) => void) | null = null;
    let updateHeaderFn: ((header: IAppHeaderOptions | undefined) => void) | null = null;
    let updateNotificationFn: ((notification: IHostUiNotification | null) => void) | null = null;
    let updateDocumentTitleFn: ((pageTitle: string | undefined) => void) | null = null;
    let updateChatStateFn: ((state: IChatButtonState) => void) | null = null;
    let openPricingDialogFn: (() => void) | null = null;

    // Use flushSync so that the DOM is ready synchronously after mount() returns,
    // making getAppContainer() safe to call immediately.
    flushSync(() => {
        reactRoot?.render(
            // This root is a separate React tree from the host application's — an error here
            // never reaches the application-level boundary, so it needs its own.
            <HostErrorBoundary onError={onError} locale={resolveLocale(ctx.preferredLocale)}>
                <HostUiBridge
                    initialCtx={ctx}
                    initialApps={resolvedApplications}
                    initialPathname={pathname}
                    navigate={navigate}
                    replace={replace}
                    onChatToggleRequested={onChatToggleRequested}
                    onAskAiAssistant={onAskAiAssistant}
                    onError={onError}
                    onAppContainerReady={(el) => {
                        appContainer = el;
                    }}
                    onReady={(
                        setCtx,
                        setApps,
                        setPathname,
                        setHeaderOptions,
                        setNotification,
                        setPageTitle,
                        setChatState,
                        openPricingDialog,
                    ) => {
                        updateCtxFn = setCtx;
                        updateAppsFn = setApps;
                        updatePathnameFn = setPathname;
                        updateHeaderFn = setHeaderOptions;
                        updateNotificationFn = setNotification;
                        updateDocumentTitleFn = setPageTitle;
                        updateChatStateFn = setChatState;
                        openPricingDialogFn = openPricingDialog;
                    }}
                />
            </HostErrorBoundary>,
        );
    });

    return {
        unmount() {
            if (reactRoot) {
                const root = reactRoot;
                reactRoot = null;
                appContainer = null;
                updateCtxFn = null;
                updateAppsFn = null;
                updatePathnameFn = null;
                updateHeaderFn = null;
                updateNotificationFn = null;
                updateDocumentTitleFn = null;
                updateChatStateFn = null;
                openPricingDialogFn = null;
                root.unmount();
            }
        },

        updateContext(newCtx) {
            updateCtxFn?.(newCtx);
        },

        updateApplications(apps: PluggableApplicationRegistryItem[]) {
            updateAppsFn?.(apps);
        },

        updatePathname(newPathname: string) {
            updatePathnameFn?.(newPathname);
        },

        updateHeader(header: IAppHeaderOptions | undefined) {
            updateHeaderFn?.(header);
        },

        updateDocumentTitle(pageTitle: string | undefined) {
            updateDocumentTitleFn?.(pageTitle);
        },

        updateChatState(state) {
            updateChatStateFn?.(state);
        },

        openPricingDialog() {
            openPricingDialogFn?.();
        },

        getAppContainer(): HTMLElement {
            if (!appContainer) {
                throw new Error(
                    "Host UI app container is not available. " +
                        "Ensure the host UI has finished mounting before calling getAppContainer().",
                );
            }
            return appContainer;
        },

        notify(notification: IHostUiNotification) {
            updateNotificationFn?.(notification);
        },
    };
}

/**
 * Default host UI module.
 *
 * Renders the GoodData application host with the standard AppHeader (branding, navigation,
 * user menu, help menu) and provides a container element for the active pluggable application.
 *
 * Navigation is handled via the host-provided `navigate` callback, keeping the host UI
 * framework-agnostic and ensuring consistent behavior for both local and remote UI modules.
 */
export const defaultHostUiModule: IHostUiModule = {
    mount: mountDefaultHostUi,
};
