// (C) 2026 GoodData Corporation

import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { useCloseOnEscape } from "./useCloseOnEscape.js";

function Popup({
    isOpen,
    onClose,
    onDialogKey,
}: {
    isOpen: boolean;
    onClose: () => void;
    onDialogKey: () => void;
}) {
    useCloseOnEscape(isOpen, onClose);
    return (
        <div onKeyDown={onDialogKey}>
            <button>toggle</button>
        </div>
    );
}

describe("useCloseOnEscape", () => {
    it("closes the popup on Escape and hides the key from the dialog around it", async () => {
        const onClose = vi.fn();
        const onDialogKey = vi.fn();
        render(<Popup isOpen onClose={onClose} onDialogKey={onDialogKey} />);
        screen.getByRole("button", { name: "toggle" }).focus();

        await userEvent.keyboard("{Escape}");

        expect(onClose).toHaveBeenCalledTimes(1);
        expect(onDialogKey).not.toHaveBeenCalled();
    });

    it("lets Escape through when the popup is closed", async () => {
        const onClose = vi.fn();
        const onDialogKey = vi.fn();
        render(<Popup isOpen={false} onClose={onClose} onDialogKey={onDialogKey} />);
        screen.getByRole("button", { name: "toggle" }).focus();

        await userEvent.keyboard("{Escape}");

        expect(onClose).not.toHaveBeenCalled();
        expect(onDialogKey).toHaveBeenCalledTimes(1);
    });
});
