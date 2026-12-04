// (C) 2026 GoodData Corporation

import { type ReactNode } from "react";

import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { type ObjRef, uriRef } from "@gooddata/sdk-model";
import { withIntlForTest } from "@gooddata/sdk-ui";

import { type CurrentUserPermissions, type IShareDialogInteractionData } from "../types.js";

import { ComponentInteractionProvider } from "./ComponentInteractionContext.js";
import { defaultUser, granularGranteeGroup, granularGranteeUser2 } from "./Grantee.test.helpers.js";
import { GranteeList } from "./GranteeList.js";
import { ShareGranteeContent } from "./ShareGranteeContent.js";
import { type DialogModeType, type GranteeItem, type IGranularGranteeUser } from "./types.js";
import { ADD_GRANTEE_ID } from "./utils.js";

const self: IGranularGranteeUser = {
    ...granularGranteeUser2,
    id: uriRef("self"),
    name: "Me",
    isCurrentUser: true,
    permissions: ["EDIT", "VIEW"],
};
const viewer: IGranularGranteeUser = { ...granularGranteeUser2, permissions: ["VIEW"] };
const editor: IGranularGranteeUser = { ...granularGranteeUser2, permissions: ["EDIT"] };

const canEdit: CurrentUserPermissions = {
    canEditAffectedObject: true,
    canEditLockedAffectedObject: true,
    canShareAffectedObject: true,
    canShareLockedAffectedObject: true,
    canViewAffectedObject: true,
};

const WrappedList = withIntlForTest(GranteeList);
const WrappedContent = withIntlForTest(ShareGranteeContent);
const noop = () => {};

function renderWithInteractions(children: ReactNode) {
    const onInteraction = vi.fn<(data: IShareDialogInteractionData) => void>();
    render(
        <ComponentInteractionProvider
            onInteraction={onInteraction}
            currentUser={defaultUser}
            currentUserPermissions={canEdit}
            isCurrentUserWorkspaceManager={false}
            sharedObjectStatus="shared"
            isSharedObjectLocked={false}
        >
            {children}
        </ComponentInteractionProvider>,
    );
    return onInteraction;
}

function renderList(grantees: GranteeItem[], mode: DialogModeType = "ShareGrantee", lastEditorId?: ObjRef) {
    const onDelete = vi.fn();
    const onInteraction = renderWithInteractions(
        <WrappedList
            mode={mode}
            grantees={grantees}
            currentUserPermissions={canEdit}
            isSharedObjectLocked={false}
            areGranularPermissionsSupported
            lastEditorId={lastEditorId}
            onDelete={onDelete}
            onChange={noop}
        />,
    );
    const removals = () =>
        onInteraction.mock.calls.filter(([data]) => data.type === "SHARE_DIALOG_GRANTEE_REMOVED");
    return { onDelete, removals };
}

function permissionButton(name: string) {
    const row = screen.getByText(name).closest(".gd-share-dialog-grantee-item");
    const button = row?.querySelector<HTMLButtonElement>(".s-granular-permission-button");
    if (!button) {
        throw new Error(`No permission button for ${name}`);
    }
    return button;
}

function chooseRemove(name: string) {
    fireEvent.click(permissionButton(name));
    const remove = document.querySelector(".s-granular-permission-remove");
    if (!remove) {
        throw new Error("No Remove option");
    }
    fireEvent.click(remove);
}

