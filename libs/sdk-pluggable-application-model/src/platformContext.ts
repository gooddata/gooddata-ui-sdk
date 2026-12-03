// (C) 2026 GoodData Corporation

import {
    type ApplicationScope,
    type IColorPalette,
    type IEntitlementDescriptor,
    type ILocale,
    type ITheme,
    type IUser,
    type IUserSettings,
    type IUserWorkspaceSettings,
    type IWhiteLabeling,
    type IWorkspacePermissions,
    type ObjRef,
    type PluggableApplicationRegistryItem,
} from "@gooddata/sdk-model";

/**
 * Pluggable application embedding mode.
 *
 * @alpha
 */
export type EmbeddingMode = "none" | "iframe";

/**
 * Panther tier.
 *
 * @alpha
 */
export enum PantherTier {
    TRIAL = "TRIAL",
    INTERNAL = "INTERNAL",
    POC = "POC",
    LABS = "LABS",
    DEMO = "DEMO",
}

/**
 * Organization information available in the platform context.
 *
 * @alpha
 */
export interface IOrganization {
    id: string;
    title?: string;
    bootstrapUser?: ObjRef;
    bootstrapUserGroup?: ObjRef;
    identityProviderType?: string;
}

/**
 * Organization-level permissions.
 *
 * @remarks
 * There is no canonical org-permissions type in `@gooddata/sdk-model` today; this interface is intentionally minimal
 * and expected to evolve.
 *
 * @alpha
 */
export interface IOrganizationPermissions {
    canManageOrganization?: boolean;
    hasBaseUiAccess?: boolean;
    canCreateDevToken?: boolean;
}

/**
 * Navigation facade exposed to pluggable applications.
 *
 * @alpha
 */
export interface IPluggableApplicationNavigation {
    go(to: string): void;
    openApp(id: string, path?: string): void;
}

// ---------------------------------------------------------------------------
// Authentication credentials
// ---------------------------------------------------------------------------

/**
 * Cookie / session-based authentication — no explicit credentials required.
 *
 * @alpha
 */
export interface IContextDeferredAuthCredentials {
    type: "contextDeferred";
    /**
     * Optional external identity-provider identifier for SSO flows.
     * When building a backend with `ContextDeferredAuthProvider`, pass
     * this value to `createNotAuthenticatedHandler` (or equivalent) so
     * the redirect targets the correct IdP login page.
     */
    externalProviderId?: string;
}

/**
 * GoodData API-token authentication.
 *
 * @alpha
 */
export interface IApiTokenAuthCredentials {
    type: "apiToken";
    token: string;
}

/**
 * JWT-based authentication.
 *
 * @alpha
 */
export interface IJwtAuthCredentials {
    type: "jwt";
    token: string;
    secondsBeforeTokenExpirationToCallReminder?: number;
}

/**
 * Authentication credentials for building a backend instance.
 *
 * @remarks
 * The shell application determines authentication method and passes the
 * resolved credentials in the platform context. Client applications use
 * them to construct their own backend instance.
 *
 * @alpha
 */
export type IAuthCredentials =
    | IContextDeferredAuthCredentials
    | IApiTokenAuthCredentials
    | IJwtAuthCredentials;

// ---------------------------------------------------------------------------
// Platform context
// ---------------------------------------------------------------------------

/**
 * Effective settings for the active application scope.
 *
 * @remarks
 * - On workspace-scoped routes this is `IUserWorkspaceSettings`, which the backend
 *   produces from the org → workspace → user cascade.
 * - On organization-scoped routes this is `IUserSettings`, which the backend
 *   produces from the org → user cascade.
 *
 * Prefer reading {@link IPlatformContextV1.settings} for feature flags, locale, theme keys
 * and other values whose source can be overridden at the workspace level.
 *
 * Read the raw {@link IPlatformContextV1.userSettings} or {@link IPlatformContextV1.workspaceSettings}
 * only when you specifically need a field from one shape (e.g. the workspace identifier).
 *
 * @alpha
 */
export type IEffectiveSettings = IUserSettings | IUserWorkspaceSettings;

/**
 * Narrows {@link IEffectiveSettings} to the workspace-scoped shape.
 *
 * @alpha
 */
export function isWorkspaceScopedSettings(settings: IEffectiveSettings): settings is IUserWorkspaceSettings {
    return typeof (settings as IUserWorkspaceSettings).workspace === "string";
}

