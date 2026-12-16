// (C) 2026 GoodData Corporation

import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { withIntlForTest } from "@gooddata/sdk-ui";

import { Dropdown } from "../../Dropdown/Dropdown.js";

import { type IUiMultiValueInputProps, UiMultiValueInput } from "./UiMultiValueInput.js";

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
                <UiMultiValueInput
                    values={[]}
                    onValuesChange={vi.fn()}
                    emptyValueLabel="(empty)"
                    autocompleteOptions={autocompleteOptions}
                    isAutocompleteLoading={isAutocompleteLoading}
                />
            )}
        />
    );
}

describe("UiMultiValueInput inside a Dropdown", () => {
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

describe("UiMultiValueInput suggestions announcement", () => {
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
            <UiMultiValueInput
                values={values}
                onValuesChange={vi.fn<(values: Array<string | null>) => void>()}
                emptyValueLabel="(empty)"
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

describe("UiMultiValueInput value entry", () => {
    afterEach(() => {
        cleanup();
    });

    function renderInput(
        props: Partial<Pick<IUiMultiValueInputProps, "values" | "emptyValueLabel" | "autocompleteOptions">> &
            Pick<IUiMultiValueInputProps, "isAutocompleteLoading"> = {},
    ) {
        const onValuesChange = vi.fn<(values: Array<string | null>) => void>();
        const Wrapped = withIntlForTest(() => (
            <UiMultiValueInput values={props.values ?? []} onValuesChange={onValuesChange} {...props} />
        ));
        render(<Wrapped />);
        return { input: screen.getByRole("combobox"), onValuesChange };
    }

    function paste(element: HTMLElement, text: string) {
        fireEvent.paste(element, { clipboardData: { getData: () => text } });
    }

    it("adds the typed value on Enter", () => {
        const { input, onValuesChange } = renderInput({ values: ["a"] });

        fireEvent.change(input, { target: { value: "b" } });
        fireEvent.keyDown(input, { key: "Enter", code: "Enter" });

        expect(onValuesChange).toHaveBeenCalledWith(["a", "b"]);
    });

    it("does not add the typed value on the Enter that confirms an input method candidate", () => {
        const { input, onValuesChange } = renderInput({});

        fireEvent.change(input, { target: { value: "に" } });
        fireEvent.keyDown(input, { key: "Enter", code: "Enter", isComposing: true });
        fireEvent.keyDown(input, { key: "Enter", code: "Enter", keyCode: 229 });

        expect(onValuesChange).not.toHaveBeenCalled();
    });

    it("does not select a hidden suggestion by keyboard while suggestions load", () => {
        const { input, onValuesChange } = renderInput({
            autocompleteOptions: ["10"],
            isAutocompleteLoading: true,
        });

        fireEvent.change(input, { target: { value: "1" } });
        fireEvent.keyDown(input, { key: "ArrowDown", code: "ArrowDown" });
        fireEvent.keyDown(input, { key: "Enter", code: "Enter" });

        expect(onValuesChange).toHaveBeenCalledTimes(1);
        expect(onValuesChange).toHaveBeenCalledWith(["1"]);
    });

    it("does not select a highlighted suggestion once the suggestions start loading", () => {
        const onValuesChange = vi.fn<(values: Array<string | null>) => void>();
        const Wrapped = withIntlForTest(({ isLoading }: { isLoading: boolean }) => (
            <UiMultiValueInput
                values={[]}
                onValuesChange={onValuesChange}
                autocompleteOptions={["10"]}
                isAutocompleteLoading={isLoading}
            />
        ));
        const { rerender } = render(<Wrapped isLoading={false} />);
        const input = screen.getByRole("combobox");

        fireEvent.change(input, { target: { value: "1" } });
        fireEvent.keyDown(input, { key: "ArrowDown", code: "ArrowDown" });
        expect(input).toHaveAttribute("aria-activedescendant");

        rerender(<Wrapped isLoading />);
        expect(screen.getByRole("combobox")).not.toHaveAttribute("aria-activedescendant");
        fireEvent.keyDown(screen.getByRole("combobox"), { key: "Enter", code: "Enter" });

        expect(onValuesChange).toHaveBeenCalledTimes(1);
        expect(onValuesChange).toHaveBeenCalledWith(["1"]);
    });

    it("scrolls the active suggestion into view", () => {
        const scrollIntoView = vi.fn();
        Object.defineProperty(HTMLElement.prototype, "scrollIntoView", {
            configurable: true,
            value: scrollIntoView,
        });
        try {
            const { input } = renderInput({ autocompleteOptions: ["10", "11", "12"] });

            fireEvent.change(input, { target: { value: "1" } });
            fireEvent.keyDown(input, { key: "ArrowDown", code: "ArrowDown" });
            fireEvent.keyDown(input, { key: "ArrowDown", code: "ArrowDown" });

            expect(scrollIntoView).toHaveBeenLastCalledWith({ block: "nearest" });
        } finally {
            Reflect.deleteProperty(HTMLElement.prototype, "scrollIntoView");
        }
    });

    it("adds the typed value when the field loses focus", () => {
        const { input, onValuesChange } = renderInput();

        fireEvent.change(input, { target: { value: "b" } });
        fireEvent.blur(input);

        expect(onValuesChange).toHaveBeenCalledWith(["b"]);
    });

    it("ignores blank input and values that are already present", () => {
        const { input, onValuesChange } = renderInput({ values: ["a"] });

        fireEvent.change(input, { target: { value: "  " } });
        fireEvent.keyDown(input, { key: "Enter", code: "Enter" });
        fireEvent.change(input, { target: { value: "a" } });
        fireEvent.keyDown(input, { key: "Enter", code: "Enter" });

        expect(onValuesChange).not.toHaveBeenCalled();
    });

    it("splits pasted comma and new line separated text into values", () => {
        const { input, onValuesChange } = renderInput({ values: ["a"] });

        paste(input, "b, c\nd");

        expect(onValuesChange).toHaveBeenCalledWith(["a", "b", "c", "d"]);
    });

    it("keeps a comma inside a quoted value", () => {
        const { input, onValuesChange } = renderInput();

        fireEvent.change(input, { target: { value: '"Berlin, Germany", Prague' } });
        fireEvent.keyDown(input, { key: "Enter", code: "Enter" });

        expect(onValuesChange).toHaveBeenCalledWith(["Berlin, Germany", "Prague"]);
    });

    it("turns the empty value label into null only when the label is provided", () => {
        const withLabel = renderInput({ emptyValueLabel: "(empty)" });
        fireEvent.change(withLabel.input, { target: { value: "a, (empty)" } });
        fireEvent.keyDown(withLabel.input, { key: "Enter", code: "Enter" });
        expect(withLabel.onValuesChange).toHaveBeenCalledWith(["a", null]);
        cleanup();

        const withoutLabel = renderInput();
        fireEvent.change(withoutLabel.input, { target: { value: "a, (empty)" } });
        fireEvent.keyDown(withoutLabel.input, { key: "Enter", code: "Enter" });
        expect(withoutLabel.onValuesChange).toHaveBeenCalledWith(["a", "(empty)"]);
    });

    it("removes a value with its delete button", () => {
        const { onValuesChange } = renderInput({ values: ["a", "b"] });

        fireEvent.click(screen.getByTestId("ui-multi-value-input-tag-0-delete-button"));

        expect(onValuesChange).toHaveBeenCalledWith(["b"]);
    });

    it("marks the text field as invalid in the error state", () => {
        const Wrapped = withIntlForTest(() => <UiMultiValueInput values={[]} hasError />);
        render(<Wrapped />);

        expect(screen.getByRole("combobox")).toHaveAttribute("aria-invalid", "true");
    });

    it("focuses the text field on mount when autoFocus is set", async () => {
        // the autofocus waits until the field has a layout, which jsdom does not provide
        const offsetHeight = vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(20);
        try {
            const Wrapped = withIntlForTest(() => <UiMultiValueInput values={[]} autoFocus />);
            render(<Wrapped />);

            await waitFor(() => expect(screen.getByRole("combobox")).toHaveFocus());
        } finally {
            offsetHeight.mockRestore();
        }
    });
});
