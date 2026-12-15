// (C) 2026 GoodData Corporation

import { type ReactNode } from "react";

import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { type IAutomationMetadataObject } from "@gooddata/sdk-model";

const contextFeatures = vi.hoisted(() => ({
    canCreateAutomation: true,
    enableScheduledExportMultipleAttachments: false,
}));

const listState = vi.hoisted(() => ({ hasRow: true }));

vi.mock("@gooddata/sdk-ui", async (importOriginal) => ({
    ...(await importOriginal<typeof import("@gooddata/sdk-ui")>()),
    useBackend: () => undefined,
    useWorkspace: () => "workspace-id",
}));

vi.mock("@gooddata/sdk-ui-ext", () => ({
    Automations: ({
        renderToolbarCustomElement,
        selectedColumnDefinitions,
        editAutomation,
    }: {
        renderToolbarCustomElement?: () => ReactNode;
        selectedColumnDefinitions?: Array<{ name: string }>;
        editAutomation?: (automation: IAutomationMetadataObject) => void;
    }) => (
        <div
            data-testid="automations"
            data-columns={selectedColumnDefinitions?.map((column) => column.name).join(",")}
        >
            {renderToolbarCustomElement?.()}
            <div role="grid" tabIndex={0} data-testid="automations-grid">
                {listState.hasRow ? (
                    <div role="row" data-item-id="schedule-1">
                        <button
                            type="button"
                            data-testid="row-edit"
                            onClick={() =>
                                editAutomation?.({ id: "schedule-1" } as IAutomationMetadataObject)
                            }
                        >
                            Edit
                        </button>
                    </div>
                ) : null}
            </div>
        </div>
    ),
}));

vi.mock("../../contexts/AutomationsContext.js", () => ({
    useAutomationsContext: () => ({
        timezone: "UTC",
        locale: "en-US",
        isWhiteLabeled: true,
        isExecutionTimestampMode: false,
        externalRecipient: undefined,
        features: contextFeatures,
    }),
}));

import { IntlWrapper } from "../../../localization/IntlWrapper.js";
import {
    type IScheduledEmailManagementDialogContextValue,
    ScheduledEmailManagementDialogContextProvider,
} from "../../contexts/ScheduledEmailManagementDialogContext.js";
import { SCHEDULED_EMAIL_DIALOG_ID } from "../DefaultScheduledEmailDialog/constants.js";

import { DefaultScheduledEmailManagementDialogContent } from "./DefaultScheduledEmailManagementDialogContent.js";

const BASE_CONTEXT: IScheduledEmailManagementDialogContextValue = {
    isScheduleEmailDialogOpen: false,
    enableAccessibilityMode: false,
    isEmbedded: false,
    maxAutomations: 10,
    unlimitedAutomations: false,
    automations: [],
    isLoading: false,
};

function renderContent(
    context: Partial<IScheduledEmailManagementDialogContextValue>,
    onAdd = vi.fn(),
    onEdit = vi.fn(),
) {
    const tree = (ctx: Partial<IScheduledEmailManagementDialogContextValue>) => (
        <IntlWrapper locale="en-US">
            <ScheduledEmailManagementDialogContextProvider value={{ ...BASE_CONTEXT, ...ctx }}>
                <DefaultScheduledEmailManagementDialogContent onAdd={onAdd} onEdit={onEdit} />
            </ScheduledEmailManagementDialogContextProvider>
        </IntlWrapper>
    );
    const result = render(tree(context));
    return { ...result, onAdd, onEdit, rerenderWith: (ctx: typeof context) => result.rerender(tree(ctx)) };
}

// the overlay stays visually hidden in jsdom (it never gets aligned), so role queries need
// `hidden: true` and the accessible name of its content cannot be computed
const getCreateButton = () => screen.getByTestId("create_new");
const getDialog = () => screen.getByRole("dialog", { hidden: true });
const getGrid = () => screen.getByTestId("automations-grid");
const getRowEditButton = () => screen.getByTestId("row-edit");

// The table puts focus back on its grid before a row action runs.
const editFromList = () => {
    act(() => getGrid().focus());
    fireEvent.click(getRowEditButton());
};

// The edit dialog takes focus out of the list while it is open.
const leaveList = () => act(() => (document.activeElement as HTMLElement | null)?.blur());

