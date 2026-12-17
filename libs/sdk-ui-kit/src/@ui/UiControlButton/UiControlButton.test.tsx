// (C) 2026 GoodData Corporation

import { createRef } from "react";

import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, onTestFinished, vi } from "vitest";

import { describeDisabledButtonContract } from "../../../test/disabledButtonContract.test.utils.js";

import { UiControlButton } from "./UiControlButton.js";

describe("UiControlButton", () => {
    it("renders the title", () => {
        render(<UiControlButton title="Threshold" />);
        expect(screen.getByText("Threshold")).toBeInTheDocument();
    });

    it("renders the subtitle when provided", () => {
        render(<UiControlButton title="Threshold" subtitle="Value: 25" />);
        expect(screen.getByText("Value: 25")).toBeInTheDocument();
    });

    it("renders the icon slot", () => {
        render(<UiControlButton title="T" icon={<span data-testid="icon" />} />);
        expect(screen.getByTestId("icon")).toBeInTheDocument();
    });

    it("renders the titleExtension and subtitleExtension slots", () => {
        render(
            <UiControlButton
                title="T"
                titleExtension={<span data-testid="title-ext" />}
                subtitleExtension={<span data-testid="subtitle-ext" />}
            />,
        );
        expect(screen.getByTestId("title-ext")).toBeInTheDocument();
        expect(screen.getByTestId("subtitle-ext")).toBeInTheDocument();
    });

    it("exposes the dialog button ARIA contract", () => {
        render(<UiControlButton title="T" isOpen buttonId="btn-id" dropdownId="drop-id" disabled />);
        const button = screen.getByRole("button");
        expect(button).toHaveAttribute("aria-haspopup", "dialog");
        expect(button).toHaveAttribute("aria-expanded", "true");
        expect(button).toHaveAttribute("aria-controls", "drop-id");
        expect(button).toHaveAttribute("aria-disabled", "true");
        expect(button).toHaveAttribute("id", "btn-id");
    });

    it("omits aria-controls when not open", () => {
        render(<UiControlButton title="T" dropdownId="drop-id" />);
        expect(screen.getByRole("button")).not.toHaveAttribute("aria-controls");
    });

    it("calls onClick when clicked", () => {
        const onClick = vi.fn();
        render(<UiControlButton title="T" onClick={onClick} />);
        fireEvent.click(screen.getByRole("button"));
        expect(onClick).toHaveBeenCalledTimes(1);
    });

    it("forwards data-testid to the button element", () => {
        render(<UiControlButton title="T" data-testid="custom-id" />);
        expect(screen.getByTestId("custom-id")).toBeInTheDocument();
    });

    it("toggles BEM modifiers for visual states", () => {
        const { rerender } = render(<UiControlButton title="T" />);
        const button = screen.getByRole("button");
        expect(button.className).not.toMatch(/--isOpen|--disabled|--isDraggable|--isError/);

        rerender(<UiControlButton title="T" isOpen isDraggable isError disabled />);
        expect(button.className).toMatch(/gd-ui-kit-control-button--isOpen/);
        expect(button.className).toMatch(/gd-ui-kit-control-button--disabled/);
        expect(button.className).toMatch(/gd-ui-kit-control-button--isDraggable/);
        expect(button.className).toMatch(/gd-ui-kit-control-button--isError/);
    });

    it("activates onClick on Enter and Space when not disabled", () => {
        const onClick = vi.fn();
        render(<UiControlButton title="T" onClick={onClick} />);
        const button = screen.getByRole("button");
        fireEvent.keyDown(button, { key: "Enter" });
        fireEvent.keyDown(button, { key: " " });
        expect(onClick).toHaveBeenCalledTimes(2);
    });

    it("does not activate onClick on Enter/Space when disabled", () => {
        const onClick = vi.fn();
        render(<UiControlButton title="T" disabled onClick={onClick} />);
        const button = screen.getByRole("button");
        fireEvent.keyDown(button, { key: "Enter" });
        fireEvent.keyDown(button, { key: " " });
        fireEvent.click(button);
        expect(onClick).not.toHaveBeenCalled();
    });

    it("lets a click while disabled reach a document listener, such as an open overlay's outside click", () => {
        const onClick = vi.fn();
        const onDocumentClick = vi.fn();
        document.addEventListener("click", onDocumentClick);
        onTestFinished(() => document.removeEventListener("click", onDocumentClick));
        render(<UiControlButton title="T" disabled onClick={onClick} />);

        const isNotCancelled = fireEvent.click(screen.getByRole("button"));

        expect(isNotCancelled).toBe(true);
        expect(onDocumentClick).toHaveBeenCalledTimes(1);
        expect(onClick).not.toHaveBeenCalled();
    });

    it.each([
        ["enabled", false],
        ["disabled", true],
    ])("stops Enter/Space propagation so wrappers do not toggle a second time while %s", (_, disabled) => {
        const wrapperKeyDown = vi.fn();
        render(
            <div onKeyDown={wrapperKeyDown}>
                <UiControlButton title="T" disabled={disabled} onClick={vi.fn()} />
            </div>,
        );
        const button = screen.getByRole("button");
        fireEvent.keyDown(button, { key: "Enter" });
        fireEvent.keyDown(button, { key: " " });
        expect(wrapperKeyDown).not.toHaveBeenCalled();
    });

    it("wires disabledTooltip via UiTooltip and aria-describedby when disabled", () => {
        render(<UiControlButton title="T" disabled disabledTooltip="No can do" />);
        const button = screen.getByRole("button");
        const describedBy = button.getAttribute("aria-describedby");
        expect(describedBy).toBeTruthy();
    });

    it("does not wire disabledTooltip when not disabled", () => {
        render(<UiControlButton title="T" disabledTooltip="No can do" />);
        expect(screen.getByRole("button")).not.toHaveAttribute("aria-describedby");
    });

    it("exposes ariaDescription as the description and keeps it out of the name", () => {
        render(<UiControlButton title="Region" subtitle="All" ariaDescription="Linked filter" />);
        const button = screen.getByRole("button");
        expect(button).toHaveAccessibleName("Region All");
        expect(button).toHaveAccessibleDescription("Linked filter");
    });

    it("combines the tooltip and ariaDescription in aria-describedby", () => {
        render(<UiControlButton title="T" disabled disabledTooltip="No can do" ariaDescription="Note" />);
        const ids = screen.getByRole("button").getAttribute("aria-describedby")?.split(" ") ?? [];
        expect(ids).toHaveLength(2);
        expect(document.getElementById(ids[1])).toHaveTextContent("Note");
    });

    it("describes the button with the elements given in ariaDescribedBy", () => {
        render(
            <>
                <UiControlButton title="T" ariaDescribedBy="reason" />
                <span id="reason">Metric was deleted</span>
            </>,
        );
        expect(screen.getByRole("button")).toHaveAccessibleDescription("Metric was deleted");
    });

    it("keeps ariaDescribedBy next to the tooltip description", () => {
        render(
            <>
                <UiControlButton title="T" disabled disabledTooltip="No can do" ariaDescribedBy="reason" />
                <span id="reason">Metric was deleted</span>
            </>,
        );
        const describedBy = screen.getByRole("button").getAttribute("aria-describedby")?.split(" ");
        expect(describedBy).toHaveLength(2);
        expect(describedBy).toContain("reason");
    });

    it("applies the isWarning BEM modifier", () => {
        const { rerender } = render(<UiControlButton title="T" />);
        const button = screen.getByRole("button");
        expect(button.className).not.toMatch(/--isWarning/);

        rerender(<UiControlButton title="T" isWarning />);
        expect(button.className).toMatch(/gd-ui-kit-control-button--isWarning/);
    });

    it("wires warningTooltip via aria-describedby when isWarning", () => {
        render(<UiControlButton title="T" isWarning warningTooltip="Out of range" />);
        expect(screen.getByRole("button")).toHaveAttribute("aria-describedby");
    });

    it("does not wire warningTooltip without isWarning", () => {
        render(<UiControlButton title="T" warningTooltip="Out of range" />);
        expect(screen.getByRole("button")).not.toHaveAttribute("aria-describedby");
    });

    it("suppresses the warning tooltip while the button is open", () => {
        render(<UiControlButton title="T" isWarning warningTooltip="Out of range" isOpen />);
        expect(screen.getByRole("button")).not.toHaveAccessibleDescription();
    });

    it("keeps the same chip element and its focus when a warning chip opens", () => {
        const { rerender } = render(<UiControlButton title="T" isWarning warningTooltip="Out of range" />);
        const button = screen.getByRole("button");
        button.focus();

        rerender(<UiControlButton title="T" isWarning warningTooltip="Out of range" isOpen />);
        expect(screen.getByRole("button")).toBe(button);
        expect(document.activeElement).toBe(button);
    });

    it("still wires a tooltip when warning and disabled co-occur", () => {
        render(
            <UiControlButton
                title="T"
                isWarning
                warningTooltip="Out of range"
                disabled
                disabledTooltip="No can do"
            />,
        );
        expect(screen.getByRole("button")).toHaveAttribute("aria-describedby");
    });

    it("forwards buttonRef to the underlying element", () => {
        const ref = createRef<HTMLDivElement>();
        render(<UiControlButton title="T" buttonRef={ref} />);
        expect(ref.current).toBeInstanceOf(HTMLDivElement);
    });

    it("applies the className prop alongside BEM block", () => {
        render(<UiControlButton title="T" className="custom-cls" />);
        const button = screen.getByRole("button");
        expect(button.className).toMatch(/gd-ui-kit-control-button/);
        expect(button.className).toMatch(/custom-cls/);
    });

    it("applies titleClassName onto the title's ShortenedText element", () => {
        const { container } = render(<UiControlButton title="T" titleClassName="my-title-cls" />);
        expect(container.querySelector(".my-title-cls")).not.toBeNull();
    });

    it("defaults to the stacked layout modifier", () => {
        render(<UiControlButton title="T" />);
        const button = screen.getByRole("button");
        expect(button.className).toMatch(/gd-ui-kit-control-button--layout-stacked/);
        expect(button.className).not.toMatch(/gd-ui-kit-control-button--layout-row/);
    });

    it("applies the row layout modifier when layout is row", () => {
        render(<UiControlButton title="T" layout="row" />);
        const button = screen.getByRole("button");
        expect(button.className).toMatch(/gd-ui-kit-control-button--layout-row/);
        expect(button.className).not.toMatch(/gd-ui-kit-control-button--layout-stacked/);
    });

    it("adds the title colon modifier in row layout only when a subtitle is present", () => {
        const { container, rerender } = render(<UiControlButton title="T" layout="row" subtitle="= 25" />);
        expect(container.querySelector(".gd-ui-kit-control-button__title--withColon")).not.toBeNull();

        rerender(<UiControlButton title="T" layout="row" />);
        expect(container.querySelector(".gd-ui-kit-control-button__title--withColon")).toBeNull();
    });

    it("does not add the title colon modifier in the stacked layout", () => {
        const { container } = render(<UiControlButton title="T" subtitle="= 25" />);
        expect(container.querySelector(".gd-ui-kit-control-button__title--withColon")).toBeNull();
    });

    it("applies the hideChevron modifier when hideChevron is set", () => {
        const { rerender } = render(<UiControlButton title="T" subtitle="= 25" />);
        const button = screen.getByRole("button");
        expect(button.className).not.toMatch(/gd-ui-kit-control-button--hideChevron/);

        rerender(<UiControlButton title="T" subtitle="= 25" hideChevron />);
        expect(button.className).toMatch(/gd-ui-kit-control-button--hideChevron/);
    });
});

describeDisabledButtonContract("UiControlButton", {
    enabledAriaDisabled: "follows-prop",
    disabledClassName: "gd-ui-kit-control-button--disabled",
    renderButton: ({ isDisabled, onClick }) => (
        <UiControlButton title="Region" disabled={isDisabled} onClick={onClick} />
    ),
    canSubmit: false,
    propagatesDisabledClick: true,
});
