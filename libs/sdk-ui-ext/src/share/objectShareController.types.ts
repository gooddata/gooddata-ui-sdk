// (C) 2026 GoodData Corporation

import type { AccessGranularPermission, ObjRef } from "@gooddata/sdk-model";
import type { GoodDataSdkError } from "@gooddata/sdk-ui";
import type { GeneralAccessValue, IUiPickedGrantee, UiGranteeAsyncPageLoader } from "@gooddata/sdk-ui-kit";

import type { IObjectAccessSummary, IObjectShareLabel } from "./types.js";

/**
 * Permission level surfaced in the share dialog — the model's granular access
 * permission (VIEW / SHARE / EDIT), assignable from the permission menu.
 *
 * @internal
 */
export type ObjectSharePermissionLevel = AccessGranularPermission;

/**
 * Known identity facts of a grantee: real name/email only, never an id fallback.
 * Undefined fields are unknown and may be backfilled.
 *
 * @internal
 */
export interface IGranteeIdentityFacts {
    /** Real full name (users) / group name, when known. */
    name?: string;
    /** Real email, when known (users only). */
    email?: string;
}

/**
 * Signed-in user's identity: real facts plus the stable `id` (profile login)
 * used as the display fallback, mirroring grantee rows.
 *
 * @internal
 */
export interface ISelfIdentity extends IGranteeIdentityFacts {
    id: string;
}

/**
 * Dialog row derived from a backend grant. `name`/`email` are real facts only;
 * display fallbacks are `granteeDisplayPair`'s concern.
 *
 * @internal
 */
export interface IObjectShareGrantee extends IGranteeIdentityFacts {
    /** Stable id used as the dialog row's React key. `user:<ref>` / `group:<ref>`. */
    id: string;
    kind: "user" | "group";
    granteeRef: ObjRef;
    /**
     * Whether this row is the signed-in user's own grant. Derived from the
     * profile, so it holds for rows of any origin (fetched or optimistic).
     */
    isSelf?: boolean;
    /**
     * EFFECTIVE permission level shown on the row — the stronger of {@link IObjectShareGrantee.directLevel}
     * and {@link IObjectShareGrantee.inheritedLevel}, so a grantee who only inherits a level is not
     * understated as VIEW. EDIT on the row named by `roleLockedGranteeId`.
     */
    level: ObjectSharePermissionLevel;
    /**
     * Permission level granted by THIS workspace, or undefined when the grantee's
     * access is inherited-only (a group, or a parent workspace in a hierarchy).
     * This — not {@link IObjectShareGrantee.level} — is what a re-grade writes and what decides whether
     * there is a grant here to remove: inherited access cannot be revoked from here.
     */
    directLevel?: ObjectSharePermissionLevel;
    /**
     * Inherited permission to surface as a warning: set when inheritance carries the
     * grantee above their direct grant (including inherited-only, where the whole
     * displayed level is inherited). Undefined when the direct grant already covers
     * the effective permission. Drives the row's warning badge.
     */
    effectivePermission?: ObjectSharePermissionLevel;
    /**
     * Strongest permission the grantee inherits (via a group, or a parent workspace),
     * regardless of the current direct level. Retained from the fetch so the
     * displayed level and badge can be recomposed locally when the direct level
     * changes (no refetch).
     */
    inheritedLevel?: ObjectSharePermissionLevel;
    /**
     * Row-level in-flight state for optimistic updates: `"saving"` while a level
     * change or freshly-added grant is being committed, `"removing"` while a
     * removal is in flight. Undefined when the row reflects committed state.
     */
    pending?: "saving" | "removing";
}

/**
 * @internal
 */
export type ObjectShareRoleAccess = "workspaceManager" | "visualizationManager";

/**
 * @internal
 */
