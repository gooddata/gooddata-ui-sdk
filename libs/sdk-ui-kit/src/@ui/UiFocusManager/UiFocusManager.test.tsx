// (C) 2026 GoodData Corporation

import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { type IUiAutofocusOptions } from "./UiAutofocus.js";
import { UiFocusManager } from "./UiFocusManager.js";

function renderContent(enableFocusTrap: boolean) {
    return (
        <UiFocusManager enableFocusTrap={enableFocusTrap}>
            <button>first</button>
            <button>second</button>
        </UiFocusManager>
    );
}

function renderAutofocusContent(enableAutofocus: boolean | IUiAutofocusOptions) {
    return (
        <UiFocusManager enableAutofocus={enableAutofocus}>
            <button>first</button>
        </UiFocusManager>
    );
}

const waitForAnimationFrame = () => new Promise((resolve) => requestAnimationFrame(resolve));

describe("UiFocusManager", () => {
    it("does not move focus after the autofocus gets disabled", async () => {
        const { rerender } = render(renderAutofocusContent({ refocusKey: 1 }));
        await waitFor(() => expect(screen.getByText("first")).toHaveFocus());

        screen.getByText("first").blur();
        rerender(renderAutofocusContent(false));
        await waitForAnimationFrame();
        await waitForAnimationFrame();

        expect(screen.getByText("first")).not.toHaveFocus();
    });

    it("moves focus on the first Tab when the focus trap gets enabled after mount", () => {
        const { rerender } = render(renderContent(false));
        rerender(renderContent(true));

        const first = screen.getByText("first");
        first.focus();

        const notPrevented = fireEvent.keyDown(first, { key: "Tab", code: "Tab" });

        expect(notPrevented).toBe(false);
        expect(screen.getByText("second")).toHaveFocus();
    });
});
