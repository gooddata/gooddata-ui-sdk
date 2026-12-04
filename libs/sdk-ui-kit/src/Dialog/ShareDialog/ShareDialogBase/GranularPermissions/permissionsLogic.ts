// (C) 2023-2026 GoodData Corporation

import { invariant } from "ts-invariant";

import { type AccessGranularPermission } from "@gooddata/sdk-model";

import { granularPermissionMessageTooltips } from "../../../../locales.js";
import { type CurrentUserPermissions } from "../../types.js";
import {
    type IGranteePermissionsPossibilities,
    type IGranteePermissionsPossibility,
    type IGranularGrantee,
    type IGranularPermissionTypeItem,
    isGranularGranteeUser,
} from "../types.js";

const allPermissionsSorted: AccessGranularPermission[] = ["EDIT", "SHARE", "VIEW"];

export const getEffectivePermission = (
    permissions: AccessGranularPermission[],
    inheritedPermissions: AccessGranularPermission[],
    isSharedObjectLocked: boolean,
): AccessGranularPermission => {
    const allUserPermissions = [...permissions, ...inheritedPermissions];

    const effectivePermission = allPermissionsSorted.find((permission) =>
        allUserPermissions.includes(permission),
    );

    invariant(effectivePermission, "Provided item permissions are incomplete or invalid");

    if (isSharedObjectLocked && effectivePermission === "EDIT") {
        return "SHARE";
    }

    return effectivePermission;
};

const noChangeAvailableTooltipId = (grantee: IGranularGrantee) =>
    isGranularGranteeUser(grantee)
        ? granularPermissionMessageTooltips.noChangeAvailableForUser.id
        : granularPermissionMessageTooltips.noChangeAvailableForGroup.id;

const disableWithTooltip = (possibility: IGranteePermissionsPossibility, tooltip: string) => {
    possibility.enabled = false;
    possibility.tooltip = tooltip;
};

const getPermissionTypeItems = (
    grantee: IGranularGrantee,
    currentUserPermissions: CurrentUserPermissions,
    isSharedObjectLocked: boolean,
): IGranularPermissionTypeItem[] => {
    return allPermissionsSorted.map<IGranularPermissionTypeItem>((permission, permissionIndex) => {
        const item: IGranularPermissionTypeItem = {
            id: permission,
            enabled: true,
            tooltip: "",
            hidden: false,
        };

        // don't allow setting permissions higher that the current user
        if (
            (permission === "EDIT" && !currentUserPermissions.canEditAffectedObject) ||
            (permission === "SHARE" && !currentUserPermissions.canShareAffectedObject) ||
            !currentUserPermissions.canViewAffectedObject
        ) {
            disableWithTooltip(item, "shareDialog.share.granular.grantee.tooltip.cannotGrantHigher");
        }

        // hide Edit & share on inherited object
        if (permission === "EDIT" && isSharedObjectLocked) {
            item.hidden = true;
        }

        // don't allow setting permission lower that permission obtained indirectly
        grantee.inheritedPermissions.forEach((inheritedPermission) => {
            const inheritedPermissionIndex = allPermissionsSorted.indexOf(inheritedPermission);
            if (permissionIndex > inheritedPermissionIndex) {
                disableWithTooltip(
                    item,
                    isGranularGranteeUser(grantee)
                        ? granularPermissionMessageTooltips.cannotGrantLowerForUser.id
                        : granularPermissionMessageTooltips.cannotGrantLowerForGroup.id,
                );
            }
        });

        return item;
    });
};

export const getGranteePossibilities = (
    grantee: IGranularGrantee,
    currentUserPermissions: CurrentUserPermissions,
    isSharedObjectLocked: boolean,
    isLastEditor = false,
): IGranteePermissionsPossibilities => {
    const granteeEffectivePermission = getEffectivePermission(
        grantee.permissions,
        grantee.inheritedPermissions,
        isSharedObjectLocked,
    );

    // the "Remove" option state
    const remove: IGranteePermissionsPossibility = {
        enabled: true,
        tooltip: "",
    };

    // state of the whole permissions selection dropdown
    const change: IGranteePermissionsPossibility = {
        enabled: true,
        tooltip: "",
    };

    //state of the permissions selection dropdown items
    const permissionTypeItems = getPermissionTypeItems(grantee, currentUserPermissions, isSharedObjectLocked);

    // cannot change or remove permissions of a grantee that has higher permission than the current user
    if (
        (granteeEffectivePermission === "EDIT" && !currentUserPermissions.canEditAffectedObject) ||
        (granteeEffectivePermission === "SHARE" && !currentUserPermissions.canShareAffectedObject)
    ) {
        const tooltipId = isGranularGranteeUser(grantee)
            ? granularPermissionMessageTooltips.cannotChangeHigherForUser.id
            : granularPermissionMessageTooltips.cannotChangeHigherForGroup.id;
        disableWithTooltip(change, tooltipId);
        disableWithTooltip(remove, tooltipId);
    }

    // cannot remove permission that is defined on the object in parent workspace
    if (remove.enabled && grantee.inheritedPermissions.length !== 0) {
        disableWithTooltip(
            remove,
            isGranularGranteeUser(grantee)
                ? granularPermissionMessageTooltips.cannotRemoveFromParentForUser.id
                : granularPermissionMessageTooltips.cannotRemoveFromParentForGroup.id,
        );
    }

    // the last EDIT cannot be lowered or removed, nobody could edit the object then
    const lastEditorTooltipId =
        isGranularGranteeUser(grantee) && grantee.isCurrentUser
            ? granularPermissionMessageTooltips.lastEditorSelf.id
            : granularPermissionMessageTooltips.lastEditorOther.id;
    if (isLastEditor) {
        const tooltipId = lastEditorTooltipId;
        permissionTypeItems
            .filter((item) => item.id !== "EDIT" && item.enabled)
            .forEach((item) => disableWithTooltip(item, tooltipId));
        if (remove.enabled) {
            disableWithTooltip(remove, tooltipId);
        }
    }

    // disable all permissions change if all assignment options are disabled and also the Remove option is disabled
    if (
        change.enabled &&
        !remove.enabled &&
        permissionTypeItems.every(
            (item) => !item.enabled || item.hidden || item.id === granteeEffectivePermission,
        )
    ) {
        disableWithTooltip(change, isLastEditor ? lastEditorTooltipId : noChangeAvailableTooltipId(grantee));
    }

    return {
        remove,
        assign: {
            items: permissionTypeItems,
            effective: granteeEffectivePermission,
        },
        change,
    };
};
