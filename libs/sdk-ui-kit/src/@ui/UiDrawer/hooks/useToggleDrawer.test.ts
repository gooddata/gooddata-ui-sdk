// (C) 2026 GoodData Corporation

import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useToggleDrawer } from "./useToggleDrawer.js";

const DELAY = 20;
const DURATION = 300;

function renderOpenDrawer() {
    return renderHook(({ open }) => useToggleDrawer(open, { delay: DELAY, duration: DURATION }), {
        initialProps: { open: true },
    });
}

function advance(ms: number) {
    act(() => {
        vi.advanceTimersByTime(ms);
    });
}

describe("useToggleDrawer", () => {
    beforeEach(() => {
        vi.useFakeTimers();
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    it("leaves no pending timer when unmounted during the transition", () => {
        const { unmount } = renderOpenDrawer();
        advance(DELAY);
        expect(vi.getTimerCount()).toBe(1);

        unmount();

        expect(vi.getTimerCount()).toBe(0);
    });

    it("does not become fully open when closed during the opening transition", () => {
        const { result, rerender } = renderOpenDrawer();
        advance(DELAY + DURATION - 10);

        rerender({ open: false });
        advance(10);
        expect(result.current.isFullyOpen).toBe(false);

        advance(DELAY + DURATION);
        expect(result.current).toMatchObject({ isOpen: false, view: "closed", isFullyOpen: false });
    });
});
