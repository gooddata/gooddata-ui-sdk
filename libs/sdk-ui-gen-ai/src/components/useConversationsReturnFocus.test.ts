// (C) 2026 GoodData Corporation

import { renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { HISTORY_BUTTON_ID, REPLY_BOX_ID } from "./constants.js";
import { useConversationsReturnFocus } from "./useConversationsReturnFocus.js";

describe("useConversationsReturnFocus", () => {
    afterEach(() => {
        document.body.innerHTML = "";
    });

    function addElements() {
        document.body.innerHTML = `<button id="${HISTORY_BUTTON_ID}"></button><div id="${REPLY_BOX_ID}"><textarea></textarea></div>`;
        return {
            button: document.getElementById(HISTORY_BUTTON_ID) as HTMLButtonElement,
            textarea: document.querySelector("textarea") as HTMLTextAreaElement,
        };
    }

    it("returns the Recent conversations button after a close", () => {
        const { button } = addElements();
        const { result } = renderHook(() => useConversationsReturnFocus());

        expect(result.current.returnFocusTo()).toBe(button);
    });

    it("returns the first focusable element of the reply box after a selection", () => {
        const { button, textarea } = addElements();
        const { result } = renderHook(() => useConversationsReturnFocus());

        result.current.markSelected();

        expect(result.current.returnFocusTo()).toBe(textarea);
        expect(result.current.returnFocusTo()).toBe(button);
    });

    it("skips a disabled or missing target", () => {
        const { button, textarea } = addElements();
        const { result } = renderHook(() => useConversationsReturnFocus());

        button.disabled = true;
        expect(result.current.returnFocusTo()).toBe(textarea);

        textarea.remove();
        expect(result.current.returnFocusTo()).toBeNull();
    });
});
