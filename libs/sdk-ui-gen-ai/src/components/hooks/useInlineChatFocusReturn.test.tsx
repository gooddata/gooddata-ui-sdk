// (C) 2026 GoodData Corporation

import { act, render, renderHook, screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { HEADER_CHAT_BUTTON_ID } from "@gooddata/sdk-ui-kit";

import { useInlineChatFocusReturn } from "./useInlineChatFocusReturn.js";

describe("useInlineChatFocusReturn", () => {
    it("tracks the mounted panel and clears it on unmount", () => {
        const { result } = renderHook(() => useInlineChatFocusReturn());
        const panel = document.createElement("div");

        act(() => result.current.ref(panel));
        expect(result.current.panelRef.current).toBe(panel);

        act(() => result.current.ref(null));
        expect(result.current.panelRef.current).toBeNull();
    });

    it.each([true, false])("restores focus on unmount only with focus inside: %s", async (focusInside) => {
        render(<button>Opener</button>);
        const opener = screen.getByRole("button", { name: "Opener" });
        opener.focus();
        function Panel() {
            const { ref } = useInlineChatFocusReturn();
            return (
                <div ref={ref}>
                    <input aria-label="Chat" />
                </div>
            );
        }
        const { unmount } = render(<Panel />);
        if (focusInside) {
            screen.getByRole("textbox").focus();
        } else {
            opener.blur();
        }

        unmount();

        await act(async () => {});
        const expectedFocus = focusInside ? opener : document.body;
        await waitFor(() => expect(expectedFocus).toHaveFocus());
    });

    it.each(["missing", "null", "disconnected", "disabled", "valid"])(
        "keeps the header fallback available with a %s supplied target",
        async (targetState) => {
            const { rerender } = render(
                <>
                    <button id={HEADER_CHAT_BUTTON_ID}>AI Assistant</button>
                    <button disabled={targetState === "disabled"}>Supplied target</button>
                </>,
            );
            const header = screen.getByRole("button", { name: "AI Assistant" });
            const supplied = screen.getByRole("button", { name: "Supplied target" });
            const returnFocusTo =
                targetState === "missing"
                    ? "missing-trigger"
                    : { current: targetState === "null" ? null : supplied };
            const opener = document.createElement("button");
            document.body.append(opener);
            opener.focus();
            function Panel() {
                const { ref } = useInlineChatFocusReturn(returnFocusTo);
                return (
                    <div ref={ref}>
                        <input aria-label="Chat" />
                    </div>
                );
            }
            const { unmount } = render(<Panel />);
            opener.remove();
            if (targetState === "disconnected") {
                rerender(<button id={HEADER_CHAT_BUTTON_ID}>AI Assistant</button>);
            }
            screen.getByRole("textbox").focus();

            unmount();

            const expectedFocus = targetState === "valid" ? supplied : header;
            await waitFor(() => expect(expectedFocus).toHaveFocus());
        },
    );
});
