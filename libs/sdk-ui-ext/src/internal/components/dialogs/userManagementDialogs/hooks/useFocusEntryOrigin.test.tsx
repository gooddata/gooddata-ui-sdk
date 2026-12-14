// (C) 2026 GoodData Corporation

import { render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { useFocusEntryOrigin } from "./useFocusEntryOrigin.js";

let getOrigin: () => HTMLElement | null = () => null;

function Probe() {
    const hook = useFocusEntryOrigin();
    getOrigin = hook.getOrigin;
    return (
        <div>
            <div onFocus={hook.onFocus}>
                <button>inside</button>
                <button>inside two</button>
            </div>
            <button>outside</button>
            <button>other</button>
        </div>
    );
}

const byName = (container: HTMLElement, name: string) =>
    Array.from(container.querySelectorAll("button")).find((b) => b.textContent === name)!;

describe("useFocusEntryOrigin", () => {
    afterEach(() => {
        document.body.innerHTML = "";
    });

    it("returns the element focus came from when focus first enters", () => {
        const { container } = render(<Probe />);
        const outside = byName(container, "outside");
        outside.focus();
        byName(container, "inside").focus();
        expect(getOrigin()).toBe(outside);
    });

    it("keeps the first origin", () => {
        const { container } = render(<Probe />);
        const outside = byName(container, "outside");
        outside.focus();
        byName(container, "inside").focus();
        byName(container, "other").focus();
        byName(container, "inside").focus();
        expect(getOrigin()).toBe(outside);
    });

    it("ignores focus moves inside the container", () => {
        const { container } = render(<Probe />);
        byName(container, "inside").focus();
        byName(container, "inside two").focus();
        expect(getOrigin()).toBeNull();
    });

    it("returns null when the origin is removed or disabled", () => {
        const { container } = render(<Probe />);
        const outside = byName(container, "outside");
        outside.focus();
        byName(container, "inside").focus();
        outside.disabled = true;
        expect(getOrigin()).toBeNull();
        outside.disabled = false;
        expect(getOrigin()).toBe(outside);
        outside.remove();
        expect(getOrigin()).toBeNull();
    });
});
