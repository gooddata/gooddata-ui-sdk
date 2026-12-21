// (C) 2026 GoodData Corporation

import { act, fireEvent, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { render } from "../../test/render.js";
import { ConfirmDialog } from "../Dialog/ConfirmDialog.js";

import { TimezoneSelect } from "./TimezoneSelect.js";

function renderDialog(onSubmit = vi.fn(), onCancel = vi.fn()) {
    return render(
        <ConfirmDialog
            onSubmit={onSubmit}
            onCancel={onCancel}
            headline="Change time zone"
            submitButtonText="Apply"
            cancelButtonText="Cancel"
        >
            <TimezoneSelect
                onChange={() => {}}
                searchPlaceholder="Search placeholder"
                accessibilityConfig={{ ariaLabel: "Time zone" }}
                noMatchLabel="No match"
            />
        </ConfirmDialog>,
    );
}

async function openPickerAndSearch(user: ReturnType<typeof renderDialog>["user"], text: string) {
    await user.click(await screen.findByRole("button", { name: /Time zone/ }));
    const picker = await screen.findByRole("dialog", { name: "Select time zone" });
    const search = within(picker).getByRole("textbox", { name: "Search time zones" });
    await user.type(search, text);
    return search;
}

describe("TimezoneSelect inside a confirm dialog", () => {
    it("should not submit the dialog when Enter is pressed in the search field", async () => {
        const onSubmit = vi.fn();
        const { user } = renderDialog(onSubmit);

        const search = await openPickerAndSearch(user, "Tokyo");
        await user.keyboard("{Enter}");

        expect(onSubmit).not.toHaveBeenCalled();
        expect(screen.getByRole("dialog", { name: "Change time zone" })).toBeInTheDocument();
        expect(screen.getByRole("dialog", { name: "Select time zone" })).toBeInTheDocument();
        expect(search).toHaveFocus();
        expect(search).toHaveValue("Tokyo");
    });

    it("should still submit the dialog when Enter is pressed on the Apply button", async () => {
        const onSubmit = vi.fn();
        const { user } = renderDialog(onSubmit);

        const apply = await screen.findByRole("button", { name: "Apply" });
        act(() => apply.focus());
        await user.keyboard("{Enter}");

        expect(onSubmit).toHaveBeenCalledTimes(1);
    });

    it("should clear the search on the first Escape and keep the dialog open", async () => {
        const onCancel = vi.fn();
        const { user } = renderDialog(vi.fn(), onCancel);

        const search = await openPickerAndSearch(user, "Tokyo");
        fireEvent.keyDown(search, { key: "Escape", keyCode: 27, which: 27 });

        expect(search).toHaveValue("");
        expect(onCancel).not.toHaveBeenCalled();
        expect(screen.getByRole("dialog", { name: "Change time zone" })).toBeInTheDocument();
    });
});
