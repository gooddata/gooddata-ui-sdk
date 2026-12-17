// (C) 2025-2026 GoodData Corporation

import { type ReactElement, createRef } from "react";

import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { UiButton } from "../@ui/UiButton/UiButton.js";
import { UiIconButton } from "../@ui/UiIconButton/UiIconButton.js";
import { Button } from "../Button/Button.js";

import { DropdownButtonKeyboardWrapper } from "./DropdownButtonKeyboardWrapper.js";

describe("DropdownButtonKeyboardWrapper", () => {
    const renderWrapper = (props = {}) => {
        const defaultProps = {
            onToggle: vi.fn(),
            isOpen: false,
        };

        return render(
            <DropdownButtonKeyboardWrapper {...defaultProps} {...props} data-testid="wrapper">
                <button>Toggle Dropdown</button>
            </DropdownButtonKeyboardWrapper>,
        );
    };

    it("should render children correctly", () => {
        renderWrapper();
        expect(screen.getByText("Toggle Dropdown")).toBeInTheDocument();
    });

    it("should call onToggle when Enter key is pressed", () => {
        const onToggle = vi.fn();
        renderWrapper({ onToggle });

        const button = screen.getByText("Toggle Dropdown");
        fireEvent.keyDown(button, { code: "Enter" });

        expect(onToggle).toHaveBeenCalledTimes(1);
    });

    it("should call onToggle when Space key is pressed and input is not focused", () => {
        const onToggle = vi.fn();
        renderWrapper({ onToggle });

        const button = screen.getByText("Toggle Dropdown");
        fireEvent.keyDown(button, { code: "Space" });

        expect(onToggle).toHaveBeenCalledTimes(1);
    });

    it("should not call onToggle when Space key is pressed and input is focused", () => {
        const onToggle = vi.fn();
        renderWrapper({ onToggle });

        // Pretend an input holds the focus. Spied rather than redefined outright: `activeElement` is
        // the document's, not this test's, and a permanent override makes every focus assertion in
        // the rest of the run read a detached input instead of the real focus.
        vi.spyOn(document, "activeElement", "get").mockReturnValue(document.createElement("input"));

        const button = screen.getByText("Toggle Dropdown");
        fireEvent.keyDown(button, { code: "Space" });

        expect(onToggle).not.toHaveBeenCalled();
    });

    it("should call onToggle with false when Escape key is pressed and dropdown is open", () => {
        const onToggle = vi.fn();
        renderWrapper({ onToggle, isOpen: true });

        const button = screen.getByText("Toggle Dropdown");
        fireEvent.keyDown(button, { code: "Escape" });

        expect(onToggle).toHaveBeenCalledWith(false);
    });

    it("should call onToggle with false when ArrowUp key is pressed and dropdown is open", () => {
        const onToggle = vi.fn();
        renderWrapper({ onToggle, isOpen: true });

        const button = screen.getByText("Toggle Dropdown");
        fireEvent.keyDown(button, { code: "ArrowUp" });

        expect(onToggle).toHaveBeenCalledWith(false);
    });

    it("should call onToggle with true when ArrowDown key is pressed and dropdown is closed", () => {
        const onToggle = vi.fn();
        renderWrapper({ onToggle, isOpen: false });

        const button = screen.getByText("Toggle Dropdown");
        fireEvent.keyDown(button, { code: "ArrowDown" });

        expect(onToggle).toHaveBeenCalledWith(true);
    });

    it("should not call onToggle when Escape or ArrowUp key is pressed and dropdown is closed", () => {
        const onToggle = vi.fn();
        renderWrapper({ onToggle, isOpen: false });

        const button = screen.getByText("Toggle Dropdown");
        fireEvent.keyDown(button, { code: "Escape" });
        fireEvent.keyDown(button, { code: "ArrowUp" });

        expect(onToggle).not.toHaveBeenCalled();
    });

    it("should not call onToggle when ArrowDown key is pressed and dropdown is open", () => {
        const onToggle = vi.fn();
        renderWrapper({ onToggle, isOpen: true });

        const button = screen.getByText("Toggle Dropdown");
        fireEvent.keyDown(button, { code: "ArrowDown" });

        expect(onToggle).not.toHaveBeenCalled();
    });

    it("should forward ref to the div element", () => {
        const ref = createRef<HTMLElement>();
        render(
            <DropdownButtonKeyboardWrapper onToggle={vi.fn()} isOpen={false} ref={ref}>
                <button>Toggle Dropdown</button>
            </DropdownButtonKeyboardWrapper>,
        );

        expect(ref.current).not.toBeNull();
        expect(ref.current?.tagName).toBe("DIV");
    });

    it("should pass additional props to the div element", () => {
        renderWrapper({ className: "custom-class", "aria-label": "Dropdown button" });

        const wrapper = screen.getByTestId("wrapper");
        expect(wrapper).toHaveClass("custom-class");
        expect(wrapper).toHaveAttribute("aria-label", "Dropdown button");
    });

    describe("with a kit or legacy button as its trigger", () => {
        const triggers: Array<[string, (isDisabled: boolean) => ReactElement]> = [
            ["UiButton", (isDisabled) => <UiButton label="Trigger" isDisabled={isDisabled} />],
            [
                "UiIconButton",
                (isDisabled) => <UiIconButton icon="ellipsis" label="Trigger" isDisabled={isDisabled} />,
            ],
            ["legacy Button", (isDisabled) => <Button value="Trigger" disabled={isDisabled} />],
        ];
        const openingKeys = ["Enter", "Space", "ArrowDown"];
        const cases = triggers.flatMap(([name, renderTrigger]) =>
            openingKeys.map((code) => [name, code, renderTrigger] as const),
        );

        const renderTriggerWrapper = (
            trigger: ReactElement,
            props: { isOpen?: boolean; closeOnEscape?: boolean } = {},
        ) => {
            const onToggle = vi.fn();
            render(
                <DropdownButtonKeyboardWrapper onToggle={onToggle} isOpen={false} {...props}>
                    {trigger}
                </DropdownButtonKeyboardWrapper>,
            );
            return { onToggle, trigger: screen.getByRole("button", { name: "Trigger" }) };
        };

        it.each(cases)("does not open from a disabled %s on %s", (_, code, renderTrigger) => {
            const { onToggle, trigger } = renderTriggerWrapper(renderTrigger(true));

            fireEvent.keyDown(trigger, { code });

            expect(trigger).toHaveAttribute("aria-disabled", "true");
            expect(onToggle).not.toHaveBeenCalled();
        });

        it.each(cases)("opens from an enabled %s on %s", (_, code, renderTrigger) => {
            const { onToggle, trigger } = renderTriggerWrapper(renderTrigger(false));

            fireEvent.keyDown(trigger, { code });

            expect(onToggle).toHaveBeenCalledTimes(1);
        });

        it.each(["Escape", "ArrowUp"])("closes an open dropdown on %s", (code) => {
            const { onToggle, trigger } = renderTriggerWrapper(<UiButton label="Trigger" isDisabled />, {
                isOpen: true,
            });

            fireEvent.keyDown(trigger, { code });

            expect(onToggle).toHaveBeenCalledExactlyOnceWith(false);
        });

        it.each(["Enter", "Space"])("keeps an open dropdown open on %s", (code) => {
            const { onToggle, trigger } = renderTriggerWrapper(<UiButton label="Trigger" isDisabled />, {
                isOpen: true,
            });

            fireEvent.keyDown(trigger, { code });

            expect(onToggle).not.toHaveBeenCalled();
        });

        it("opens from an enabled trigger inside a disabled container", () => {
            const onToggle = vi.fn();
            render(
                <div aria-disabled="true">
                    <DropdownButtonKeyboardWrapper onToggle={onToggle} isOpen={false}>
                        <UiButton label="Trigger" />
                    </DropdownButtonKeyboardWrapper>
                </div>,
            );

            fireEvent.keyDown(screen.getByRole("button", { name: "Trigger" }), { code: "ArrowDown" });

            expect(onToggle).toHaveBeenCalledExactlyOnceWith(true);
        });
    });
});
