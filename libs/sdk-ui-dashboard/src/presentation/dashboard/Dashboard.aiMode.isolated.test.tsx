// (C) 2026 GoodData Corporation

import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { ReferenceRecordings } from "@gooddata/reference-workspace";
import { recordedBackend } from "@gooddata/sdk-backend-mockingbird";
import { type IDashboard, idRef } from "@gooddata/sdk-model";

import { type DashboardSaved, isDashboardSaved } from "../../model/events/dashboard.js";
import { SimpleDashboardWithReferences } from "../../tests/SimpleDashboard.test.helpers.js";
import { useSaveButtonProps } from "../topBar/buttonBar/button/saveButton/DefaultSaveButton.js";

import { Dashboard } from "./Dashboard.js";

// Keep initialization and saving real; replace only the visualization tree.
vi.mock("./components/DashboardInner.js", () => ({ DashboardInner: SaveProbe }));

function SaveProbe() {
    const { isEnabled, isVisible, onSaveClick } = useSaveButtonProps();
    return isVisible ? (
        <button disabled={!isEnabled} onClick={onSaveClick}>
            Save proposal
        </button>
    ) : null;
}

describe("public dashboard definition initialization and saving in AI mode", () => {
    it("opens an unsaved proposal without loading it by ID and persists it on Save", async () => {
        const backend = recordedBackend(ReferenceRecordings.Recordings);
        const onSaved = vi.fn<(event: DashboardSaved) => void>();
        const proposal: IDashboard = {
            ...SimpleDashboardWithReferences.dashboard,
            identifier: "unsaved-proposal",
            ref: idRef("unsaved-proposal"),
            uri: "unsaved-proposal",
            filterContext: undefined,
            layout: {
                ...SimpleDashboardWithReferences.dashboard.layout!,
                sections: SimpleDashboardWithReferences.dashboard
                    .layout!.sections.slice(1, 2)
                    .map((section) => ({ ...section, items: section.items.slice(0, 1) })),
            },
        };

        await expect(
            backend.workspace("reference-workspace").dashboards().getDashboard(proposal.ref),
        ).rejects.toThrow();

        render(
            <Dashboard
                backend={backend}
                workspace="reference-workspace"
                dashboard={proposal}
                config={{
                    aiMode: "active",
                    initialRenderMode: "edit",
                    references: SimpleDashboardWithReferences.references,
                }}
                disableThemeLoading
                eventHandlers={[{ eval: isDashboardSaved, handler: onSaved }]}
            />,
        );

        const save = await screen.findByRole("button", { name: "Save proposal" });
        expect(save).toBeEnabled();

        fireEvent.click(save);
        await waitFor(() => expect(onSaved).toHaveBeenCalledOnce());

        const { payload } = onSaved.mock.lastCall![0];
        expect(payload).toMatchObject({
            newDashboard: true,
            originalDashboardId: proposal.identifier,
            dashboard: { identifier: proposal.identifier, ref: proposal.ref, title: proposal.title },
            savedInsights: [],
        });
    });
});
