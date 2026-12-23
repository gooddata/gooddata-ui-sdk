// (C) 2026 GoodData Corporation

import { render, screen } from "@testing-library/react";
import { IntlProvider } from "react-intl";
import { describe, expect, it } from "vitest";

import { UiSubmenuHeader } from "./UiSubmenuHeader.js";

const renderHeader = (props: Parameters<typeof UiSubmenuHeader>[0]) =>
    render(
        <IntlProvider locale="en-US">
            <UiSubmenuHeader {...props} />
        </IntlProvider>,
    );

describe("UiSubmenuHeader title", () => {
    it.each([false, true])("renders an h3 by default (shortened: %s)", (useShortenedTitle) => {
        renderHeader({ title: "Add page", useShortenedTitle });
        expect(screen.getByRole("heading", { name: "Add page" }).tagName).toBe("H3");
    });

    it.each([false, true])("renders the given level (shortened: %s)", (useShortenedTitle) => {
        renderHeader({ title: "Add page", titleLevel: "h2", useShortenedTitle });
        const title = screen.getByRole("heading", { name: "Add page", level: 2 });
        expect(title).toHaveClass("gd-ui-kit-submenu-header__title-text");
    });

    it("keeps the h3 look at another level", () => {
        renderHeader({ title: "Add page", titleLevel: "h2" });
        expect(screen.getByRole("heading", { name: "Add page" })).toHaveClass("gd-typography--h3");
    });
});
