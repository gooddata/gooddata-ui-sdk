// (C) 2026 GoodData Corporation

import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { UiBreadcrumb } from "./UiBreadcrumb.js";

describe("UiBreadcrumb", () => {
    it("gives every item an explicit tabindex, which WebKit needs for Tab to reach them", () => {
        render(
            <UiBreadcrumb
                label="Location"
                items={[
                    { id: "home", label: "Home" },
                    { id: "insights", label: "Insights" },
                ]}
            />,
        );
        const items = screen.getAllByRole("button");

        expect(items).toHaveLength(2);
        items.forEach((item) => expect(item).toHaveAttribute("tabindex", "0"));
    });
});
