// (C) 2026 GoodData Corporation

import { useRef } from "react";

import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { useShortenedTextTooltip } from "./useShortenedTextTooltip.js";

function TestComponent({ enabled = true, focusable = true }: { enabled?: boolean; focusable?: boolean }) {
    const textRef = useRef<HTMLSpanElement>(null);
    const { isOpen, triggerProps } = useShortenedTextTooltip(textRef, enabled);
    const text = (
        <span ref={textRef} data-testid="text" {...triggerProps}>
            x<span data-testid="state">{isOpen ? "open" : "closed"}</span>
        </span>
    );
    return (
        <div>
            {focusable ? (
                <div role="button" tabIndex={0} data-testid="ancestor">
                    <button data-testid="inner" />
                    {text}
                </div>
            ) : (
                text
            )}
            <button data-testid="outside" />
        </div>
    );
}

const state = () => screen.getByTestId("state").textContent;

describe("useShortenedTextTooltip", () => {
    afterEach(() => {
        vi.restoreAllMocks();
        vi.useRealTimers();
    });

    it("opens on focusin and closes on focusout to the outside", () => {
        render(<TestComponent />);
        act(() => screen.getByTestId("ancestor").focus());
        expect(state()).toBe("open");
        fireEvent.focusOut(screen.getByTestId("ancestor"), { relatedTarget: screen.getByTestId("outside") });
        expect(state()).toBe("closed");
    });

    it("stays open when focus moves inside the ancestor", () => {
        render(<TestComponent />);
        act(() => screen.getByTestId("ancestor").focus());
        fireEvent.focusOut(screen.getByTestId("ancestor"), { relatedTarget: screen.getByTestId("inner") });
        expect(state()).toBe("open");
    });

    it("never opens when disabled and closes when disabled while open", () => {
        const { rerender } = render(<TestComponent enabled={false} />);
        act(() => screen.getByTestId("ancestor").focus());
        expect(state()).toBe("closed");
        rerender(<TestComponent enabled />);
        act(() => screen.getByTestId("ancestor").focus());
        expect(state()).toBe("open");
        rerender(<TestComponent enabled={false} />);
        expect(state()).toBe("closed");
    });

    it("does nothing without a focusable ancestor", () => {
        render(<TestComponent focusable={false} />);
        expect(() => fireEvent.focusIn(screen.getByTestId("outside"))).not.toThrow();
        expect(state()).toBe("closed");
    });

    it("ignores an Escape that was already handled", () => {
        render(<TestComponent />);
        const prevent = (e: Event) => e.preventDefault();
        window.addEventListener("keydown", prevent, true);
        try {
            act(() => screen.getByTestId("ancestor").focus());
            fireEvent.keyDown(screen.getByTestId("ancestor"), { key: "Escape", cancelable: true });
            expect(state()).toBe("open");
        } finally {
            window.removeEventListener("keydown", prevent, true);
        }
    });

    it("closes on Escape", () => {
        render(<TestComponent />);
        act(() => screen.getByTestId("ancestor").focus());
        act(() => {
            fireEvent.keyDown(screen.getByTestId("ancestor"), { key: "Escape" });
        });
        expect(state()).toBe("closed");
    });

    it("keeps the tooltip open after the pointer leaves while the ancestor is focused", () => {
        vi.useFakeTimers();
        render(<TestComponent />);
        act(() => screen.getByTestId("ancestor").focus());
        fireEvent.mouseEnter(screen.getByTestId("text"));
        fireEvent.mouseLeave(screen.getByTestId("text"));
        act(() => {
            vi.advanceTimersByTime(500);
        });
        expect(state()).toBe("open");
    });

    it("keeps the tooltip open after blur while the pointer is still over the text", () => {
        vi.useFakeTimers();
        render(<TestComponent />);
        act(() => screen.getByTestId("ancestor").focus());
        fireEvent.mouseEnter(screen.getByTestId("text"));
        fireEvent.focusOut(screen.getByTestId("ancestor"), { relatedTarget: screen.getByTestId("outside") });
        expect(state()).toBe("open");
        fireEvent.mouseLeave(screen.getByTestId("text"));
        act(() => {
            vi.advanceTimersByTime(500);
        });
        expect(state()).toBe("closed");
    });

    it("removes the ancestor listeners on unmount", () => {
        const { unmount } = render(<TestComponent />);
        const spy = vi.spyOn(screen.getByTestId("ancestor"), "removeEventListener");
        unmount();
        const types = spy.mock.calls.map((c) => c[0]);
        expect(types).toContain("focusin");
        expect(types).toContain("focusout");
    });

    it("does not open when a composite widget root with aria-activedescendant gets focus", () => {
        function Tree() {
            const a = useRef<HTMLSpanElement>(null);
            const b = useRef<HTMLSpanElement>(null);
            const t1 = useShortenedTextTooltip(a, true);
            const t2 = useShortenedTextTooltip(b, true);
            return (
                <div tabIndex={0} aria-activedescendant="x" data-testid="root">
                    <span ref={a}>{t1.isOpen ? "open1" : "closed1"}</span>
                    <span ref={b}>{t2.isOpen ? "open2" : "closed2"}</span>
                </div>
            );
        }
        render(<Tree />);
        act(() => screen.getByTestId("root").focus());
        expect(screen.queryByText(/^open/)).toBeNull();
    });

    it("does not open when focus lands on a descendant of the ancestor", () => {
        render(<TestComponent />);
        act(() => screen.getByTestId("inner").focus());
        expect(state()).toBe("closed");
    });

    it("does not pin the tooltip when focus is not focus-visible (pointer click)", () => {
        vi.useFakeTimers();
        render(<TestComponent />);
        const ancestor = screen.getByTestId("ancestor");
        vi.spyOn(ancestor, "matches").mockImplementation((sel) => sel !== ":focus-visible");
        fireEvent.mouseEnter(screen.getByTestId("text"));
        act(() => ancestor.focus());
        fireEvent.mouseLeave(screen.getByTestId("text"));
        act(() => {
            vi.advanceTimersByTime(300);
        });
        expect(state()).toBe("closed");
    });
});
