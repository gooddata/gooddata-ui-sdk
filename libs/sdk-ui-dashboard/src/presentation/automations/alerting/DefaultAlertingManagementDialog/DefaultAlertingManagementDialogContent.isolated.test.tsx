// (C) 2026 GoodData Corporation

import { type ReactNode } from "react";

import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { type IAutomationMetadataObject, idRef } from "@gooddata/sdk-model";

const listState = vi.hoisted(() => ({ hasRow: true }));

vi.mock("@gooddata/sdk-ui", async (importOriginal) => ({
    ...(await importOriginal<typeof import("@gooddata/sdk-ui")>()),
    useBackend: () => undefined,
    useWorkspace: () => "workspace-id",
}));

vi.mock("@gooddata/sdk-ui-ext", async (importOriginal) => ({
    ...(await importOriginal<typeof import("@gooddata/sdk-ui-ext")>()),
    Automations: ({
        editAutomation,
        renderToolbarCustomElement,
    }: {
        editAutomation?: (automation: IAutomationMetadataObject) => void;
        renderToolbarCustomElement?: () => ReactNode;
    }) => (
        <div>
            {renderToolbarCustomElement?.()}
            <div role="grid" tabIndex={0} data-testid="automations-grid">
                {listState.hasRow ? (
                    <div role="row" data-item-id="alert-1">
                        <button
                            type="button"
                            data-testid="row-edit"
                            onClick={() => editAutomation?.({ id: "alert-1" } as IAutomationMetadataObject)}
                        >
                            Edit
                        </button>
                    </div>
                ) : null}
            </div>
        </div>
    ),
}));

vi.mock("../hooks/useGetSupportedMeasures.js", () => ({
    useGetSupportedMeasures: () => [{}],
}));

vi.mock("../../contexts/AutomationsContext.js", () => ({
    useAutomationsContext: () => ({
        timezone: "UTC",
        locale: "en-US",
        isWhiteLabeled: true,
        isExecutionTimestampMode: false,
        externalRecipient: undefined,
        features: { canCreateAutomation: true },
    }),
}));

import { IntlWrapper } from "../../../localization/IntlWrapper.js";
import {
    AlertingManagementDialogContextProvider,
    type IAlertingManagementDialogContextValue,
} from "../../contexts/AlertingManagementDialogContext.js";

import { DefaultAlertingManagementDialogContent } from "./DefaultAlertingManagementDialogContent.js";

const BASE_CONTEXT: IAlertingManagementDialogContextValue = {
    canManageWorkspace: false,
    isAlertDialogOpen: false,
    managementDialogContext: { widgetRef: idRef("widget-1") },
    enableAccessibilityMode: false,
    isEmbedded: false,
    automations: [],
    isLoading: false,
    getWidgetByRef: () => undefined,
    getInsightByWidgetRef: () => undefined,
    pauseAlert: vi.fn(),
    resumeAlert: vi.fn(),
};

function renderContent(onEdit = vi.fn()) {
    const tree = (isAlertDialogOpen: boolean) => (
        <IntlWrapper locale="en-US">
            <AlertingManagementDialogContextProvider value={{ ...BASE_CONTEXT, isAlertDialogOpen }}>
                <DefaultAlertingManagementDialogContent onEdit={onEdit} onAdd={vi.fn()} />
            </AlertingManagementDialogContextProvider>
        </IntlWrapper>
    );
    const result = render(tree(false));
    return { onEdit, rerenderWith: (isAlertDialogOpen: boolean) => result.rerender(tree(isAlertDialogOpen)) };
}

const getGrid = () => screen.getByTestId("automations-grid");
const getCreateButton = () => document.querySelector<HTMLElement>(".s-add-alert-button")!;

// The table puts focus back on its grid before a row action runs.
const editFromList = () => {
    act(() => getGrid().focus());
    fireEvent.click(screen.getByTestId("row-edit"));
};

const createFromToolbar = () => {
    act(() => getCreateButton().focus());
    fireEvent.click(getCreateButton());
};

// The alert dialog takes focus out of the list while it is open.
const leaveList = () => act(() => (document.activeElement as HTMLElement | null)?.blur());

describe("DefaultAlertingManagementDialogContent", () => {
    beforeEach(() => {
        listState.hasRow = true;
    });

    it("returns focus to the list after the edit dialog closes", async () => {
        const { onEdit, rerenderWith } = renderContent();

        editFromList();
        expect(onEdit).toHaveBeenCalledTimes(1);
        rerenderWith(true);
        leaveList();

        rerenderWith(false);

        await waitFor(() => expect(getGrid()).toHaveFocus());
    });

    it("focuses Create new after the edit dialog closes on a list with no rows", async () => {
        const { rerenderWith } = renderContent();

        editFromList();
        rerenderWith(true);
        leaveList();

        listState.hasRow = false;
        rerenderWith(false);

        await waitFor(() => expect(getCreateButton()).toHaveFocus());
    });

    it("returns focus to Create new after the create dialog closes", async () => {
        const { rerenderWith } = renderContent();

        createFromToolbar();
        rerenderWith(true);
        leaveList();

        rerenderWith(false);

        await waitFor(() => expect(getCreateButton()).toHaveFocus());
    });

    it("returns focus to Create new after a create that follows an edit", async () => {
        const { rerenderWith } = renderContent();

        editFromList();
        rerenderWith(true);
        leaveList();
        rerenderWith(false);
        await waitFor(() => expect(getGrid()).toHaveFocus());

        createFromToolbar();
        rerenderWith(true);
        leaveList();
        rerenderWith(false);

        await waitFor(() => expect(getCreateButton()).toHaveFocus());
    });
});
