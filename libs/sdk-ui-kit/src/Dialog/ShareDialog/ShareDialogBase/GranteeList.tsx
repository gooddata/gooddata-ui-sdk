// (C) 2021-2026 GoodData Corporation

import { type RefObject, useMemo, useRef, useState } from "react";

import { useIntl } from "react-intl";

import { areObjRefsEqual, serializeObjRef } from "@gooddata/sdk-model";

import { useShareDialogInteraction } from "./ComponentInteractionContext.js";
import { GranteeItemComponent } from "./GranteeItem.js";
import { GranteeListEmpty } from "./GranteeListEmpty.js";
import { getEffectivePermission } from "./GranularPermissions/permissionsLogic.js";
import { type RemoveGranteeConfirmKind, removeGranteeConfirmKind } from "./removeGranteeConfirm.js";
import { RemoveGranteeConfirmDialog } from "./RemoveGranteeConfirmDialog.js";
import { type GranteeItem, type IGranteesListProps, isGranularGrantee } from "./types.js";
import { ADD_GRANTEE_ID, ADD_GRANTEE_SELECT_ID, sortGranteeList } from "./utils.js";

/**
 * @internal
 */
export function GranteeList({
    grantees,
    mode,
    areGranularPermissionsSupported,
    currentUserPermissions,
    isSharedObjectLocked,
    isGranteeShareLoading,
    isCurrentUserWorkspaceManager = false,
    lastEditorId,
    onDelete,
    onChange,
}: IGranteesListProps) {
    const intl = useIntl();
    const listRef = useRef<HTMLDivElement>(null);
    const { permissionsRemoveInteraction } = useShareDialogInteraction();
    const [pendingRemoval, setPendingRemoval] = useState<
        | {
              grantee: GranteeItem;
              kind: RemoveGranteeConfirmKind;
              returnFocusTo?: RefObject<HTMLElement | null>;
          }
        | undefined
    >(undefined);

    const sortedGrantees = useMemo(() => {
        return sortGranteeList(grantees, intl);
    }, [grantees, intl]);

    // Tracked when the removal is confirmed, not when the confirm is cancelled.
    const removeGrantee = (grantee: GranteeItem) => {
        onDelete(grantee);
        const listed = grantees.find((g) => areObjRefsEqual(g.id, grantee.id));
        if (isGranularGrantee(listed)) {
            const effective = getEffectivePermission(
                listed.permissions,
                listed.inheritedPermissions,
                isSharedObjectLocked,
            );
            permissionsRemoveInteraction(listed, mode === "ShareGrantee", effective);
        }
    };

    // Programatically return focus to the list after item is removed
    const focusAfterRemoval = () => {
        const listElement = listRef.current;
        if (grantees.length > 1 && listElement) {
            // Set tabindex to make it focusable and add it to tab order temporarily
            listElement.tabIndex = -1;
            listElement.focus();
        } else {
            const elementId = mode === "ShareGrantee" ? ADD_GRANTEE_ID : ADD_GRANTEE_SELECT_ID;
            const element = document.getElementById(elementId);

            element?.focus();
        }
    };

    // Only removing access asks first; deselecting a grantee that is being added does not.
    const handleOnDelete = (grantee: GranteeItem, returnFocusTo?: RefObject<HTMLElement | null>) => {
        const kind =
            mode === "ShareGrantee"
                ? removeGranteeConfirmKind(grantee, grantees, isCurrentUserWorkspaceManager)
                : undefined;
        if (kind) {
            setPendingRemoval({ grantee, kind, returnFocusTo });
            return;
        }
        removeGrantee(grantee);
        focusAfterRemoval();
    };

    if (grantees.length === 0) {
        return <GranteeListEmpty />;
    }

    return (
        <div
            onBlur={(e) => e.currentTarget.removeAttribute("tabindex")}
            ref={listRef}
            className="gd-share-dialog-grantee-list"
        >
            {sortedGrantees.map((grantee) => {
                return (
                    <GranteeItemComponent
                        currentUserPermissions={currentUserPermissions}
                        isSharedObjectLocked={isSharedObjectLocked}
                        key={serializeObjRef(grantee.id)}
                        grantee={grantee}
                        mode={mode}
                        areGranularPermissionsSupported={areGranularPermissionsSupported}
                        onDelete={handleOnDelete}
                        onChange={onChange}
                        isGranteeShareLoading={isGranteeShareLoading}
                        isLastEditor={!!lastEditorId && areObjRefsEqual(grantee.id, lastEditorId)}
                    />
                );
            })}
            {pendingRemoval ? (
                <RemoveGranteeConfirmDialog
                    grantee={pendingRemoval.grantee}
                    kind={pendingRemoval.kind}
                    // The confirm unmounts without handing focus back, so focus moves once it is gone.
                    onConfirm={() => {
                        setPendingRemoval(undefined);
                        removeGrantee(pendingRemoval.grantee);
                        requestAnimationFrame(focusAfterRemoval);
                    }}
                    onCancel={() => {
                        setPendingRemoval(undefined);
                        requestAnimationFrame(() => pendingRemoval.returnFocusTo?.current?.focus());
                    }}
                />
            ) : null}
        </div>
    );
}
