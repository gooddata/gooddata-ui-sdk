// (C) 2026 GoodData Corporation

import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { render } from "../../test/render.js";

import { AppHeader } from "./Header.js";

// stable references: AppHeader defaults these to fresh arrays, which re-run its measuring effect on each render
const NO_ITEMS: never[] = [];

describe("AppHeader AI Assistant button", () => {
    // Rendered with the real shipped en-US messages (IntlWrapper): the name comes from the message text.
    // Screen readers announce "<name>, expanded|collapsed", so the name must not describe an action.
    it.each([false, true])("has a stable name that is no action when isChatOpen=%s", (isChatOpen) => {
        render(
            <AppHeader
                workspacePicker={null}
                userName="Jane Doe"
                accountMenuItems={NO_ITEMS}
                helpMenuItems={NO_ITEMS}
                menuItemsGroups={NO_ITEMS}
                showChatItem
                isChatOpen={isChatOpen}
                onChatItemClick={() => {}}
            />,
        );

        const button = document.getElementById("gd-header-chat-button")!;
        expect(button).toHaveAttribute("aria-expanded", String(isChatOpen));
        expect(button.getAttribute("aria-label")).not.toMatch(/open|close/i);
        expect(screen.getByRole("button", { name: "AI Assistant" })).toBe(button);
        expect(button.getAttribute("aria-controls")).toBe(isChatOpen ? "gd-header-chat-panel" : null);
    });
});
