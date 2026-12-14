// (C) 2026 GoodData Corporation

import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { withIntlForTest } from "@gooddata/sdk-ui";
import { Dropdown } from "@gooddata/sdk-ui-kit";

import { ArbitraryValuesInput } from "./ArbitraryValuesInput.js";

function Harness({
    isAutocompleteLoading,
    autocompleteOptions = ["10", "11", "123"],
}: {
    isAutocompleteLoading?: boolean;
    autocompleteOptions?: string[];
}) {
    return (
        <Dropdown
            closeOnEscape
            openOnInit
            renderButton={({ toggleDropdown }) => (
                <button type="button" onClick={toggleDropdown}>
                    Filter button
                </button>
            )}
            renderBody={() => (
                <ArbitraryValuesInput
                    values={[]}
                    onValuesChange={vi.fn()}
                    emptyValueDisplay="(empty)"
                    autocompleteOptions={autocompleteOptions}
                    isAutocompleteLoading={isAutocompleteLoading}
                />
            )}
        />
    );
}

describe("ArbitraryValuesInput inside a Dropdown", () => {
    afterEach(() => {
        cleanup();
    });

    it("closes only the suggestion list on Escape and keeps focus in the values field", async () => {
        const Wrapped = withIntlForTest(Harness);
        render(<Wrapped />);

        const input = await screen.findByRole("combobox");
        input.focus();
        fireEvent.change(input, { target: { value: "1" } });
        expect(input).toHaveAttribute("aria-expanded", "true");
        expect(screen.getByRole("listbox")).toBeInTheDocument();

        fireEvent.keyDown(input, { key: "Escape", code: "Escape" });

        const inputAfter = screen.queryByRole("combobox");
        expect(inputAfter, "the dropdown body must stay open after the first Escape").not.toBeNull();
        expect(inputAfter!).toHaveAttribute("aria-expanded", "false");
        expect(inputAfter!).toHaveFocus();
        expect(inputAfter!).toHaveValue("1");
    });

    it("closes the dropdown on a second Escape", async () => {
        const Wrapped = withIntlForTest(Harness);
        render(<Wrapped />);

        const input = await screen.findByRole("combobox");
        input.focus();
        fireEvent.change(input, { target: { value: "1" } });
        fireEvent.keyDown(input, { key: "Escape", code: "Escape" });
        expect(screen.getByRole("combobox")).toHaveAttribute("aria-expanded", "false");

        fireEvent.keyDown(screen.getByRole("combobox"), { key: "Escape", code: "Escape" });
        expect(screen.queryByRole("combobox")).toBeNull();
    });

    it("closes only the loading popup on Escape", async () => {
        const Wrapped = withIntlForTest(() => <Harness isAutocompleteLoading autocompleteOptions={[]} />);
        render(<Wrapped />);

        const input = await screen.findByRole("combobox");
        input.focus();
        fireEvent.change(input, { target: { value: "1" } });
        expect(input).toHaveAttribute("aria-expanded", "true");

        fireEvent.keyDown(input, { key: "Escape", code: "Escape" });

        const inputAfter = screen.queryByRole("combobox");
        expect(inputAfter, "the dropdown body must stay open after the first Escape").not.toBeNull();
        expect(inputAfter!).toHaveAttribute("aria-expanded", "false");
        expect(inputAfter!).toHaveFocus();
        expect(inputAfter!).toHaveValue("1");
    });

    it("closes the dropdown on Escape when no suggestion popup is shown", async () => {
        const Wrapped = withIntlForTest(Harness);
        render(<Wrapped />);

        const input = await screen.findByRole("combobox");
        input.focus();
        fireEvent.keyDown(input, { key: "Escape", code: "Escape" });

        expect(screen.queryByRole("combobox")).toBeNull();
    });
});
