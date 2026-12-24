// (C) 2026 GoodData Corporation

import { fireEvent, render, screen } from "@testing-library/react";
import { IntlProvider } from "react-intl";
import { describe, expect, it, vi } from "vitest";

import { en_US } from "../localization/bundles/en-US.localization-bundle.js";

import { GenAIChatEffortDropdown } from "./GenAIChatEffortDropdown.js";

const messages = Object.fromEntries(Object.entries(en_US).map(([id, message]) => [id, message.text]));

function renderFocusedTrigger(isDisabled: boolean) {
    render(
        <IntlProvider locale="en" messages={messages}>
            <GenAIChatEffortDropdown selectedEffort="LOW" isDisabled={isDisabled} onSelectEffort={vi.fn()} />
        </IntlProvider>,
    );
    const trigger = screen.getByTestId("effort_dropdown_button");
    trigger.focus();
    return trigger;
}

describe("GenAIChatEffortDropdown", () => {
    it.each(["Enter", "Space", "ArrowDown"])("stays closed on %s while disabled", (code) => {
        const trigger = renderFocusedTrigger(true);
        expect(trigger).toHaveFocus();

        fireEvent.keyDown(trigger, { code });

        expect(screen.queryByTestId("effort_dropdown_menu")).toBeNull();
        expect(trigger).toHaveFocus();
    });

    it("opens on Enter while enabled", async () => {
        const trigger = renderFocusedTrigger(false);

        fireEvent.keyDown(trigger, { code: "Enter" });

        expect(await screen.findByTestId("effort_dropdown_menu")).toBeInTheDocument();
    });

    it("has a name that starts with the effort the button shows", () => {
        const trigger = renderFocusedTrigger(false);
        const visibleText = screen.getByTestId("effort_dropdown_button-label").textContent;

        expect(visibleText).toBe("Quick answer");
        expect(trigger).toHaveAccessibleName(`${visibleText}, choose reasoning effort`);
    });
});
