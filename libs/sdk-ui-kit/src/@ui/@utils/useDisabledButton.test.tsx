// (C) 2026 GoodData Corporation

import { type KeyboardEvent, type MouseEvent } from "react";

import { fireEvent, renderHook, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { render } from "../../../test/render.js";

import { type DisabledButtonContainedKeys, useDisabledButton } from "./useDisabledButton.js";

interface IProbeProps {
    isDisabled: boolean;
    containedKeys?: DisabledButtonContainedKeys;
    propagatesDisabledClick?: boolean;
    onClick?: (event: MouseEvent<HTMLDivElement>) => void;
    onKeyDown?: (event: KeyboardEvent<HTMLDivElement>) => void;
}

function DivButton(props: IProbeProps) {
    const buttonProps = useDisabledButton<HTMLDivElement>(props);
    return (
        <div role="button" tabIndex={0} {...buttonProps}>
            Probe
        </div>
    );
}

function renderInParent(props: IProbeProps) {
    const onParentClick = vi.fn();
    const onParentKeyDown = vi.fn();
    const result = render(
        <div onClick={onParentClick} onKeyDown={onParentKeyDown}>
            <DivButton {...props} />
        </div>,
    );
    return { ...result, onParentClick, onParentKeyDown, button: screen.getByRole("button") };
}

const KEYS = {
    Enter: { key: "Enter", code: "Enter" },
    Space: { key: " ", code: "Space" },
    ArrowDown: { key: "ArrowDown", code: "ArrowDown" },
    ArrowRight: { key: "ArrowRight", code: "ArrowRight" },
    Tab: { key: "Tab", code: "Tab" },
    Escape: { key: "Escape", code: "Escape" },
} as const;
type KeyName = keyof typeof KEYS;

describe("useDisabledButton", () => {
    it("passes the handlers through while enabled", () => {
        const onClick = vi.fn();
        const onKeyDown = vi.fn();
        const { button, onParentClick } = renderInParent({ isDisabled: false, onClick, onKeyDown });

        fireEvent.click(button);
        fireEvent.keyDown(button, KEYS.Enter);

        expect(button.hasAttribute("aria-disabled")).toBe(false);
        expect(onClick).toHaveBeenCalledTimes(1);
        expect(onKeyDown).toHaveBeenCalledTimes(1);
        expect(onParentClick).toHaveBeenCalledTimes(1);
    });

    it("returns no handler keys while enabled without handlers, so a spread never clears earlier ones", () => {
        const { result } = renderHook(() => useDisabledButton({ isDisabled: false }));

        expect(Object.keys(result.current)).toEqual([]);
    });

    it("returns aria-disabled false while enabled explicitly", () => {
        const { result } = renderHook(() =>
            useDisabledButton({ isDisabled: false, isEnabledExplicitly: true }),
        );

        expect(result.current).toHaveProperty("aria-disabled", false);
    });

    it("returns aria-disabled true while disabled, even when enabled explicitly is set", () => {
        const { result } = renderHook(() =>
            useDisabledButton({ isDisabled: true, isEnabledExplicitly: true }),
        );

        expect(result.current).toHaveProperty("aria-disabled", true);
    });

    it("keeps a click from the caller and from its ancestors while disabled", () => {
        const onClick = vi.fn();
        const { button, onParentClick } = renderInParent({ isDisabled: true, onClick });

        const isNotCancelled = fireEvent.click(button);

        expect(button.getAttribute("aria-disabled")).toBe("true");
        expect(isNotCancelled).toBe(false);
        expect(onClick).not.toHaveBeenCalled();
        expect(onParentClick).not.toHaveBeenCalled();
    });

    it("lets a click reach its ancestors uncancelled but skips the caller while disabled with propagatesDisabledClick", () => {
        const onClick = vi.fn();
        const { button, onParentClick } = renderInParent({
            isDisabled: true,
            propagatesDisabledClick: true,
            onClick,
        });

        const isNotCancelled = fireEvent.click(button);

        expect(isNotCancelled).toBe(true);
        expect(onClick).not.toHaveBeenCalled();
        expect(onParentClick).toHaveBeenCalledTimes(1);
    });

    it("does not run the caller's key handler while disabled", () => {
        const onKeyDown = vi.fn();
        const { button } = renderInParent({ isDisabled: true, onKeyDown });

        for (const key of Object.values(KEYS)) {
            fireEvent.keyDown(button, key);
        }

        expect(onKeyDown).not.toHaveBeenCalled();
    });

    it.each<
        [DisabledButtonContainedKeys | undefined, KeyName, { isCancelled: boolean; reachesParent: boolean }]
    >([
        [undefined, "Enter", { isCancelled: true, reachesParent: true }],
        [undefined, "Space", { isCancelled: true, reachesParent: true }],
        [undefined, "ArrowDown", { isCancelled: false, reachesParent: true }],
        [undefined, "Tab", { isCancelled: false, reachesParent: true }],
        [undefined, "Escape", { isCancelled: false, reachesParent: true }],
        ["activation", "Enter", { isCancelled: true, reachesParent: false }],
        ["activation", "Space", { isCancelled: true, reachesParent: false }],
        ["activation", "ArrowDown", { isCancelled: false, reachesParent: true }],
        ["popup", "Enter", { isCancelled: true, reachesParent: false }],
        ["popup", "ArrowDown", { isCancelled: true, reachesParent: false }],
        ["popup", "ArrowRight", { isCancelled: false, reachesParent: true }],
        ["popup", "Tab", { isCancelled: false, reachesParent: true }],
        ["popup", "Escape", { isCancelled: false, reachesParent: true }],
    ])("with contained keys %s, %s while disabled: %o", (containedKeys, keyName, expected) => {
        const { button, onParentKeyDown } = renderInParent({ isDisabled: true, containedKeys });

        const isNotCancelled = fireEvent.keyDown(button, KEYS[keyName]);

        expect(isNotCancelled).toBe(!expected.isCancelled);
        expect(onParentKeyDown).toHaveBeenCalledTimes(expected.reachesParent ? 1 : 0);
    });
});
