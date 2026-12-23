// (C) 2026 GoodData Corporation

import { fireEvent, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { describeDisabledButtonContract } from "../../../test/disabledButtonContract.test.utils.js";

import { UiChip } from "./UiChip.js";

describe("UiChip", () => {
    it("does not collapse the trigger when its label changes while the chip is hidden", () => {
        const measure = vi.spyOn(HTMLElement.prototype, "getBoundingClientRect");
        measure.mockReturnValue({ width: 150 } as DOMRect);
        const { rerender } = render(<UiChip label="Old dashboard" />);

        measure.mockReturnValue({ width: 0 } as DOMRect);
        rerender(<UiChip label="New dashboard" />);

        expect(screen.getByRole("button").style.width).not.toBe("0px");
        measure.mockRestore();
    });

    it("does not fix the trigger width when isFixedWidth is false", () => {
        const measure = vi.spyOn(HTMLElement.prototype, "getBoundingClientRect");
        measure.mockReturnValue({ width: 150 } as DOMRect);
        render(<UiChip label="Table A" isFixedWidth={false} />);

        expect(screen.getByRole("button").style.width).toBe("");
        measure.mockRestore();
    });

    it("measures the width again when the chip is enabled", () => {
        const measure = vi.spyOn(HTMLElement.prototype, "getBoundingClientRect");
        measure.mockReturnValue({ width: 100 } as DOMRect);
        const { rerender } = render(<UiChip label="Table A" isDisabled />);

        measure.mockReturnValue({ width: 113 } as DOMRect);
        rerender(<UiChip label="Table A" />);

        expect(screen.getByRole("button").style.width).toBe("113px");
        measure.mockRestore();
    });

    it("measures the width again when the chip becomes deletable", () => {
        const measure = vi.spyOn(HTMLElement.prototype, "getBoundingClientRect");
        measure.mockReturnValue({ width: 100 } as DOMRect);
        const { rerender } = render(<UiChip label="Table A" />);

        measure.mockReturnValue({ width: 101 } as DOMRect);
        rerender(<UiChip label="Table A" isDeletable />);

        expect(screen.getByRole("button", { name: "Table A" }).style.width).toBe("101px");
        measure.mockRestore();
    });

    it("measures the width again when the chip becomes actionable", () => {
        const measure = vi.spyOn(HTMLElement.prototype, "getBoundingClientRect");
        measure.mockReturnValue({ width: 100 } as DOMRect);
        const { rerender } = render(<UiChip label="Table A" />);

        measure.mockReturnValue({ width: 101 } as DOMRect);
        rerender(<UiChip label="Table A" isActionable />);

        expect(screen.getByRole("button", { name: "Table A" }).style.width).toBe("101px");
        measure.mockRestore();
    });

    it("keeps the fixed width when a new measurement equals the old one", () => {
        const measure = vi.spyOn(HTMLElement.prototype, "getBoundingClientRect");
        measure.mockReturnValue({ width: 150 } as DOMRect);
        const { rerender } = render(<UiChip label="Table A" iconBefore="date" />);

        rerender(<UiChip label="Table A" iconBefore="user" />);

        expect(screen.getByRole("button").style.width).toBe("150px");
        measure.mockRestore();
    });

    it("fixes the trigger width by default", () => {
        const measure = vi.spyOn(HTMLElement.prototype, "getBoundingClientRect");
        measure.mockReturnValue({ width: 150 } as DOMRect);
        render(<UiChip label="Table A" />);

        expect(screen.getByRole("button").style.width).toBe("150px");
        measure.mockRestore();
    });

    it("gives the trigger, delete and action buttons an explicit tabindex, which WebKit needs for Tab to reach them", () => {
        render(
            <>
                <UiChip label="Table A" isDeletable onDelete={vi.fn()} />
                <UiChip label="Table B" isActionable onAction={vi.fn()} />
            </>,
        );
        const buttons = screen.getAllByRole("button");

        expect(buttons).toHaveLength(4);
        buttons.forEach((button) => expect(button).toHaveAttribute("tabindex", "0"));
    });
});

describe("UiChip in a form", () => {
    it("submits nothing from any of its buttons", () => {
        const onSubmit = vi.fn((event: { preventDefault: () => void }) => event.preventDefault());
        render(
            <form onSubmit={onSubmit}>
                <UiChip label="Table A" isDeletable onDelete={vi.fn()} />
                <UiChip label="Table B" isActionable onAction={vi.fn()} />
            </form>,
        );
        const buttons = screen.getAllByRole("button");
        expect(buttons).toHaveLength(4);

        buttons.forEach((button) => fireEvent.click(button));

        expect(onSubmit).not.toHaveBeenCalled();
    });
});

describe("UiChip when locked", () => {
    const renderInParent = (chip: { isDisabled?: boolean } = {}) => {
        const onClick = vi.fn();
        const onParentClick = vi.fn();
        render(
            <div onClick={onParentClick}>
                <UiChip label="Table A" isLocked onClick={onClick} {...chip} />
            </div>,
        );
        return { onClick, onParentClick, trigger: screen.getByRole("button", { name: "Table A" }) };
    };

    it("keeps a click on a locked, disabled chip from its handler and its ancestors", async () => {
        const { onClick, onParentClick, trigger } = renderInParent({ isDisabled: true });

        await userEvent.click(trigger);

        expect(onClick).not.toHaveBeenCalled();
        expect(onParentClick).not.toHaveBeenCalled();
    });

    it("marks a locked chip disabled, ignores its click and lets the click reach ancestors", async () => {
        const { onClick, onParentClick, trigger } = renderInParent();

        await userEvent.click(trigger);

        expect(trigger).toHaveAttribute("aria-disabled", "true");
        expect(onClick).not.toHaveBeenCalled();
        expect(onParentClick).toHaveBeenCalledTimes(1);
    });
});

describeDisabledButtonContract("UiChip", {
    canSubmit: false,
    enabledAriaDisabled: "always",
    disabledClassName: "gd-ui-kit-chip__trigger--isDisabled",
    renderButton: ({ isDisabled, onClick }) => (
        <UiChip label="Region" isDisabled={isDisabled} onClick={onClick} />
    ),
});
