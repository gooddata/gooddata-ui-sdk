// (C) 2026 GoodData Corporation

import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { type IUseTimeFieldOptions, useTimeField } from "./useTimeField.js";

function TimeField(props: IUseTimeFieldOptions) {
    return <input aria-label="Time" {...useTimeField(props)} />;
}

const renderField = (options: Partial<IUseTimeFieldOptions> = {}) => {
    const props: IUseTimeFieldOptions = { value: "09:00", withSeconds: false, onCommit: vi.fn(), ...options };
    const view = render(<TimeField {...props} />);
    return {
        ...view,
        props,
        input: screen.getByLabelText<HTMLInputElement>("Time"),
        rerenderWith: (changed: Partial<IUseTimeFieldOptions>) =>
            view.rerender(<TimeField {...props} {...changed} />),
    };
};

describe("useTimeField", () => {
    it("shows the value, and a new value handed down", () => {
        const { input, rerenderWith } = renderField();
        expect(input).toHaveValue("09:00");
        expect(input).toHaveAttribute("type", "time");

        rerenderWith({ value: "10:30" });
        expect(input).toHaveValue("10:30");
    });

    it("steps by seconds only with seconds", () => {
        const { input, rerenderWith } = renderField();
        expect(input).not.toHaveAttribute("step");

        rerenderWith({ value: "09:00:00", withSeconds: true });
        expect(input).toHaveAttribute("step", "1");
    });

    it("reports every text typed, and commits it only when the field is left", () => {
        const onTextChange = vi.fn();
        const { input, props } = renderField({ onTextChange });

        fireEvent.change(input, { target: { value: "11:15" } });
        expect(onTextChange).toHaveBeenLastCalledWith("11:15");
        expect(props.onCommit).not.toHaveBeenCalled();

        fireEvent.blur(input);
        expect(props.onCommit).toHaveBeenCalledWith("11:15", "blur");
    });

    it("commits on Enter unless Enter is ignored", () => {
        const { input, props, rerenderWith } = renderField();
        fireEvent.keyDown(input, { key: "Enter", code: "Enter" });
        expect(props.onCommit).toHaveBeenCalledWith("09:00", "enter");

        vi.mocked(props.onCommit).mockClear();
        rerenderWith({ ignoreEnter: true });
        fireEvent.keyDown(input, { key: "Enter", code: "Enter" });
        expect(props.onCommit).not.toHaveBeenCalled();
    });

    it("commits a change at once when asked to", () => {
        const { input, props } = renderField({ shouldCommitOnChange: (text) => text !== "" });

        fireEvent.change(input, { target: { value: "" } });
        expect(props.onCommit).not.toHaveBeenCalled();

        fireEvent.change(input, { target: { value: "12:00" } });
        expect(props.onCommit).toHaveBeenCalledWith("12:00", "change");
    });

    it("keeps the arrow keys inside the field", () => {
        const onParentKeyDown = vi.fn();
        render(
            <div onKeyDown={onParentKeyDown}>
                <TimeField value="09:00" withSeconds={false} onCommit={vi.fn()} />
            </div>,
        );
        const input = screen.getByLabelText("Time");

        fireEvent.keyDown(input, { key: "ArrowUp", code: "ArrowUp" });
        expect(onParentKeyDown).not.toHaveBeenCalled();

        fireEvent.keyDown(input, { key: "Tab", code: "Tab" });
        expect(onParentKeyDown).toHaveBeenCalledTimes(1);
    });
});
