// (C) 2026 GoodData Corporation

import { type ComponentProps } from "react";

import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { InMemoryPaging } from "@gooddata/sdk-backend-base";
import { dummyBackend } from "@gooddata/sdk-backend-mockingbird";
import {
    type IAnalyticalBackend,
    type IWorkspaceUsersQuery,
    type IWorkspaceUsersQueryOptions,
} from "@gooddata/sdk-backend-spi";
import { type IAutomationRecipient, type IWorkspaceUser, uriRef } from "@gooddata/sdk-model";
import { BackendProvider, WorkspaceProvider } from "@gooddata/sdk-ui";

import { IntlWrapper } from "../../../../localization/IntlWrapper.js";

import { RecipientsSelect } from "./RecipientsSelect/RecipientsSelect.js";

/**
 * Debounce window of the user search (see useWorkspaceUsersSearch).
 */
const SEARCH_DEBOUNCE = 300;

/**
 * Debounce window of the screen reader announcement (see UiSearchResultsAnnouncement).
 */
const ANNOUNCEMENT_DEBOUNCE = 1000;

/**
 * Window long enough for any pending debounce to have fired.
 */
const IDLE_WINDOW = 700;

function workspaceUser(login: string, email: string, fullName: string): IWorkspaceUser {
    return {
        ref: uriRef(`/users/${login}`),
        uri: `/users/${login}`,
        login,
        email,
        fullName,
    };
}

function userRecipient(id: string, email: string, name: string): IAutomationRecipient {
    return { id, email, name, type: "user" };
}

function createUsersQueryStub(handler: (options: IWorkspaceUsersQueryOptions) => Promise<IWorkspaceUser[]>) {
    const requests: IWorkspaceUsersQueryOptions[] = [];
    const query: IWorkspaceUsersQuery = {
        withOptions(options: IWorkspaceUsersQueryOptions) {
            requests.push(options);
            return query;
        },
        query: async () => new InMemoryPaging(await handler(requests[requests.length - 1] ?? {})),
        queryAll: () => handler(requests[requests.length - 1] ?? {}),
    };
    return { query, requests };
}

function createBackend(usersQuery: IWorkspaceUsersQuery): IAnalyticalBackend {
    const base = dummyBackend();
    return {
        ...base,
        workspace: (id: string) => ({
            ...base.workspace(id),
            users: () => usersQuery,
        }),
    };
}

function renderComponent(
    backend: IAnalyticalBackend,
    customProps: Partial<ComponentProps<typeof RecipientsSelect>> = {},
) {
    const defaultProps: ComponentProps<typeof RecipientsSelect> = {
        id: "recipients",
        value: [],
        onChange: () => {},
        allowExternalRecipients: true,
    };

    return render(
        <BackendProvider backend={backend}>
            <WorkspaceProvider workspace="ws-1">
                <IntlWrapper>
                    <RecipientsSelect {...defaultProps} {...customProps} />
                </IntlWrapper>
            </WorkspaceProvider>
        </BackendProvider>,
    );
}

/**
 * The search input.
 *
 * Role queries in this file pass `hidden: true`: otherwise `getByRole` filters candidates through
 * happy-dom's `getComputedStyle`, which walks the whole tree and dominated this file's runtime.
 * No queried element is hidden from the accessibility tree, so the filter only ever cost time.
 */
function combobox() {
    return screen.getByRole("combobox", { hidden: true });
}

/**
 * Opens the menu the way a keyboard user does. React-select opens on the key event alone, so no
 * separate focus event is needed.
 */
function openMenu() {
    fireEvent.keyDown(combobox(), { key: "ArrowDown", code: "ArrowDown" });
}

/**
 * Focuses the search input. React-select sets its own `aria-describedby` on focus, so description
 * assertions run after it to prove ours wins.
 */
function focusInput() {
    fireEvent.focus(combobox());
}

/**
 * Moves the (fake) clock forward and lets React commit everything that settled meanwhile —
 * fired timers, resolved query promises and the renders they trigger.
 *
 * Waiting is therefore explicit and instant: no debounce is ever awaited in real time and no
 * assertion has to poll for the result.
 */
async function advance(ms: number) {
    await act(() => vi.advanceTimersByTimeAsync(ms));
}

/**
 * Lets the in-flight query promises settle without moving the clock.
 */
