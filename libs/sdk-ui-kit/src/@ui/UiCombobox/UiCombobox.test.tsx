// (C) 2025-2026 GoodData Corporation

import { useState } from "react";

import { act, createEvent, fireEvent, isInaccessible, render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import type { IUiComboboxOption } from "./types.js";
import { type IUiComboboxProps, UiCombobox } from "./UiCombobox.js";
import { type IUiComboboxInputProps, UiComboboxInput } from "./UiComboboxInput.js";
import { UiComboboxList } from "./UiComboboxList.js";
import {
    UiComboboxListItem,
    UiComboboxListItemLabel,
    UiComboboxListItemSecondaryText,
} from "./UiComboboxListItem.js";
import { type IUiComboboxPopupProps, UiComboboxPopup } from "./UiComboboxPopup.js";

const options: IUiComboboxOption[] = [
    { id: "apple", label: "Apple" },
    { id: "banana", label: "Banana" },
    { id: "apricot", label: "Apricot" },
];

const regionOptions: IUiComboboxOption[] = [
    {
        id: "eu-central-1",
        label: "Europe (Frankfurt)",
        secondaryText: "eu-central-1",
        group: "Suggested regions",
    },
    { id: "us-east-1", label: "US East (N. Virginia)", secondaryText: "us-east-1", group: "AWS regions" },
    { id: "eu-west-1", label: "Europe (Ireland)", secondaryText: "eu-west-1", group: "AWS regions" },
];

function TestCombobox(props: IUiComboboxProps) {
    return (
        <UiCombobox {...props}>
            <UiComboboxInput placeholder="Search..." />
            <UiComboboxPopup>
                <UiComboboxList>
                    {(option: IUiComboboxOption, index: number) => (
                        <UiComboboxListItem option={option} index={index} key={option.id} />
                    )}
                </UiComboboxList>
            </UiComboboxPopup>
        </UiCombobox>
    );
}

// The test DOM puts a space at every element boundary, so the hidden comma before the
// secondary text comes out as "Label , code". A screen reader reads both the same way.
function optionName(name: string) {
    return (accessibleName: string) => accessibleName.replace(" ,", ",") === name;
}

function RegionCombobox({ emptyMessage, ...props }: IUiComboboxProps & IUiComboboxPopupProps) {
    return (
        <UiCombobox {...props}>
            <UiComboboxInput placeholder="Region" />
            <UiComboboxPopup emptyMessage={emptyMessage}>
                <UiComboboxList />
            </UiComboboxPopup>
        </UiCombobox>
    );
}

function SelectLikeCombobox({
    showSelectedOption = true,
    clearButtonLabel = "Clear",
    showChevron = true,
    openOnInputClick,
    ...props
}: IUiComboboxProps & IUiComboboxInputProps) {
    return (
        <UiCombobox {...props}>
            <UiComboboxInput
                placeholder="Region"
                showSelectedOption={showSelectedOption}
                clearButtonLabel={clearButtonLabel}
                showChevron={showChevron}
                openOnInputClick={openOnInputClick}
            />
            <UiComboboxPopup>
                <UiComboboxList />
            </UiComboboxPopup>
        </UiCombobox>
    );
}

describe("UiCombobox", () => {
    it("filters options by input value using default filter", () => {
        render(<TestCombobox options={options} />);

        const input: HTMLInputElement = screen.getByRole("combobox");

        // Open the popup
        fireEvent.focus(input);
        fireEvent.keyDown(input, { code: "ArrowDown" });

        // All options are visible initially

        expect(screen.getByText("Apple")).toBeInTheDocument();
        expect(screen.getByText("Banana")).toBeInTheDocument();
        expect(screen.getByText("Apricot")).toBeInTheDocument();

        // Type "ap" to filter
        fireEvent.change(input, { target: { value: "ap" } });

        expect(screen.getByText("Apple")).toBeInTheDocument();
        expect(screen.getByText("Apricot")).toBeInTheDocument();
        expect(screen.queryByText("Banana")).not.toBeInTheDocument();
    });

    it("selects active option on Enter key", () => {
        render(<TestCombobox options={options} />);

        const input: HTMLInputElement = screen.getByRole("combobox");

        // Open the popup
        fireEvent.focus(input);
        fireEvent.keyDown(input, { code: "ArrowDown" });

        // Select with Enter
        fireEvent.keyDown(input, { code: "Enter" });

        expect(input.value).toBe("Apple");
    });

    it("drops the highlight after the popup closes, so reopening + Enter selects nothing", () => {
        render(<TestCombobox options={options} />);

        const input: HTMLInputElement = screen.getByRole("combobox");

        // Highlight the first option, then close the popup with Escape.
        fireEvent.focus(input);
        fireEvent.keyDown(input, { code: "ArrowDown" });
        fireEvent.keyDown(input, { code: "Escape" });

        // Reopen by clicking; without navigating, Enter must not confirm the
        // previously-highlighted option.
        fireEvent.click(input);
        fireEvent.keyDown(input, { code: "Enter" });

        expect(input.value).toBe("");
    });

    it("shows all options again after selecting a value", () => {
        render(<TestCombobox options={options} />);

        const input: HTMLInputElement = screen.getByRole("combobox");

        fireEvent.focus(input);
        fireEvent.keyDown(input, { code: "ArrowDown" });

        fireEvent.change(input, { target: { value: "ap" } });
        fireEvent.click(screen.getByText("Apple"));

        expect(input.value).toBe("Apple");

        fireEvent.focus(input);
        fireEvent.keyDown(input, { code: "ArrowDown" });

        expect(screen.getByText("Apple")).toBeInTheDocument();
        expect(screen.getByText("Banana")).toBeInTheDocument();
        expect(screen.getByText("Apricot")).toBeInTheDocument();
    });

    it("resets input value to selected option on blur", () => {
        render(<TestCombobox options={options} />);

        const input: HTMLInputElement = screen.getByRole("combobox");

        fireEvent.focus(input);
        fireEvent.keyDown(input, { code: "ArrowDown" });
        fireEvent.keyDown(input, { code: "Enter" });

        fireEvent.change(input, { target: { value: "ap" } });
        expect(input.value).toBe("ap");

        fireEvent.blur(input);

        expect(input.value).toBe("Apple");
        expect(screen.queryByText("Apricot")).not.toBeInTheDocument();
    });

    it("closes popup on blur when creatable and value is changed", () => {
        render(<TestCombobox options={options} creatable />);

        const input: HTMLInputElement = screen.getByRole("combobox");

        fireEvent.focus(input);
        fireEvent.change(input, { target: { value: "ap" } });

        expect(screen.getByText("Apple")).toBeInTheDocument();
        expect(screen.getByText("Apricot")).toBeInTheDocument();
        expect(screen.getByText("ap")).toBeInTheDocument();

        fireEvent.blur(input);

        expect(screen.queryByText("Apple")).not.toBeInTheDocument();
        expect(screen.queryByText("Apricot")).not.toBeInTheDocument();
        expect(screen.queryByText("ap")).not.toBeInTheDocument();
    });

    it("closes popup on blur when value is changed", () => {
        render(<TestCombobox options={options} />);

        const input: HTMLInputElement = screen.getByRole("combobox");

        fireEvent.focus(input);
        fireEvent.change(input, { target: { value: "ap" } });

        expect(screen.getByText("Apple")).toBeInTheDocument();
        expect(screen.getByText("Apricot")).toBeInTheDocument();

        fireEvent.blur(input);

        expect(screen.queryByText("Apple")).not.toBeInTheDocument();
        expect(screen.queryByText("Apricot")).not.toBeInTheDocument();
    });

    it("keeps popup open on blur when focus moves to popup content", () => {
        render(<TestCombobox options={options} />);

        const input: HTMLInputElement = screen.getByRole("combobox");

        fireEvent.focus(input);
        fireEvent.change(input, { target: { value: "ap" } });

        const apricotOption = screen.getByText("Apricot");
        const mouseDownEvent = createEvent.mouseDown(apricotOption);

        fireEvent(apricotOption, mouseDownEvent);

        expect(mouseDownEvent.defaultPrevented).toBe(true);
        expect(screen.getByText("Apple")).toBeInTheDocument();
        expect(screen.getByText("Apricot")).toBeInTheDocument();
    });

    it("does show creatable option when typing non-matching text", () => {
        render(<TestCombobox options={options} creatable />);

        const input: HTMLInputElement = screen.getByRole("combobox");

        fireEvent.focus(input);
        fireEvent.change(input, { target: { value: "Mango" } });

        // No matching options, so no creatable option should appear
        expect(screen.queryByText("Apple")).not.toBeInTheDocument();
        expect(screen.queryByText("Mango")).toBeInTheDocument();
        expect(screen.queryAllByRole("option")).toHaveLength(1);
    });

    it("shows creatable option alongside matching options when multiple matches exist", () => {
        render(<TestCombobox options={options} creatable />);

        const input: HTMLInputElement = screen.getByRole("combobox");

        fireEvent.focus(input);
        fireEvent.change(input, { target: { value: "ap" } });

        // Multiple matches + creatable option
        expect(screen.getByText("Apple")).toBeInTheDocument();
        expect(screen.getByText("Apricot")).toBeInTheDocument();
        expect(screen.getByText("ap")).toBeInTheDocument(); // creatable option
    });

    it("does not show creatable option when input matches an existing option label", () => {
        const optionsWithExactMatch: IUiComboboxOption[] = [
            { id: "apple", label: "Apple" },
            { id: "apple-pie", label: "Apple Pie" },
        ];

        render(<TestCombobox options={optionsWithExactMatch} creatable />);

        const input: HTMLInputElement = screen.getByRole("combobox");

        fireEvent.focus(input);
        fireEvent.change(input, { target: { value: "apple" } });

        expect(screen.getByText("Apple")).toBeInTheDocument();
        expect(screen.getByText("Apple Pie")).toBeInTheDocument();
        expect(screen.queryByText("apple")).not.toBeInTheDocument(); // no creatable option
        expect(screen.queryAllByText("Apple")).toHaveLength(1); // no duplicate
    });

    it("shows creatable option when exactly one partial match exists", () => {
        render(<TestCombobox options={options} creatable />);

        const input: HTMLInputElement = screen.getByRole("combobox");

        fireEvent.focus(input);
        fireEvent.change(input, { target: { value: "Bana" } });

        expect(screen.getByText("Banana")).toBeInTheDocument();
        expect(screen.getByText("Bana")).toBeInTheDocument(); // creatable option
        expect(screen.queryAllByRole("option")).toHaveLength(2);
    });

    it("shows creatable option when no match exists", () => {
        render(<TestCombobox options={options} creatable />);

        const input: HTMLInputElement = screen.getByRole("combobox");

        fireEvent.focus(input);
        fireEvent.change(input, { target: { value: "XXXXXXXXXX" } });

        expect(screen.getByText("XXXXXXXXXX")).toBeInTheDocument(); // creatable option
        expect(screen.queryAllByRole("option")).toHaveLength(1);
    });

    it("resets input value on blur when not creatable and something is selected and input was changed", () => {
        render(<TestCombobox options={options} />);

        const input: HTMLInputElement = screen.getByRole("combobox");

        fireEvent.focus(input);
        fireEvent.keyDown(input, { code: "ArrowDown" });
        fireEvent.keyDown(input, { code: "Enter" });

        expect(input.value).toBe("Apple");

        fireEvent.change(input, { target: { value: "ap" } });
        expect(input.value).toBe("ap");

        fireEvent.blur(input);

        expect(input.value).toBe("Apple");
    });

    it("do not resets input value on blur when creatable and something is selected and input was changed", () => {
        render(<TestCombobox options={options} creatable />);

        const input: HTMLInputElement = screen.getByRole("combobox");

        fireEvent.focus(input);
        fireEvent.keyDown(input, { code: "ArrowDown" });
        fireEvent.keyDown(input, { code: "Enter" });

        expect(input.value).toBe("Apple");

        fireEvent.change(input, { target: { value: "ap" } });
        expect(input.value).toBe("ap");

        fireEvent.blur(input);

        expect(input.value).toBe("ap");
    });

    it("resets input value on Escape key when popup is closed", () => {
        render(<TestCombobox options={options} />);

        const input: HTMLInputElement = screen.getByRole("combobox");

        fireEvent.focus(input);
        fireEvent.change(input, { target: { value: "test" } });
        expect(input.value).toBe("test");

        // Close popup first
        fireEvent.keyDown(input, { code: "Escape" });
        // Then Escape again to reset
        fireEvent.keyDown(input, { code: "Escape" });

        expect(input.value).toBe("");
    });

    it("uses defaultValue as initial input value", () => {
        render(<TestCombobox options={options} defaultValue="Banana" />);

        const input: HTMLInputElement = screen.getByRole("combobox");

        expect(input.value).toBe("Banana");
    });

    it("calls onValueChange when value changes in controlled mode", () => {
        const handleValueChange = vi.fn();

        function ControlledCombobox() {
            const [value, setValue] = useState("");
            return (
                <TestCombobox
                    options={options}
                    value={value}
                    onValueChange={(newValue) => {
                        setValue(newValue);
                        handleValueChange(newValue);
                    }}
                />
            );
        }

        render(<ControlledCombobox />);

        const input: HTMLInputElement = screen.getByRole("combobox");

        fireEvent.focus(input);
        fireEvent.keyDown(input, { code: "ArrowDown" });
        fireEvent.keyDown(input, { code: "Enter" });

        expect(handleValueChange).toHaveBeenCalledWith("Apple");
        expect(input.value).toBe("Apple");
    });

    it("tells onValueChange why the text changes: typing, a pick, a blur, the clear button or Escape", () => {
        const onValueChange = vi.fn();
        function ControlledCombobox() {
            const [value, setValue] = useState("");
            return (
                <SelectLikeCombobox
                    options={regionOptions}
                    showSelectedOption={false}
                    value={value}
                    onValueChange={(next, reason) => {
                        onValueChange(next, reason);
                        setValue(next);
                    }}
                />
            );
        }
        render(<ControlledCombobox />);
        const input = screen.getByRole("combobox");

        fireEvent.change(input, { target: { value: "ire" } });
        fireEvent.keyDown(input, { code: "ArrowDown" });
        fireEvent.keyDown(input, { code: "Enter" });
        fireEvent.change(input, { target: { value: "Europe" } });
        fireEvent.blur(input);
        fireEvent.click(screen.getByRole("button", { name: "Clear" }));
        fireEvent.change(input, { target: { value: "us" } });
        fireEvent.keyDown(input, { code: "Escape" });
        fireEvent.keyDown(input, { code: "Escape" });

        expect(onValueChange.mock.calls).toEqual([
            ["ire", "input"],
            ["Europe (Ireland)", "selectOption"],
            ["Europe", "input"],
            ["Europe (Ireland)", "blur"],
            ["", "clear"],
            ["us", "input"],
            ["", "reset"],
        ]);
    });

    it("navigates options with ArrowUp key", () => {
        render(<TestCombobox options={options} />);

        const input: HTMLInputElement = screen.getByRole("combobox");

        fireEvent.focus(input);
        fireEvent.keyDown(input, { code: "ArrowDown" });

        // Navigate down to second option
        fireEvent.keyDown(input, { code: "ArrowDown" });
        // Navigate back up
        fireEvent.keyDown(input, { code: "ArrowUp" });
        fireEvent.keyDown(input, { code: "Enter" });

        expect(input.value).toBe("Apple");
    });

    it("loops navigation when reaching the end of options", () => {
        render(<TestCombobox options={options} />);

        const input: HTMLInputElement = screen.getByRole("combobox");

        fireEvent.focus(input);
        fireEvent.keyDown(input, { code: "ArrowDown" });

        // Navigate past the last option (3 options, so 3 more ArrowDowns should loop back)
        fireEvent.keyDown(input, { code: "ArrowDown" });
        fireEvent.keyDown(input, { code: "ArrowDown" });
        fireEvent.keyDown(input, { code: "ArrowDown" });
        fireEvent.keyDown(input, { code: "Enter" });

        expect(input.value).toBe("Apple");
    });

    it("forwards isError to the underlying input", () => {
        const { container } = render(
            <UiCombobox options={options}>
                <UiComboboxInput placeholder="Search..." isError />
            </UiCombobox>,
        );

        expect(container.querySelector(".gd-ui-kit-text-input__field--error")).toBeInTheDocument();
        expect(screen.getByRole("combobox")).toHaveAttribute("aria-invalid", "true");
    });

    it("forwards size to the underlying input", () => {
        const { container } = render(
            <UiCombobox options={options}>
                <UiComboboxInput placeholder="Search..." size="small" />
            </UiCombobox>,
        );

        expect(container.querySelector(".gd-ui-kit-text-input__field--size-small")).toBeInTheDocument();
    });

    it("moves Tab from the input to the next control on the page, past its open popup", async () => {
        const user = userEvent.setup();
        render(
            <>
                <TestCombobox options={options} />
                <button type="button">Next</button>
            </>,
        );
        const input: HTMLInputElement = screen.getByRole("combobox");
        await user.click(input);
        await user.keyboard("{ArrowDown}");
        expect(screen.getByRole("listbox")).toBeInTheDocument();

        await user.tab();

        expect(screen.getByRole("button", { name: "Next" })).toHaveFocus();
    });

    describe("secondary text", () => {
        it("shows the secondary text after the label and names the option by both", () => {
            render(<RegionCombobox options={regionOptions} />);

            fireEvent.click(screen.getByRole("combobox"));

            expect(
                screen.getByRole("option", { name: optionName("Europe (Frankfurt), eu-central-1") }),
            ).toBeVisible();
            expect(screen.getByText("eu-central-1")).toBeVisible();
        });

        it("names a custom item by its label and secondary text", () => {
            render(
                <UiCombobox options={regionOptions}>
                    <UiComboboxInput placeholder="Region" />
                    <UiComboboxPopup>
                        <UiComboboxList>
                            {(option: IUiComboboxOption, index: number) => (
                                <UiComboboxListItem option={option} index={index}>
                                    <UiComboboxListItemLabel>{option.label}</UiComboboxListItemLabel>
                                    <UiComboboxListItemSecondaryText>
                                        {option.secondaryText}
                                    </UiComboboxListItemSecondaryText>
                                </UiComboboxListItem>
                            )}
                        </UiComboboxList>
                    </UiComboboxPopup>
                </UiCombobox>,
            );

            fireEvent.click(screen.getByRole("combobox"));

            expect(
                screen.getByRole("option", { name: optionName("Europe (Ireland), eu-west-1") }),
            ).toBeVisible();
        });

        it("finds an option by its secondary text", () => {
            render(<RegionCombobox options={regionOptions} />);

            fireEvent.change(screen.getByRole("combobox"), { target: { value: "WEST" } });

            expect(screen.getAllByRole("option")).toHaveLength(1);
            expect(
                screen.getByRole("option", { name: optionName("Europe (Ireland), eu-west-1") }),
            ).toBeVisible();
        });

        it("adds no creatable row when the typed text equals an option's secondary text", () => {
            render(<RegionCombobox options={regionOptions} creatable />);

            fireEvent.change(screen.getByRole("combobox"), { target: { value: "eu-west-1" } });

            expect(screen.getAllByRole("option")).toHaveLength(1);
            expect(
                screen.getByRole("option", { name: optionName("Europe (Ireland), eu-west-1") }),
            ).toBeVisible();
        });
    });

    describe("groups", () => {
        it("shows each group under its heading, also when the filter leaves one group", () => {
            render(<RegionCombobox options={regionOptions} />);
            const input = screen.getByRole("combobox");

            fireEvent.click(input);

            const suggested = screen.getByRole("group", { name: "Suggested regions" });
            const aws = screen.getByRole("group", { name: "AWS regions" });
            expect(within(suggested).getAllByRole("option")).toHaveLength(1);
            expect(within(aws).getAllByRole("option")).toHaveLength(2);
            expect(screen.getByText("AWS regions")).toBeVisible();

            fireEvent.change(input, { target: { value: "west" } });

            const onlyGroup = screen.getByRole("group");
            expect(onlyGroup).toHaveAccessibleName("AWS regions");
            expect(screen.getByText("AWS regions")).toBeVisible();
            expect(
                within(onlyGroup).getByRole("option", { name: optionName("Europe (Ireland), eu-west-1") }),
            ).toBeVisible();
        });

        it("moves the highlight through the options in list order across groups", () => {
            render(<RegionCombobox options={regionOptions} />);
            const input = screen.getByRole("combobox");

            fireEvent.keyDown(input, { code: "ArrowDown" });
            fireEvent.keyDown(input, { code: "ArrowDown" });

            const usEast = within(screen.getByRole("group", { name: "AWS regions" })).getByRole("option", {
                name: optionName("US East (N. Virginia), us-east-1"),
            });
            expect(input).toHaveAttribute("aria-activedescendant", usEast.id);

            fireEvent.keyDown(input, { code: "Enter" });

            expect(input).toHaveValue("US East (N. Virginia)");
        });

        it("lists the creatable row outside the groups", () => {
            render(<TestCombobox options={regionOptions} creatable />);

            fireEvent.change(screen.getByRole("combobox"), { target: { value: "eu" } });

            const groups = screen.getAllByRole("group");
            expect(groups).toHaveLength(2);
            expect(groups.flatMap((group) => within(group).getAllByRole("option"))).toHaveLength(2);
            expect(screen.getAllByRole("option")).toHaveLength(3);
        });
    });

    describe("controlled selection", () => {
        it("marks the option given by selectedOptionId as selected and follows its changes", () => {
            const { rerender } = render(<TestCombobox options={options} selectedOptionId="banana" />);

            fireEvent.click(screen.getByRole("combobox"));

            expect(screen.getByRole("option", { selected: true })).toHaveAccessibleName("Banana");

            rerender(<TestCombobox options={options} selectedOptionId="apricot" />);

            expect(screen.getByRole("option", { selected: true })).toHaveAccessibleName("Apricot");
        });

        it("marks no option as selected with selectedOptionId null, even after a pick", () => {
            render(<TestCombobox options={options} selectedOptionId={null} />);
            const input = screen.getByRole("combobox");

            fireEvent.keyDown(input, { code: "ArrowDown" });
            fireEvent.keyDown(input, { code: "Enter" });
            expect(input).toHaveValue("Apple");

            fireEvent.click(input);

            expect(screen.getByRole("option", { name: "Apple" })).toBeVisible();
            expect(screen.queryByRole("option", { selected: true })).not.toBeInTheDocument();
        });

        // A parent that keeps the text and the selection, and records what the combobox tells it.
        function ParentOfSelection({ events }: { events: string[] }) {
            const [value, setValue] = useState("");
            const [selectedOption, setSelectedOption] = useState<IUiComboboxOption>();
            return (
                <SelectLikeCombobox
                    options={regionOptions}
                    value={value}
                    onValueChange={(next, reason) => {
                        events.push(`text "${next}" ${reason}`);
                        setValue(next);
                    }}
                    selectedOptionId={selectedOption?.id ?? null}
                    onSelectedOptionChange={(option) => {
                        events.push(`option ${option?.id}`);
                        setSelectedOption(option);
                    }}
                />
            );
        }

        it("tells the parent the option the user picks after its label, and no option once cleared", () => {
            const events: string[] = [];
            render(<ParentOfSelection events={events} />);
            const input = screen.getByRole("combobox");

            fireEvent.keyDown(input, { code: "ArrowDown" });
            fireEvent.click(screen.getByRole("option", { name: optionName("Europe (Ireland), eu-west-1") }));

            expect(events).toEqual(['text "Europe (Ireland)" selectOption', "option eu-west-1"]);
            expect(input).toHaveValue("Europe (Ireland)");
            expect(input).toHaveAccessibleDescription("eu-west-1");

            fireEvent.keyDown(input, { key: "Backspace", code: "Backspace" });

            expect(events.slice(2)).toEqual(['text "" clear', "option undefined"]);
            expect(input).toHaveValue("");
        });

        it("takes no typed text for a pick, not even a label, and tells the parent of a reset by Escape", () => {
            const events: string[] = [];
            render(<ParentOfSelection events={events} />);
            const input = screen.getByRole("combobox");

            fireEvent.change(input, { target: { value: "Europe (Ireland)" } });
            fireEvent.keyDown(input, { code: "Escape" });

            expect(events).toEqual(['text "Europe (Ireland)" input']);
            expect(input).not.toHaveAttribute("aria-describedby");

            fireEvent.keyDown(input, { code: "Escape" });

            expect(events.slice(1)).toEqual(['text "" reset', "option undefined"]);
        });
    });

    describe("autoHighlight", () => {
        function expectHighlighted(input: HTMLElement, optionName: string) {
            const option = screen.getByRole("option", { name: optionName });
            expect(input).toHaveAttribute("aria-activedescendant", option.id);
        }

        it("highlights the first match while typing, and Enter picks it", () => {
            render(<TestCombobox options={options} autoHighlight />);
            const input = screen.getByRole("combobox");

            fireEvent.change(input, { target: { value: "ap" } });

            expectHighlighted(input, "Apple");

            fireEvent.keyDown(input, { code: "Enter" });

            expect(input).toHaveValue("Apple");
        });

        it.each([
            ["while it composes", { isComposing: true }],
            ["after it, as Safari sends it", { keyCode: 229 }],
        ])("leaves the Enter that ends an input method composition to it %s", (_, composition) => {
            render(<TestCombobox options={options} autoHighlight />);
            const input = screen.getByRole("combobox");
            fireEvent.change(input, { target: { value: "ap" } });

            fireEvent.keyDown(input, { code: "Enter", key: "Enter", ...composition });

            expect(input).toHaveValue("ap");
            expect(input).toHaveAttribute("aria-expanded", "true");
            expectHighlighted(input, "Apple");
        });

        it("drops an arrow highlight when the user types", () => {
            render(<TestCombobox options={options} autoHighlight />);
            const input = screen.getByRole("combobox");

            fireEvent.click(input);
            fireEvent.keyDown(input, { code: "ArrowDown" });
            fireEvent.keyDown(input, { code: "ArrowDown" });
            expectHighlighted(input, "Apricot");

            fireEvent.change(input, { target: { value: "ap" } });

            expectHighlighted(input, "Apple");
        });

        it("opens on the selected option, and Enter picks it", () => {
            render(<TestCombobox options={options} autoHighlight selectedOptionId="banana" />);
            const input = screen.getByRole("combobox");
            expect(input).not.toHaveAttribute("aria-activedescendant");

            fireEvent.click(input);

            expectHighlighted(input, "Banana");

            fireEvent.keyDown(input, { code: "Enter" });

            expect(input).toHaveValue("Banana");
            expect(input).not.toHaveAttribute("aria-activedescendant");
        });

        it("scrolls the selected option into view when a click opens the list", () => {
            const scrolledTo = vi.fn();
            vi.spyOn(HTMLElement.prototype, "scrollIntoView").mockImplementation(function (
                this: HTMLElement,
            ) {
                scrolledTo(this.textContent);
            });
            render(<TestCombobox options={options} autoHighlight selectedOptionId="banana" />);

            fireEvent.click(screen.getByRole("combobox"));

            expect(scrolledTo).toHaveBeenCalledWith("Banana");
        });

        it("scrolls back to the selected option when the search that filtered it out is cleared", () => {
            const scrolledTo = vi.fn();
            vi.spyOn(HTMLElement.prototype, "scrollIntoView").mockImplementation(function (
                this: HTMLElement,
            ) {
                scrolledTo(this.textContent);
            });
            render(<TestCombobox options={options} autoHighlight selectedOptionId="apricot" />);
            const input = screen.getByRole("combobox");
            fireEvent.click(input);
            fireEvent.change(input, { target: { value: "ban" } });

            fireEvent.change(input, { target: { value: "" } });

            expectHighlighted(input, "Apricot");
            expect(scrolledTo).toHaveBeenLastCalledWith("Apricot");
        });

        it("scrolls to the option the parent selects while the list is open", () => {
            const scrolledTo = vi.fn();
            vi.spyOn(HTMLElement.prototype, "scrollIntoView").mockImplementation(function (
                this: HTMLElement,
            ) {
                scrolledTo(this.textContent);
            });
            const { rerender } = render(
                <TestCombobox options={options} autoHighlight selectedOptionId="apple" />,
            );
            const input = screen.getByRole("combobox");
            fireEvent.click(input);

            rerender(<TestCombobox options={options} autoHighlight selectedOptionId="apricot" />);

            expectHighlighted(input, "Apricot");
            expect(scrolledTo).toHaveBeenLastCalledWith("Apricot");
        });

        it("does not scroll to an option the mouse highlights", () => {
            const scrolledTo = vi.fn();
            vi.spyOn(HTMLElement.prototype, "scrollIntoView").mockImplementation(function (
                this: HTMLElement,
            ) {
                scrolledTo(this.textContent);
            });
            const { rerender } = render(
                <TestCombobox options={options} autoHighlight selectedOptionId="apple" />,
            );
            const input = screen.getByRole("combobox");
            fireEvent.click(input);
            scrolledTo.mockClear();

            fireEvent.mouseMove(screen.getByRole("option", { name: "Apricot" }));
            rerender(<TestCombobox options={[...options]} autoHighlight selectedOptionId="apple" />);

            expectHighlighted(input, "Apricot");
            expect(scrolledTo).not.toHaveBeenCalled();
        });

        it("moves the highlight to the first and last option with Home and End while open", () => {
            render(<TestCombobox options={options} autoHighlight selectedOptionId="banana" />);
            const input = screen.getByRole("combobox");
            fireEvent.click(input);

            fireEvent.keyDown(input, { code: "End" });

            expectHighlighted(input, "Apricot");

            fireEvent.keyDown(input, { code: "Home" });

            expectHighlighted(input, "Apple");
        });

        it("opens on the selected option with ArrowDown, and ArrowDown then moves on from it", () => {
            render(<TestCombobox options={options} autoHighlight selectedOptionId="banana" />);
            const input = screen.getByRole("combobox");

            fireEvent.keyDown(input, { code: "ArrowDown" });

            expectHighlighted(input, "Banana");

            fireEvent.keyDown(input, { code: "ArrowDown" });

            expectHighlighted(input, "Apricot");
        });
    });

    describe("empty message", () => {
        it("shows the empty message in the open popup when no option matches", () => {
            render(<RegionCombobox options={regionOptions} emptyMessage="No region matches" />);
            const input = screen.getByRole("combobox");

            fireEvent.change(input, { target: { value: "mars" } });

            const emptyMessageRow = { selector: ".gd-ui-kit-combobox__empty-message" };
            expect(screen.getByText("No region matches", emptyMessageRow)).toBeVisible();
            expect(screen.queryByRole("option")).not.toBeInTheDocument();

            fireEvent.keyDown(input, { code: "Escape" });

            expect(screen.queryByText("No region matches", emptyMessageRow)).not.toBeInTheDocument();
        });

        it("exposes only the live announcement of the empty message to a screen reader", () => {
            const { container } = render(
                <RegionCombobox options={regionOptions} emptyMessage="No region matches" />,
            );
            const input = screen.getByRole("combobox");
            const announcement = container.querySelector('[aria-live="polite"]');
            expect(announcement).toBeEmptyDOMElement();

            fireEvent.change(input, { target: { value: "mars" } });

            const messages = screen.getAllByText("No region matches");
            expect(messages.filter((message) => !isInaccessible(message))).toEqual([announcement]);

            fireEvent.keyDown(input, { code: "Escape" });

            expect(announcement).toBeEmptyDOMElement();
        });

        it("tabs past the text message to the next field", async () => {
            const user = userEvent.setup();
            render(
                <>
                    <RegionCombobox options={regionOptions} emptyMessage="No region matches" />
                    <button type="button">Next</button>
                </>,
            );

            await user.type(screen.getByRole("combobox"), "mars");
            await user.tab();

            expect(screen.getByRole("button", { name: "Next" })).toHaveFocus();
            expect(screen.queryByText("No region matches")).not.toBeInTheDocument();
        });

        it("hides the popup when no option matches and there is no empty message", () => {
            render(<RegionCombobox options={regionOptions} />);

            fireEvent.change(screen.getByRole("combobox"), { target: { value: "mars" } });

            expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
        });
    });

    describe("listbox reference", () => {
        function expectHiddenListbox(input: HTMLElement) {
            const listbox = screen.getByRole("listbox", { hidden: true });
            expect(listbox).not.toBeVisible();
            expect(listbox.id).toBeTruthy();
            expect(input).toHaveAttribute("aria-controls", listbox.id);
            expect(input).not.toHaveAttribute("aria-activedescendant");
        }

        it("keeps the same listbox id when the popup opens and closes", () => {
            render(<TestCombobox options={options} />);
            const input = screen.getByRole("combobox");
            expectHiddenListbox(input);
            const id = input.getAttribute("aria-controls");

            fireEvent.keyDown(input, { code: "ArrowDown" });

            const listbox = screen.getByRole("listbox", { hidden: true });
            expect(listbox).toBeVisible();
            expect(listbox.id).toBe(id);
            expect(input).toHaveAttribute("aria-controls", listbox.id);

            fireEvent.keyDown(input, { code: "Escape" });

            expectHiddenListbox(input);
            expect(input.getAttribute("aria-controls")).toBe(id);
        });

        it("keeps a hidden listbox when no option matches and there is no empty message", () => {
            render(<RegionCombobox options={regionOptions} />);
            const input = screen.getByRole("combobox");

            fireEvent.change(input, { target: { value: "mars" } });

            expectHiddenListbox(input);
        });

        it("keeps the listbox hidden while the empty message shows", () => {
            render(<RegionCombobox options={regionOptions} emptyMessage="No region matches" />);
            const input = screen.getByRole("combobox");

            fireEvent.change(input, { target: { value: "mars" } });

            expect(
                screen.getByText("No region matches", { selector: ".gd-ui-kit-combobox__empty-message" }),
            ).toBeVisible();
            expectHiddenListbox(input);
        });
    });

    describe("expanded state", () => {
        it("reports the combobox as collapsed while closed and expanded while its options show", () => {
            render(<TestCombobox options={options} />);
            const input = screen.getByRole("combobox");

            expect(input).toHaveAttribute("aria-expanded", "false");

            fireEvent.keyDown(input, { code: "ArrowDown" });

            expect(input).toHaveAttribute("aria-expanded", "true");
            expect(screen.getAllByRole("option")).toHaveLength(3);

            fireEvent.keyDown(input, { code: "Escape" });

            expect(input).toHaveAttribute("aria-expanded", "false");
        });

        it("reports the combobox as collapsed while only the empty message shows", () => {
            render(<RegionCombobox options={regionOptions} emptyMessage="No region matches" />);
            const input = screen.getByRole("combobox");

            fireEvent.change(input, { target: { value: "mars" } });

            expect(
                screen.getByText("No region matches", { selector: ".gd-ui-kit-combobox__empty-message" }),
            ).toBeVisible();
            expect(input).toHaveAttribute("aria-expanded", "false");
        });

        it("reports the combobox as collapsed when no option matches and there is no empty message", () => {
            render(<RegionCombobox options={regionOptions} />);
            const input = screen.getByRole("combobox");

            fireEvent.change(input, { target: { value: "mars" } });

            expect(input).toHaveAttribute("aria-expanded", "false");
        });

        it("reports the combobox as expanded again, naming its listbox, once the typed text matches", () => {
            render(<RegionCombobox options={regionOptions} emptyMessage="No region matches" />);
            const input = screen.getByRole("combobox");
            fireEvent.change(input, { target: { value: "mars" } });

            fireEvent.change(input, { target: { value: "frank" } });

            expect(input).toHaveAttribute("aria-expanded", "true");
            const listbox = screen.getByRole("listbox");
            expect(input).toHaveAttribute("aria-controls", listbox.id);
            expect(
                within(listbox).getByRole("option", { name: optionName("Europe (Frankfurt), eu-central-1") }),
            ).toBeVisible();
        });
    });

    describe("select-like input", () => {
        function pickIreland() {
            const input = screen.getByRole("combobox");
            fireEvent.keyDown(input, { code: "ArrowDown" });
            fireEvent.click(screen.getByRole("option", { name: optionName("Europe (Ireland), eu-west-1") }));
            return input;
        }

        const getSelectedOptions = () => screen.queryAllByRole("option", { selected: true });

        it("shows the picked option as a read-only value followed by its secondary text", () => {
            render(<SelectLikeCombobox options={regionOptions} />);

            const input = pickIreland();

            expect(input).toHaveValue("Europe (Ireland)");
            expect(input).toHaveAttribute("readonly");
            expect(input).toHaveAccessibleDescription("eu-west-1");
            expect(screen.getByText("eu-west-1")).toBeVisible();
        });

        it("clears the picked option with Backspace and keeps the focus in the editable input", () => {
            render(<SelectLikeCombobox options={regionOptions} />);
            const input = pickIreland();
            input.focus();

            fireEvent.keyDown(input, { key: "Backspace", code: "Backspace" });

            expect(input).toHaveValue("");
            expect(input).not.toHaveAttribute("readonly");
            expect(input).not.toHaveAttribute("aria-describedby");
            expect(input).toHaveFocus();
            fireEvent.keyDown(input, { code: "ArrowDown" });
            expect(input).toHaveAttribute("aria-expanded", "true");
            expect(getSelectedOptions()).toEqual([]);
        });

        it("opens and closes the list by a click into the empty field or into typed text, as without it", () => {
            render(<SelectLikeCombobox options={regionOptions} />);
            const input = screen.getByRole("combobox");

            fireEvent.click(input);

            expect(input).toHaveAttribute("aria-expanded", "true");
            expect(screen.getByRole("listbox")).toBeVisible();

            fireEvent.click(input);

            expect(input).toHaveAttribute("aria-expanded", "false");

            fireEvent.change(input, { target: { value: "eu" } });
            fireEvent.click(input);

            expect(input).toHaveAttribute("aria-expanded", "false");
        });

        it("opens the list by a click and leaves it open with openOnInputClick, whatever the field holds", () => {
            render(<SelectLikeCombobox options={regionOptions} openOnInputClick />);
            const input = screen.getByRole("combobox");

            fireEvent.click(input);
            fireEvent.click(input);

            expect(input).toHaveAttribute("aria-expanded", "true");

            fireEvent.change(input, { target: { value: "eu" } });
            fireEvent.click(input);

            expect(input).toHaveAttribute("aria-expanded", "true");

            fireEvent.click(screen.getByRole("option", { name: optionName("Europe (Ireland), eu-west-1") }));
            fireEvent.click(input);
            fireEvent.click(input);

            expect(input).toHaveAttribute("aria-expanded", "true");
            expect(getSelectedOptions().map((option) => option.textContent)).toEqual([
                "Europe (Ireland), eu-west-1",
            ]);
        });

        it("only focuses the input on a click with openOnInputClick false, and leaves an open list open", async () => {
            const user = userEvent.setup();
            render(<SelectLikeCombobox options={regionOptions} openOnInputClick={false} />);
            const input = screen.getByRole("combobox");

            await user.click(input);

            expect(input).toHaveFocus();
            expect(input).toHaveAttribute("aria-expanded", "false");

            await user.keyboard("eu");
            await user.click(input);

            expect(input).toHaveAttribute("aria-expanded", "true");

            fireEvent.click(screen.getByRole("option", { name: optionName("Europe (Ireland), eu-west-1") }));
            await user.click(input);

            expect(input).toHaveFocus();
            expect(input).toHaveAttribute("aria-expanded", "false");
        });

        it("opens and closes the list by a click on the picked option, which stays selected", () => {
            render(<SelectLikeCombobox options={regionOptions} />);
            const input = pickIreland();

            fireEvent.click(input);

            expect(input).toHaveAttribute("aria-expanded", "true");
            expect(getSelectedOptions().map((option) => option.textContent)).toEqual([
                "Europe (Ireland), eu-west-1",
            ]);

            fireEvent.click(input);

            expect(input).toHaveAttribute("aria-expanded", "false");
        });

        it("keeps typed text editable and shows no secondary text for it", () => {
            render(<SelectLikeCombobox options={regionOptions} />);
            const input = screen.getByRole("combobox");

            fireEvent.change(input, { target: { value: "eu-west-1" } });

            expect(input).toHaveValue("eu-west-1");
            expect(input).not.toHaveAttribute("readonly");
            expect(input).not.toHaveAttribute("aria-describedby");
        });

        it("clears the text and the selection with the clear button, shown only while there is text", () => {
            const onValueChange = vi.fn();
            render(<SelectLikeCombobox options={regionOptions} value="eu" onValueChange={onValueChange} />);
            const input = screen.getByRole("combobox");
            fireEvent.click(input);

            const clearButton = screen.getByRole("button", { name: "Clear" });
            // Tab moves on from the input to the next field.
            expect(clearButton).toHaveAttribute("tabindex", "-1");

            fireEvent.click(clearButton);

            expect(onValueChange.mock.calls).toEqual([["", "clear"]]);
            expect(input).toHaveFocus();
            expect(input).toHaveAttribute("aria-expanded", "false");
        });

        it("shows no clear button for an empty input", () => {
            render(<SelectLikeCombobox options={regionOptions} />);

            expect(screen.queryByRole("button", { name: "Clear" })).not.toBeInTheDocument();
        });

        it("opens and closes the list by a click on the chevron, with the focus in the input", () => {
            const { container } = render(<SelectLikeCombobox options={regionOptions} />);
            const input = screen.getByRole("combobox");
            const chevron = container.querySelector(".gd-ui-kit-combobox__chevron")!;

            fireEvent.click(chevron);

            expect(input).toHaveAttribute("aria-expanded", "true");
            expect(input).toHaveFocus();

            fireEvent.click(chevron);

            expect(input).toHaveAttribute("aria-expanded", "false");
        });

        it("opens the list by a click on the secondary text of the picked option", () => {
            render(<SelectLikeCombobox options={regionOptions} />);
            const input = pickIreland();

            fireEvent.click(screen.getByText("eu-west-1"));

            expect(input).toHaveAttribute("aria-expanded", "true");
        });

        it("shows the whole label in a tooltip on focus when the field cuts it off", async () => {
            render(<SelectLikeCombobox options={regionOptions} />);
            const input = screen.getByRole("combobox");
            // happy-dom lays nothing out, so the input reports the widths of a cut-off label.
            Object.defineProperty(input, "clientWidth", { value: 100, configurable: true });
            Object.defineProperty(input, "scrollWidth", { value: 160, configurable: true });

            pickIreland();
            act(() => input.focus());

            expect(await screen.findByText("Europe (Ireland)")).toBeInTheDocument();
        });

        it("adds none of this without the props", () => {
            const { container } = render(<RegionCombobox options={regionOptions} />);

            const input = pickIreland();

            expect(input).toHaveValue("Europe (Ireland)");
            expect(input).not.toHaveAttribute("readonly");
            expect(input).not.toHaveAttribute("aria-describedby");
            expect(screen.queryByRole("button")).not.toBeInTheDocument();
            expect(container.querySelector(".gd-ui-kit-combobox__chevron")).toBeNull();

            fireEvent.change(input, { target: { value: "" } });
            fireEvent.keyDown(input, { code: "Escape" });
            fireEvent.click(input);

            expect(input).toHaveAttribute("aria-expanded", "true");
        });
    });
});
