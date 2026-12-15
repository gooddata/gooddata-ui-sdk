// (C) 2026 GoodData Corporation

import { useState } from "react";

import { render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { dummyBackendEmptyData } from "@gooddata/sdk-backend-base";
import { idRef } from "@gooddata/sdk-model";
import { BackendProvider, IntlWrapper } from "@gooddata/sdk-ui";
import { ToastsCenterContextProvider } from "@gooddata/sdk-ui-kit";

import { type IGrantedDataSource, type UserGroupEditDialogMode } from "./types.js";
import { UserGroupEditDialog } from "./UserGroupEditDialog.js";

vi.mock("./Workspace/AddWorkspace.js", () => ({ AddWorkspace: () => null }));
vi.mock("./DataSources/AddDataSource.js", () => ({ AddDataSource: () => null }));
vi.mock("./Users/AddUser.js", () => ({ AddUser: () => null }));

const permissions = vi.hoisted(() => ({ initialDataSources: [] as IGrantedDataSource[] }));

vi.mock("./hooks/usePermissions.js", async () => {
    const { useState } = await import("react");
    return {
        usePermissions: () => {
            const [grantedDataSources, setGrantedDataSources] = useState(permissions.initialDataSources);
            return {
                grantedWorkspaces: [],
                onWorkspacesChanged: vi.fn(),
                removeGrantedWorkspace: vi.fn(),
                updateGrantedWorkspace: vi.fn(),
                grantedDataSources,
                onDataSourcesChanged: vi.fn(),
                removeGrantedDataSource: (removed: IGrantedDataSource) =>
                    setGrantedDataSources((current) => current.filter((item) => item.id !== removed.id)),
                updateGrantedDataSource: vi.fn(),
                reloadPermissions: vi.fn(),
            };
        },
    };
});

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

function Host({ initialView = "VIEW" }: { initialView?: UserGroupEditDialogMode }) {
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
                        initialView={initialView}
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
        permissions.initialDataSources = [];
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

    it("moves focus to Add data source permission when the last direct data source grant is removed", async () => {
        permissions.initialDataSources = [
            { id: "alpha", title: "Alpha", permission: "USE", isInherited: false },
            { id: "beta", title: "Beta", permission: "USE", isInherited: true },
        ];
        render(<Host />);
        await screen.findByRole("dialog", { name: "Sales", hidden: true });
        await userEvent.click(screen.getByText("Data sources", { exact: false }));
        screen.getByRole("button", { name: "Permission for Alpha: Use", hidden: true }).focus();
        await userEvent.keyboard("{Enter}");
        const menu = await screen.findByRole("menu", { hidden: true });
        await waitFor(() => expect(menu).toHaveFocus());
        await userEvent.keyboard("{End}{Enter}");

        expect(document.activeElement).toBe(
            screen.getByRole("button", { name: "Add data source permission", hidden: true }),
        );
    });

    it("closes the rename dialog on Escape and returns focus to the opener", async () => {
        render(<Host initialView="DETAIL" />);
        const dialog = await screen.findByRole("dialog", { name: "Sales", hidden: true });
        await waitFor(() => expect(dialog).toContainElement(document.activeElement as HTMLElement));
        await userEvent.keyboard("{Escape}");

        expect(onCloseSpy).toHaveBeenCalled();
        expect(screen.queryByRole("dialog", { hidden: true })).not.toBeInTheDocument();
        expect(document.activeElement).toBe(opener);
    });
});
