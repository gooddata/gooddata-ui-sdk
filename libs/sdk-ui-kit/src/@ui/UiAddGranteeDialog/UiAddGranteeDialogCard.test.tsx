// (C) 2026 GoodData Corporation

import { type ReactNode } from "react";

import { fireEvent, render, screen } from "@testing-library/react";
import { IntlProvider } from "react-intl";
import { describe, expect, it, vi } from "vitest";

import { idRef } from "@gooddata/sdk-model";
import { DEFAULT_LANGUAGE, DEFAULT_MESSAGES } from "@gooddata/sdk-ui";

import { expectAvailable, expectUnavailable } from "../../../test/disabledButtonContract.test.utils.js";

import { UiAddGranteeDialogCard } from "./UiAddGranteeDialogCard.js";

const renderWithIntl = (ui: ReactNode) =>
    render(
        <IntlProvider locale={DEFAULT_LANGUAGE} messages={DEFAULT_MESSAGES[DEFAULT_LANGUAGE]}>
            {ui}
        </IntlProvider>,
    );

const baseProps = {
    loadPage: () => Promise.resolve({ options: [], hasNextPage: false }),
    selectedGrantees: [] as const,
    onSelectedGranteesChange: () => {},
    onBack: () => {},
    onClose: () => {},
    onCancel: () => {},
    onShare: () => {},
};

describe("UiAddGranteeDialogCard", () => {
    it("renders the dialog title with the object name interpolated", () => {
        renderWithIntl(<UiAddGranteeDialogCard {...baseProps} />);
        expect(screen.getByRole("heading", { name: "Add users or groups" })).toBeInTheDocument();
        // The title also names the search input, which has no visible label of its own.
        expect(screen.getByRole("combobox", { name: "Add users or groups" })).toBeInTheDocument();
        expect(screen.queryByText("User or group")).not.toBeInTheDocument();
    });

    it("renders the embedded grantee picker (search field)", () => {
        renderWithIntl(<UiAddGranteeDialogCard {...baseProps} />);
        expect(screen.getByTestId("grantee-search-input")).toBeInTheDocument();
    });

    it("calls onBack when the back button is clicked", () => {
        const onBack = vi.fn();
        renderWithIntl(<UiAddGranteeDialogCard {...baseProps} onBack={onBack} />);
        fireEvent.click(screen.getByRole("button", { name: "Back" }));
        expect(onBack).toHaveBeenCalledTimes(1);
    });

    it("calls onClose when the X button is clicked", () => {
        const onClose = vi.fn();
        renderWithIntl(<UiAddGranteeDialogCard {...baseProps} onClose={onClose} />);
        fireEvent.click(screen.getByRole("button", { name: "Close" }));
        expect(onClose).toHaveBeenCalledTimes(1);
    });

    it("calls onCancel when the footer Cancel button is clicked", () => {
        const onCancel = vi.fn();
        renderWithIntl(<UiAddGranteeDialogCard {...baseProps} onCancel={onCancel} />);
        fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
        expect(onCancel).toHaveBeenCalledTimes(1);
    });

    it("calls onShare when the footer primary button is clicked", () => {
        const onShare = vi.fn();
        renderWithIntl(
            <UiAddGranteeDialogCard
                {...baseProps}
                onShare={onShare}
                selectedGrantees={[
                    { id: "u1", ref: idRef("u1"), kind: "user", name: "Jane", permissionLevel: "VIEW" },
                ]}
            />,
        );
        fireEvent.click(screen.getByRole("button", { name: "Add" }));
        expect(onShare).toHaveBeenCalledTimes(1);
    });

    it("disables the primary button while no grantee is picked", () => {
        renderWithIntl(<UiAddGranteeDialogCard {...baseProps} />);
        expectUnavailable(screen.getByRole("button", { name: "Add" }));
    });

    it("enables the primary button once at least one grantee is picked", () => {
        renderWithIntl(
            <UiAddGranteeDialogCard
                {...baseProps}
                selectedGrantees={[
                    { id: "u1", ref: idRef("u1"), kind: "user", name: "Jane", permissionLevel: "VIEW" },
                ]}
            />,
        );
        expectAvailable(screen.getByRole("button", { name: "Add" }));
    });

    it("forwards dataTestId to the root element", () => {
        renderWithIntl(<UiAddGranteeDialogCard {...baseProps} dataTestId="add-dialog" />);
        expect(screen.getByTestId("add-dialog")).toBeInTheDocument();
    });

    it("stores a narrowed label scope on the picked grantee it belongs to", () => {
        const onSelectedGranteesChange = vi.fn();
        renderWithIntl(
            <UiAddGranteeDialogCard
                {...baseProps}
                labels={[
                    { id: "lbl.primary", label: "Country", kind: "primary", locked: true },
                    { id: "lbl.name", label: "Name" },
                ]}
                selectedGrantees={[
                    { id: "u1", ref: idRef("u1"), kind: "user", name: "Jane", permissionLevel: "VIEW" },
                    { id: "u2", ref: idRef("u2"), kind: "user", name: "Joe", permissionLevel: "EDIT" },
                ]}
                onSelectedGranteesChange={onSelectedGranteesChange}
            />,
        );

        fireEvent.click(screen.getByRole("button", { name: /^Can view$/ }));
        fireEvent.click(screen.getByRole("menuitem", { name: /label access/i }));
        fireEvent.click(screen.getByRole("checkbox", { name: /Name/ }));
        fireEvent.click(screen.getByRole("button", { name: "Apply" }));

        // Only Jane's row is re-scoped; Joe keeps the untouched default (undefined = all).
        expect(onSelectedGranteesChange).toHaveBeenCalledTimes(1);
        const next = onSelectedGranteesChange.mock.calls[0][0];
        expect(next[0].labelIds).toEqual(["lbl.primary"]);
        expect(next[1].labelIds).toBeUndefined();
    });
});
