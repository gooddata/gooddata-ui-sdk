// (C) 2026 GoodData Corporation

import { type RefObject, createRef, useState } from "react";

import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { IntlWrapper } from "@gooddata/sdk-ui";

import { PermissionsDropdownList } from "./PermissionsDropdownList.js";

function renderList(onSelect = vi.fn()) {
    render(
        <IntlWrapper>
            <div className="anchor" />
            <PermissionsDropdownList
                alignTo=".anchor"
                subjectType="user"
                selectedPermission="USE"
                items={[
                    { id: "MANAGE", enabled: false },
                    { id: "USE", enabled: true },
                ]}
                isShowDropdown
                toggleDropdown={vi.fn()}
                buttonRef={createRef()}
                menuId="menu"
                menuAriaLabel="Permission for Postgres: Use"
                onSelect={onSelect}
                onDelete={vi.fn()}
            />
        </IntlWrapper>,
    );
}

describe("PermissionsDropdownList", () => {
    it("draws the menu on the overlay surface of the kit", async () => {
        renderList();

        const menu = await screen.findByRole("menu");

        expect(menu.closest(".s-user-management-permissions-overlay .overlay")).not.toBeNull();
    });

    it("announces a disabled permission as disabled and does not pick it", async () => {
        const onSelect = vi.fn();
        renderList(onSelect);
        const menu = await screen.findByRole("menu");
        await waitFor(() => expect(menu).toHaveFocus());

        expect(screen.getByRole("menuitemradio", { name: /^Manage/ })).toHaveAttribute(
            "aria-disabled",
            "true",
        );

        await userEvent.keyboard("{ArrowUp}{Enter}");

        expect(onSelect).not.toHaveBeenCalled();
    });
});

function OpenedList({ buttonRef }: { buttonRef: RefObject<HTMLButtonElement | null> }) {
    const [isOpen, setIsOpen] = useState(true);
    return (
        <IntlWrapper>
            <button type="button" className="anchor" ref={buttonRef}>
                Permission
            </button>
            <button type="button">Outside</button>
            <span>Outside text</span>
            <PermissionsDropdownList
                alignTo=".anchor"
                subjectType="user"
                selectedPermission="USE"
                items={[{ id: "USE", enabled: true }]}
                isShowDropdown={isOpen}
                toggleDropdown={() => setIsOpen((current) => !current)}
                buttonRef={buttonRef}
                menuId="menu"
                menuAriaLabel="Permission for Postgres: Use"
                onSelect={vi.fn()}
                onDelete={vi.fn()}
            />
        </IntlWrapper>
    );
}

async function clickOutside(element: HTMLElement) {
    const menu = await screen.findByRole("menu");
    await waitFor(() => expect(menu).toHaveFocus());
    fireEvent.mouseDown(element);
    fireEvent.click(element);
    await waitFor(() => expect(screen.queryByRole("menu")).not.toBeInTheDocument());
    await new Promise((resolve) => setTimeout(resolve, 0));
}

describe("PermissionsDropdownList closed by a click outside", () => {
    it("leaves focus alone when the click lands on another control that does not take focus", async () => {
        const buttonRef = createRef<HTMLButtonElement>();
        render(<OpenedList buttonRef={buttonRef} />);

        await clickOutside(screen.getByRole("button", { name: "Outside" }));

        expect(buttonRef.current).not.toHaveFocus();
    });

    it("moves focus back to the permission button when the click lands on plain text", async () => {
        const buttonRef = createRef<HTMLButtonElement>();
        render(<OpenedList buttonRef={buttonRef} />);

        await clickOutside(screen.getByText("Outside text"));

        expect(buttonRef.current).toHaveFocus();
    });
});