export interface IObjectShareControllerState {
    subview: "main" | "addGrantee";
    status: "idle" | "loading" | "success" | "error" | "saving";
    error?: GoodDataSdkError;
    summary: IObjectAccessSummary | undefined;
    grantees: IObjectShareGrantee[];
    /**
     * Id of the grantee row whose permission menu manages the signed-in user's OWN
     * access (the "restrict own access" design), whatever else is listed. Consumers
     * gate lowering behind a confirm and disable the levels above the row's own.
     * Undefined for a workspace manager or with `roleLockedGranteeId` (their access is not this
     * grant) and while their identity is unresolved, which `granteeControlsLocked` covers.
     */
    selfManagedGranteeId: string | undefined;
    /**
     * Levels the self-managed row's permission menu must disable — those above the
     * caller's own current level (you can't raise yourself). Set exactly when
     * `selfManagedGranteeId` is; every other row is unconstrained here (the backend
     * is the authority on what may be granted).
     */
    selfManagedDisabledLevels: ObjectSharePermissionLevel[] | undefined;
    /**
     * Levels the workspace-rule permission menu must disable — those below an
     * inherited workspace grant, which can't be lowered from this workspace.
     * Undefined when no level is inherited.
     */
    workspaceDisabledLevels: ObjectSharePermissionLevel[] | undefined;
    /**
     * Levels the caller cannot grant to anyone, because they hold less themselves —
     * the server refuses such a write. Taken from the backend's answer for the caller,
     * which covers groups, parent workspaces and workspace permissions. Without that
     * answer, proven from the caller's OWN grant row only, and undefined when they have
     * no row or may be a workspace manager.
     */
    grantableDisabledLevels: ObjectSharePermissionLevel[] | undefined;
    /**
     * The strongest level the caller holds on the object, or undefined while unknown.
     * The server refuses changing or removing a grant above it, so consumers lock such rows.
     */
    callerLevel: ObjectSharePermissionLevel | undefined;
    /**
     * Whether USER-row controls must stay disabled because no row can be told apart
     * from the caller's own grant yet (profile pending or silently failed) — mutating
     * one then would bypass the self-restriction confirm and can lose access for good.
     * Set however many rows are listed. Group rows are never the caller, and a known
     * workspace manager needs no confirm, so neither sets this.
     */
    granteeControlsLocked: boolean;
    /**
     * The workspace role that gives the caller access regardless of the grants listed, explained
     * by a note: "workspaceManager" for MANAGE, "visualizationManager" for MANAGE_VISUALIZATIONS
     * on a visualization the backend reports EDIT for. Set only on a successfully FETCHED list
     * and a permission known to be granted, never while drafting.
     */
    roleAccess: ObjectShareRoleAccess | undefined;
    /**
     * Id of the caller's own row while a visualization manager role gives them EDIT: shown at
     * EDIT, and nothing on it may change.
     */
    roleLockedGranteeId: string | undefined;
    /**
     * Id of the caller's own row while it holds the only EDIT on the object (see `isSoleEditor`).
     * The backend refuses lowering or removing that grant until someone else can edit.
     */
    soleEditorGranteeId: string | undefined;
    generalAccess: GeneralAccessValue;
    /**
     * Permission level of the all-workspace-members rule when general access is
     * WORKSPACE. Drives the workspace row's permission dropdown. Meaningless (and
     * not shown) while general access is RESTRICTED.
     */
    workspaceLevel: ObjectSharePermissionLevel;
    /**
     * Strongest workspace-wide level inherited from parent workspaces, or
     * undefined when none. Inherited access grants every user of this workspace
     * access too, yet cannot be revoked or lowered from here — consumers disable
     * the Restricted option and the workspace-rule levels below this.
     * `generalAccess` and `workspaceLevel` already account for it.
     */
    workspaceInheritedLevel: ObjectSharePermissionLevel | undefined;
    /**
     * Whether the workspace-rule level dropdown must be read-only: this workspace
     * holds no rule of its own to re-grade (access is inherited-only), or an
     * inherited EDIT pins the effective level regardless of the direct grant.
     */
    workspaceLevelLocked: boolean;
    /**
     * Whether a workspace-level re-grade is in flight. Consumers disable the
     * workspace permission dropdown while true so rapid toggles can't issue
     * overlapping writes that settle out of order.
     */
    workspaceLevelSaving: boolean;