function settle() {
    return advance(0);
}

/**
 * Waits out the search debounce and lets the resulting request settle.
 */
function settleSearch() {
    return advance(SEARCH_DEBOUNCE);
}

function searchRequests(requests: IWorkspaceUsersQueryOptions[]) {
    return requests.filter((request) => request.search !== undefined);
}

describe("RecipientsSelect", () => {
    beforeEach(() => {
        vi.useFakeTimers();
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    it("requests a single capped first page of users on menu open and offers them as options", async () => {
        const { query, requests } = createUsersQueryStub(async () => [
            workspaceUser("john.id", "john@example.com", "John Doe"),
            workspaceUser("jane.id", "jane@example.com", "Jane Roe"),
        ]);
        renderComponent(createBackend(query));

        openMenu();
        await settle();

        expect(screen.getByText("John Doe")).toBeInTheDocument();
        expect(screen.getByText("Jane Roe")).toBeInTheDocument();

        expect(requests).toHaveLength(1);
        expect(requests[0].limit).toBe(50);
        expect(requests[0].search).toBeUndefined();
    });

    it("orders the offered users by email", async () => {
        const { query } = createUsersQueryStub(async () => [
            workspaceUser("zoe.id", "anna@example.com", "Zoe Zed"),
            workspaceUser("adam.id", "zach@example.com", "Adam Ant"),
        ]);
        renderComponent(createBackend(query));

        openMenu();
        await settle();

        expect(screen.getByText("Zoe Zed")).toBeInTheDocument();
        const optionTexts = screen
            .getAllByRole("option", { hidden: true })
            .map((option) => option.textContent);
        expect(optionTexts).toHaveLength(2);
        expect(optionTexts[0]).toContain("Zoe Zed");
        expect(optionTexts[1]).toContain("Adam Ant");
    });

    it("issues a single debounced capped search request for the typed text", async () => {
        const john = workspaceUser("john.id", "john@example.com", "John Doe");
        const jane = workspaceUser("jane.id", "jane@example.com", "Jane Roe");
        const { query, requests } = createUsersQueryStub(async ({ search }) =>
            [john, jane].filter((user) => !search || user.fullName!.toLowerCase().includes(search)),
        );
        renderComponent(createBackend(query));

        const input = combobox();
        fireEvent.change(input, { target: { value: "j" } });
        fireEvent.change(input, { target: { value: "jo" } });
        fireEvent.change(input, { target: { value: "john" } });

        expect(searchRequests(requests)).toHaveLength(0);

        await settleSearch();

        expect(searchRequests(requests)).toHaveLength(1);
        expect(searchRequests(requests)[0].search).toBe("john");
        expect(searchRequests(requests)[0].limit).toBe(50);

        expect(screen.getByText("John Doe")).toBeInTheDocument();
        expect(screen.queryByText("Jane Roe")).not.toBeInTheDocument();
    });

    it("searches the server even when the typed text equals a selected recipient's id", async () => {
        const { query, requests } = createUsersQueryStub(async () => [
            workspaceUser("john.smith", "john.smith@example.com", "John Smith"),
        ]);
        renderComponent(createBackend(query), {
            value: [userRecipient("john", "john@example.com", "John Doe")],
        });

        fireEvent.change(combobox(), { target: { value: "john" } });
        await settleSearch();

        expect(screen.getByText("John Smith")).toBeInTheDocument();
        expect(requests.some((request) => request.search === "john")).toBe(true);
    });

    it("shows the loading indicator instead of stale options while the debounced search is pending", async () => {
        const john = workspaceUser("john.id", "john@example.com", "John Doe");
        const jane = workspaceUser("jane.id", "jane@example.com", "Jane Roe");
        const { query, requests } = createUsersQueryStub(async ({ search }) =>
            [john, jane].filter((user) => !search || user.fullName!.toLowerCase().includes(search)),
        );
        renderComponent(createBackend(query));

        openMenu();
        await settle();
        expect(screen.getByText("John Doe")).toBeInTheDocument();

        fireEvent.change(combobox(), { target: { value: "jane" } });

        expect(screen.getByLabelText("loading")).toBeInTheDocument();
        expect(screen.queryByText("John Doe")).not.toBeInTheDocument();
        expect(searchRequests(requests)).toHaveLength(0);

        await settleSearch();

        expect(screen.getByText("Jane Roe")).toBeInTheDocument();
        expect(screen.queryByText("John Doe")).not.toBeInTheDocument();
    });

    it("offers an email matching no user as an external recipient", async () => {
        const { query } = createUsersQueryStub(async () => []);
        renderComponent(createBackend(query));

        const input = combobox();
        fireEvent.change(input, { target: { value: "guest@example.com" } });
        await settleSearch();

        expect(screen.getByText("guest@example.com")).toBeInTheDocument();
        expect(screen.getByText("(guest)")).toBeInTheDocument();
    });

    it("offers nothing for an email matching no user when external recipients are disallowed", async () => {
        const { query, requests } = createUsersQueryStub(async () => []);
        renderComponent(createBackend(query), { allowExternalRecipients: false });

        const input = combobox();
        fireEvent.change(input, { target: { value: "guest@example.com" } });
        await settleSearch();

        expect(requests.some((request) => request.search === "guest@example.com")).toBe(true);
        expect(screen.getByText("No matching users or groups.")).toBeInTheDocument();
        expect(screen.queryByText("guest@example.com")).not.toBeInTheDocument();
    });

    it("shows a loading indicator in the menu while the search runs", async () => {
        let resolveUsers: (users: IWorkspaceUser[]) => void = () => {};
        const { query } = createUsersQueryStub(
            () =>
                new Promise<IWorkspaceUser[]>((resolve) => {
                    resolveUsers = resolve;
                }),
        );
        renderComponent(createBackend(query));

        openMenu();
        await settle();

        expect(screen.getByLabelText("loading")).toBeInTheDocument();

        resolveUsers([workspaceUser("john.id", "john@example.com", "John Doe")]);
        await settle();

        expect(screen.getByText("John Doe")).toBeInTheDocument();
        expect(screen.queryByLabelText("loading")).not.toBeInTheDocument();
    });

    it("shows an error message when the user search fails", async () => {
        const { query } = createUsersQueryStub(() => Promise.reject(new Error("backend down")));
        renderComponent(createBackend(query));

        openMenu();
        await settle();

        expect(screen.getByText("Error: Unable to load users — try again later.")).toBeInTheDocument();
    });

    it("retries the failed search when the menu is reopened", async () => {
        let attempts = 0;
        const { query, requests } = createUsersQueryStub(() => {
            attempts += 1;
            return attempts === 1
                ? Promise.reject(new Error("backend down"))
                : Promise.resolve([workspaceUser("john.id", "john@example.com", "John Doe")]);
        });
        renderComponent(createBackend(query));

        openMenu();
        await settle();
        expect(screen.getByText("Error: Unable to load users — try again later.")).toBeInTheDocument();

        fireEvent.keyDown(combobox(), { key: "Escape", code: "Escape" });
        openMenu();
        await settle();

        expect(screen.getByText("John Doe")).toBeInTheDocument();
        expect(requests).toHaveLength(2);
    });

    it("does not retry a failed search per keystroke, only via the debounced text", async () => {
        let attempts = 0;
        const { query, requests } = createUsersQueryStub(() => {
            attempts += 1;
            return attempts === 1
                ? Promise.reject(new Error("backend down"))
                : Promise.resolve([workspaceUser("john.id", "john@example.com", "John Doe")]);
        });
        renderComponent(createBackend(query));

        openMenu();
        await settle();
        expect(screen.getByText("Error: Unable to load users — try again later.")).toBeInTheDocument();

        const input = combobox();
        fireEvent.change(input, { target: { value: "j" } });
        fireEvent.change(input, { target: { value: "jo" } });
        expect(requests).toHaveLength(1);

        await settleSearch();

        expect(screen.getByText("John Doe")).toBeInTheDocument();
        expect(requests).toHaveLength(2);
        expect(requests[1].search).toBe("jo");
    });

    it("issues no request when the menu closes without a typed search", async () => {
        const { query, requests } = createUsersQueryStub(async () => [
            workspaceUser("john.id", "john@example.com", "John Doe"),
        ]);
        renderComponent(createBackend(query));

        openMenu();
        await settle();
        expect(screen.getByText("John Doe")).toBeInTheDocument();

        fireEvent.keyDown(combobox(), { key: "Escape", code: "Escape" });
        await advance(IDLE_WINDOW);

        expect(requests).toHaveLength(1);
    });

    it("issues no request in only-me mode and offers only the logged user", async () => {
        const { query, requests } = createUsersQueryStub(async () => [
            workspaceUser("other.id", "other@example.com", "Other User"),
        ]);
        renderComponent(createBackend(query), {
            allowOnlyLoggedUserRecipients: true,
            loggedUser: userRecipient("me.id", "me@example.com", "Me Myself"),
        });

        openMenu();
        await settle();

        expect(screen.getByText("Me Myself")).toBeInTheDocument();
        expect(screen.queryByText("Other User")).not.toBeInTheDocument();
        expect(requests).toHaveLength(0);
    });

    it("filters the logged user out in only-me mode when the typed text does not match", async () => {
        const { query, requests } = createUsersQueryStub(async () => [
            workspaceUser("other.id", "other@example.com", "Other User"),
        ]);
        renderComponent(createBackend(query), {
            allowOnlyLoggedUserRecipients: true,
            loggedUser: userRecipient("me.id", "me@example.com", "Me Myself"),
        });

        openMenu();
        await settle();
        expect(screen.getByText("Me Myself")).toBeInTheDocument();

        fireEvent.change(combobox(), { target: { value: "nobody" } });
        await settle();

        expect(screen.getByText("No matching users or groups.")).toBeInTheDocument();
        expect(screen.queryByText("Me Myself")).not.toBeInTheDocument();
        expect(requests).toHaveLength(0);
    });

    it("announces the settled search results to screen readers", async () => {
        const john = workspaceUser("john.id", "john@example.com", "John Doe");
        const jane = workspaceUser("jane.id", "jane@example.com", "Jane Roe");
        const { query } = createUsersQueryStub(async ({ search }) =>
            [john, jane].filter((user) => !search || user.fullName!.toLowerCase().includes(search)),
        );
        renderComponent(createBackend(query));

        expect(screen.getByRole("status", { hidden: true })).toBeEmptyDOMElement();

        openMenu();
        fireEvent.change(combobox(), { target: { value: "john" } });

        await settleSearch();
        expect(screen.getByText("John Doe")).toBeInTheDocument();

        await advance(ANNOUNCEMENT_DEBOUNCE);
        expect(screen.getByRole("status", { hidden: true })).toHaveTextContent("1 result: John Doe");
    });

    it("describes the selected recipients and how to reach them with the keyboard", () => {
        const { query } = createUsersQueryStub(async () => []);
        renderComponent(createBackend(query), {
            value: [
                userRecipient("john.id", "john@example.com", "John Doe"),
                userRecipient("jane.id", "jane@example.com", "Jane Roe"),
            ],
        });
        focusInput();

        expect(combobox()).toHaveAccessibleDescription(
            "2 recipients selected: John Doe, Jane Roe. Use the left and right arrow keys to move between recipients.",
        );
    });

    it("describes more than three selected recipients by their count only", () => {
        const { query } = createUsersQueryStub(async () => []);
        renderComponent(createBackend(query), {
            value: ["a", "b", "c", "d"].map((id) => userRecipient(id, `${id}@example.com`, `User ${id}`)),
        });
        focusInput();

        expect(combobox()).toHaveAccessibleDescription(
            "4 recipients selected. Use the left and right arrow keys to move between recipients.",
        );
    });

    it("describes an empty selection", () => {
        const { query } = createUsersQueryStub(async () => []);
        renderComponent(createBackend(query));
        focusInput();

        expect(combobox()).toHaveAccessibleDescription("No recipients selected.");
    });

    it("keeps the selection description alongside a validation error", () => {
        const { query } = createUsersQueryStub(async () => []);
        renderComponent(createBackend(query), {
            value: [
                userRecipient("john.id", "john@example.com", "John Doe"),
                userRecipient("jane.id", "jane@example.com", "Jane Roe"),
            ],
            maxRecipients: 1,
        });
        focusInput();

        expect(combobox()).toHaveAttribute("aria-invalid", "true");
        expect(combobox()).toHaveAccessibleDescription(
            "2 recipients selected: John Doe, Jane Roe. Use the left and right arrow keys to move between recipients. Error: Too many recipients — you can add up to 1.",
        );
    });

    it("renders the screen reader live regions after the input, not between the label and the recipients", () => {
        const { query } = createUsersQueryStub(async () => []);
        renderComponent(createBackend(query), {
            value: [userRecipient("john.id", "john@example.com", "John Doe")],
        });

        const regions = [
            screen.getByRole("log", { hidden: true }),
            screen.getByRole("status", { hidden: true }),
        ];

        for (const region of regions) {
            expect(combobox().compareDocumentPosition(region)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
        }
    });

    it("removes a recipient focused with the arrow keys when Space is pressed", () => {
        const { query } = createUsersQueryStub(async () => []);
        const onChange = vi.fn();
        const john = userRecipient("john.id", "john@example.com", "John Doe");
        const jane = userRecipient("jane.id", "jane@example.com", "Jane Roe");
        renderComponent(createBackend(query), { value: [john, jane], onChange });

        fireEvent.keyDown(combobox(), { key: "ArrowLeft", code: "ArrowLeft" });
        const lastRecipient = screen.getByRole("button", {
            name: "Remove Jane Roe (jane@example.com)",
            hidden: true,
        });
        fireEvent.keyDown(lastRecipient, { key: " ", code: "Space" });

        expect(onChange).toHaveBeenCalledWith([john]);
        expect(combobox()).toHaveAttribute("aria-expanded", "false");
    });

    it("shows the recipients of an automation that the user may not change without a way to remove them", () => {
        const { query } = createUsersQueryStub(async () => []);
        const onChange = vi.fn();
        const jane = userRecipient("jane.id", "jane@example.com", "Jane Roe");
        renderComponent(createBackend(query), { value: [jane], onChange, isReadOnly: true });

        expect(combobox()).toBeDisabled();
        expect(screen.getByText("Jane Roe")).toBeInTheDocument();
        expect(screen.queryByRole("button", { name: /Remove Jane Roe/, hidden: true })).toBeNull();
        expect(document.querySelector(".gd-recipients__multi-value__remove")).toBeNull();
    });

    it("forgets the focused recipient once focus is back in the search input", () => {
        const { query } = createUsersQueryStub(async () => []);
        const onChange = vi.fn();
        renderComponent(createBackend(query), {
            value: [
                userRecipient("john.id", "john@example.com", "John Doe"),
                userRecipient("jane.id", "jane@example.com", "Jane Roe"),
            ],
            onChange,
        });

        fireEvent.keyDown(combobox(), { key: "ArrowLeft", code: "ArrowLeft" });
        // e.g. a click on the field label or Shift+Tab returns focus to the input without the arrow keys
        fireEvent.focus(combobox());
        fireEvent.keyDown(combobox(), { key: " ", code: "Space" });

        expect(onChange).not.toHaveBeenCalled();
        expect(combobox()).toHaveAttribute("aria-expanded", "true");
    });

    it("leaves Space in the search input to react-select", () => {
        const { query } = createUsersQueryStub(async () => []);
        const onChange = vi.fn();
        renderComponent(createBackend(query), {
            value: [userRecipient("john.id", "john@example.com", "John Doe")],
            onChange,
        });

        fireEvent.keyDown(combobox(), { key: " ", code: "Space" });

        expect(onChange).not.toHaveBeenCalled();
        expect(combobox()).toHaveAttribute("aria-expanded", "true");
    });

    it("discards a stale response resolving after a newer search", async () => {
        let resolveFirstPage: (users: IWorkspaceUser[]) => void = () => {};
        const { query, requests } = createUsersQueryStub(({ search }) =>
            search
                ? Promise.resolve([workspaceUser("john.id", "john@example.com", "John Doe")])
                : new Promise<IWorkspaceUser[]>((resolve) => {
                      resolveFirstPage = resolve;
                  }),
        );
        renderComponent(createBackend(query));

        openMenu();
        await settle();
        expect(requests).toHaveLength(1);

        fireEvent.change(combobox(), { target: { value: "john" } });
        await settleSearch();
        expect(screen.getByText("John Doe")).toBeInTheDocument();

        resolveFirstPage([workspaceUser("stale.id", "stale@example.com", "Stale User")]);
        await settle();

        expect(screen.queryByText("Stale User")).not.toBeInTheDocument();
        expect(screen.getByText("John Doe")).toBeInTheDocument();
    });
});
