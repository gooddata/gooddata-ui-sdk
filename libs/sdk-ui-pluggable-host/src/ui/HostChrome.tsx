// (C) 2026 GoodData Corporation

import {
    type KeyboardEvent,
    type MouseEvent,
    type ReactNode,
    type RefObject,
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";

import {
    type IGenAIUserContext,
    type IWorkspacePermissions,
    type PluggableApplicationRegistryItem,
    getPluggableApplicationLocalizedTitle,
} from "@gooddata/sdk-model";
import {
    type IAppHeaderOptions,
    type IHostUiNotification,
    type IPlatformContext,
    type IPluggableAppTelemetryCallbacks,
} from "@gooddata/sdk-pluggable-application-model";
import { resolveLocale } from "@gooddata/sdk-ui";
import { AppHeaderNotifications } from "@gooddata/sdk-ui-application-header";
import { GenAIAssistantMode } from "@gooddata/sdk-ui-gen-ai";
import {
    AppHeader,
    DocumentHeader,
    type IHeaderMenuItem,
    type IHeaderWorkspace,
    generateHeaderAccountMenuItems,
    generateHeaderCommonHelpMenuItems,
    LANGUAGE_MENU_ITEM_ID,
    generateHeaderStaticHelpMenuItems,
    useMediaQuery,
} from "@gooddata/sdk-ui-kit";
import { defaultHeaderTheme } from "@gooddata/sdk-ui-theme-provider";

import defaultLogoUrl from "../assets/logo-white.svg";
import { getHostTelemetryServices } from "../loader/pluggableApplicationsLoader.js";
import { getActiveInternalApplication } from "../loader/routing.js";
import { getBackend } from "../platformContext/backend.js";

import { buildAppMenu } from "./appMenuItems.js";
import {
    getChatOpensAs,
    getUserDisplayName,
    getWorkspaceSwitchPath,
    isBrowserHandledMenuClick,
    isHeaderHidden,
    isPlainLeftClick,
} from "./chromeHelpers.js";
import {
    FeatureFlagOverrides,
    useFeatureFlagOverrides,
} from "./featureFlagOverrides/FeatureFlagOverrides.js";
import { b, e } from "./hostChromeBem.js";
import { HostChromeProviders } from "./HostChromeProviders.js";
import { HostNotificationDispatcher } from "./HostNotificationDispatcher.js";
import { LanguageChangedToast } from "./LanguageChangedToast.js";
import { LanguageDialog } from "./LanguageDialog.js";
import { LanguageMobileSelect } from "./LanguageMobileSelect.js";
import { trackLanguageSettingsOpen } from "./languageTelemetry.js";
import { useAppPreloadOnHover } from "./useAppPreloadOnHover.js";
import { useGenAiRightPanel } from "./useGenAiRightPanel.js";
import { useHostChromePricing } from "./useHostChromePricing.js";
import { useHostChromeSearch } from "./useHostChromeSearch.js";
import { useHostChromeWorkspaceFeatures } from "./useHostChromeWorkspaceFeatures.js";
import "./HostChrome.scss";
// SDK packages with side-effecting CSS (declared in their own `sideEffects`)
// must be imported explicitly by consumers; tree-shakers won't grab them otherwise.
// sdk-ui-ext is pulled in transitively via AppHeaderNotifications → NotificationsPanel;
// without its CSS the notification bell icon + dropdown render unstyled (invisible).
import "@gooddata/sdk-ui-ext/styles/css/main.css";
import "@gooddata/sdk-ui-gen-ai/styles/css/main.css";
import "@gooddata/sdk-ui-semantic-search/styles/css/main.css";
import "@gooddata/sdk-ui-semantic-search/styles/css/internal.css";

import { useHostHeaderHeightStyle } from "./useHostHeaderHeight.js";
import { type ILanguages, useLanguages } from "./useLanguages.js";
import { AppHeaderWorkspacePicker } from "./WorkspacePicker.js";

const LOGOUT_MENU_ITEM_KEY = "gs.header.logout";
const FEATURE_FLAG_OVERRIDES_MENU_ITEM_KEY = "featureFlagOverrides.menuItem";

// The favicon that index.html shipped — resolved to "<cdnurl>/organization/favicon.ico" on the live
// platform, "/favicon.ico" in dev. Captured once at module load, before DocumentHeader can overwrite
// the <link rel="icon">, so the host can restore the organization favicon when no custom white-label
// favicon is configured (see faviconUrl below).
const initialFaviconUrl =
    (typeof document !== "undefined" && document.querySelector("link[rel~='icon']")?.getAttribute("href")) ||
    "/favicon.ico";

// Switches the host scope to organization; the first organization app is then chosen by redirect logic.
const LOGO_HREF = "/organization";

export interface IHostChromeProps {
    ctx: IPlatformContext;
    resolvedApplications: PluggableApplicationRegistryItem[];
    pathname: string;
    onNavigate: (url: string) => void;
    onReplace: (url: string) => void;
    headerOptions?: IAppHeaderOptions;
    notification?: IHostUiNotification | null;
    /**
     * Whether the header chat button should be shown. Reflects the host-owned chat's availability
     * (feature flag, permissions and the runtime LLM-availability probe), pushed in by the runtime.
     */
    showChatItem?: boolean;
    /** Whether the host-owned chat is currently open (for the header button's active state). */
    chatIsOpen?: boolean;
    /** Chat mode for the host-owned chat. */
    chatMode?: GenAIAssistantMode;
    /** Specifies the side of the interface where the chat is positioned. */
    chatPosition?: "left" | "right";
    /** Toggles the host-owned chat; wired to the header chat button. */
    onChatToggle?: () => void;
    /** Hands a question to the host-owned chat; wired to the header search "ask AI" action. */
    onAskAiAssistant?: (
        question: string,
        agentId?: string,
        userContext?: IGenAIUserContext,
        appendToChat?: boolean,
        replaceUserContext?: boolean,
    ) => void;
    /**
     * Page-title segment set by the active pluggable application via a document-title-changed
     * event. When omitted, the active application's manifest title is used instead.
     */
    appPageTitle?: string;
    /**
     * Ref the chrome populates with a handler that opens the pricing dialog. The handler is a no-op
     * outside a trial organization.
     */
    openPricingDialogRef?: RefObject<(() => void) | undefined>;
    children?: ReactNode;
}

export function HostChrome({
    ctx,
    resolvedApplications,
    pathname,
    onNavigate,
    onReplace: _onReplace,
    headerOptions,
    notification = null,
    showChatItem = false,
    chatIsOpen = false,
    chatMode = "docked",
    chatPosition = "right",
    onChatToggle,
    onAskAiAssistant,
    appPageTitle,
    openPricingDialogRef,
    children,
}: IHostChromeProps) {
    const locale = resolveLocale(ctx.preferredLocale);
    const userName = getUserDisplayName(ctx.user);

    const features = useHostChromeWorkspaceFeatures(resolvedApplications, ctx, pathname);

    const shellTelemetry = useMemo(
        () => getHostTelemetryServices()?.createTelemetryCallbacks?.("host-ui"),
        [],
    );

    const pricing = useHostChromePricing(ctx, locale);
    const headerRef = useRef<HTMLDivElement>(null);
    const isHeaderRendered = !isHeaderHidden(ctx);
    const headerHeightStyle = useHostHeaderHeightStyle(headerRef, isHeaderRendered);
    const { isTrial, onUpsellButtonClick } = pricing;
    useEffect(() => {
        if (!openPricingDialogRef) {
            return;
        }
        openPricingDialogRef.current = () => {
            if (isTrial) {
                onUpsellButtonClick();
            }
        };
        return () => {
            openPricingDialogRef.current = undefined;
        };
    }, [openPricingDialogRef, isTrial, onUpsellButtonClick]);
    const [isLanguageDialogOpen, setIsLanguageDialogOpen] = useState(false);
    const [featureFlagOverridesOpener, setFeatureFlagOverridesOpener] = useState<"badge" | "accountMenu">();
    const [dialogsWorkspaceId, setDialogsWorkspaceId] = useState(ctx.currentWorkspaceId);
    if (dialogsWorkspaceId !== ctx.currentWorkspaceId) {
        setDialogsWorkspaceId(ctx.currentWorkspaceId);
        // Close dialogs on workspace change (such as navigating back from workspace to an organization)
        setIsLanguageDialogOpen(false);
        setFeatureFlagOverridesOpener(undefined);
    }

    const featureFlagOverrides = useFeatureFlagOverrides(ctx);
    const handleFeatureFlagOverridesBadgeClick = useCallback(() => {
        setFeatureFlagOverridesOpener("badge");
    }, []);
    const handleFeatureFlagOverridesClose = useCallback(() => {
        setFeatureFlagOverridesOpener(undefined);
        if (featureFlagOverridesOpener === "accountMenu") {
            // The menu item is gone, so the dialog's own return focus lands on the body;
            // it runs on unmount, so focusing the account button has to wait until after it.
            // The kit exposes no ref to that button, hence its class.
            window.setTimeout(() =>
                headerRef.current?.querySelector<HTMLElement>(".gd-header-account")?.focus(),
            );
        }
    }, [featureFlagOverridesOpener]);
    const areFeatureFlagOverridesEnabled = featureFlagOverrides !== undefined;

    // loaded with the chrome, so that the dialog opens without waiting for the default language
    const languages = useLanguages(ctx, shellTelemetry);

    // The host's single GenAI chat is owned by the runtime (HostChat), not the chrome — so it survives
    // a custom UI module and stays mounted when the chrome is hidden (embedded/export). The chrome only
    // renders the header chat button, which toggles that chat via `onChatToggle`, and hands the header
    // search's questions to it via `onAskAiAssistant`.
    const handleAskAiAssistant = useCallback(
        (question: string, userContext?: IGenAIUserContext) => {
            onAskAiAssistant?.(question, undefined, userContext);
        },
        [onAskAiAssistant],
    );

    const search = useHostChromeSearch({
        features,
        isTrial: pricing.isTrial,
        onAskAiAssistant: handleAskAiAssistant,
        telemetry: shellTelemetry,
    });

    const { menuItemsGroups, messages: appMessages } = useMemo(
        () => buildAppMenu(resolvedApplications, ctx, pathname, ctx.preferredLocale),
        [resolvedApplications, ctx, pathname],
    );

    // The default help menu links exclusively to GoodData resources (product documentation,
    // university, community, Slack). When white-labeling is enabled (the "Hide links to GoodData
    // documentation" setting) those must not leak into the branded header, so the host renders no
    // default help menu. An app that needs app-specific links replaces the whole menu through
    // headerOptions; an app that pushes nothing gets these product-wide links. (LX-2960)
    const helpMenuItems = useMemo(
        () =>
            headerOptions?.helpMenuItems ??
            (ctx.whiteLabeling?.enabled
                ? []
                : [...generateHeaderCommonHelpMenuItems(), ...generateHeaderStaticHelpMenuItems()]),
        [headerOptions, ctx.whiteLabeling?.enabled],
    );

    const accountMenuItems = useMemo<IHeaderMenuItem[]>(() => {
        const items = generateHeaderAccountMenuItems(
            ctx.workspacePermissions ?? ({} as IWorkspacePermissions),
            {
                workspaceId: features.workspaceId,
                featureFlags: ctx.settings,
                currentLanguage: locale,
            },
        );
        return areFeatureFlagOverridesEnabled
            ? insertBeforeLogout(items, { key: FEATURE_FLAG_OVERRIDES_MENU_ITEM_KEY })
            : items;
    }, [
        ctx.workspacePermissions,
        features.workspaceId,
        ctx.settings,
        locale,
        areFeatureFlagOverridesEnabled,
    ]);

    const handleMenuItemClick = useCallback(
        (item: IHeaderMenuItem, e?: MouseEvent | KeyboardEvent) => {
            // Modified clicks open the href natively; per-click side effects must go above this guard.
            if (isBrowserHandledMenuClick(item, e)) {
                return;
            }
            e?.preventDefault();
            if (item.onClick) {
                item.onClick(e ?? null);
                return;
            }
            if (item.key === LANGUAGE_MENU_ITEM_ID) {
                setIsLanguageDialogOpen(true);
                return;
            }
            if (item.key === FEATURE_FLAG_OVERRIDES_MENU_ITEM_KEY) {
                setFeatureFlagOverridesOpener("accountMenu");
                return;
            }
            if (item.key === LOGOUT_MENU_ITEM_KEY) {
                void getBackend().deauthenticate();
                return;
            }
            if (item.href) {
                if (item.target === "_blank") {
                    window.open(item.href, "_blank", "noopener,noreferrer");
                } else {
                    onNavigate(item.href);
                }
            }
        },
        [onNavigate],
    );

    const appPreloadOnHover = useAppPreloadOnHover(resolvedApplications, ctx, pathname);

    // Without this the anchor would do a full page load instead of a client-side navigation.
    const handleLogoClick = useCallback(
        (e: MouseEvent<HTMLAnchorElement>) => {
            if (!isPlainLeftClick(e)) {
                return;
            }
            e.preventDefault();
            onNavigate(LOGO_HREF);
        },
        [onNavigate],
    );

    const handleWorkspaceSelect = useCallback(
        (workspace: IHeaderWorkspace) => {
            const newId = workspace.id;
            // The picker reports a click on the current workspace too; navigating would leave the
            // application's own in-app route (which the host router does not observe) behind.
            if (!newId || newId === features.workspaceId) {
                return;
            }
            onNavigate(getWorkspaceSwitchPath(pathname, newId, resolvedApplications, ctx));
        },
        [pathname, onNavigate, resolvedApplications, ctx, features.workspaceId],
    );

    const organizationTitle = ctx.organization?.title ?? ctx.organization?.id;
    const workspacePicker =
        features.isWorkspaceApp && features.workspaceId ? (
            <AppHeaderWorkspacePicker
                backend={getBackend()}
                userId={ctx.user.login}
                workspaceId={features.workspaceId}
                onWorkspaceSelect={handleWorkspaceSelect}
            />
        ) : organizationTitle ? (
            <div className="gd-header-project">{organizationTitle}</div>
        ) : null;

    const hasTierEntitlement = ctx.entitlements?.some((e) => e.name === "Tier" && e.value);
    const defaultLogoTitle = hasTierEntitlement ? "GoodData Cloud" : "GoodData.CN";
    const logoTitle = ctx.whiteLabeling?.enabled
        ? ctx.user.organizationName || defaultLogoTitle
        : defaultLogoTitle;

    // White-label icons are applied whenever their URLs are set, independent of the `enabled` flag
    // (matching the standalone apps and the Appearance behavior). When no custom favicon is set we
    // fall back to the favicon index.html shipped (the organization favicon) instead of a hardcoded
    // "/favicon.ico": on the live platform index.html resolves the icon to
    // "<cdnurl>/organization/favicon.ico", and "/favicon.ico" is not served at the origin root — so
    // hardcoding it removed the favicon once a module mounted (DocumentHeader overwrites the link).
    const faviconUrl = ctx.whiteLabeling?.faviconUrl || initialFaviconUrl;

    // The host owns the browser tab title as "{page} - {brand}". The page segment defaults to the
    // active application's manifest title, but an embedded app can override it dynamically by emitting
    // a document-title-changed event (surfaced here as `appPageTitle`). When white-labeling
    // is enabled the brand is the organization name — preferring the user profile's name, then the
    // resolved organization descriptor title (the profile field is optional) — and is omitted (so
    // DocumentHeader drops the " - " separator) only when neither is set. The GoodData product name
    // is used solely when white-labeling is disabled, so a branded org never falls back to it.
    // In export mode the brand is omitted entirely: the export service prints document.title into
    // the PDF, and the standalone apps ship the bare page title there.
    const activeApplication = getActiveInternalApplication(resolvedApplications, ctx, pathname);
    // An app may report an empty page segment (e.g. no insight open); treat it the same as `undefined`
    // (omitted) so the tab falls back to the active application's manifest title rather than going blank.
    const documentPageTitle =
        appPageTitle ||
        (activeApplication
            ? getPluggableApplicationLocalizedTitle(activeApplication, ctx.preferredLocale)
            : undefined);
    const documentBrandTitle = ctx.isExportMode
        ? undefined
        : ctx.whiteLabeling?.enabled
          ? ctx.user.organizationName || ctx.organization?.title || ""
          : defaultLogoTitle;

    const headerColor = ctx.theme?.header?.backgroundColor ?? defaultHeaderTheme.backgroundColor;
    const headerTextColor = ctx.theme?.header?.color ?? defaultHeaderTheme.color;
    const activeColor = ctx.theme?.header?.activeColor ?? defaultHeaderTheme.activeColor;

    const enablePanel = useGenAiRightPanel(features.settings["enableGenAiRightPanel"] as boolean);
    const Wrapper = useCallback(
        ({
            children,
            chatIsOpen,
            mode,
            chatPosition = "right",
        }: {
            children: ReactNode;
            chatIsOpen: boolean;
            chatPosition?: "left" | "right";
            mode: GenAIAssistantMode;
        }) => {
            return (
                <main
                    className={e("content", {
                        chatIsOpen,
                        chatPosition,
                        mode,
                    })}
                >
                    {children}
                </main>
            );
        },
        [],
    );

    return (
        <HostChromeProviders locale={locale} additionalMessages={appMessages} backend={getBackend()}>
            <div className={b({ export: ctx.isExportMode === true })} style={headerHeightStyle}>
                <DocumentHeader
                    pageTitle={documentPageTitle}
                    brandTitle={documentBrandTitle}
                    faviconUrl={faviconUrl}
                    appleTouchIconUrl={ctx.whiteLabeling?.appleTouchIconUrl}
                />
                {isHeaderRendered ? (
                    <div
                        ref={headerRef}
                        className={e("header")}
                        onMouseOver={appPreloadOnHover.onMouseOver}
                        onMouseLeave={appPreloadOnHover.onMouseLeave}
                    >
                        <AppHeader
                            logoUrl={ctx.whiteLabeling?.logoUrl || defaultLogoUrl}
                            logoHref={LOGO_HREF}
                            onLogoClick={handleLogoClick}
                            logoTitle={logoTitle}
                            headerColor={headerColor}
                            headerTextColor={headerTextColor}
                            activeColor={activeColor}
                            userName={userName}
                            organizationName={ctx.organization?.title}
                            isAccessibilityCompliant
                            workspacePicker={workspacePicker}
                            menuItemsGroups={menuItemsGroups}
                            helpMenuItems={helpMenuItems}
                            accountMenuItems={accountMenuItems}
                            onMenuItemClick={handleMenuItemClick}
                            showUpsellButton={pricing.isTrial}
                            onUpsellButtonClick={pricing.onUpsellButtonClick}
                            expiredDate={pricing.isTrial ? pricing.expiredDate : undefined}
                            search={search.element}
                            showChatItem={showChatItem}
                            isChatOpen={chatIsOpen}
                            chatOpensAs={getChatOpensAs(enablePanel, chatMode)}
                            onChatItemClick={onChatToggle}
                            notificationsPanel={({ isMobile, closeNotificationsOverlay }) => (
                                <AppHeaderNotifications
                                    locale={locale}
                                    isMobile={isMobile}
                                    closeNotificationsOverlay={closeNotificationsOverlay}
                                    useAsOfDateParam
                                    enableExportToDocumentStorage={
                                        ctx.userSettings.enableExportToDocumentStorage ?? false
                                    }
                                />
                            )}
                        />
                    </div>
                ) : null}
                <Wrapper
                    chatIsOpen={Boolean(chatIsOpen && enablePanel)}
                    chatPosition={chatPosition}
                    mode={chatMode}
                >
                    {children}
                </Wrapper>
                {pricing.element}
                {isLanguageDialogOpen && languages ? (
                    <HostLanguageDialog
                        languages={languages}
                        ctx={ctx}
                        telemetry={shellTelemetry}
                        onClose={() => setIsLanguageDialogOpen(false)}
                    />
                ) : null}
                <HostNotificationDispatcher notification={notification} />
                {featureFlagOverrides ? (
                    <FeatureFlagOverrides
                        overrides={featureFlagOverrides}
                        settings={ctx.settings}
                        isOpen={featureFlagOverridesOpener !== undefined}
                        initialOverriddenOnly={featureFlagOverridesOpener === "badge"}
                        onBadgeClick={handleFeatureFlagOverridesBadgeClick}
                        onClose={handleFeatureFlagOverridesClose}
                    />
                ) : null}
                <LanguageChangedToast />
            </div>
        </HostChromeProviders>
    );
}

function insertBeforeLogout(items: IHeaderMenuItem[], item: IHeaderMenuItem): IHeaderMenuItem[] {
    const logoutIndex = items.findIndex(({ key }) => key === LOGOUT_MENU_ITEM_KEY);
    return logoutIndex === -1
        ? [...items, item]
        : [...items.slice(0, logoutIndex), item, ...items.slice(logoutIndex)];
}

interface IHostLanguageDialogProps {
    languages: ILanguages;
    ctx: IPlatformContext;
    telemetry: IPluggableAppTelemetryCallbacks | undefined;
    onClose: () => void;
}

function HostLanguageDialog({ languages, ctx, telemetry, onClose }: IHostLanguageDialogProps) {
    const isMobileDevice = useMediaQuery("mobileDevice");
    const isOpenTracked = useRef(false);

    // The event names the language the user sees. Tracked once, as `languages` changes on every render.
    useEffect(() => {
        if (isOpenTracked.current) {
            return;
        }
        isOpenTracked.current = true;
        const { currentLanguage, defaultLanguage } = languages;
        const context =
            currentLanguage === "default" ? (ctx.currentWorkspaceId ? "workspaceRoute" : "orgRoute") : "own";
        trackLanguageSettingsOpen(
            telemetry,
            "userMenu",
            currentLanguage === "default" ? defaultLanguage : currentLanguage,
            context,
        );
    }, [languages, telemetry, ctx.currentWorkspaceId]);

    return isMobileDevice ? (
        <LanguageMobileSelect {...languages} onClose={onClose} />
    ) : (
        <LanguageDialog {...languages} onClose={onClose} />
    );
}
