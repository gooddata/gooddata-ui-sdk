// (C) 2026 GoodData Corporation

// @vitest-environment happy-dom

import { act } from "react";

import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { dummyBackend } from "@gooddata/sdk-backend-mockingbird";
import type { DashboardSelector, DashboardState } from "@gooddata/sdk-ui-dashboard";
import type { GenAIAssistantProps } from "@gooddata/sdk-ui-gen-ai";

import { setContext } from "../context.js";
import {
    DASHBOARD_STATE,
    type IDashboardSource,
    notifyDashboardSourceChanged,
    registerDashboardSource,
    unregisterDashboardSource,
} from "../dashboardSources.js";

import { GenAIAssistant } from "./GenAiAssistant.js";
import { GenAiProvider } from "./GenAiProvider.js";

type FakeState = {
    loading: { loading: boolean; result?: boolean };
    title: string;
    actions: number;
};

type AssistantRender = {
    dashboardSelector: GenAIAssistantProps["dashboardSelector"];
    title: string | undefined;
};

const selectTitle: DashboardSelector<string> = (state) => (state as unknown as FakeState).title;

const { assistantRender } = vi.hoisted(() => ({
    assistantRender: vi.fn<(props: GenAIAssistantProps) => void>(),
}));

vi.mock("@gooddata/sdk-ui-gen-ai", () => ({
    GenAIAssistant: (props: GenAIAssistantProps) => {
        assistantRender(props);
        return null;
    },
    GenAiStore: () => null,
}));

class FakeDashboard extends HTMLElement implements IDashboardSource {
    private state: FakeState | undefined;

    connectedCallback() {
        registerDashboardSource(this);
    }

    disconnectedCallback() {
        unregisterDashboardSource(this);
    }

    [DASHBOARD_STATE]() {
        return this.state as unknown as DashboardState | undefined;
    }

    setState(state: Partial<FakeState> | undefined) {
        this.state = state && {
            loading: { loading: false, result: true },
            title: "Sales",
            actions: (this.state?.actions ?? 0) + 1,
            ...state,
        };
        notifyDashboardSourceChanged();
    }
}

type ActEnvironmentHost = typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean };

async function actAndFlush(callback: () => void) {
    await act(async () => {
        callback();
        for (let i = 0; i < 10; i += 1) {
            await Promise.resolve();
        }
        await vi.dynamicImportSettled();
    });
}

function createDashboard(id: string, state?: Partial<FakeState>) {
    const dashboard = document.createElement("fake-dashboard") as FakeDashboard;
    dashboard.id = id;
    if (state) {
        dashboard.setState(state);
    }
    return dashboard;
}

function createAssistant(dashboardSource?: string, workspace = "workspace", tag = "gd-ai-assistant") {
    const assistant = document.createElement(tag) as HTMLElement & { onDispatcher?: () => void };
    assistant.setAttribute("workspace", workspace);
    if (dashboardSource !== undefined) {
        assistant.setAttribute("dashboard-source", dashboardSource);
    }
    return assistant;
}