    /**
     * Labels (display forms) of the shared attribute, in source order. Empty for
     * objects without labels (e.g. facts) — the labels picker is then hidden.
     */
    labels: IObjectShareLabel[];
    /**
     * Whether per-label scope resolution has finished. While false, a grantee's
     * label scope is not yet known: consumers must not treat a missing
     * `selectedLabelIdsByGrantee` entry as "all selected" for editing, and should
     * keep the Add action disabled.
     */
    labelsResolved: boolean;
    /**
     * True until the session's FIRST label-scope resolution settles. Unlike
     * {@link labelsResolved} it never turns back on (a mid-session re-probe only
     * re-disables controls), and a resolution that settles with failures counts
     * too — so loading placeholders keyed on it can't stick forever or flash
     * back mid-session.
     */
    labelsInitializing: boolean;
    /**
     * Per-grantee label scope: grantee id → the label ids that grantee can access,
     * whether granted here or inherited. The primary label is always included.
     *
     * A MISSING entry means the scope is not resolved for that grantee — only then may a
     * consumer fall back to all labels, and only once {@link labelsResolved}. An entry
     * that is an EMPTY array is a resolved answer: no non-primary label is in scope.
     */
    selectedLabelIdsByGrantee: Record<string, string[]>;
    /**
     * The subset of {@link selectedLabelIdsByGrantee} a grantee only INHERITS (from a
     * group, or a parent workspace) with no grant on the label in this workspace.
     * Those labels are in scope but cannot be re-scoped here: there is nothing local
     * to revoke, so consumers render them locked. Same rule as a grantee row whose
     * object access is inherited-only, which cannot be removed either.
     */
    inheritedLabelIdsByGrantee: Record<string, string[]>;

    /** Pending confirm — when set, the confirm dialog is visible. */
    pendingGeneralAccess?: GeneralAccessValue;
    /** Grantees staged in the add-grantee dialog before confirmation. */
    pendingGrantees: IUiPickedGrantee[];
    /**
     * Ids of the listed grantees, which the add-grantee picker does not offer. Rows whose
     * removal is still in flight are included until the removal lands.
     */
    grantedIds: ReadonlySet<string>;
}

/**
 * @internal
 */
export interface IObjectShareControllerActions {
    openAddGrantee: () => void;
    closeAddGrantee: () => void;
    setPendingGrantees: (next: IUiPickedGrantee[]) => void;
    /**
     * Page loader for the add-grantee picker. Wraps `getAvailableAssignees`, which
     * searches and pages users or groups on the backend.
     */
    loadGranteePage: UiGranteeAsyncPageLoader;
    /** Commit all pending grantees to the backend. */
    confirmAddGrantees: () => Promise<void>;

    /** Change the permission level for a single grantee. Auto-saves. */
    changePermissionLevel: (granteeId: string, level: ObjectSharePermissionLevel) => Promise<void>;
    /** Remove a grantee. Auto-saves. */
    removeGrantee: (granteeId: string) => Promise<void>;
    /**
     * Scope a grantee's access to the given label ids (the primary label is always
     * kept). Sends a per-label VIEW/none grant for each label that changed. Auto-saves.
     */
    changeGranteeLabels: (granteeId: string, selectedLabelIds: string[]) => Promise<void>;

