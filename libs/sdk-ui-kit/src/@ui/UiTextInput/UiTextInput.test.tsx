// (C) 2026 GoodData Corporation

import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { UiTextInput } from "./UiTextInput.js";

describe("UiTextInput", () => {
    it("renders the supplied value in the input", () => {
        render(<UiTextInput value="hello" onChange={() => {}} dataTestId="input" />);
        expect((screen.getByTestId("input") as HTMLInputElement).value).toBe("hello");
    });

    it("calls onChange with the next value on every change", () => {
        const onChange = vi.fn();
        render(<UiTextInput value="" onChange={onChange} dataTestId="input" />);
        fireEvent.change(screen.getByTestId("input"), { target: { value: "jane" } });
        expect(onChange).toHaveBeenCalledWith("jane");
    });

    it("renders the label when provided", () => {
        render(<UiTextInput value="" onChange={() => {}} label="Search" />);
        expect(screen.getByText("Search")).toBeInTheDocument();
    });

    it("renders the placeholder on the input", () => {
        render(<UiTextInput value="" onChange={() => {}} placeholder="Type here" dataTestId="input" />);
        expect(screen.getByTestId("input")).toHaveAttribute("placeholder", "Type here");
    });

    it("uses the requested input type", () => {
        render(<UiTextInput type="search" value="" onChange={() => {}} dataTestId="input" />);
        expect(screen.getByTestId("input")).toHaveAttribute("type", "search");
    });

    it("disables the input when disabled is true", () => {
        render(<UiTextInput value="" onChange={() => {}} disabled dataTestId="input" />);
        expect(screen.getByTestId("input")).toBeDisabled();
    });

    it("marks the field invalid when isError is true", () => {
        const { container } = render(<UiTextInput value="" onChange={() => {}} isError dataTestId="input" />);
        expect(container.querySelector(".gd-ui-kit-text-input__field--error")).toBeInTheDocument();
        expect(screen.getByTestId("input")).toHaveAttribute("aria-invalid", "true");
    });

    it("leaves the field valid by default", () => {
        const { container } = render(<UiTextInput value="" onChange={() => {}} dataTestId="input" />);
        expect(container.querySelector(".gd-ui-kit-text-input__field--error")).not.toBeInTheDocument();
        expect(screen.getByTestId("input")).not.toHaveAttribute("aria-invalid");
    });

    it("renders iconAfter as a static span when no click handler is given", () => {
        const { container } = render(
            <UiTextInput value="x" onChange={() => {}} iconAfter="cross" dataTestId="input" />,
        );
        expect(container.querySelector(".gd-ui-kit-text-input__icon-after")).toBeInTheDocument();
        // Static iconAfter renders no button.
        expect(screen.queryByRole("button")).not.toBeInTheDocument();
    });

    it("renders onIconAfter as a clickable button with its accessible name", () => {
        const onClick = vi.fn();
        render(
            <UiTextInput
                value="x"
                onChange={() => {}}
                onIconAfter={{ icon: "cross", onClick, ariaLabel: "Clear" }}
                dataTestId="input"
            />,
        );
        const button = screen.getByRole("button", { name: "Clear" });
        fireEvent.click(button);
        expect(onClick).toHaveBeenCalledTimes(1);
    });

    it("can leave the onIconAfter button out of the Tab order", () => {
        render(
            <UiTextInput
                value="x"
                onChange={() => {}}
                onIconAfter={{ icon: "cross", onClick: () => {}, ariaLabel: "Clear", tabIndex: -1 }}
            />,
        );
        expect(screen.getByRole("button", { name: "Clear" })).toHaveAttribute("tabindex", "-1");
    });

    it("prefers onIconAfter over a static iconAfter", () => {
        render(
            <UiTextInput
                value="x"
                onChange={() => {}}
                iconAfter="cross"
                onIconAfter={{ icon: "cross", onClick: () => {}, ariaLabel: "Clear search" }}
            />,
        );
        // Only the button form renders; the static icon does not duplicate it.
        expect(screen.getByRole("button", { name: "Clear search" })).toBeInTheDocument();
    });

    it("shows the secondary text after the value and describes the input with it", () => {
        render(
            <UiTextInput
                value="Europe (Frankfurt)"
                onChange={() => {}}
                secondaryText="eu-central-1"
                accessibilityConfig={{ ariaLabel: "Region", ariaDescribedBy: "error" }}
                dataTestId="input"
            />,
        );
        render(<div id="error">Select a region.</div>);

        expect(screen.getByText("eu-central-1")).toBeVisible();
        expect(screen.getByTestId("input")).toHaveAccessibleDescription("eu-central-1 Select a region.");
    });

    it("passes a click on the secondary text to the input", () => {
        const onClick = vi.fn();
        render(
            <UiTextInput
                value="Europe (Frankfurt)"
                onChange={() => {}}
                secondaryText="eu-central-1"
                onClick={onClick}
                dataTestId="input"
            />,
        );

        fireEvent.click(screen.getByText("eu-central-1"));

        expect(screen.getByTestId("input")).toHaveFocus();
        expect(onClick).toHaveBeenCalledTimes(1);
    });

    it("ignores clicks on the secondary text when disabled", () => {
        const onClick = vi.fn();
        render(
            <UiTextInput
                value="Europe (Frankfurt)"
                onChange={() => {}}
                secondaryText="eu-central-1"
                onClick={onClick}
                disabled
            />,
        );

        fireEvent.click(screen.getByText("eu-central-1"));

        expect(screen.getByRole("textbox")).not.toHaveFocus();
        expect(onClick).not.toHaveBeenCalled();
    });

    it("keeps the same input when the secondary text goes", () => {
        const { rerender } = render(
            <UiTextInput
                value="Europe (Frankfurt)"
                onChange={() => {}}
                secondaryText="eu-central-1"
                dataTestId="input"
            />,
        );
        const input = screen.getByTestId("input");

        rerender(<UiTextInput value="" onChange={() => {}} dataTestId="input" />);

        expect(screen.getByTestId("input")).toBe(input);
        expect(input).not.toHaveAttribute("aria-describedby");
        expect(screen.queryByText("eu-central-1")).not.toBeInTheDocument();
    });

    it("makes the input read-only", () => {
        render(<UiTextInput value="x" onChange={() => {}} readOnly dataTestId="input" />);
        expect(screen.getByTestId("input")).toHaveAttribute("readonly");
    });

    it("lets a label outside the component name the input by its id", () => {
        render(
            <>
                <label htmlFor="region">Region</label>
                <UiTextInput id="region" value="" onChange={() => {}} dataTestId="input" />
            </>,
        );
        expect(screen.getByLabelText("Region")).toBe(screen.getByTestId("input"));
    });

    it("keeps the secondary text out of the accessible name", () => {
        render(
            <>
                <label htmlFor="region">Region</label>
                <UiTextInput
                    id="region"
                    value="Europe (Frankfurt)"
                    onChange={() => {}}
                    secondaryText="eu-central-1"
                    dataTestId="input"
                />
            </>,
        );
        expect(screen.getByTestId("input")).toHaveAccessibleName("Region");
        expect(screen.getByTestId("input")).toHaveAccessibleDescription("eu-central-1");
    });

    it("describes the input with the secondary text and the error message", () => {
        render(
            <UiTextInput
                value="Europe (Frankfurt)"
                onChange={() => {}}
                label="Region"
                secondaryText="eu-central-1"
                errorMessage="Select a region."
            />,
        );

        const input = screen.getByRole("textbox", { name: "Region" });
        expect(input).toHaveAttribute("aria-invalid", "true");
        expect(input).toHaveAccessibleDescription("eu-central-1 Select a region.");
    });

    it("shows the trailing content at the end of the field, after the icon", () => {
        render(
            <UiTextInput
                value="x"
                onChange={() => {}}
                onIconAfter={{ icon: "cross", onClick: () => {}, ariaLabel: "Clear" }}
                trailing={<span>Trailing</span>}
            />,
        );
        const clear = screen.getByRole("button", { name: "Clear" });
        expect(clear.compareDocumentPosition(screen.getByText("Trailing"))).toBe(
            Node.DOCUMENT_POSITION_FOLLOWING,
        );
    });

    it("forwards accessibilityConfig.ariaLabel to the input", () => {
        render(
            <UiTextInput
                value=""
                onChange={() => {}}
                accessibilityConfig={{ ariaLabel: "Search users" }}
                dataTestId="input"
            />,
        );
        expect(screen.getByTestId("input")).toHaveAttribute("aria-label", "Search users");
    });

    it("shows the error message, marks the field invalid and describes the input with the message", () => {
        render(<UiTextInput value="" onChange={() => {}} label="Email" errorMessage="Enter an email." />);

        const input = screen.getByRole("textbox", { name: "Email" });
        expect(input).toHaveAttribute("aria-invalid", "true");
        expect(input).toHaveAccessibleDescription("Enter an email.");
        expect(screen.getByRole("alert")).toHaveTextContent("Enter an email.");
    });

    it("keeps a description from the accessibility config next to the error message", () => {
        render(
            <>
                <span id="hint">Business address only.</span>
                <UiTextInput
                    value=""
                    onChange={() => {}}
                    label="Email"
                    errorMessage="Enter an email."
                    accessibilityConfig={{ ariaDescribedBy: "hint" }}
                />
            </>,
        );

        expect(screen.getByRole("textbox")).toHaveAccessibleDescription(
            "Business address only. Enter an email.",
        );
    });

    it("marks the input required when isRequired is true", () => {
        render(<UiTextInput value="" onChange={() => {}} label="Name" isRequired />);

        expect(screen.getByRole("textbox", { name: "Name" })).toBeRequired();
    });
});
