// (C) 2026 GoodData Corporation

import { type PropsWithChildren } from "react";

import { configureStore } from "@reduxjs/toolkit";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { IntlProvider } from "react-intl";
import { Provider } from "react-redux";
import { describe, expect, it, vi } from "vitest";

import { type IUserWorkspaceSettings } from "@gooddata/sdk-backend-spi";

import { en_US } from "../localization/bundles/en-US.localization-bundle.js";
import { type GenAIAgent, type IChatConversationLocal } from "../model.js";
import { chatWindowSliceReducer, setSettingsAction } from "../store/chatWindow/chatWindowSlice.js";

import { CustomizationProvider } from "./CustomizationProvider.js";
import { GenAIChatAgentDropdown, type GenAIChatAgentDropdownProps } from "./GenAIChatAgentDropdown.js";

const agents: GenAIAgent[] = [
    { id: "sales", title: "Sales", modifiedAt: "2026-01-01T00:00:00Z" },
    { id: "support", title: "Support", modifiedAt: "2026-02-01T00:00:00Z" },
];
const conversations: IChatConversationLocal[] = [
    {
        id: "previous",
        localId: "previous",
        agentId: "sales",
        createdAt: "2026-01-01T00:00:00Z",
        updatedAt: "2026-01-01T00:00:00Z",
    },
];
const messages = Object.fromEntries(Object.entries(en_US).map(([id, message]) => [id, message.text]));

function renderDropdown(
    overrides: Partial<GenAIChatAgentDropdownProps> = {},
    { isReasoningEnabled = false }: { isReasoningEnabled?: boolean } = {},
) {
    const store = configureStore({ reducer: { chatWindow: chatWindowSliceReducer } });
    if (isReasoningEnabled) {
        store.dispatch(
            setSettingsAction({ settings: { enableGenAiReasoningEffort: true } as IUserWorkspaceSettings }),
        );
    }
    const onSelectAgent = vi.fn();
    const props = { agents, onSelectAgent, ...overrides };
    function Wrapper({ children }: PropsWithChildren) {
        return (
            <Provider store={store}>
                <IntlProvider locale="en" messages={messages}>
                    <CustomizationProvider>{children}</CustomizationProvider>
                </IntlProvider>
            </Provider>
        );
    }
    const { rerender } = render(<GenAIChatAgentDropdown {...props} />, { wrapper: Wrapper });
    return {
        onSelectAgent,
        rerender: (updates: Partial<GenAIChatAgentDropdownProps>) =>
            rerender(<GenAIChatAgentDropdown {...props} {...updates} />),
    };
}

