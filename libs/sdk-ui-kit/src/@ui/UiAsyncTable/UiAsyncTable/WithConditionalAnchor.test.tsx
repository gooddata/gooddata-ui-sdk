// (C) 2026 GoodData Corporation

import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { WithConditionalAnchor } from "./WithConditionalAnchor.js";

describe("WithConditionalAnchor", () => {
    it("opens the link in a new tab when the column asks for it", () => {
        render(
            <WithConditionalAnchor href="https://host.example.com/dashboards/d" target="_blank">
                Sales
            </WithConditionalAnchor>,
        );

        const link = screen.getByRole("link", { name: "Sales" });
        expect(link.getAttribute("target")).toBe("_blank");
        expect(link.getAttribute("rel")).toBe("noopener noreferrer");
    });

    it("keeps a link to another origin in the current tab when no target is given", () => {
        render(
            <WithConditionalAnchor href="https://host.example.com/dashboards/d">Sales</WithConditionalAnchor>,
        );

        const link = screen.getByRole("link", { name: "Sales" });
        expect(link.getAttribute("target")).toBeNull();
        expect(link.getAttribute("rel")).toBeNull();
    });

    it("renders the content without a link when there is no href", () => {
        render(<WithConditionalAnchor target="_blank">Sales</WithConditionalAnchor>);

        expect(screen.queryByRole("link")).toBeNull();
        expect(screen.getByText("Sales")).toBeInTheDocument();
    });
});