describe("DefaultScheduledEmailManagementDialogContent", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        contextFeatures.enableScheduledExportMultipleAttachments = false;
        listState.hasRow = true;
    });

    it("lists the dashboard of each schedule while several attachments are off", () => {
        renderContent({});

        expect(screen.getByTestId("automations")).toHaveAttribute(
            "data-columns",
            "title,dashboard,lastRun,menu",
        );
    });

    it("lists the attachments of each schedule when several attachments are on", () => {
        contextFeatures.enableScheduledExportMultipleAttachments = true;

        renderContent({});

        expect(screen.getByTestId("automations")).toHaveAttribute(
            "data-columns",
            "title,attachments,lastRun,menu",
        );
    });

    it.each(["{Enter}", " "])("opens the create dialog when Create new is activated by '%s'", async (key) => {
        const { onAdd } = renderContent({});

        getCreateButton().focus();
        await userEvent.keyboard(key);

        expect(onAdd).toHaveBeenCalledTimes(1);
        // the click event must not leak into onAdd's optional target-widget argument
        expect(onAdd).toHaveBeenCalledWith();
    });

    it("stops being the active modal while the create dialog is open", () => {
        const { rerenderWith } = renderContent({});
        expect(getDialog()).toHaveAttribute("aria-modal", "true");

        rerenderWith({ isScheduleEmailDialogOpen: true });

        expect(getDialog()).not.toHaveAttribute("aria-modal", "true");
    });

    it("exposes the button as controlling the create dialog when enabled", () => {
        renderContent({});

        const button = getCreateButton();
        expect(button).toHaveAttribute("aria-disabled", "false");
        expect(button).toHaveAttribute("aria-haspopup", "dialog");
        expect(button).toHaveAttribute("aria-controls", SCHEDULED_EMAIL_DIALOG_ID);
    });

    it("announces why Create new is disabled when the automations limit is reached", async () => {
        const { onAdd } = renderContent({
            maxAutomations: 1,
            automations: [{ id: "existing" } as IAutomationMetadataObject],
        });

        const button = getCreateButton();
        expect(button).toHaveAttribute("aria-disabled", "true");
        expect(button).not.toHaveAttribute("aria-haspopup");
        expect(button).not.toHaveAttribute("aria-controls");

        const describedBy = button.getAttribute("aria-describedby");
        expect(describedBy).toBeTruthy();
        expect(document.getElementById(describedBy!)?.textContent).not.toBe("");

        button.focus();
        await userEvent.keyboard("{Enter}");
        expect(onAdd).not.toHaveBeenCalled();
    });

    it("returns focus to the list after the edit dialog closes", async () => {
        const { rerenderWith, onEdit } = renderContent({});

        editFromList();
        expect(onEdit).toHaveBeenCalledTimes(1);
        rerenderWith({ isScheduleEmailDialogOpen: true });
        leaveList();

        rerenderWith({ isScheduleEmailDialogOpen: false });

        await waitFor(() => expect(getGrid()).toHaveFocus());
    });

    it("keeps the list mounted while the edit dialog opens and closes", () => {
        const { rerenderWith } = renderContent({});
        const grid = getGrid();

        editFromList();
        rerenderWith({ isScheduleEmailDialogOpen: true });
        expect(getGrid()).toBe(grid);

        rerenderWith({ isScheduleEmailDialogOpen: false });
        expect(getGrid()).toBe(grid);
    });

    it("focuses Create new after the edit dialog closes on a list with no rows", async () => {
        const { rerenderWith } = renderContent({});

        editFromList();
        rerenderWith({ isScheduleEmailDialogOpen: true });
        leaveList();

        listState.hasRow = false;
        rerenderWith({ isScheduleEmailDialogOpen: false });

        await waitFor(() => expect(getCreateButton()).toHaveFocus());
    });

    it("returns focus to Create new after a create that follows an edit", async () => {
        const { rerenderWith } = renderContent({});

        editFromList();
        rerenderWith({ isScheduleEmailDialogOpen: true });
        leaveList();
        rerenderWith({ isScheduleEmailDialogOpen: false });
        await waitFor(() => expect(getGrid()).toHaveFocus());

        await userEvent.click(getCreateButton());
        rerenderWith({ isScheduleEmailDialogOpen: true });
        leaveList();
        rerenderWith({ isScheduleEmailDialogOpen: false });

        await waitFor(() => expect(getCreateButton()).toHaveFocus());
    });
});