describe("GenAIChatAgentDropdown selection", () => {
    it.each<{
        name: string;
        props: Partial<GenAIChatAgentDropdownProps>;
        updates: string[];
        label?: string;
    }>([
        {
            name: "prefers the available conversation agent",
            props: { conversationAgentId: "sales", selectedAgentId: "support" },
            updates: ["sales"],
            label: "Sales",
        },
        {
            name: "does not synchronize an already selected conversation agent",
            props: { conversationAgentId: "sales", selectedAgentId: "sales" },
            updates: [],
            label: "Sales",
        },
        {
            name: "reaffirms a valid selection for an unavailable conversation agent",
            props: { conversationAgentId: "retired", selectedAgentId: "sales" },
            updates: ["sales"],
            label: "Sales",
        },
        {
            name: "defaults when both candidates are unavailable",
            props: { conversationAgentId: "retired", selectedAgentId: "missing" },
            updates: ["support"],
        },
        {
            name: "keeps an available selection without a conversation",
            props: { selectedAgentId: "sales" },
            updates: [],
            label: "Sales",
        },
        { name: "defaults before conversations load", props: {}, updates: ["support"] },
        {
            name: "consults available conversation history for a default",
            props: { selectedAgentId: "missing", conversations },
            updates: ["sales"],
        },
        {
            name: "prefers last-used metadata over conversation history",
            props: {
                agents: [agents[0], { ...agents[1], lastUsedAt: "2026-03-01T00:00:00Z" }],
                conversations,
            },
            updates: ["support"],
        },
        {
            name: "does nothing without available agents",
            props: { agents: [], conversationAgentId: "sales", selectedAgentId: "support" },
            updates: [],
        },
        {
            name: "uses an explicit display selection without changing reconciliation",
            props: { effectiveSelectedAgentId: "support", conversationAgentId: "sales" },
            updates: ["sales"],
            label: "Support",
        },
    ])("$name", ({ props, updates, label }) => {
        const { onSelectAgent } = renderDropdown(props);

        expect(onSelectAgent.mock.calls).toEqual(updates.map((id) => [id]));
        const trigger = screen.getByTestId("agent_dropdown_button");
        expect(trigger.textContent).toBe(label ?? "Agents");
    });

    it("selects a default when agents arrive and stops once the selection is synchronized", () => {
        const { onSelectAgent, rerender } = renderDropdown({ agents: [] });
        expect(onSelectAgent).not.toHaveBeenCalled();

        rerender({ agents });
        expect(onSelectAgent).toHaveBeenCalledExactlyOnceWith("support");

        rerender({ agents, selectedAgentId: "support", conversations });
        expect(onSelectAgent).toHaveBeenCalledTimes(1);
        expect(screen.getByTestId("agent_dropdown_button")).toHaveTextContent("Support");
    });

    it("keeps the existing re-synchronization for an unavailable conversation on history updates", () => {
        const { onSelectAgent, rerender } = renderDropdown({
            conversationAgentId: "retired",
            selectedAgentId: "sales",
        });

        rerender({ conversations });

        expect(onSelectAgent.mock.calls).toEqual([["sales"], ["sales"]]);
    });

    it.each([{ isDisabled: true }, { isLoading: true }])(
        "keeps synchronization active with a disabled trigger: %j",
        (props) => {
            const { onSelectAgent } = renderDropdown(props);

            expect(screen.getByTestId("agent_dropdown_button")).toHaveAttribute("aria-disabled", "true");
            expect(onSelectAgent).toHaveBeenCalledExactlyOnceWith("support");
        },
    );

    it("marks an explicit user selection as a change event", async () => {
        const { onSelectAgent } = renderDropdown({ selectedAgentId: "sales" });

        fireEvent.click(screen.getByTestId("agent_dropdown_button"));
        fireEvent.click(await screen.findByRole("menuitemradio", { name: "Support" }));

        expect(onSelectAgent).toHaveBeenCalledExactlyOnceWith("support", { showChangeEvent: true });
    });
});

describe("GenAIChatAgentDropdown trigger name", () => {
    function visibleText(): string {
        const label = screen.getByTestId("agent_dropdown_button-label").textContent ?? "";
        const badge = screen.queryByTestId("agent_dropdown_button-badge")?.textContent;
        return badge ? `${label} ${badge}` : label;
    }

    it("starts with the agent the button shows", () => {
        renderDropdown({ selectedAgentId: "sales" });

        expect(visibleText()).toBe("Sales");
        expect(screen.getByTestId("agent_dropdown_button")).toHaveAccessibleName("Sales, choose agent");
    });

    it("starts with the agent and the reasoning effort the button shows", () => {
        renderDropdown({ selectedAgentId: "sales", selectedEffort: "MEDIUM" }, { isReasoningEnabled: true });

        expect(visibleText()).toBe("Sales Thinking");
        expect(screen.getByTestId("agent_dropdown_button")).toHaveAccessibleName(
            "Sales Thinking, choose agent and reasoning effort",
        );
    });
});

