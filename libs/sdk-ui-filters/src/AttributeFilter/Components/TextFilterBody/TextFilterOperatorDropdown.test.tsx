// (C) 2026 GoodData Corporation

import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { withIntlForTest } from "@gooddata/sdk-ui";

import {
    AttributeFilterContext,
    type IAttributeFilterContext,
} from "../../Context/AttributeFilterContext.js";

import { TextFilterBody } from "./TextFilterBody.js";
import { type ITextFilterBodyProps } from "./types.js";

const Wrapped = withIntlForTest(TextFilterBody);

// the header is hidden, so the body only reads the display forms from the context
const contextValue = { displayForms: [], showHeader: false } as unknown as IAttributeFilterContext;

const props: ITextFilterBodyProps = {
    attributeTitle: "Customer email",
    operator: "all",
    values: [],
    literal: "",
    caseSensitive: false,
    onOperatorChange: () => {},
    onValuesChange: () => {},
};

async function openCondition() {
    render(
        <AttributeFilterContext.Provider value={contextValue}>
            <Wrapped {...props} />
        </AttributeFilterContext.Provider>,
    );
    const trigger = within(screen.getByTestId("text-filter-operator-trigger")).getByRole("combobox");
    fireEvent.click(trigger);
    return { trigger, listbox: await screen.findByRole("listbox", { hidden: true }) };
}

describe("TextFilterOperatorDropdown accessibility", () => {
    afterEach(() => {
        cleanup();
    });

    it("keeps dividers out of the listbox, which holds only options", async () => {
        const { listbox } = await openCondition();

        expect(within(listbox).queryAllByRole("separator", { hidden: true })).toHaveLength(0);
        expect(within(listbox).getAllByRole("option", { hidden: true })).toHaveLength(9);
    });

    it("names the listbox Condition and keeps the selected value on the trigger", async () => {
        const { trigger, listbox } = await openCondition();

        // jsdom keeps the popup at visibility:hidden, so testing-library computes an empty name; check the attributes
        expect(listbox.getAttribute("aria-label")).toBe("Condition");
        expect(listbox.hasAttribute("aria-labelledby")).toBe(false);
        expect(trigger.textContent).toContain("All");
    });
});
