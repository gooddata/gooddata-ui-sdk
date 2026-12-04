// (C) 2026 GoodData Corporation

import { render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { dummyBackend } from "@gooddata/sdk-backend-base";
import { idRef, uriRef } from "@gooddata/sdk-model";

import { SimpleDashboardWithReferences } from "../../tests/SimpleDashboard.test.helpers.js";

import { DashboardRenderer } from "./components/DashboardRenderer.js";
import { Dashboard } from "./Dashboard.js";

vi.mock("./components/DashboardRenderer.js", () => ({ DashboardRenderer: vi.fn(() => null) }));

const proposal = {
    ...SimpleDashboardWithReferences.dashboard,
    identifier: "unsaved-proposal",
    ref: idRef("unsaved-proposal"),
};

function renderedProps() {
    return vi.mocked(DashboardRenderer).mock.calls.at(-1)![0];
}

describe("Dashboard AI proposals", () => {
    it.each(["generating", "waiting", "building", "active", undefined, null] as const)(
        "uses snapshot initialization only when AI mode is enabled (%s), without mutating props",
        (aiMode) => {
            const config = Object.freeze({
                aiMode,
                initialRenderMode: "edit" as const,
                references: SimpleDashboardWithReferences.references,
            });
            const props = Object.freeze({ backend: dummyBackend(), dashboard: proposal, config });
            render(<Dashboard {...props} />);

            expect(renderedProps().dashboard).toBe(proposal);
            expect(renderedProps().persistedDashboard).toBe(aiMode ? proposal : undefined);
            expect(renderedProps().config).toBe(config);
        },
    );

    it.each([undefined, "saved-dashboard", idRef("saved-dashboard"), uriRef("/saved-dashboard")])(
        "does not treat a dashboard reference as a snapshot in AI mode (%s)",
        (dashboard) => {
            render(
                <Dashboard backend={dummyBackend()} dashboard={dashboard} config={{ aiMode: "active" }} />,
            );

            expect(renderedProps().dashboard).toBe(dashboard);
            expect(renderedProps().persistedDashboard).toBeUndefined();
        },
    );

    it("preserves an internal persisted baseline override", () => {
        const baseline = SimpleDashboardWithReferences.dashboard;
        render(
            <Dashboard
                backend={dummyBackend()}
                dashboard={proposal}
                config={{ aiMode: "active" }}
                persistedDashboard={baseline}
            />,
        );

        expect(renderedProps().dashboard).toBe(proposal);
        expect(renderedProps().persistedDashboard).toBe(baseline);
    });

    it("updates proposal snapshots and restores regular loading when AI mode is disabled", () => {
        const backend = dummyBackend();
        const { rerender } = render(
            <Dashboard backend={backend} dashboard={proposal} config={{ aiMode: "active" }} />,
        );
        const nextProposal = { ...proposal, title: "Updated proposal" };
        rerender(<Dashboard backend={backend} dashboard={nextProposal} config={{ aiMode: "active" }} />);

        expect(renderedProps().dashboard).toBe(nextProposal);
        expect(renderedProps().persistedDashboard).toBe(nextProposal);

        rerender(<Dashboard backend={backend} dashboard={nextProposal} />);

        expect(renderedProps().dashboard).toBe(nextProposal);
        expect(renderedProps().persistedDashboard).toBeUndefined();
        expect(renderedProps().config).toBeUndefined();
    });
});