describe("GranteeList removal", () => {
    it("asks before removing access and removes on confirm", () => {
        const { onDelete, removals } = renderList([self, viewer]);

        chooseRemove(viewer.name);

        expect(screen.getByText("Remove access?")).toBeInTheDocument();
        expect(screen.getByText(`${viewer.name} will lose access to this dashboard.`)).toBeInTheDocument();
        expect(onDelete).not.toHaveBeenCalled();

        fireEvent.click(screen.getByRole("button", { name: "Confirm" }));

        expect(onDelete).toHaveBeenCalledWith(expect.objectContaining({ id: viewer.id }));
        expect(removals()).toHaveLength(1);
        expect(screen.queryByText("Remove access?")).not.toBeInTheDocument();
    });

    it("keeps the access, and records no removal, when the confirm is cancelled", () => {
        const { onDelete, removals } = renderList([self, viewer]);

        chooseRemove(viewer.name);
        fireEvent.click(screen.getByRole("button", { name: "Cancel" }));

        expect(onDelete).not.toHaveBeenCalled();
        expect(removals()).toHaveLength(0);
        expect(screen.queryByText("Remove access?")).not.toBeInTheDocument();
    });

    it("moves focus to the list once the confirmed removal is done", async () => {
        renderList([self, viewer]);

        chooseRemove(viewer.name);
        fireEvent.click(screen.getByRole("button", { name: "Confirm" }));

        await waitFor(() => expect(document.querySelector(".gd-share-dialog-grantee-list")).toHaveFocus());
    });

    it("moves focus to the Add button once the last row is removed", async () => {
        renderWithInteractions(
            <WrappedContent
                isLoading={false}
                grantees={[viewer]}
                currentUserPermissions={canEdit}
                isSharedObjectLocked={false}
                areGranularPermissionsSupported
                headline="Shared with"
                onAddGrantee={noop}
                onDelete={noop}
                onChange={noop}
            />,
        );

        chooseRemove(viewer.name);
        fireEvent.click(screen.getByRole("button", { name: "Confirm" }));

        await waitFor(() => expect(document.getElementById(ADD_GRANTEE_ID)).toHaveFocus());
    });

    it("warns that you lose edit access when removing yourself", () => {
        renderList([self, editor]);

        chooseRemove("Me (You)");

        expect(screen.getByText("Remove your access?")).toBeInTheDocument();
        expect(screen.getByText(/You cannot edit or delete this dashboard\./)).toBeInTheDocument();
    });

    it("removes a grantee being added without asking", () => {
        const { onDelete, removals } = renderList([viewer], "AddGrantee");

        chooseRemove(viewer.name);

        expect(onDelete).toHaveBeenCalledWith(expect.objectContaining({ id: viewer.id }));
        expect(removals()).toHaveLength(1);
        expect(screen.queryByText("Remove access?")).not.toBeInTheDocument();
    });

    it("does not ask a workspace manager about their own row", () => {
        const onDelete = vi.fn();
        renderWithInteractions(
            <WrappedContent
                isLoading={false}
                grantees={[self, editor]}
                currentUserPermissions={canEdit}
                isSharedObjectLocked={false}
                areGranularPermissionsSupported
                isCurrentUserWorkspaceManager
                headline="Shared with"
                onAddGrantee={noop}
                onDelete={onDelete}
                onChange={noop}
            />,
        );

        chooseRemove("Me (You)");

        expect(onDelete).toHaveBeenCalledWith(expect.objectContaining({ id: self.id }));
        expect(screen.queryByText("Remove your access?")).not.toBeInTheDocument();
    });
});

describe("GranteeList last edit permission", () => {
    const SELF_REASON =
        "You are the only one with edit permission on this dashboard. Give someone else edit permission first.";

    it("locks your own row when it holds the last edit permission, and says why", () => {
        renderList([self, viewer], "ShareGrantee", self.id);

        const button = permissionButton("Me (You)");
        expect(button).toHaveClass("disabled");
        expect(button).toHaveAttribute("aria-disabled", "true");
        expect(button).toHaveAccessibleDescription(expect.stringContaining(SELF_REASON));
        expect(permissionButton(viewer.name)).not.toHaveClass("disabled");
    });

    it("locks another user's row when it holds the last edit permission", () => {
        renderList([{ ...self, permissions: ["VIEW"] }, editor], "ShareGrantee", editor.id);

        expect(permissionButton(editor.name)).toHaveClass("disabled");
        expect(permissionButton("Me (You)")).not.toHaveClass("disabled");
    });

    it("locks a group's row when it holds the last edit permission", () => {
        const editGroup = { ...granularGranteeGroup, permissions: ["EDIT"] } satisfies GranteeItem;
        renderList([{ ...self, permissions: ["VIEW"] }, editGroup], "ShareGrantee", editGroup.id);

        expect(permissionButton(granularGranteeGroup.name)).toHaveClass("disabled");
    });

    it("leaves every row open without a last editor", () => {
        renderList([self, editor]);

        expect(permissionButton("Me (You)")).not.toHaveClass("disabled");
        expect(permissionButton(editor.name)).not.toHaveClass("disabled");
    });
});
