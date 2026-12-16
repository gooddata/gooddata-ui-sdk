// (C) 2026 GoodData Corporation

import { useState } from "react";

import { render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { dummyBackendEmptyData } from "@gooddata/sdk-backend-base";
import { idRef } from "@gooddata/sdk-model";
import { BackendProvider, IntlWrapper } from "@gooddata/sdk-ui";
import { ToastsCenterContextProvider } from "@gooddata/sdk-ui-kit";

import { type IGrantedDataSource } from "./types.js";
import { UserEditDialog } from "./UserEditDialog.js";

const state = vi.hoisted(() => ({ isLoading: false }));

vi.mock("./Workspace/AddWorkspace.js", () => ({ AddWorkspace: () => null }));
vi.mock("./DataSources/AddDataSource.js", () => ({ AddDataSource: () => null }));
vi.mock("./UserGroups/AddUserGroupSelect.js", () => ({ AddUserGroupSelect: () => null }));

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
        useUser: () => ({
            user: { login: "john", ref: idRef("john"), fullName: "John Doe" },
            isCurrentlyAdmin: false,
            onUserDetailsChanged: vi.fn(),
            setIsAdmin: vi.fn(),
            error: undefined,
            isLoading: state.isLoading,
        }),
        useUserLanguages: () => ({
            languages: {},
            setLanguages: vi.fn(),
            reloadLanguages: vi.fn(),
            isLoading: false,
            isError: false,
        }),
        useLanguageStatistics: () => ({ statistics: undefined, isLoading: false }),
        useOrganizationDetails: () => ({ isBootstrapUser: () => false, bootstrapUserGroupId: "admins" }),
        useUserGroups: () => ({
            grantedUserGroups: [],
            onUserGroupsChanged: vi.fn(),
            removeGrantedUserGroup: vi.fn(),
            removeAdminGroup: vi.fn(),
        }),
        useLanguageNoticeData: vi.fn(() => undefined),
    };
});

const onCloseSpy = vi.fn();

function Host({ initialView }: { initialView: "VIEW" | "USER_GROUPS" }) {
    const [open, setOpen] = useState(true);
    if (!open) {
        return null;
    }
    return (
        <BackendProvider backend={dummyBackendEmptyData()}>
            <IntlWrapper>
                <ToastsCenterContextProvider skipAutomaticMessageRendering>
                    <UserEditDialog
                        userId="john"
                        organizationId="org"
                        isAdmin={false}
                        isLocalizationEnabled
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

describe("UserEditDialog keyboard focus", () => {
    let opener: HTMLButtonElement;

    beforeEach(() => {
        state.isLoading = false;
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

    it("closes the user dialog on Escape and returns focus to the opener", async () => {
        render(<Host initialView="VIEW" />);
        const dialog = await screen.findByRole("dialog", { name: "John Doe", hidden: true });
        await waitFor(() => expect(dialog).toContainElement(document.activeElement as HTMLElement));
        await userEvent.keyboard("{Escape}");

        expect(onCloseSpy).toHaveBeenCalled();
        expect(screen.queryByRole("dialog", { hidden: true })).not.toBeInTheDocument();
        expect(document.activeElement).toBe(opener);
    });

    it("returns focus to the opener after Escape in Add to group opened after a slow load", async () => {
        state.isLoading = true;
        const { rerender } = render(<Host initialView="USER_GROUPS" />);
        await waitFor(() => expect(document.activeElement).toHaveAttribute("aria-label", "Close dialog"));

        state.isLoading = false;
        rerender(<Host initialView="USER_GROUPS" />);
        expect(await screen.findByRole("dialog", { name: "Add to group", hidden: true })).toBeInTheDocument();

        await userEvent.keyboard("{Escape}");

        expect(screen.queryByRole("dialog", { hidden: true })).not.toBeInTheDocument();
        expect(document.activeElement).toBe(opener);
    });

    it("returns focus to the Add to group button after Escape in Add to group opened in the user dialog", async () => {
        render(<Host initialView="VIEW" />);
        await screen.findByRole("dialog", { name: "John Doe", hidden: true });
        await userEvent.click(screen.getByText("Groups", { exact: false }));
        await userEvent.click(screen.getByRole("button", { name: "Add to group", hidden: true }));
        expect(screen.getByRole("dialog", { name: "Add to group", hidden: true })).toBeInTheDocument();

        await userEvent.keyboard("{Escape}");

        expect(screen.getByRole("dialog", { name: "John Doe", hidden: true })).toBeInTheDocument();
        expect(document.activeElement).toBe(
            screen.getByRole("button", { name: "Add to group", hidden: true }),
        );
    });

    it("does not move focus when focus left the dialog before it closed", async () => {
        const { unmount } = render(<Host initialView="VIEW" />);
        const dialog = await screen.findByRole("dialog", { name: "John Doe", hidden: true });
        await waitFor(() => expect(dialog).toContainElement(document.activeElement as HTMLElement));

        const other = document.createElement("button");
        document.body.appendChild(other);
        other.focus();
        unmount();
        await Promise.resolve();

        expect(document.activeElement).toBe(other);
        other.remove();
    });

    it("leaves focus on the body when the dialog was opened without a focused element", async () => {
        opener.blur();
        render(<Host initialView="VIEW" />);
        const dialog = await screen.findByRole("dialog", { name: "John Doe", hidden: true });
        await waitFor(() => expect(dialog).toContainElement(document.activeElement as HTMLElement));

        await userEvent.keyboard("{Escape}");
        await Promise.resolve();

        expect(screen.queryByRole("dialog", { hidden: true })).not.toBeInTheDocument();
        expect(document.activeElement).toBe(document.body);
    });

    it("moves focus to Add data source permission when the last direct data source grant is removed", async () => {
        permissions.initialDataSources = [
            { id: "alpha", title: "Alpha", permission: "USE", isInherited: false },
            { id: "beta", title: "Beta", permission: "USE", isInherited: true },
        ];
        render(<Host initialView="VIEW" />);
        await screen.findByRole("dialog", { name: "John Doe", hidden: true });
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
});
