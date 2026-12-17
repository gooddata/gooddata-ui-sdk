// (C) 2026 GoodData Corporation

import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { UiToolbarSegmentedControlContext } from "../UiToolbarSegmentedControl/context.js";

import { useToolbarItemRole } from "./useToolbarItemRole.js";

function RadioItem() {
    const { buttonProps } = useToolbarItemRole({ value: "left" });
    return (
        <button type="button" {...buttonProps}>
            Left
        </button>
    );
}

describe("useToolbarItemRole as a disabled radio", () => {
    it.each([
        ["lets the vertical arrows reach its group", "ArrowDown", true],
        ["keeps Enter from its group", "Enter", false],
    ])("%s", (_, code, reachesGroup) => {
        const onGroupKeyDown = vi.fn();
        render(
            <UiToolbarSegmentedControlContext.Provider
                value={{ value: undefined, onChange: vi.fn(), isDisabled: true }}
            >
                <div role="radiogroup" aria-label="Align" onKeyDown={onGroupKeyDown}>
                    <RadioItem />
                </div>
            </UiToolbarSegmentedControlContext.Provider>,
        );

        fireEvent.keyDown(screen.getByRole("radio"), { code, key: code });

        expect(onGroupKeyDown).toHaveBeenCalledTimes(reachesGroup ? 1 : 0);
    });
});