describe("GenAIChatAgentDropdown reasoning menu item", () => {
    async function renderWithReasoning() {
        const onSelectEffort = vi.fn();
        renderDropdown(
            { selectedAgentId: "sales", selectedEffort: "MEDIUM", onSelectEffort },
            { isReasoningEnabled: true },
        );
        fireEvent.click(screen.getByTestId("agent_dropdown_button"));
        const menu = await screen.findByRole("menu");
        return { menu, onSelectEffort };
    }

    function focusReasoning(menu: HTMLElement) {
        fireEvent.keyDown(menu, { key: "End", code: "End" });
    }

    it("makes the reasoning row a menuitem with a submenu that aria-activedescendant points to", async () => {
        const { menu } = await renderWithReasoning();
        focusReasoning(menu);

        const activeId = menu.getAttribute("aria-activedescendant");
        expect(activeId).toBeTruthy();
        const active = document.getElementById(activeId!);
        expect(active).not.toBeNull();
        expect(active).toHaveAttribute("role", "menuitem");
        expect(active).toHaveAttribute("aria-haspopup", "menu");
        expect(
            within(menu).getByRole("menuitem", { name: "Reasoning effort: Thinking." }),
        ).toBeInTheDocument();
    });

    function press(menu: HTMLElement, key: string) {
        fireEvent.keyDown(menu, { key, code: key });
    }

    it.each(["Enter", "ArrowRight"])("opens Quick and Thinking as menuitemradio on %s", async (key) => {
        const { menu } = await renderWithReasoning();
        focusReasoning(menu);
        press(menu, key);

        expect(screen.queryByTestId("agent_dropdown_menu")).not.toBeNull();
        expect(screen.getByRole("menuitemradio", { name: /Thinking/ })).toHaveAttribute(
            "aria-checked",
            "true",
        );
        expect(screen.getByRole("menuitemradio", { name: /Quick/ })).toHaveAttribute("aria-checked", "false");
        expect(screen.getByRole("button", { name: "Back" })).toBeInTheDocument();
        expect(screen.getByText("Reasoning effort")).toBeInTheDocument();
        expect(screen.queryByRole("menuitemradio", { name: "Sales" })).toBeNull();
    });

    it("selects an effort with the keyboard", async () => {
        const { menu, onSelectEffort } = await renderWithReasoning();
        focusReasoning(menu);
        press(menu, "ArrowRight");
        press(menu, "Enter");

        expect(onSelectEffort).toHaveBeenCalledExactlyOnceWith("LOW");
        await waitFor(() => expect(screen.queryByTestId("agent_dropdown_menu")).toBeNull());
    });

    it("returns to Reasoning with ArrowLeft and with Back", async () => {
        const { menu } = await renderWithReasoning();
        focusReasoning(menu);
        press(menu, "ArrowRight");
        press(menu, "ArrowLeft");

        const reasoningId = screen
            .getByRole("menuitem", { name: "Reasoning effort: Thinking." })
            .getAttribute("id");
        expect(reasoningId).toBeTruthy();
        expect(menu.getAttribute("aria-activedescendant")).toBe(reasoningId);

        press(menu, "ArrowRight");
        fireEvent.click(screen.getByRole("button", { name: "Back" }));

        const backMenu = screen.getByRole("menu");
        expect(backMenu.getAttribute("aria-activedescendant")).toBe(reasoningId);
        expect(document.activeElement).toBe(backMenu);
    });

    it("goes back on Escape in the submenu and closes and focuses the trigger on the top level", async () => {
        const { menu } = await renderWithReasoning();
        focusReasoning(menu);
        press(menu, "ArrowRight");
        press(menu, "Escape");

        const reasoningId = screen
            .getByRole("menuitem", { name: "Reasoning effort: Thinking." })
            .getAttribute("id");
        expect(menu.getAttribute("aria-activedescendant")).toBe(reasoningId);
        expect(screen.queryByTestId("agent_dropdown_menu")).not.toBeNull();

        press(menu, "Escape");
        await waitFor(() => expect(screen.queryByTestId("agent_dropdown_menu")).toBeNull());
        await waitFor(() => expect(document.activeElement).toBe(screen.getByTestId("agent_dropdown_button")));
    });

    it("goes back on Escape while the Back button has focus, without closing the popover", async () => {
        const { menu } = await renderWithReasoning();
        focusReasoning(menu);
        press(menu, "ArrowRight");

        const back = screen.getByRole("button", { name: "Back" });
        back.focus();
        expect(document.activeElement).toBe(back);
        press(back, "Escape");

        const reasoningId = screen
            .getByRole("menuitem", { name: "Reasoning effort: Thinking." })
            .getAttribute("id");
        const backMenu = screen.getByRole("menu");
        expect(backMenu.getAttribute("aria-activedescendant")).toBe(reasoningId);
        expect(document.activeElement).toBe(backMenu);
        expect(screen.queryByTestId("agent_dropdown_menu")).not.toBeNull();
    });

    it("keeps the option descriptions for screen readers", async () => {
        const { menu } = await renderWithReasoning();
        focusReasoning(menu);
        press(menu, "ArrowRight");

        expect(screen.getByRole("menuitemradio", { name: /Quick/ })).toHaveTextContent(
            "Fast answers for everyday questions like finding and building visualizations.",
        );
    });

    it("has no role=none wrapper or nested button inside the menu", async () => {
        const { menu } = await renderWithReasoning();
        expect(menu.querySelector('[role="none"]')).toBeNull();
        expect(menu.querySelector("button")).toBeNull();
    });
});
