// (C) 2026 GoodData Corporation

import { act, fireEvent, render, renderHook, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { ReferenceRecordings } from "@gooddata/reference-workspace";
import { recordedBackend } from "@gooddata/sdk-backend-mockingbird";
import { type IGranularUserAccess, type IGranularUserGroupAccess, idRef } from "@gooddata/sdk-model";
import { withIntlForTest } from "@gooddata/sdk-ui";

import { ComponentInteractionProvider } from "./ComponentInteractionContext.js";
import { groupAccessGrantee, userAccessGrantee, workspaceUser } from "./Grantee.test.helpers.js";
import { ShareDialogBase } from "./ShareDialogBase.js";
import { type IGranularGrantee, type IShareDialogBaseProps, isGranularGranteeUser } from "./types.js";
import { useShareDialogBase } from "./useShareDialogBase.js";

const ownEdit: IGranularUserAccess = {
    ...userAccessGrantee,
    type: "granularUser",
    permissions: ["EDIT"],
    inheritedPermissions: [],
};
const groupEdit: IGranularUserGroupAccess = {
    ...groupAccessGrantee,
    type: "granularGroup",
    permissions: ["EDIT"],
    inheritedPermissions: [],
};

const mockBackend = recordedBackend(ReferenceRecordings.Recordings, {
    userManagement: { accessControl: { accessList: [ownEdit, groupEdit], availableGrantees: [] } },
});

vi.mock("@gooddata/sdk-ui", async () => ({
    ...(await vi.importActual("@gooddata/sdk-ui")),
    useBackendStrict: () => mockBackend,
    useWorkspaceStrict: () => "workspace",
}));

const props: IShareDialogBaseProps = {
    sharedObject: {
        ref: idRef("sharedObject"),
        shareStatus: "shared",
        owner: { type: "inactive_owner", id: idRef("owner") },
        isLeniencyControlSupported: false,
        isLocked: false,
        isUnderLenientControl: false,
        isLockingSupported: false,
        isMetadataObjectLockingSupported: false,
        areGranularPermissionsSupported: true,
    },
    currentUser: workspaceUser,
    isCurrentUserWorkspaceManager: false,
    currentUserPermissions: {
        canViewAffectedObject: true,
        canShareAffectedObject: true,
        canShareLockedAffectedObject: true,
        canEditAffectedObject: true,
        canEditLockedAffectedObject: true,
    },
    onCancel: () => {},
    onSubmit: () => {},
    onError: () => {},
};

describe("useShareDialogBase last editor", () => {
    it("locks the group once your own edit is lowered in Save mode", async () => {
        const { result } = renderHook(() => useShareDialogBase(props));
        await waitFor(() => expect(result.current.isGranteesLoading).toBe(false));
        expect(result.current.lastEditorId).toBeUndefined();

        const own = result.current.sharedGrantees.find(
            (g): g is IGranularGrantee => isGranularGranteeUser(g) && g.isCurrentUser,
        );
        if (!own) {
            throw new Error("Own row not listed");
        }
        act(() => result.current.onGranularGranteeShareChange?.({ ...own, permissions: ["VIEW"] }));

        expect(result.current.lastEditorId).toEqual(groupAccessGrantee.userGroup.ref);
    });

    it("locks the group once your own edit is lowered and applied at once", async () => {
        const onSubmit = vi.fn();
        const { result } = renderHook(() =>
            useShareDialogBase({ ...props, applyShareGrantOnSelect: true, onSubmit }),
        );
        await waitFor(() => expect(result.current.isGranteesLoading).toBe(false));

        const own = result.current.sharedGrantees.find(
            (g): g is IGranularGrantee => isGranularGranteeUser(g) && g.isCurrentUser,
        );
        if (!own) {
            throw new Error("Own row not listed");
        }
        act(() => result.current.onGranularGranteeShareChange?.({ ...own, permissions: ["VIEW"] }));

        expect(onSubmit).toHaveBeenCalledTimes(1);
        expect(result.current.lastEditorId).toEqual(groupAccessGrantee.userGroup.ref);
    });

    it("locks your own row once the group is removed in Save mode", async () => {
        const { result } = renderHook(() => useShareDialogBase(props));
        await waitFor(() => expect(result.current.isGranteesLoading).toBe(false));

        const group = result.current.sharedGrantees.find((g) => !isGranularGranteeUser(g));
        if (!group) {
            throw new Error("Group row not listed");
        }
        act(() => result.current.onSharedGranteeDelete(group));

        expect(result.current.lastEditorId).toEqual(userAccessGrantee.user.ref);
    });

    it("locks your own row in the dialog once the group's removal is confirmed", async () => {
        const Dialog = withIntlForTest(ShareDialogBase);
        render(
            <ComponentInteractionProvider
                onInteraction={() => {}}
                currentUser={workspaceUser}
                currentUserPermissions={props.currentUserPermissions}
                isCurrentUserWorkspaceManager={false}
                sharedObjectStatus="shared"
                isSharedObjectLocked={false}
            >
                <Dialog {...props} />
            </ComponentInteractionProvider>,
        );
        const button = (name: string) =>
            screen
                .getByText(name)
                .closest(".gd-share-dialog-grantee-item")
                ?.querySelector(".s-granular-permission-button");
        await waitFor(() => expect(button(groupAccessGrantee.userGroup.name ?? "")).toBeTruthy());
        expect(button(`${workspaceUser.fullName} (You)`)).not.toHaveClass("disabled");

        const groupButton = button(groupAccessGrantee.userGroup.name ?? "");
        if (!groupButton) {
            throw new Error("Group row not listed");
        }
        fireEvent.click(groupButton);
        const remove = document.querySelector(".s-granular-permission-remove");
        if (!remove) {
            throw new Error("No Remove option");
        }
        fireEvent.click(remove);
        fireEvent.click(screen.getByRole("button", { name: "Confirm" }));

        await waitFor(() => expect(button(`${workspaceUser.fullName} (You)`)).toHaveClass("disabled"));
    });
});
