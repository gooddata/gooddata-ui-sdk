// (C) 2026 GoodData Corporation

import { useState } from "react";

import { render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { dummyBackendEmptyData } from "@gooddata/sdk-backend-base";
import { idRef } from "@gooddata/sdk-model";
import { BackendProvider, IntlWrapper } from "@gooddata/sdk-ui";
import { ToastsCenterContextProvider } from "@gooddata/sdk-ui-kit";

import { UserGroupEditDialog } from "./UserGroupEditDialog.js";

vi.mock("./Workspace/AddWorkspace.js", () => ({ AddWorkspace: () => null }));
vi.mock("./DataSources/AddDataSource.js", () => ({ AddDataSource: () => null }));
vi.mock("./Users/AddUser.js", () => ({ AddUser: () => null }));

vi.mock("./hooks/usePermissions.js", () => ({
    usePermissions: () => ({
        grantedWorkspaces: [],
        onWorkspacesChanged: vi.fn(),
        removeGrantedWorkspace: vi.fn(),
        updateGrantedWorkspace: vi.fn(),
        grantedDataSources: [],
        onDataSourcesChanged: vi.fn(),
        removeGrantedDataSource: vi.fn(),
        updateGrantedDataSource: vi.fn(),
        reloadPermissions: vi.fn(),
    }),
}));

vi.mock("./dialogHooks.js", async (importOriginal) => {
    const original = await importOriginal<typeof import("./dialogHooks.js")>();
    return {
        ...original,
        useUserGroup: () => ({
            userGroup: { id: "sales", name: "Sales", ref: idRef("sales") },
            onUserGroupDetailsChanged: vi.fn(),
            error: undefined,
            isLoading: false,
        }),
        useUsers: () => ({
            grantedUsers: [],
            onUsersChanged: vi.fn(),
            removeGrantedUsers: vi.fn(),
        }),
        useOrganizationDetails: () => ({ isBootstrapUserGroup: () => false, bootstrapUserId: "admin" }),
    };
});

const onCloseSpy = vi.fn();

function Host() {
    const [open, setOpen] = useState(true);
    if (!open) {
        return null;
    }
    return (
        <BackendProvider backend={dummyBackendEmptyData()}>
            <IntlWrapper>
                <ToastsCenterContextProvider skipAutomaticMessageRendering>
                    <UserGroupEditDialog
                        userGroupId="sales"
                        organizationId="org"
                        isAdmin={false}
                        initialView="VIEW"
                        onSuccess={vi.fn()}
                        onClose={() => {
                            onCloseSpy();
                            setOpen(false);
                        }}
                        onEvent={vi.fn()}
                    />
                </ToastsCenterContextProvider>
            </IntlWrapper>
        </BackendProvider>
    );
}

describe("UserGroupEditDialog keyboard focus", () => {
    let opener: HTMLButtonElement;

    beforeEach(() => {
        onCloseSpy.mockClear();
        opener = document.createElement("button");
        opener.textContent = "⋯";
        document.body.appendChild(opener);
        opener.focus();
    });

    afterEach(() => {
        opener.remove();
    });

    it("closes the group dialog on Escape and returns focus to the opener", async () => {
        render(<Host />);
        const dialog = await screen.findByRole("dialog", { name: "Sales", hidden: true });
        await waitFor(() => expect(dialog).toContainElement(document.activeElement as HTMLElement));
        await userEvent.keyboard("{Escape}");

        expect(onCloseSpy).toHaveBeenCalled();
        expect(screen.queryByRole("dialog", { hidden: true })).not.toBeInTheDocument();
        expect(document.activeElement).toBe(opener);
    });
});
