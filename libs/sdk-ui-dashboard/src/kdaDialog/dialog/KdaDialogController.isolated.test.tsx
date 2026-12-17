// (C) 2026 GoodData Corporation

import { type ReactNode, useState } from "react";

import { render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { RawIntlProvider } from "react-intl";
import { afterEach, describe, expect, it, vi } from "vitest";

import { createInternalIntl } from "../../presentation/localization/createInternalIntl.js";
import { type IKdaState } from "../internalTypes.js";
import { type IKdaDefinition } from "../types.js";

import { KdaDialogController } from "./KdaDialogController.js";

vi.mock("./hooks/useChangeAnalysis.js", () => ({ useChangeAnalysis: () => undefined }));
vi.mock("./hooks/useValidAttributes.js", () => ({ useValidAttributes: () => undefined }));
vi.mock("../../model/react/DashboardStoreProvider.js", async (importOriginal) => ({
    ...(await importOriginal<typeof import("../../model/react/DashboardStoreProvider.js")>()),
    useDashboardSelector: () => false,
}));
vi.mock("../composition/MetricsBar.js", () => ({ MetricsBar: () => null }));
vi.mock("../composition/FiltersBar.js", () => ({ FiltersBar: () => null }));
vi.mock("../components/KdaContent.js", () => ({ KdaContent: () => null }));
vi.mock("../components/KdaFooter.js", () => ({ KdaFooter: () => null }));

const mockState = vi.hoisted(() => ({ isMinimized: true }));

vi.mock("../providers/Kda.js", async () => {
    const { KdaStateProvider: Provider } = await import("../providers/KdaState.js");
    return {
        KdaProvider: ({ children }: { children: ReactNode }) => (
            <Provider
                value={
                    {
                        isMinimized: mockState.isMinimized,
                        definitionStatus: "success",
                        relevantStatus: "success",
                        itemsStatus: "success",
                        selectedStatus: "success",
                        definition: { metric: { measure: { title: "Sum of Activity (Date)" } } },
                    } as unknown as Partial<IKdaState>
                }
            >
                {children}
            </Provider>
        ),
    };
});

const defA = { id: "a" } as unknown as IKdaDefinition;
const defB = { id: "b" } as unknown as IKdaDefinition;

// Mimics the host: the requested definition follows the controller's onRequestedDefinitionChange calls
function Host({ requested }: { requested: IKdaDefinition }) {
    const [definition, setDefinition] = useState<IKdaDefinition | undefined>(requested);
    const [lastProp, setLastProp] = useState(requested);
    if (lastProp !== requested) {
        setLastProp(requested);
        setDefinition(requested);
    }
    return (
        <KdaDialogController
            requestedDefinition={definition}
            onRequestedDefinitionChange={setDefinition}
            onClose={() => undefined}
        />
    );
}

function tree(requested: IKdaDefinition) {
    return (
        <RawIntlProvider value={createInternalIntl()}>
            <Host requested={requested} />
        </RawIntlProvider>
    );
}

async function openReplaceConfirmation(minimized: boolean) {
    mockState.isMinimized = minimized;
    const view = render(tree(defA));
    await screen.findByTestId(minimized ? "kda-dialog-minimized" : "kda-dialog-expanded");
    view.rerender(tree(defB));
    await screen.findByRole("button", { name: "Stay" });
    return view;
}

function expectFocusInDialog(testId: string) {
    return waitFor(() => {
        const dialog = screen.getByTestId(testId);
        expect(document.activeElement).not.toBe(document.body);
        expect(dialog).toContainElement(document.activeElement as HTMLElement);
    });
}

describe("KdaDialogController replace confirmation focus", () => {
    afterEach(() => {
        document.body.innerHTML = "";
    });

    it("minimized: Stay moves focus to the Open button", async () => {
        await openReplaceConfirmation(true);
        await userEvent.click(screen.getByRole("button", { name: "Stay" }));
        await waitFor(() => expect(screen.getByTestId("open")).toHaveFocus());
        expect(document.activeElement).not.toBe(document.body);
    });

    it("minimized: Escape in the confirmation moves focus to the Open button", async () => {
        await openReplaceConfirmation(true);
        await userEvent.keyboard("{Escape}");
        await waitFor(() => expect(screen.getByTestId("open")).toHaveFocus());
    });

    it("minimized: Run anyway moves focus to the toggle button", async () => {
        await openReplaceConfirmation(true);
        await userEvent.click(screen.getByTestId("run_anyway"));
        await expectFocusInDialog("kda-dialog-minimized");
        expect(document.activeElement?.tagName).toBe("BUTTON");
    });

    it("expanded: Stay keeps focus inside the dialog", async () => {
        await openReplaceConfirmation(false);
        await userEvent.click(screen.getByRole("button", { name: "Stay" }));
        await expectFocusInDialog("kda-dialog-expanded");
    });
});
