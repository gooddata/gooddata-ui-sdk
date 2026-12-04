// (C) 2026 GoodData Corporation

import { defineMessages } from "react-intl";

/**
 * Messages owned by the connected `ObjectShareDialog` and its hooks. Strings
 * for the consumer's launcher button or inline access row live in the
 * consumer's own bundle (see e.g. `analyticsCatalog.share.*` in
 * `@gooddata/sdk-ui-catalog`).
 *
 * @internal
 */
export const objectShareMessages = defineMessages({
    confirmRestrictTitle: { id: "objectShare.confirm.restrict.title" },
    confirmRestrictDescription: { id: "objectShare.confirm.restrict.description" },
    confirmGrantWorkspaceTitle: { id: "objectShare.confirm.grantWorkspace.title" },
    confirmGrantWorkspaceDescription: { id: "objectShare.confirm.grantWorkspace.description" },
    confirmButton: { id: "objectShare.confirm.button" },
    selfRestrictTitle: { id: "objectShare.selfRestrict.title" },
    /**
     * Single source for the self-restriction warning: shown as the confirm dialog
     * body AND as the disabled-option tooltip in the self row's permission menu —
     * the copy must stay identical in both places by design.
     */
    selfRestrictWarning: { id: "objectShare.selfRestrict.warning" },
    removeAccessTitle: { id: "objectShare.removeAccess.title" },
    removeAccessSelfTitle: { id: "objectShare.removeAccess.self.title" },
    /**
     * Disabled-option tooltip on the workspace rule's permission menu for levels
     * below an inherited workspace-wide grant, which they could never lower.
     */
    workspaceLevelInherited: { id: "objectShare.workspaceLevel.inherited" },
    /**
     * Disabled-action tooltip on a grantee row's Remove access, for a grantee whose
     * access is inherited only — there is no grant in this workspace to revoke.
     */
    granteeRemoveInherited: { id: "objectShare.granteeRemove.inherited" },
    /** Tooltip on a user row whose grant is above the caller's level, so they can't change or remove it. */
    granteeAboveCallerUser: { id: "objectShare.grantee.aboveCaller.user" },
    /** Tooltip on a group row whose grant is above the caller's level. */
    granteeAboveCallerGroup: { id: "objectShare.grantee.aboveCaller.group" },
    /** Disabled-level tooltip for picks an inherited grant already covers. */
    granteeLevelInheritedCovered: { id: "objectShare.granteeLevel.inheritedCovered" },
    /**
     * Error toast for a write the backend refused as an escalation. Distinct from the
     * generic failure: the change was rejected on purpose, retrying will not help.
     */
    toastEscalationRefused: { id: "objectShare.toast.escalationRefused" },
    granteeYou: { id: "objectShare.grantee.you" },
    roleNotePrefix: { id: "objectShare.adminNote.prefix" },
    granteeCoveredByWorkspacePermission: { id: "objectShare.grantee.coveredByWorkspacePermission" },
    /** Tooltip on the caller's own row while they are the only one who can edit the object. */
    granteeSoleEditor: { id: "objectShare.grantee.soleEditor" },
    emptyGrantees: { id: "objectShare.emptyGrantees" },
    emptyGranteesHint: { id: "objectShare.emptyGrantees.hint" },
    toastGranteeAdded: { id: "objectShare.toast.granteeAdded" },
    toastAccessUpdated: { id: "objectShare.toast.accessUpdated" },
    toastGeneralAccessUpdated: { id: "objectShare.toast.generalAccessUpdated" },
    toastError: { id: "objectShare.toast.error" },
    toastLabelScopePartial: { id: "objectShare.toast.labelScopePartial" },
    loadError: { id: "objectShare.loadError" },
});

/**
 * Remove-access confirm bodies by kind; `selfRestrict` reuses the self-restriction warning.
 *
 * @internal
 */
export const objectShareRemoveAccessMessages = defineMessages({
    loseAccess: { id: "objectShare.removeAccess.loseAccess" },
    inheritedStays: { id: "objectShare.removeAccess.inheritedStays" },
    workspaceStays: { id: "objectShare.removeAccess.workspaceStays" },
    selfLoseAccess: { id: "objectShare.removeAccess.selfLoseAccess" },
    selfLoseEditAccess: { id: "objectShare.removeAccess.selfLoseEditAccess" },
});

/**
 * @internal
 */
export const objectShareRoleNoteMessages = defineMessages({
    workspaceManager: { id: "objectShare.adminNote" },
    visualizationManager: { id: "objectShare.visualizationManagerNote" },
});

/**
 * The dialog heading, one whole sentence per shared object kind rather than one message
 * branching on the kind: a translator then sees short titles they can inflect freely,
 * which interpolating the type name into a template would not allow.
 *
 * @internal
 */
export const objectShareTitleMessages = defineMessages({
    attribute: { id: "objectShare.title.attribute" },
    fact: { id: "objectShare.title.fact" },
    label: { id: "objectShare.title.label" },
    measure: { id: "objectShare.title.measure" },
    computedAttribute: { id: "objectShare.title.computedAttribute" },
    insight: { id: "objectShare.title.insight" },
    other: { id: "objectShare.title.other" },
});
