// (C) 2026 GoodData Corporation

import { type ReactNode } from "react";

import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { IntlProvider } from "react-intl";
import { describe, expect, it, vi } from "vitest";

import { idRef } from "@gooddata/sdk-model";
import { DEFAULT_LANGUAGE, DEFAULT_MESSAGES } from "@gooddata/sdk-ui";

import { type IUiGranteeAsyncOption, type UiGranteeAsyncPageLoader } from "./types.js";
import { UiGranteeAsyncPicker } from "./UiGranteeAsyncPicker.js";

const GROUPS: IUiGranteeAsyncOption[] = [
    { id: "g1", ref: idRef("g1"), kind: "group", name: "Marketing" },
    { id: "g2", ref: idRef("g2"), kind: "group", name: "Engineering" },
];
const USERS: IUiGranteeAsyncOption[] = [
    { id: "u1", ref: idRef("u1"), kind: "user", name: "Jane Good", email: "jane@example.com" },
    { id: "u2", ref: idRef("u2"), kind: "user", name: "Marek", email: "marek@example.com" },
];

const sampleLoader: UiGranteeAsyncPageLoader = async (kind) => {
    const options = kind === "user" ? USERS : GROUPS;
    return { options, hasNextPage: false };
};

function renderWithIntl(ui: ReactNode) {
    return render(
        <IntlProvider locale={DEFAULT_LANGUAGE} messages={DEFAULT_MESSAGES[DEFAULT_LANGUAGE]}>
            {ui}
        </IntlProvider>,
    );
}

const openPopover = () => fireEvent.click(screen.getByTestId("grantee-search-input"));

describe("UiGranteeAsyncPicker", () => {
    it("names the search field by the given aria label, defaulting to the dialog title", () => {
        const { unmount } = renderWithIntl(
            <UiGranteeAsyncPicker
                loadPage={sampleLoader}
                onAdd={() => {}}
                accessibilityConfig={{ ariaLabel: "Pick people" }}
            />,
        );
        expect(screen.getByRole("combobox", { name: "Pick people" })).toBeInTheDocument();
        unmount();
        renderWithIntl(<UiGranteeAsyncPicker loadPage={sampleLoader} onAdd={() => {}} />);
        expect(screen.getByRole("combobox", { name: "Add users or groups" })).toBeInTheDocument();
    });

    it("loads nothing until the field is clicked, then only the tab that is shown", async () => {
        const loadPage = vi.fn(sampleLoader);
        renderWithIntl(<UiGranteeAsyncPicker loadPage={loadPage} onAdd={() => {}} />);
        expect(loadPage).not.toHaveBeenCalled();

        openPopover();
        await waitFor(() => expect(screen.getByText("Marketing")).toBeInTheDocument());
        expect(loadPage).toHaveBeenCalledTimes(1);
        expect(loadPage).toHaveBeenCalledWith("group", "", 0);

        fireEvent.click(screen.getByTestId("grantee-search-tab-user"));
        await waitFor(() => expect(screen.getByText("Jane Good")).toBeInTheDocument());
        expect(loadPage).toHaveBeenCalledWith("user", "", 0);

        // Back on Groups: the loaded page is kept, nothing is fetched again.
        fireEvent.click(screen.getByTestId("grantee-search-tab-group"));
        expect(screen.getByText("Marketing")).toBeInTheDocument();
        expect(loadPage).toHaveBeenCalledTimes(2);
    });

    it("adds every checked grantee of both tabs at once and closes", async () => {
        const onAdd = vi.fn();
        renderWithIntl(<UiGranteeAsyncPicker loadPage={sampleLoader} onAdd={onAdd} />);
        openPopover();
        await waitFor(() => expect(screen.getByText("Marketing")).toBeInTheDocument());

        fireEvent.click(screen.getByText("Marketing"));
        fireEvent.click(screen.getByTestId("grantee-search-tab-user"));
        fireEvent.click(await screen.findByText("Jane Good"));
        fireEvent.click(screen.getByTestId("grantee-search-add"));

        expect(onAdd).toHaveBeenCalledTimes(1);
        expect(onAdd.mock.calls[0][0].map((o: IUiGranteeAsyncOption) => o.id)).toEqual(["g1", "u1"]);
        await waitFor(() => expect(screen.queryByTestId("grantee-search-popover")).not.toBeInTheDocument());
    });

    it("opens on typing, keeps the field the only search input, and closes on Escape", async () => {
        const loadPage = vi.fn(sampleLoader);
        renderWithIntl(<UiGranteeAsyncPicker loadPage={loadPage} onAdd={() => {}} />);
        const field = screen.getByRole("combobox");
        field.focus();
        fireEvent.change(field, { target: { value: "jane" } });

        const popover = await screen.findByTestId("grantee-search-popover");
        await waitFor(() => expect(loadPage).toHaveBeenCalledWith("group", "jane", 0));
        expect(loadPage).toHaveBeenCalledTimes(1);
        expect(popover.querySelector("input[type='text'], input:not([type])")).toBeNull();
        expect(field).toHaveFocus();
        expect(field).toHaveAttribute("aria-expanded", "true");
        expect(field).toHaveAttribute("aria-haspopup", "dialog");

        fireEvent.keyDown(field, { key: "Escape" });
        await waitFor(() => expect(screen.queryByTestId("grantee-search-popover")).not.toBeInTheDocument());
        expect(field).toHaveValue("");
    });

    it("tells no match apart from all matches being hidden", async () => {
        const empty: UiGranteeAsyncPageLoader = async () => ({
            options: [],
            hasNextPage: false,
        });
        const { unmount } = renderWithIntl(<UiGranteeAsyncPicker loadPage={empty} onAdd={() => {}} />);
        openPopover();
        expect(await screen.findByRole("status")).toHaveTextContent("No matching groups");
        unmount();

        // Both groups match: one is hidden by the consumer, the other is picked already.
        renderWithIntl(
            <UiGranteeAsyncPicker
                loadPage={sampleLoader}
                onAdd={() => {}}
                hiddenGranteeIds={new Set(["g1"])}
                selectedGrantees={[{ ...GROUPS[1], permissionLevel: "VIEW" }]}
            />,
        );
        openPopover();
        expect(await screen.findByRole("status")).toHaveTextContent(
            "All matching groups already have access or are selected.",
        );
    });

    it("announces a failed search as an alert", async () => {
        const failing: UiGranteeAsyncPageLoader = () => Promise.reject(new Error("failed"));
        renderWithIntl(<UiGranteeAsyncPicker loadPage={failing} onAdd={() => {}} />);
        openPopover();
        expect(await screen.findByRole("alert")).toHaveTextContent(/\S/);
    });

    it("moves focus from the field to the list on Arrow Down, and to the tabs on Tab", async () => {
        renderWithIntl(<UiGranteeAsyncPicker loadPage={sampleLoader} onAdd={() => {}} />);
        const field = screen.getByTestId("grantee-search-input");
        openPopover();
        await waitFor(() => expect(screen.getByText("Marketing")).toBeInTheDocument());

        fireEvent.keyDown(field, { key: "ArrowDown" });
        expect(screen.getByRole("listbox", { name: "Groups" })).toHaveFocus();

        fireEvent.keyDown(field, { key: "Tab" });
        expect(screen.getByTestId("grantee-search-tab-group")).toHaveFocus();
    });
});
