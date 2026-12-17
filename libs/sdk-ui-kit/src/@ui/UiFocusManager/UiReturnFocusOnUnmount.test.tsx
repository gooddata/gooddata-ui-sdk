// (C) 2026 GoodData Corporation

import { render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { UiReturnFocusOnUnmount } from "./UiReturnFocusOnUnmount.js";

function Harness({ isOpen }: { isOpen: boolean }) {
    return (
        <>
            <div id="return-target">
                <button type="button" aria-disabled="true">
                    disabled
                </button>
                <button type="button">enabled</button>
            </div>
            {isOpen ? (
                <UiReturnFocusOnUnmount returnFocusTo="return-target">
                    <button type="button">inside</button>
                </UiReturnFocusOnUnmount>
            ) : null}
        </>
    );
}

describe("UiReturnFocusOnUnmount", () => {
    it("skips a disabled button when it returns focus into a container", async () => {
        const { rerender } = render(<Harness isOpen />);
        screen.getByText("inside").focus();

        rerender(<Harness isOpen={false} />);

        await waitFor(() => expect(screen.getByText("enabled")).toHaveFocus());
    });
});
