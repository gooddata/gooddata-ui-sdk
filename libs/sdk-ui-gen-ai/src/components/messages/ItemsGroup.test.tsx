// (C) 2026 GoodData Corporation

import { type ReactElement } from "react";

import { act, fireEvent, render, screen } from "@testing-library/react";
import { IntlProvider } from "react-intl";
import { beforeAll, describe, expect, it, vi } from "vitest";

import { makeAssistantItem, makeUserItem } from "../../model.js";
import { type IChatMessagesGroup } from "../utils/groupUtility.js";

import { ItemsGroup } from "./ItemsGroup.js";

describe("ItemsGroup", () => {
    beforeAll(() => {
        Element.prototype.animate = vi.fn().mockReturnValue({
            finished: Promise.resolve(),
            cancel: vi.fn(),
        });
    });

    const renderWithIntl = (ui: ReactElement) => {
        return render(
            <IntlProvider
                locale="en"
                messages={{
                    "gd.gen-ai.state.thinking": "Thinking",
                    "gd.gen-ai.routing.thinking-process": "Thinking process",
                    "gd.gen-ai.state.seconds": "s",
                    "gd.gen-ai.state.minutes": "m",
                    "gd.gen-ai.state.stopped": "Stopped",
                }}
            >
                {ui}
            </IntlProvider>,
        );
    };

    it("should render system group by just returning children", () => {
        const group: IChatMessagesGroup = {
            type: "system",
            messages: [],
        };
        renderWithIntl(
            <ItemsGroup group={group}>
                <div data-testid="system-content">System Content</div>
            </ItemsGroup>,
        );

        expect(screen.getByTestId("system-content")).toBeDefined();
    });

    it("shows Stopped outside the collapsed partial reasoning", () => {
        const summary = "Partial reasoning";
        const group: IChatMessagesGroup = {
            type: "reasoning",
            messages: [{ ...makeAssistantItem({ type: "reasoning", summary }), cancelled: true }],
        };
        renderWithIntl(
            <ItemsGroup group={group}>
                <div>Partial reasoning</div>
            </ItemsGroup>,
        );

        expect(screen.getByRole("status")).toHaveTextContent("Stopped");
        expect(screen.queryByTestId("gen-ai-reasoning-group-content")).not.toBeInTheDocument();
        fireEvent.click(screen.getByRole("button", { name: "Thinking process" }));
        expect(screen.getByTestId("gen-ai-reasoning-group-content")).toHaveTextContent(summary);
        expect(screen.getByTestId("gen-ai-reasoning-group-content")).toHaveAttribute("aria-live", "off");
        expect(screen.getAllByRole("status")).toHaveLength(1);
    });

    it("shows Stopped for empty reasoning without an expand control", () => {
        const group: IChatMessagesGroup = {
            type: "reasoning",
            messages: [{ ...makeAssistantItem({ type: "reasoning", summary: "" }), cancelled: true }],
        };
        renderWithIntl(
            <ItemsGroup group={group}>
                <div>Partial reasoning</div>
            </ItemsGroup>,
        );

        expect(screen.getByRole("status")).toHaveTextContent("Stopped");
        expect(screen.queryByTestId("gen-ai-reasoning-group-content")).not.toBeInTheDocument();
        expect(screen.queryByRole("button")).not.toBeInTheDocument();
    });

    it("keeps normally completed empty reasoning hidden", () => {
        const group: IChatMessagesGroup = {
            type: "reasoning",
            messages: [{ ...makeAssistantItem(), complete: true }],
        };
        const { container } = renderWithIntl(
            <ItemsGroup group={group}>
                <div>Reasoning</div>
            </ItemsGroup>,
        );
        expect(container).toBeEmptyDOMElement();
    });

    it("keeps the user's own message out of the log announcements, but readable", () => {
        const group: IChatMessagesGroup = {
            type: "user",
            messages: [makeUserItem({ type: "text", text: "Which dashboards are here?" })],
        };
        const { container } = renderWithIntl(
            <ItemsGroup group={group}>
                <div>Which dashboards are here?</div>
            </ItemsGroup>,
        );

        const userGroup = container.firstElementChild;
        expect(userGroup).toHaveAttribute("aria-live", "off");
        expect(userGroup).not.toHaveAttribute("aria-hidden");
        expect(userGroup).toHaveTextContent("Which dashboards are here?");
    });

    it("leaves the assistant's messages to the log announcements", () => {
        const group: IChatMessagesGroup = {
            type: "assistant",
            messages: [makeAssistantItem({ type: "text", text: "Found 3 dashboards." }, "a1", true)],
        };
        const { container } = renderWithIntl(
            <ItemsGroup group={group}>
                <div>Found 3 dashboards.</div>
            </ItemsGroup>,
        );

        expect(container.querySelector("[aria-live]")).toBeNull();
    });

    it("should render reasoning group with animated headings", async () => {
        const group: IChatMessagesGroup = {
            type: "reasoning",
            messages: [
                {
                    id: "1",
                    role: "assistant",
                    content: { type: "reasoning", summary: "# Heading 1\nContent 1" },
                    createdAt: Date.now(),
                    type: "item",
                    replyTo: "1",
                    responseId: "1",
                    localId: "1",
                },
            ],
        };

        const { rerender } = renderWithIntl(
            <ItemsGroup group={group}>
                <div>Reasoning Content</div>
            </ItemsGroup>,
        );

        expect(screen.getByText("Heading 1...")).toBeDefined();

        const updatedGroup: IChatMessagesGroup = {
            ...group,
            messages: [
                ...group.messages,
                {
                    id: "2",
                    role: "assistant",
                    content: { type: "reasoning", summary: "# Heading 2\nContent 2" },
                    createdAt: Date.now() + 1000,
                    type: "item",
                    replyTo: "1",
                    responseId: "1",
                    localId: "1",
                },
            ],
        };

        await act(async () => {
            rerender(
                <IntlProvider
                    locale="en"
                    messages={{
                        "gd.gen-ai.state.thinking": "Thinking",
                        "gd.gen-ai.routing.thinking-process": "Thinking process",
                    }}
                >
                    <ItemsGroup group={updatedGroup}>
                        <div>Reasoning Content</div>
                    </ItemsGroup>
                </IntlProvider>,
            );
        });

        expect(screen.getByText("Heading 1...")).toBeDefined();
        expect(screen.getByText("Heading 2...")).toBeDefined();

        // Simulate animation end for the old heading
        const oldHeading = screen.getByText("Heading 1...");
        await act(async () => {
            oldHeading.dispatchEvent(new Event("animationend", { bubbles: true }));
        });

        expect(screen.queryByText("Heading 1...")).toBeNull();
        expect(screen.getByText("Heading 2...")).toBeDefined();
    });

    it("should drop the reasoning live region once the group completes", () => {
        const group: IChatMessagesGroup = {
            type: "reasoning",
            messages: [
                {
                    id: "1",
                    role: "assistant",
                    content: { type: "reasoning", summary: "# Heading 1\nContent 1" },
                    createdAt: Date.now(),
                    type: "item",
                    replyTo: "1",
                    responseId: "1",
                    localId: "1",
                    complete: true,
                },
            ],
        };

        const { container } = renderWithIntl(
            <ItemsGroup group={group}>
                <div>Reasoning Content</div>
            </ItemsGroup>,
        );

        expect(container.querySelector("[aria-live]")).toBeNull();
    });

    it("keeps displaying the formatted reasoning group duration including tool activity", () => {
        const previousGroup: IChatMessagesGroup = {
            type: "user",
            messages: [{ ...makeUserItem(), createdAt: 1000 }],
        };
        const group: IChatMessagesGroup = {
            type: "reasoning",
            messages: [
                {
                    ...makeAssistantItem({ type: "reasoning", summary: "Thinking" }, "reasoning", true),
                    createdAt: 1350,
                },
                {
                    ...makeAssistantItem(
                        { type: "toolResult", callId: "tool-1", result: "Done" },
                        "tool",
                        true,
                    ),
                    createdAt: 2750,
                },
            ],
        };

        renderWithIntl(
            <ItemsGroup previousGroup={previousGroup} group={group}>
                <div>Reasoning Content</div>
            </ItemsGroup>,
        );

        expect(screen.getByText("2s")).toBeInTheDocument();
    });
});
