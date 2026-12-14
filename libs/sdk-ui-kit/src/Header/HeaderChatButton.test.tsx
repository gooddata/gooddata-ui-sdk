// (C) 2026 GoodData Corporation

import { act, render, screen, waitFor } from "@testing-library/react";
import { IntlProvider } from "react-intl";
import { describe, expect, it } from "vitest";

import { AppHeader } from "./Header.js";
import { HeaderChatButton } from "./HeaderChatButton.js";

function Harness({ isOpen }: { isOpen: boolean }) {
    return (
        <>
            <HeaderChatButton title="AI Assistant" isOpen={isOpen} onClick={() => {}} />
            {isOpen ? <input aria-label="Ask here" autoFocus /> : null}
            <button type="button">Other</button>
        </>
    );
}

describe("HeaderChatButton", () => {
    it("should be a collapsed pop-up button when closed", () => {
        render(<Harness isOpen={false} />);

        const button = screen.getByRole("button", { name: "AI Assistant" });
        expect(button).toHaveAttribute("aria-haspopup", "dialog");
        expect(button).toHaveAttribute("aria-expanded", "false");
    });

    it("should keep the test id that end-to-end tests use, whatever the name is", () => {
        render(<Harness isOpen={false} />);

        expect(screen.getByRole("button", { name: "AI Assistant" })).toHaveAttribute(
            "data-testid",
            "open_ai_assistant",
        );
    });

    it("should not repeat its name as its description", () => {
        render(<Harness isOpen={false} />);

        const button = screen.getByRole("button", { name: "AI Assistant" });
        expect(button).not.toHaveAttribute("title");
        expect(button).not.toHaveAccessibleDescription("AI Assistant");
    });

    it("should show its visual tooltip on keyboard focus without making it the description", async () => {
        render(<Harness isOpen={false} />);

        const button = screen.getByRole("button", { name: "AI Assistant" });
        act(() => button.focus());

        const tooltip = await screen.findByText("AI Assistant", { selector: "[role='tooltip']" });
        expect(tooltip).toHaveAttribute("aria-hidden", "true");
        expect(button).not.toHaveAccessibleDescription("AI Assistant");

        act(() => button.blur());
        await waitFor(() =>
            expect(screen.queryByText("AI Assistant", { selector: "[role='tooltip']" })).toBeNull(),
        );
    });

    it("should not show the tooltip while the panel is open", () => {
        render(<Harness isOpen />);

        act(() => screen.getByRole("button", { name: "AI Assistant" }).focus());

        expect(screen.queryByText("AI Assistant", { selector: "[role='tooltip']" })).toBeNull();
    });

    it("should be expanded when open", () => {
        render(<Harness isOpen />);

        expect(screen.getByRole("button", { name: "AI Assistant" })).toHaveAttribute("aria-expanded", "true");
    });

    it("should take back the focus lost by closing the panel, already collapsed", async () => {
        const { rerender } = render(<Harness isOpen />);
        screen.getByRole("textbox", { name: "Ask here" }).focus();

        rerender(<Harness isOpen={false} />);

        const button = screen.getByRole("button", { name: "AI Assistant" });
        await waitFor(() => expect(button).toHaveFocus());
        expect(button).toHaveAttribute("aria-expanded", "false");
    });

    it("should not steal the focus when it was not lost", async () => {
        const { rerender } = render(<Harness isOpen />);
        const other = screen.getByRole("button", { name: "Other" });
        other.focus();

        rerender(<Harness isOpen={false} />);

        await act(async () => {});
        expect(other).toHaveFocus();
    });

    it("should let the panel restore focus to another opener before using the fallback", async () => {
        const { rerender } = render(<Harness isOpen />);
        const other = screen.getByRole("button", { name: "Other" });
        queueMicrotask(() => other.focus());

        rerender(<Harness isOpen={false} />);

        await act(async () => {});
        expect(other).toHaveFocus();
    });

    it("should be a disclosure button, not a dialog opener, when it opens a side panel", () => {
        render(<HeaderChatButton title="AI Assistant" isOpen opensAs="panel" onClick={() => {}} />);

        const button = screen.getByRole("button", { name: "AI Assistant" });
        expect(button).not.toHaveAttribute("aria-haspopup");
        expect(button).toHaveAttribute("aria-expanded", "true");
        expect(button).toHaveAttribute("aria-controls", "gd-header-chat-panel");
    });

    it("should announce a dialog when it opens as a dialog", () => {
        render(<HeaderChatButton title="AI Assistant" isOpen opensAs="dialog" onClick={() => {}} />);

        const button = screen.getByRole("button", { name: "AI Assistant" });
        expect(button).toHaveAttribute("aria-haspopup", "dialog");
        expect(button).toHaveAttribute("aria-controls", "gd-header-chat-panel");
    });

    it("AppHeader forwards chatOpensAs to the chat button", () => {
        render(
            <IntlProvider locale="en-US" messages={{ "gs.header.ai": "AI Assistant" }} onError={() => {}}>
                <AppHeader
                    workspacePicker={null}
                    userName="Test user"
                    showChatItem
                    isChatOpen
                    chatOpensAs="panel"
                    onChatItemClick={() => {}}
                    menuItemsGroups={[]}
                    helpMenuItems={[]}
                    accountMenuItems={[]}
                />
            </IntlProvider>,
        );

        const button = screen.getByRole("button", { name: "AI Assistant" });
        expect(button).not.toHaveAttribute("aria-haspopup");
        expect(button).toHaveAttribute("aria-expanded", "true");
    });
});
