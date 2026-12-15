// (C) 2026 GoodData Corporation

import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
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

describe("ArbitraryValuesInput suggestions announcement", () => {
    afterEach(() => {
        cleanup();
        vi.useRealTimers();
    });

    function renderInput(props: {
        autocompleteOptions?: string[];
        hasMoreAutocompleteOptions?: boolean;
        onAutocompleteSearch?: (searchString: string) => void;
        isAutocompleteLoading?: boolean;
        values?: string[];
    }) {
        const { values = [], ...rest } = props;
        const Wrapped = withIntlForTest(() => (
            <ArbitraryValuesInput
                values={values}
                onValuesChange={vi.fn<(values: Array<string | null>) => void>()}
                emptyValueDisplay="(empty)"
                {...rest}
            />
        ));
        render(<Wrapped />);
        return screen.getByRole("combobox");
    }

    const getStatusTexts = () => screen.getAllByRole("status").map((region) => region.textContent);

    it("announces the number of suggestions after they settle", async () => {
        vi.useFakeTimers();
        const input = renderInput({ autocompleteOptions: ["10", "11", "123", "200"] });

        fireEvent.change(input, { target: { value: "1" } });
        expect(getStatusTexts()).not.toContain("3 suggestions available");

        await act(() => vi.advanceTimersByTimeAsync(1000));

        expect(getStatusTexts()).toContain("3 suggestions available");
    });

    it("announces the same number of suggestions again for a narrower query", async () => {
        vi.useFakeTimers();
        const input = renderInput({ autocompleteOptions: ["10", "100"] });

        fireEvent.change(input, { target: { value: "1" } });
        await act(() => vi.advanceTimersByTimeAsync(1000));
        expect(getStatusTexts()).toContain("2 suggestions available");

        fireEvent.change(input, { target: { value: "10" } });
        expect(getStatusTexts()).not.toContain("2 suggestions available");

        await act(() => vi.advanceTimersByTimeAsync(1000));
        expect(getStatusTexts()).toContain("2 suggestions available");
    });

    it("announces that there are no suggestions", async () => {
        vi.useFakeTimers();
        const input = renderInput({ autocompleteOptions: ["abc"] });

        fireEvent.change(input, { target: { value: "1" } });
        await act(() => vi.advanceTimersByTimeAsync(1000));

        expect(getStatusTexts()).toContain("No suggestions");
    });

    it("does not announce anything after Escape closes the suggestions", async () => {
        vi.useFakeTimers();
        const input = renderInput({ autocompleteOptions: ["10", "11"] });

        fireEvent.change(input, { target: { value: "1" } });
        fireEvent.keyDown(input, { key: "Escape", code: "Escape" });
        await act(() => vi.advanceTimersByTimeAsync(1000));

        expect(getStatusTexts().join("")).toBe("");
    });

    it("does not announce a count while the suggestions load", async () => {
        vi.useFakeTimers();
        const input = renderInput({ autocompleteOptions: [], isAutocompleteLoading: true });

        fireEvent.change(input, { target: { value: "1" } });
        await act(() => vi.advanceTimersByTimeAsync(1000));

        expect(getStatusTexts().join("")).toBe("");
    });

    it("does not announce suggestions when autocomplete is not available", async () => {
        vi.useFakeTimers();
        const input = renderInput({});

        fireEvent.change(input, { target: { value: "1" } });
        await act(() => vi.advanceTimersByTimeAsync(1000));

        expect(getStatusTexts().join("")).toBe("");
    });

    it("announces that more suggestions exist when only a part of them is loaded", async () => {
        vi.useFakeTimers();
        const input = renderInput({
            autocompleteOptions: ["a1", "a2", "a3", "a4"],
            hasMoreAutocompleteOptions: true,
        });

        fireEvent.change(input, { target: { value: "a" } });
        await act(() => vi.advanceTimersByTimeAsync(1000));

        expect(getStatusTexts()).toContain("More than 4 suggestions available. Type more to narrow them.");
    });

    it("announces that more suggestions exist without the selected values", async () => {
        vi.useFakeTimers();
        const input = renderInput({
            autocompleteOptions: ["a1", "a2", "a3", "a4"],
            hasMoreAutocompleteOptions: true,
            values: ["a1"],
        });

        fireEvent.change(input, { target: { value: "a" } });
        await act(() => vi.advanceTimersByTimeAsync(1000));

        expect(getStatusTexts()).toContain("More than 3 suggestions available. Type more to narrow them.");
    });

    it("announces the exact number when the loaded options are for an earlier query", async () => {
        vi.useFakeTimers();
        const input = renderInput({
            autocompleteOptions: ["a1", "a2", "b1"],
            hasMoreAutocompleteOptions: true,
        });

        fireEvent.change(input, { target: { value: "a" } });
        await act(() => vi.advanceTimersByTimeAsync(1000));

        expect(getStatusTexts()).toContain("2 suggestions available");
    });

    it("does not announce no suggestions when the suggestions failed to load", async () => {
        vi.useFakeTimers();
        const input = renderInput({
            autocompleteOptions: undefined,
            onAutocompleteSearch: vi.fn<(searchString: string) => void>(),
        });

        fireEvent.change(input, { target: { value: "1" } });
        await act(() => vi.advanceTimersByTimeAsync(1000));

        expect(getStatusTexts().join("")).toBe("");
    });

    it("announces that other matching values exist when all loaded suggestions are selected", async () => {
        vi.useFakeTimers();
        const input = renderInput({
            autocompleteOptions: ["a1", "a2"],
            hasMoreAutocompleteOptions: true,
            values: ["a1", "a2"],
        });

        fireEvent.change(input, { target: { value: "a" } });
        await act(() => vi.advanceTimersByTimeAsync(1000));

        expect(getStatusTexts()).toContain("No suggestions loaded. Type more to see other matching values.");
    });
});