/**
 * Platform context contract version 1.0.
 *
 * @remarks
 * The shell application populates this context after bootstrapping and
 * passes it to pluggable (client) applications. It intentionally does NOT
 * include a backend instance — client applications create their own using
 * the provided {@link IAuthCredentials} to avoid SDK version desync.
 *
 * @alpha
 */
export interface IPlatformContextV1 {
    version: "1.0";

    /**
     * Authentication credentials resolved by the shell.
     * Client applications use these to build their own backend instance.
     */
    auth: IAuthCredentials;

    user: IUser;
    organization?: IOrganization;

    organizationPermissions?: IOrganizationPermissions;
    workspacePermissions?: IWorkspacePermissions;

    entitlements?: IEntitlementDescriptor[];

    /**
     * Raw user-level settings (org → user cascade).
     *
     * @remarks
     * Prefer {@link IPlatformContextV1.settings} for reads that may be overridden at
     * the workspace level (feature flags, locale, theme). Use this raw view only
     * when you specifically need a user-scoped field such as `userId`.
     */
    userSettings: IUserSettings;

    /**
     * Raw workspace-scoped settings for the current user (org → workspace → user cascade).
     *
     * @remarks
     * Populated by the host when the active route is workspace-scoped, `undefined` otherwise.
     *
     * Prefer {@link IPlatformContextV1.settings} for general reads. Use this raw view only
     * when you specifically need a workspace-scoped field (e.g. the `workspace` identifier).
     */
    workspaceSettings?: IUserWorkspaceSettings;

    /**
     * Effective settings for the active application scope.
     *
     * @remarks
     * - Workspace-scoped routes: equals `workspaceSettings` (org → workspace → user cascade).
     * - Organization-scoped routes: equals `userSettings` (org → user cascade).
     *
     * This is the canonical read path for feature flags, locale, theme, and other
     * values whose source can be overridden at the workspace level.
     */
    settings: IEffectiveSettings;

    whiteLabeling: IWhiteLabeling | undefined;
    preferredLocale?: ILocale;
    pantherTier?: PantherTier;
    theme?: ITheme;
    colorPalette?: IColorPalette;

    currentWorkspaceId?: string;

    /**
     * Title of the current workspace.
     *
     * @remarks
     * The host sets it on workspace-scoped routes before it mounts the application. It is
     * `undefined` on organization-scoped routes and when the title could not be loaded.
     */
    currentWorkspaceTitle?: string;

    currentApplicationScope?: ApplicationScope;

    /**
     * Workspace-scoped applications available to the current user, sorted by `menuOrder`.
     *
     * @remarks
     * The host resolves these from the local and remote registries and applies every requirement it can
     * evaluate organization-wide: `isEnabled`, the allowed-standard-applications list, BASE_UI_ACCESS,
     * `requiredOrganizationPermissions` and `requiredEntitlements`.
     *
     * The two requirements a single workspace answers — `requiredWorkspacePermissions` and
     * `requiredSettings` — are deliberately NOT applied, because an application listing several
     * workspaces has to decide per workspace. Evaluate them with `evaluateCondition` against that
     * workspace's `toPluggableApplicationWorkspacePermissions(permissions)` and its settings. A feature
     * flag can be on for one workspace alone (early access values resolve into its settings), so a
     * decision taken here would hide the application from every workspace that has it.
     */
    availableApplications?: PluggableApplicationRegistryItem[];

    embeddingMode: EmbeddingMode;

    /**
     * Origin of the parent window that embeds the application, when the host has validated it.
     *
     * @remarks
     * The host sets it only with token embedding and `enableEmbeddingOriginValidation` on, after the
     * backend confirmed that the origin of the first `setApiToken` is in the embedding origins of the
     * organization, and only when the parent window sent that message. So it is always a validated
     * origin of the parent, and the application can post its events to it with no second check. It is
     * not set in all other cases.
     */
    embeddingParentOrigin?: string;

    isExportMode?: boolean;
}

/**
 * Platform context contract.
 *
 * @alpha
 */
export type IPlatformContext = IPlatformContextV1;

/**
 * Type guard for {@link IPlatformContextV1}.
 *
 * @alpha
 */
export function isPlatformContextV1(context: unknown): context is IPlatformContextV1 {
    return (
        typeof context === "object" &&
        context !== null &&
        "version" in context &&
        (context as { version?: unknown }).version === "1.0"
    );
}
