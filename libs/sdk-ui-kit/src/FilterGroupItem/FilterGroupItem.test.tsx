// (C) 2026 GoodData Corporation

import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { withIntlForTest } from "@gooddata/sdk-ui";

import { FilterGroupItem, type IFilterGroupItemProps } from "./FilterGroupItem.js";

const FilterGroupItemWithIntl = withIntlForTest(FilterGroupItem);

function renderItem(props: Partial<IFilterGroupItemProps> = {}) {
    return render(<FilterGroupItemWithIntl title="Region" subtitle="All" isLoaded {...props} />);
}

describe("FilterGroupItem", () => {
    it("has no description by default", () => {
        renderItem();
        expect(screen.getByRole("button")).not.toHaveAttribute("aria-describedby");
    });

    it("exposes ariaDescription as the description and keeps it out of the name", () => {
        renderItem({ ariaDescription: "Linked filter" });
        const button = screen.getByRole("button");
        expect(button).toHaveAccessibleName("Region All");
        expect(button).toHaveAccessibleDescription("Linked filter");
    });

    it("combines the locked tooltip and ariaDescription in aria-describedby", () => {
        renderItem({ disabled: true, ariaDescription: "Linked filter" });
        const ids = screen.getByRole("button").getAttribute("aria-describedby")?.split(" ") ?? [];
        expect(ids).toHaveLength(2);
        expect(document.getElementById(ids[1])).toHaveTextContent("Linked filter");
    });
});