    /** Stage a general access change; opens the confirm dialog. */
    requestGeneralAccessChange: (next: GeneralAccessValue) => void;
    cancelGeneralAccessChange: () => void;
    /** Commit the pending general access change. Auto-saves. */
    confirmGeneralAccessChange: () => Promise<void>;
    /**
     * Change the all-workspace-members rule's permission level. Only meaningful
     * while general access is WORKSPACE. Auto-saves, no confirm — unlike the
     * high-impact RESTRICTED↔WORKSPACE toggle, this only re-grades an
     * already-granted rule.
     */
    changeWorkspaceLevel: (level: ObjectSharePermissionLevel) => Promise<void>;
}

/**
 * A transient edit overlaid on a fetched grantee row (keyed by grantee id in
 * `mergeGrantees`). The pending-guard keeps at most one edit in flight per id.
 * A pending edit that superseded an already-COMMITTED entry (an added row, an
 * earlier level change) carries it as `settled`, because the fetched base no longer
 * holds that row's last-settled state: failure restores `settled`, success drops it.
 * With no `settled`, failure deletes the entry, reverting to the fetched row.
 *
 * @internal
 */
export type GranteeEdit =
    | { kind: "level"; level: ObjectSharePermissionLevel; pending: boolean; settled?: GranteeEdit }
    | { kind: "added"; grantee: IObjectShareGrantee; pending: boolean; settled?: GranteeEdit }
    | { kind: "removed"; pending: boolean; settled?: GranteeEdit }
    /**
     * Pending marker only — the row renders exactly as it stands. For a write that
     * locks the row without changing its access (a label-scope edit), so nothing has
     * to invent a level: reusing the `level` overlay would record the DISPLAYED level
     * as the direct grant, and that level is the effective one.
     */
    | { kind: "locked"; pending: boolean; settled?: GranteeEdit };

/**
 * Transient edit of the all-workspace-users rule (general access + its level),
 * overlaid on the fetched rule state in the hook. Same lifecycle and `settled`
 * semantics as {@link GranteeEdit}, one edit in flight at a time.
 *
 * @internal
 */
export interface IRuleEdit {
    generalAccess: GeneralAccessValue;
    level: ObjectSharePermissionLevel;
    pending: boolean;
    /** The committed rule edit this pending one superseded; restored on failure. */
    settled?: IRuleEdit;
}

/**
 * Unsaved access for an object that does not exist yet.
 *
 * @internal
 */
export interface IObjectShareDraft {
    granteeEdits: Readonly<Record<string, GranteeEdit>>;
    ruleEdit: IRuleEdit | undefined;
}

/**
 * @internal
 */
export interface IObjectShareController {
    state: IObjectShareControllerState;
    actions: IObjectShareControllerActions;
    /** The session's unsaved access. Undefined outside draft mode. */
    draft: IObjectShareDraft | undefined;
}

/**
 * Options for {@link useObjectShareController}.
 *
 * @internal
 */
export interface IUseObjectShareOptions {
    /**
     * Labels (display forms) of the shared attribute, enabling the per-grantee
     * label-scope picker. Omit for objects without labels (e.g. facts).
     */
    labels?: IObjectShareLabel[];
    /**
     * Whether loading the object's labels failed. While true the controller stays
     * label-unresolved so every access-changing control is disabled: with the
     * label set unknown, reconciling access would diff against an empty set and
     * silently orphan any real per-label grants. Distinct from an object that
     * genuinely has no labels (omit `labels`), where editing is safe.
     */
    labelsError?: boolean;
    /**
     * Whether the object's labels are still loading. Same gating as `labelsError`:
     * the labels aren't passed yet, so an empty list must not read as label-free.
     */
    labelsLoading?: boolean;
    /**
     * Manage access for an object that does not exist yet. Nothing is written.
     * Requires no `target`, and `labels` is ignored.
     */
    draft?: boolean;
    /** Draft to carry on from. */
    initialDraft?: IObjectShareDraft;
    /**
     * What a draft's general access starts as; an untouched default is never sent.
     * Defaults to RESTRICTED, understating rather than overstating actual access.
     */
    initialDraftGeneralAccess?: GeneralAccessValue;
}
