// (C) 2026 GoodData Corporation

import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { type ITranslations, withIntlForTest } from "@gooddata/sdk-ui";

import { HeaderDataMenu, type IHeaderDataMenuItem } from "./HeaderDataMenu.js";

const translations: ITranslations = { users: "Users", groups: "Groups" };
const Wrapped = withIntlForTest(HeaderDataMenu, "en-US", translations);

const items = (activeKey: string): IHeaderDataMenuItem[] => [
    { key: "users", isActive: activeKey === "users", className: "s-users" },
    { key: "groups", isActive: activeKey === "groups", className: "s-groups" },
];

describe("HeaderDataMenu", () => {
    it("exposes which view button is selected through aria-pressed", () => {
        const { rerender } = render(<Wrapped dataMenuItems={items("users")} onMenuItemClick={() => {}} />);

        expect(screen.getByRole("button", { name: "Users" })).toHaveAttribute("aria-pressed", "true");
        expect(screen.getByRole("button", { name: "Groups" })).toHaveAttribute("aria-pressed", "false");

        rerender(<Wrapped dataMenuItems={items("groups")} onMenuItemClick={() => {}} />);

        expect(screen.getByRole("button", { name: "Users" })).toHaveAttribute("aria-pressed", "false");
        expect(screen.getByRole("button", { name: "Groups" })).toHaveAttribute("aria-pressed", "true");
    });

    it("keeps focus on the pressed view button when the active view changes", () => {
        const { rerender } = render(<Wrapped dataMenuItems={items("users")} onMenuItemClick={() => {}} />);
        const groups = screen.getByRole("button", { name: "Groups" });
        groups.focus();

        rerender(<Wrapped dataMenuItems={items("groups")} onMenuItemClick={() => {}} />);

        expect(screen.getByRole("button", { name: "Groups" })).toBe(groups);
        expect(groups).toHaveFocus();
    });
});
