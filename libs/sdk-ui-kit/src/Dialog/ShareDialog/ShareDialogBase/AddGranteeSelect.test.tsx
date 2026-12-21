// (C) 2019-2026 GoodData Corporation

import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { ReferenceRecordings } from "@gooddata/reference-workspace";
import {
    type RecordedBackendConfig,
    defaultRecordedBackendCapabilities,
    recordedBackend,
} from "@gooddata/sdk-backend-mockingbird";
import { type IBackendCapabilities } from "@gooddata/sdk-backend-spi";
import { type IAvailableAccessGrantee, uriRef } from "@gooddata/sdk-model";
import { BackendProvider, WorkspaceProvider, withIntlForTest } from "@gooddata/sdk-ui";

import { mapWorkspaceUserToGrantee } from "../shareDialogMappers.js";

import { AddGranteeSelect } from "./AddGranteeSelect.js";
import {
    availableUserAccessGrantee,
    availableUserGroupAccessGrantee,
    defaultUser,
    groupAll,
} from "./Grantee.test.helpers.js";
import { type IAddGranteeSelectProps } from "./types.js";

const defaultProps: IAddGranteeSelectProps = {
    onSelectGrantee: () => {},
    appliedGrantees: [],
    currentUser: defaultUser,
    sharedObjectRef: uriRef("shared-object"),
};

const createComponent = (
    customProps: Partial<IAddGranteeSelectProps> = {},
    availableGrantees: IAvailableAccessGrantee[] = [],
    backendCapabilities: Partial<IBackendCapabilities> = {},
) => {
    const props: IAddGranteeSelectProps = { ...defaultProps, ...customProps };
    const config: RecordedBackendConfig = {
        userManagement: {
            accessControl: {
                availableGrantees,
            },
        },
    };

    const backend = recordedBackend(ReferenceRecordings.Recordings, config, {
        ...defaultRecordedBackendCapabilities,
        ...backendCapabilities,
    });
    const Wrapped = withIntlForTest(AddGranteeSelect);
    const tree = (treeProps: IAddGranteeSelectProps) => (
        <BackendProvider backend={backend}>
            <WorkspaceProvider workspace={"foo"}>
                <Wrapped {...treeProps} />
            </WorkspaceProvider>
        </BackendProvider>
    );

    const result = render(tree(props));
    return {
        ...result,
        rerenderWithProps: (next: Partial<IAddGranteeSelectProps>) =>
            result.rerender(tree({ ...props, ...next })),
    };
};

function getMenuList() {
    return screen.queryByRole("listbox");
}

function getGroupAll() {
    return screen.queryByText("All users");
}

function getGrantee(name: string) {
    return screen.queryByText(name);
}

