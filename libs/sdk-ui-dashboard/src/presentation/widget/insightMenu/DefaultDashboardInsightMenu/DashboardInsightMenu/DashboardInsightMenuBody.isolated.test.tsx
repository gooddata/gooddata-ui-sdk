// (C) 2026 GoodData Corporation

import { render, screen } from "@testing-library/react";
import { IntlProvider } from "react-intl";
import { describe, expect, it, vi } from "vitest";

import { type IInsightWidget, idRef } from "@gooddata/sdk-model";

import { type IInsightMenuItem } from "../../types.js";

import { DashboardInsightMenuBody } from "./index.js";

vi.mock("../../DashboardInsightMenuTitle.js", () => ({
    DashboardInsightMenuTitle: ({ widget, titleId }: { widget: { title: string }; titleId: string }) => (
        <h3 id={titleId}>{widget.title}</h3>
    ),
}));

const widget: IInsightWidget = {
    type: "insight",
    insight: idRef("insight-1", "insight"),
    ref: idRef("widget-1"),
    uri: "/widget-1",
    identifier: "widget-1",
    title: "Revenue",
    description: "",
    drills: [],
    ignoreDashboardFilters: [],
};

const exploreItem: IInsightMenuItem = {
    type: "button",
    itemId: "Explore",
    itemName: "Explore from here",
    tooltip: "",
    icon: "gd-icon-explore",
    disabled: false,
    onClick: vi.fn(),
};

describe("DashboardInsightMenuBody labelling", () => {
    it("names the dialog after the widget title and the inner menu with its own short label", () => {
        render(
            <IntlProvider
                locale="en-US"
                messages={{ "menu.close": "Close", "insightMenu.options": "Options" }}
            >
                <DashboardInsightMenuBody
                    items={[exploreItem]}
                    widget={widget}
                    isOpen
                    onClose={vi.fn()}
                    renderMode="view"
                />
            </IntlProvider>,
        );

        expect(screen.getByRole("dialog", { name: "Revenue" })).toBeInTheDocument();
        const menu = screen.getByRole("menu");
        expect(menu).toHaveAccessibleName("Options");
        expect(menu).not.toHaveAttribute("aria-labelledby");
    });
});
