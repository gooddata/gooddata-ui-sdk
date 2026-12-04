// (C) 2026 GoodData Corporation

import { type AccessGranularPermission, type ObjRef, areObjRefsEqual } from "@gooddata/sdk-model";

import {
    type GranteeItem,
    type IGranularGrantee,
    isGranteeRules,
    isGranularGrantee,
    isGranularGranteeGroup,
    isGranularGranteeUser,
} from "./types.js";

/**
 * Which confirm removing a grantee waits on, by the access they keep afterwards.
 *
 * @internal
 */
export type RemoveGranteeConfirmKind =
    | "restrict"
    | "loseAccess"
    | "workspaceStays"
    | "selfLoseAccess"
    | "selfLoseEditAccess"
    | "selfRestrict";

const LEVEL_RANK: Record<AccessGranularPermission, number> = { VIEW: 0, SHARE: 1, EDIT: 2 };

const strongestLevel = (permissions: readonly AccessGranularPermission[]) =>
    permissions.reduce((max, level) => Math.max(max, LEVEL_RANK[level]), -1);

const holdsEdit = (grantee: IGranularGrantee) =>
    grantee.permissions.includes("EDIT") || grantee.inheritedPermissions.includes("EDIT");

/**
 * Picks the confirm for removing `removed`, read from its listed row (the menu hands it over emptied).
 * Undefined without granular permissions, and for a workspace manager's own row, the role keeps access.
 *
 * @internal
 */
export function removeGranteeConfirmKind(
    removed: GranteeItem,
    grantees: readonly GranteeItem[],
    isCurrentUserWorkspaceManager: boolean,
): RemoveGranteeConfirmKind | undefined {
    const grantee = grantees.find((g) => areObjRefsEqual(g.id, removed.id)) ?? removed;
    if (isGranteeRules(grantee)) {
        return "restrict";
    }
    const allUsersLevel = Math.max(
        -1,
        ...grantees
            .filter(isGranteeRules)
            .map((g) => strongestLevel([...g.permissions, ...g.inheritedPermissions])),
    );
    if (isGranularGranteeUser(grantee) && grantee.isCurrentUser) {
        if (isCurrentUserWorkspaceManager) {
            return undefined;
        }
        if (allUsersLevel < 0) {
            return grantee.permissions.includes("EDIT") ? "selfLoseEditAccess" : "selfLoseAccess";
        }
        return allUsersLevel < strongestLevel(grantee.permissions) ? "selfRestrict" : "workspaceStays";
    }
    if (isGranularGranteeUser(grantee) || isGranularGranteeGroup(grantee)) {
        return allUsersLevel < 0 ? "loseAccess" : "workspaceStays";
    }
    return undefined;
}

/**
 * The grantee holding the last EDIT, which may not be lowered or removed while the current user has, or had when the
 * dialog `loaded`, a direct EDIT: the rule the backend applies to other objects.
 *
 * @internal
 */
export function findLastEditor(
    grantees: readonly GranteeItem[],
    loaded: readonly GranteeItem[],
): ObjRef | undefined {
    const selfEdits = [...loaded, ...grantees].some(
        (g) =>
            isGranularGranteeUser(g) &&
            g.isCurrentUser &&
            g.permissions.includes("EDIT") &&
            !g.inheritedPermissions.includes("EDIT"),
    );
    if (!selfEdits) {
        return undefined;
    }
    const editors = grantees.filter(isGranularGrantee).filter(holdsEdit);
    if (editors.length !== 1) {
        return undefined;
    }
    const [editor] = editors;
    return editor && !editor.inheritedPermissions.includes("EDIT") ? editor.id : undefined;
}
