// (C) 2026 GoodData Corporation

import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { IntlWrapper } from "@gooddata/sdk-ui";

import { ErrorDialog } from "./ErrorDialog.js";

describe("ErrorDialog", () => {
    it.each([
        ["loading placeholder", ""],
        ["load error", "Failed to load"],
    ])("closes the %s on Escape", async (_, dialogTitle) => {
        const onClose = vi.fn();
        render(
            <IntlWrapper>
                <ErrorDialog dialogTitle={dialogTitle} onClose={onClose} />
            </IntlWrapper>,
        );
        screen.getAllByRole("button")[0].focus();

        await userEvent.keyboard("{Escape}");

        expect(onClose).toHaveBeenCalledTimes(1);
    });
});