describe("AI web component dashboard source", () => {
    let previousActEnvironment: boolean | undefined;
    let renders: Record<string, AssistantRender[]>;

    const rendersOf = (workspace = "workspace") => renders[workspace] ?? [];
    const lastRender = (workspace = "workspace") => rendersOf(workspace).at(-1);

    beforeAll(async () => {
        // Load the dashboard SDK during setup, outside the first test's act() and timeout.
        await import("./internal/DashboardLinkedAssistant.js");

        class GenAIChat extends GenAIAssistant {}

        customElements.define("fake-dashboard", FakeDashboard);
        customElements.define("gd-ai-assistant", GenAIAssistant);
        customElements.define("gd-ai-chat", GenAIChat);
        customElements.define("gd-ai-provider", GenAiProvider);
    });

    beforeEach(() => {
        previousActEnvironment = (globalThis as ActEnvironmentHost).IS_REACT_ACT_ENVIRONMENT;
        (globalThis as ActEnvironmentHost).IS_REACT_ACT_ENVIRONMENT = true;
        vi.clearAllMocks();
        renders = {};
        // Reads the title on every render, as the assistant reads the dashboard to build its context
        assistantRender.mockImplementation(({ dashboardSelector, workspace = "" }) => {
            (renders[workspace] ??= []).push({ dashboardSelector, title: dashboardSelector?.(selectTitle) });
        });
        setContext({ backend: dummyBackend(), workspaceId: "workspace" });
    });

    afterEach(async () => {
        await actAndFlush(() => document.body.replaceChildren());
        (globalThis as ActEnvironmentHost).IS_REACT_ACT_ENVIRONMENT = previousActEnvironment;
    });

    it("leaves the selector undefined without the attribute", async () => {
        await actAndFlush(() => document.body.append(createDashboard("sales", {}), createAssistant()));

        expect(rendersOf()).not.toHaveLength(0);
        expect(lastRender()?.dashboardSelector).toBeUndefined();
    });

    it("passes null while no dashboard with the id is connected", async () => {
        await actAndFlush(() => document.body.append(createDashboard("fraud", {}), createAssistant("sales")));

        expect(lastRender()?.dashboardSelector).toBeNull();
    });

    it("passes null until the dashboard is loaded", async () => {
        const dashboard = createDashboard("sales");
        await actAndFlush(() => document.body.append(dashboard, createAssistant("sales")));
        expect(lastRender()?.dashboardSelector).toBeNull();

        await actAndFlush(() => dashboard.setState({ loading: { loading: true } }));
        expect(lastRender()?.dashboardSelector).toBeNull();

        await actAndFlush(() => dashboard.setState({}));
        expect(lastRender()?.title).toBe("Sales");

        await actAndFlush(() => dashboard.setState({ loading: { loading: true, result: true } }));
        expect(lastRender()?.dashboardSelector).toBeNull();
    });

    it("links to a dashboard that connects later", async () => {
        await actAndFlush(() => document.body.append(createAssistant("sales")));
        expect(lastRender()?.dashboardSelector).toBeNull();

        await actAndFlush(() => document.body.append(createDashboard("sales", {})));

        expect(lastRender()?.title).toBe("Sales");
    });

    it.each(["gd-ai-assistant", "gd-ai-chat"])(
        "gives %s the loaded dashboard without a null render first",
        async (tag) => {
            await actAndFlush(() => document.body.append(createDashboard("sales", {})));
            await actAndFlush(() => document.body.append(createAssistant("sales", "workspace", tag)));

            expect(rendersOf().map((render) => render.title)).not.toContain(undefined);
            expect(lastRender()?.title).toBe("Sales");
        },
    );

    it("renders the assistant once per dashboard state without re-creating its other props", async () => {
        const dashboard = createDashboard("sales", {});
        const assistant = createAssistant("sales");
        const onDispatcher = vi.fn();
        assistant.onDispatcher = onDispatcher;
        await actAndFlush(() => document.body.append(dashboard, assistant));
        const renderCount = rendersOf().length;
        const dispatcherProp = assistantRender.mock.lastCall?.[0].onDispatcher;

        await actAndFlush(() => notifyDashboardSourceChanged());

        expect(rendersOf()).toHaveLength(renderCount);

        await actAndFlush(() => dashboard.setState({ title: "Fraud" }));

        expect(rendersOf()).toHaveLength(renderCount + 1);
        expect(lastRender()?.title).toBe("Fraud");
        expect(assistantRender.mock.lastCall?.[0].onDispatcher).toBe(dispatcherProp);
    });

    it("looks at the dashboard once for a burst of notifications", async () => {
        const dashboard = createDashboard("sales", {});
        await actAndFlush(() => document.body.append(dashboard, createAssistant("sales")));
        const renderCount = rendersOf().length;

        await actAndFlush(() => {
            dashboard.setState({ title: "Fraud" });
            dashboard.setState({ title: "Risk" });
            dashboard.setState({ title: "Churn" });
        });

        expect(rendersOf()).toHaveLength(renderCount + 1);
        expect(lastRender()?.title).toBe("Churn");
    });

    it("clears when the dashboard is removed and links to a new element with the same id", async () => {
        const dashboard = createDashboard("sales", {});
        await actAndFlush(() => document.body.append(dashboard, createAssistant("sales")));

        await actAndFlush(() => dashboard.remove());
        expect(lastRender()?.dashboardSelector).toBeNull();

        await actAndFlush(() => document.body.append(createDashboard("sales", { title: "Fraud" })));
        expect(lastRender()?.title).toBe("Fraud");
    });

    it("prefers the newer of two connected dashboards with the same id", async () => {
        const older = createDashboard("sales", {});
        await actAndFlush(() => document.body.append(older, createAssistant("sales")));

        await actAndFlush(() => document.body.append(createDashboard("sales", { title: "Fraud" })));
        expect(lastRender()?.title).toBe("Fraud");

        await actAndFlush(() => older.remove());
        expect(lastRender()?.title).toBe("Fraud");
    });

    it("follows changes of the attribute", async () => {
        const assistant = createAssistant("sales");
        await actAndFlush(() =>
            document.body.append(
                createDashboard("sales", {}),
                createDashboard("fraud", { title: "Fraud" }),
                assistant,
            ),
        );
        expect(lastRender()?.title).toBe("Sales");

        await actAndFlush(() => assistant.setAttribute("dashboard-source", "fraud"));
        expect(lastRender()?.title).toBe("Fraud");

        await actAndFlush(() => assistant.removeAttribute("dashboard-source"));
        expect(lastRender()?.dashboardSelector).toBeUndefined();
    });

    it("stops listening when the assistant is removed", async () => {
        const dashboard = createDashboard("sales", {});
        const assistant = createAssistant("sales");
        await actAndFlush(() => document.body.append(dashboard, assistant));
        await actAndFlush(() => assistant.remove());
        const renderCount = rendersOf().length;

        await actAndFlush(() => dashboard.setState({ title: "Fraud" }));

        expect(rendersOf()).toHaveLength(renderCount);
    });

    it("keeps two assistants on two dashboards apart", async () => {
        const sales = createDashboard("sales", {});
        await actAndFlush(() =>
            document.body.append(
                sales,
                createDashboard("fraud", { title: "Fraud" }),
                createAssistant("sales", "first"),
                createAssistant("fraud", "second"),
            ),
        );
        expect(lastRender("first")?.title).toBe("Sales");
        expect(lastRender("second")?.title).toBe("Fraud");
        const secondRenderCount = rendersOf("second").length;

        await actAndFlush(() => sales.setState({ title: "Risk" }));

        expect(lastRender("first")?.title).toBe("Risk");
        expect(rendersOf("second")).toHaveLength(secondRenderCount);
    });

    it("links an assistant inside a provider", async () => {
        const provider = document.createElement("gd-ai-provider");
        provider.append(createAssistant("sales"));
        await actAndFlush(() => document.body.append(createDashboard("sales", {}), provider));

        expect(lastRender()?.title).toBe("Sales");
    });
});
