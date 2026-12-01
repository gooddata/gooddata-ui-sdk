// (C) 2026 GoodData Corporation

import { renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useFocus } from "./useFocus.js";

describe("useFocus", () => {
    let input: HTMLInputElement;

    beforeEach(() => {
        vi.useFakeTimers();

        input = document.createElement("input");
        Object.defineProperty(input, "offsetHeight", { configurable: true, get: () => 20 });
        document.body.appendChild(input);
    });

    afterEach(() => {
        vi.useRealTimers();
        document.body.innerHTML = "";
    });

    function addModal(): HTMLDivElement {
        const modal = document.createElement("div");
        modal.setAttribute("role", "dialog");
        modal.setAttribute("aria-modal", "true");
        const button = document.createElement("button");
        modal.appendChild(button);
        document.body.appendChild(modal);
        return modal;
    }

    it("focuses the field once it is visible", () => {
        renderHook(() => useFocus(input, true));

        vi.advanceTimersByTime(100);
        expect(document.activeElement).toBe(input);
    });

    it("does not take the focus from a modal dialog opened over the field", () => {
        // e.g. the unsaved changes dialog shown with a new metric closed from its minimized chip
        const modal = addModal();
        const button = modal.querySelector("button")!;
        button.focus();
        renderHook(() => useFocus(input, true));

        vi.advanceTimersByTime(1000);
        expect(document.activeElement).toBe(button);
    });

    it("takes the focus once the modal dialog over the field closes", () => {
        const modal = addModal();
        modal.querySelector("button")!.focus();
        renderHook(() => useFocus(input, true));

        vi.advanceTimersByTime(100);
        modal.remove();
        vi.advanceTimersByTime(100);
        expect(document.activeElement).toBe(input);
    });

    it("focuses a field inside its own modal dialog", () => {
        addModal().appendChild(input);
        renderHook(() => useFocus(input, true));

        vi.advanceTimersByTime(100);
        expect(document.activeElement).toBe(input);
    });
});