describe("AddGranteeSelect", () => {
    it("should give the search combobox an accessible name", async () => {
        createComponent();

        expect(await screen.findByRole("combobox", { name: "Search users and groups" })).toBeInTheDocument();
    });

    it("should keep the accessible name of the search combobox after typing", async () => {
        createComponent();

        const combobox = await screen.findByRole("combobox");
        await userEvent.type(combobox, "abc");

        expect(screen.getByRole("combobox", { name: "Search users and groups" })).toHaveAttribute(
            "aria-label",
            "Search users and groups",
        );
    });

    it("should render open menu", async () => {
        createComponent();

        await waitFor(() => {
            expect(getMenuList()).toBeInTheDocument();
        });
    });

    it("should render one all group option when is not specified in appliedGrantees", async () => {
        createComponent();

        await waitFor(() => {
            expect(getGroupAll()).toBeInTheDocument();
        });
    });

    it("should render one all group option when is not specified in appliedGrantees and the supportsGranularAccessControl is enabled", async () => {
        createComponent({}, [], { supportsGranularAccessControl: true });

        await waitFor(() => {
            expect(getGroupAll()).toBeInTheDocument();
        });
    });

    it("should not render all group option when is specified in appliedGrantees", async () => {
        createComponent({ appliedGrantees: [groupAll] });

        await waitFor(() => {
            expect(getGroupAll()).not.toBeInTheDocument();
        });
    });

    it("should not render all group option when is specified in appliedGrantees and the supportsGranularAccessControl is enabled", async () => {
        createComponent({ appliedGrantees: [groupAll] }, [], { supportsGranularAccessControl: true });

        await waitFor(() => {
            expect(getGroupAll()).not.toBeInTheDocument();
        });
    });

    it("should render no matching message when backend return empty array", async () => {
        createComponent({ appliedGrantees: [groupAll] });

        await waitFor(() => {
            expect(screen.queryByLabelText("Share dialog no match")).toBeInTheDocument();
        });
    });

    it("should render error message when backend return error or invalid data", async () => {
        //error is simulated by mocking not valid IWorkspaceUser ({})
        //and it filed and component should show error message
        createComponent({ appliedGrantees: [groupAll] }, {} as IAvailableAccessGrantee[]);

        await waitFor(() => {
            expect(screen.queryByLabelText("Share dialog error")).toBeInTheDocument();
        });
    });

    it("should render one user and group as option", async () => {
        createComponent({ appliedGrantees: [groupAll] }, [
            availableUserAccessGrantee,
            availableUserGroupAccessGrantee,
        ]);

        await waitFor(() => {
            expect(getGrantee(availableUserAccessGrantee.name)).toBeInTheDocument();
            expect(getGrantee(availableUserGroupAccessGrantee.name)).toBeInTheDocument();
        });
    });

    it("should close options and call onSelectGrantee when option is selected", async () => {
        const onSelectGrantee = vi.fn();

        createComponent({ appliedGrantees: [groupAll], onSelectGrantee }, [
            availableUserAccessGrantee,
            availableUserGroupAccessGrantee,
        ]);

        const expectedPayload = mapWorkspaceUserToGrantee(availableUserAccessGrantee, defaultUser);

        const grantee = await screen.findByText(availableUserAccessGrantee.name);
        fireEvent.click(grantee);

        await waitFor(() => {
            expect(onSelectGrantee).toHaveBeenCalledTimes(1);
            expect(onSelectGrantee).toHaveBeenLastCalledWith(expectedPayload);
            expect(getMenuList()).not.toBeInTheDocument();
        });
    });

    describe("grantee sections", () => {
        const renderSections = () =>
            createComponent({ appliedGrantees: [groupAll] }, [
                availableUserAccessGrantee,
                availableUserGroupAccessGrantee,
            ]);

        it("should expose the Groups and Users sections as named groups", async () => {
            renderSections();

            const groups = await screen.findByRole("group", { name: "Groups" });
            const users = await screen.findByRole("group", { name: "Users" });

            expect(
                within(groups).getByRole("option", {
                    name: new RegExp(availableUserGroupAccessGrantee.name),
                }),
            ).toBeInTheDocument();
            expect(
                within(users).getByRole("option", { name: new RegExp(availableUserAccessGrantee.name) }),
            ).toBeInTheDocument();

            const labelId = groups.getAttribute("aria-labelledby");
            expect(labelId).toBeTruthy();
            expect(document.getElementById(labelId!)).toHaveTextContent("Groups");
        });

        it("should not render headings inside the listbox", async () => {
            renderSections();

            const listbox = await screen.findByRole("listbox");
            await screen.findByText(availableUserAccessGrantee.name);

            expect(within(listbox).queryAllByRole("heading")).toHaveLength(0);
        });

        it("should not put aria-label on a wrapper without a role inside the listbox", async () => {
            renderSections();

            const listbox = await screen.findByRole("listbox");
            await screen.findByText(availableUserAccessGrantee.name);

            const labelledWithoutRole = Array.from(listbox.querySelectorAll("[aria-label]")).filter(
                (el) => !el.getAttribute("role"),
            );
            expect(labelledWithoutRole).toHaveLength(0);
        });

        it("should keep keyboard navigation and selection working", async () => {
            const onSelectGrantee = vi.fn();
            createComponent({ appliedGrantees: [groupAll], onSelectGrantee }, [
                availableUserAccessGrantee,
                availableUserGroupAccessGrantee,
            ]);

            const combobox = await screen.findByRole("combobox");
            await screen.findByText(availableUserAccessGrantee.name);
            fireEvent.keyDown(combobox, { key: "ArrowDown", code: "ArrowDown" });
            fireEvent.keyDown(combobox, { key: "Enter", code: "Enter" });

            await waitFor(() => expect(onSelectGrantee).toHaveBeenCalledTimes(1));
        });

        it("should announce the section name with the focused option on Apple devices", async () => {
            const platform = vi.spyOn(window.navigator, "platform", "get").mockReturnValue("MacIntel");
            try {
                renderSections();
                const combobox = await screen.findByRole("combobox");
                await screen.findByText(availableUserAccessGrantee.name);
                fireEvent.focus(combobox);
                fireEvent.keyDown(combobox, { key: "ArrowDown", code: "ArrowDown" });

                await waitFor(() =>
                    expect(document.body.querySelector("[aria-live]")).toHaveTextContent(
                        /^(Groups|Users), .+, 1 of 1\./,
                    ),
                );
            } finally {
                platform.mockRestore();
            }
        });

        it("should count only the options that are not filtered out in the Apple live message", async () => {
            const platform = vi.spyOn(window.navigator, "platform", "get").mockReturnValue("MacIntel");
            try {
                const { rerenderWithProps } = createComponent({ appliedGrantees: [] }, [
                    availableUserGroupAccessGrantee,
                ]);
                const combobox = await screen.findByRole("combobox");
                await screen.findByText("All users");
                // the grantee is added while the loaded options stay the same
                rerenderWithProps({ appliedGrantees: [groupAll] });
                fireEvent.focus(combobox);
                fireEvent.keyDown(combobox, { key: "ArrowDown", code: "ArrowDown" });

                await waitFor(() =>
                    expect(document.body.querySelector("[aria-live]")).toHaveTextContent(
                        /^Groups, .+, 1 of 1\./,
                    ),
                );
            } finally {
                platform.mockRestore();
            }
        });
    });
});
