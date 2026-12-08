// (C) 2026 GoodData Corporation

import { fireEvent, render, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { dummyBackend } from "@gooddata/sdk-backend-mockingbird";
import { BackendProvider, WorkspaceProvider } from "@gooddata/sdk-ui";

import { IntlWrapper } from "../../../localization/IntlWrapper.js";
import { AutomationsContextProvider } from "../../contexts/AutomationsContext.js";
import { ScheduledEmailDialogContextProvider } from "../../contexts/ScheduledEmailDialogContext.js";
import { type useValidateExistingAutomationFilters } from "../../shared/automationFilters/hooks/useValidateExistingAutomationFilters.js";
import { ScheduledEmailDialogStateProvider } from "../state/ScheduledEmailDialogStateProvider.js";
import { AUTOMATIONS_CONTEXT, SCHEDULED_EMAIL_DIALOG_CONTEXT } from "../tests/scheduledEmail.test.helpers.js";
import { VALID_FILTERS_RESULT } from "../tests/scheduledEmailBlocks.test.helpers.js";
import { type IDefaultScheduledEmailDialogProps } from "../types.js";

import { DefaultScheduledEmailDialog } from "./DefaultScheduledEmailDialog.js";

// The one hook unrelated to slot threading, mocked the same way the SE state acceptance test mocks it:
// useValidateExistingAutomationFilters computes staleness against the dashboard's current filters and is
// not read by the assertions below.
const { mockUseValidateExistingAutomationFilters } = vi.hoisted(() => ({
    mockUseValidateExistingAutomationFilters: vi.fn<typeof useValidateExistingAutomationFilters>(),
}));

vi.mock("../../shared/automationFilters/hooks/useValidateExistingAutomationFilters.js", () => ({
    useValidateExistingAutomationFilters: mockUseValidateExistingAutomationFilters,
}));

// The filter bar's attribute dropdown reads the dashboard redux store, which this harness does not mount.
vi.mock("../../../filterBar/attributeFilter/addAttributeFilter/AttributesDropdown.js", () => ({
    AttributesDropdown: () => null,
}));

// A selected attribute filter chip reads the dashboard redux store, which this harness does not mount.
vi.mock("../../../filterBar/attributeFilter/DefaultDashboardAttributeFilter.js", () => ({
    DefaultDashboardAttributeFilter: () => null,
}));

// RecipientsSelect renders for real under this harness; it reaches the backend through
// useBackendStrict/useWorkspaceStrict, so the harness provides a real (dummy) backend and
// workspace — the search never activates in these tests, so the backend is never queried.

beforeEach(() => {
    vi.clearAllMocks();

    mockUseValidateExistingAutomationFilters.mockReturnValue(VALID_FILTERS_RESULT);
});

function renderDialog(
    props?: Partial<IDefaultScheduledEmailDialogProps>,
    dialogContext = SCHEDULED_EMAIL_DIALOG_CONTEXT,
    automationsContext = AUTOMATIONS_CONTEXT,
) {
    return render(
        <BackendProvider backend={dummyBackend()}>
            <WorkspaceProvider workspace="ws-1">
                <IntlWrapper>
                    <AutomationsContextProvider value={automationsContext}>
                        <ScheduledEmailDialogContextProvider value={dialogContext}>
                            <ScheduledEmailDialogStateProvider>
                                <DefaultScheduledEmailDialog onCancel={() => {}} {...props} />
                            </ScheduledEmailDialogStateProvider>
                        </ScheduledEmailDialogContextProvider>
                    </AutomationsContextProvider>
                </IntlWrapper>
            </WorkspaceProvider>
        </BackendProvider>,
    );
}

// The dialog's Overlay aligns itself (and lifts the visibility:hidden it renders with initially)
// on a real timer, not inside React's commit phase - the tab is only accessible-by-role once that
// has run, so finding it needs to poll rather than query synchronously.
async function selectFiltersTab(baseElement: HTMLElement) {
    const tab = await within(baseElement).findByRole("tab", { name: /filters/i });
    fireEvent.click(tab);
}

describe("DefaultScheduledEmailDialog topContent/bottomContent", () => {
    it("renders topContent first and bottomContent last inside the scrollable content area", () => {
        const { baseElement } = renderDialog({
            topContent: <div data-testid="top-content" />,
            bottomContent: <div data-testid="bottom-content" />,
        });
        const wrapper = baseElement.querySelector(
            ".gd-notifications-channel-dialog-content-wrapper",
        ) as HTMLElement;
        expect(within(wrapper).getByTestId("top-content")).toBeInTheDocument();
        expect(within(wrapper).getByTestId("bottom-content")).toBeInTheDocument();
        expect((wrapper.firstElementChild as HTMLElement).dataset["testid"]).toBe("top-content");
        expect((wrapper.lastElementChild as HTMLElement).dataset["testid"]).toBe("bottom-content");
    });

    it("renders neither while the dialog context reports loading", () => {
        const { queryByTestId } = renderDialog(
            {
                topContent: <div data-testid="top-content" />,
                bottomContent: <div data-testid="bottom-content" />,
            },
            { ...SCHEDULED_EMAIL_DIALOG_CONTEXT, isLoading: true },
        );
        expect(queryByTestId("top-content")).not.toBeInTheDocument();
        expect(queryByTestId("bottom-content")).not.toBeInTheDocument();
    });

    it("renders both on the General and the Filters tab", async () => {
        const { baseElement, getByTestId } = renderDialog({
            topContent: <div data-testid="top-content" />,
            bottomContent: <div data-testid="bottom-content" />,
        });

        expect(getByTestId("top-content")).toBeInTheDocument();
        expect(getByTestId("bottom-content")).toBeInTheDocument();

        await selectFiltersTab(baseElement);
        expect(getByTestId("top-content")).toBeInTheDocument();
        expect(getByTestId("bottom-content")).toBeInTheDocument();
    });
});

describe("DefaultScheduledEmailDialog attachments", () => {
    const withAttachments = (enableScheduledExportMultipleAttachments: boolean) => ({
        ...AUTOMATIONS_CONTEXT,
        isSecondaryTitleVisible: true,
        features: { ...AUTOMATIONS_CONTEXT.features, enableScheduledExportMultipleAttachments },
    });

    it("lists one pill per object and drops the dashboard name from the header when the flag is on", () => {
        const { baseElement } = renderDialog(
            undefined,
            SCHEDULED_EMAIL_DIALOG_CONTEXT,
            withAttachments(true),
        );
        const section = baseElement.querySelector(".s-notifications-channels-attachments") as HTMLElement;

        expect(within(section).getByText("Attachments (1)")).toBeInTheDocument();
        expect(within(section).getByTestId("attachment-pill-dashboard")).toHaveTextContent("Dashboard(.pdf)");
        expect(baseElement.querySelector(".gd-notifications-channels-dialog-title-secondary")).toBeNull();
    });

    it("keeps today's section and header when the flag is off", () => {
        const { baseElement } = renderDialog(
            undefined,
            SCHEDULED_EMAIL_DIALOG_CONTEXT,
            withAttachments(false),
        );
        const section = baseElement.querySelector(".s-notifications-channels-attachments") as HTMLElement;

        expect(within(section).queryByTestId("attachment-pill-dashboard")).toBeNull();
        expect(within(section).getByTestId("add_attachments")).toBeInTheDocument();
        expect(baseElement.querySelector(".gd-notifications-channels-dialog-title-secondary")).not.toBeNull();
    });
});
