// (C) 2026 GoodData Corporation

import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { dummyBackend } from "@gooddata/sdk-backend-mockingbird";
import {
    type IAutomationMetadataObject,
    type IAutomationRecipient,
    type INotificationChannelIdentifier,
    type IUser,
    idRef,
} from "@gooddata/sdk-model";
import { BackendProvider, WorkspaceProvider } from "@gooddata/sdk-ui";

import { IntlWrapper } from "../../../localization/IntlWrapper.js";
import {
    AutomationsContextProvider,
    type IAutomationsContextValue,
} from "../../contexts/AutomationsContext.js";
import {
    type IScheduledEmailDialogContextValue,
    ScheduledEmailDialogContextProvider,
} from "../../contexts/ScheduledEmailDialogContext.js";
import { type useValidateExistingAutomationFilters } from "../../shared/automationFilters/hooks/useValidateExistingAutomationFilters.js";
import { ScheduledEmailDialogStateProvider } from "../state/ScheduledEmailDialogStateProvider.js";
import { AUTOMATIONS_CONTEXT, SCHEDULED_EMAIL_DIALOG_CONTEXT } from "../tests/scheduledEmail.test.helpers.js";
import { VALID_FILTERS_RESULT } from "../tests/scheduledEmailBlocks.test.helpers.js";
import { type IDefaultScheduledEmailDialogProps } from "../types.js";

import { DefaultScheduledEmailDialog } from "./DefaultScheduledEmailDialog.js";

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

const EMAIL_TITLE = "Company email";
const S3_TITLE = "Finance S3";

const EMAIL_CHANNEL: INotificationChannelIdentifier = {
    type: "notificationChannel",
    destinationType: "smtp",
    id: "email-channel",
    title: EMAIL_TITLE,
    allowedRecipients: "internal",
};

const S3_CHANNEL: INotificationChannelIdentifier = {
    type: "notificationChannel",
    destinationType: "s3",
    id: "s3-channel",
    title: S3_TITLE,
    allowedRecipients: "creator",
};

const IN_PLATFORM_CHANNEL: INotificationChannelIdentifier = {
    type: "notificationChannel",
    destinationType: "inPlatform",
    id: "in-platform-channel",
    title: "Notification panel",
    allowedRecipients: "internal",
};

const CURRENT_USER_RECIPIENT: IAutomationRecipient = {
    type: "user",
    id: AUTOMATIONS_CONTEXT.currentUser.login,
    email: AUTOMATIONS_CONTEXT.currentUser.email,
    name: AUTOMATIONS_CONTEXT.currentUser.fullName,
};

const COLLEAGUE: IAutomationRecipient = { type: "user", id: "colleague", email: "colleague@example.com" };

// someone other than the signed-in user, such as the colleague whose schedule a workspace manager edits;
// a schedule's creator comes with a first and last name, not a full name
const CREATOR: IUser = {
    ref: idRef("pat.creator"),
    login: "pat.creator",
    email: "creator@example.com",
    firstName: "Pat",
    lastName: "Creator",
};
const CREATOR_RECIPIENT: IAutomationRecipient = {
    type: "user",
    id: "pat.creator",
    email: "creator@example.com",
    name: "Pat Creator",
};

const CREATOR_ONLY_EMAIL_TITLE = "Personal email";
const CREATOR_ONLY_EMAIL_CHANNEL: INotificationChannelIdentifier = {
    type: "notificationChannel",
    destinationType: "smtp",
    id: "creator-only-email-channel",
    title: CREATOR_ONLY_EMAIL_TITLE,
    allowedRecipients: "creator",
};

// the subject's placeholder is the dashboard title
const DASHBOARD_TITLE = "Finance overview";
const MESSAGE_PLACEHOLDER =
    "Hello, your scheduled export is ready. You can download it from the attachments.";
const SCHEDULE_TITLE = "Monthly finance export";
const ATTACHMENTS_SELECTOR = ".s-notifications-channels-attachments";
const FOCUSABLE_SELECTOR = "button, input, textarea, select, [tabindex]:not([tabindex='-1'])";

// shows the "Use the same attachments for all recipients" checkbox, so the tests can see it go; the
// signed-in user manages the workspace, so the schedules of others open for editing
const EVALUATION_MODE_CONTEXT: IAutomationsContextValue = {
    ...AUTOMATIONS_CONTEXT,
    features: {
        ...AUTOMATIONS_CONTEXT.features,
        enableAutomationEvaluationMode: true,
        canManageWorkspace: true,
    },
};

const createScheduledEmail = vi.fn<IScheduledEmailDialogContextValue["createScheduledEmail"]>();
const saveScheduledEmail = vi.fn<IScheduledEmailDialogContextValue["saveScheduledEmail"]>();

beforeEach(() => {
    vi.clearAllMocks();
    mockUseValidateExistingAutomationFilters.mockReturnValue(VALID_FILTERS_RESULT);
    createScheduledEmail.mockImplementation(() => new Promise(() => {}));
    saveScheduledEmail.mockImplementation(() => new Promise(() => {}));
});

function dialogContextWith(
    notificationChannels: INotificationChannelIdentifier[],
    scheduledExportToEdit?: IAutomationMetadataObject,
): IScheduledEmailDialogContextValue {
    return {
        ...SCHEDULED_EMAIL_DIALOG_CONTEXT,
        dashboardTitle: DASHBOARD_TITLE,
        notificationChannels,
        scheduledExportToEdit,
        createScheduledEmail,
        saveScheduledEmail,
    };
}

function CustomRecipients() {
    return <div data-testid="custom-recipients" />;
}

// The dialog's Overlay lifts its initial visibility:hidden on a real timer, so its controls are
// accessible by role only after polling.
async function renderDialog(
    dialogContext: IScheduledEmailDialogContextValue,
    props?: Partial<IDefaultScheduledEmailDialogProps>,
) {
    const view = render(
        <BackendProvider backend={dummyBackend()}>
            <WorkspaceProvider workspace="ws-1">
                <IntlWrapper>
                    <AutomationsContextProvider value={EVALUATION_MODE_CONTEXT}>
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
    await screen.findByRole("combobox", { name: "Destination" });
    return view;
}

function destinationButton() {
    return screen.getByRole("combobox", { name: "Destination" });
}

async function pickDestination(title: string) {
    fireEvent.click(destinationButton());
    const option = await screen.findByRole("option", { name: title });
    fireEvent.click(within(option).getByText(title));
}

function emailFieldsShown() {
    return {
        recipients: screen.queryByText("Recipients") !== null,
        subject: screen.queryByPlaceholderText(DASHBOARD_TITLE) !== null,
        message: screen.queryByPlaceholderText(MESSAGE_PLACEHOLDER) !== null,
        evaluationMode: screen.queryByText("Use the same attachments for all recipients") !== null,
    };
}

const ALL_SHOWN = { recipients: true, subject: true, message: true, evaluationMode: true };
const NONE_SHOWN = { recipients: false, subject: false, message: false, evaluationMode: false };

function submitButton(name: "Create" | "Save") {
    return screen.getByRole("button", { name });
}

function savedS3Schedule(overrides: Partial<IAutomationMetadataObject> = {}): IAutomationMetadataObject {
    return {
        type: "automation",
        id: "schedule-1",
        ref: idRef("schedule-1", "automation"),
        uri: "/schedule-1",
        title: SCHEDULE_TITLE,
        description: "",
        production: true,
        deprecated: false,
        unlisted: false,
        notificationChannel: S3_CHANNEL.id,
        dashboard: { id: "dashboard-1" },
        schedule: { cron: "0 0 8 1 * *", firstRun: "2026-12-01T08:00:00.000Z", timezone: "Europe/Prague" },
        // what an email schedule left behind before it moved to S3
        recipients: [CURRENT_USER_RECIPIENT, COLLEAGUE],
        details: { subject: "Monthly numbers", message: "See the attachments" },
        evaluationMode: "SHARED",
        exportDefinitions: [
            {
                type: "exportDefinition",
                id: "export-1",
                ref: idRef("export-1"),
                uri: "/export-1",
                title: "Dashboard export",
                description: "",
                production: true,
                deprecated: false,
                unlisted: false,
                requestPayload: {
                    type: "dashboard",
                    fileName: "Dashboard",
                    format: "PDF",
                    content: { dashboard: "dashboard-1" },
                },
            },
        ],
        ...overrides,
    };
}

describe("DefaultScheduledEmailDialog with an S3 destination", () => {
    it("starts a new schedule on the first destination that is not S3", async () => {
        await renderDialog(dialogContextWith([S3_CHANNEL, EMAIL_CHANNEL]));

        expect(destinationButton()).toHaveTextContent(EMAIL_TITLE);
        expect(emailFieldsShown()).toEqual(ALL_SHOWN);
    });

    it("starts a new schedule on S3 with the e-mail fields hidden when all destinations are S3", async () => {
        await renderDialog(dialogContextWith([S3_CHANNEL]));

        expect(destinationButton()).toHaveTextContent(S3_TITLE);
        expect(emailFieldsShown()).toEqual(NONE_SHOWN);
        expect(submitButton("Create")).toHaveAttribute("aria-disabled", "false");
    });

    it("hides recipients, subject, message and the evaluation mode when S3 is picked, so Attachments follow Destination", async () => {
        const { baseElement } = await renderDialog(dialogContextWith([EMAIL_CHANNEL, S3_CHANNEL]));

        await pickDestination(S3_TITLE);

        expect(destinationButton()).toHaveTextContent(S3_TITLE);
        expect(emailFieldsShown()).toEqual(NONE_SHOWN);
        const focusable = Array.from(baseElement.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));
        const afterDestination = focusable[focusable.indexOf(destinationButton()) + 1];
        expect(afterDestination.closest(ATTACHMENTS_SELECTOR)).not.toBeNull();
    });

    it("shows the recipients, subject and message typed before when switching back to e-mail", async () => {
        await renderDialog(dialogContextWith([EMAIL_CHANNEL, S3_CHANNEL]));
        fireEvent.change(screen.getByPlaceholderText(DASHBOARD_TITLE), {
            target: { value: "Weekly numbers" },
        });
        fireEvent.change(screen.getByPlaceholderText(MESSAGE_PLACEHOLDER), {
            target: { value: "Hello team" },
        });

        await pickDestination(S3_TITLE);
        await pickDestination(EMAIL_TITLE);

        expect(emailFieldsShown()).toEqual(ALL_SHOWN);
        expect(screen.getByPlaceholderText(DASHBOARD_TITLE)).toHaveValue("Weekly numbers");
        expect(screen.getByPlaceholderText(MESSAGE_PLACEHOLDER)).toHaveValue("Hello team");
        expect(screen.getByText(CURRENT_USER_RECIPIENT.id)).toBeInTheDocument();
    });

    it("creates the schedule without recipients and with no subject or message, even after a too long subject", async () => {
        await renderDialog(dialogContextWith([EMAIL_CHANNEL, S3_CHANNEL]));
        expect(screen.getByText(CURRENT_USER_RECIPIENT.id)).toBeInTheDocument();
        fireEvent.change(screen.getByPlaceholderText(DASHBOARD_TITLE), {
            target: { value: "A".repeat(256) },
        });

        await pickDestination(S3_TITLE);
        expect(submitButton("Create")).toHaveAttribute("aria-disabled", "false");
        await act(async () => {
            fireEvent.click(submitButton("Create"));
        });

        expect(createScheduledEmail).toHaveBeenCalledTimes(1);
        const created = createScheduledEmail.mock.calls[0][0];
        expect(created.notificationChannel).toBe(S3_CHANNEL.id);
        expect(created.recipients).toEqual([]);
        expect(created.details).toMatchObject({ subject: "", message: "" });
    });

    it("opens an existing S3 schedule on its destination with the e-mail fields hidden and saves it without its recipients", async () => {
        await renderDialog(dialogContextWith([EMAIL_CHANNEL, S3_CHANNEL], savedS3Schedule()));

        expect(destinationButton()).toHaveTextContent(S3_TITLE);
        expect(emailFieldsShown()).toEqual(NONE_SHOWN);
        expect(submitButton("Save")).toHaveAttribute("aria-disabled", "true");

        fireEvent.change(screen.getByDisplayValue(SCHEDULE_TITLE), {
            target: { value: "Monthly finance export, renamed" },
        });
        expect(submitButton("Save")).toHaveAttribute("aria-disabled", "false");
        await act(async () => {
            fireEvent.click(submitButton("Save"));
        });

        expect(saveScheduledEmail).toHaveBeenCalledTimes(1);
        const saved = saveScheduledEmail.mock.calls[0][0];
        expect(saved.id).toBe("schedule-1");
        expect(saved.notificationChannel).toBe(S3_CHANNEL.id);
        expect(saved.recipients).toEqual([]);
        expect(saved.details).toMatchObject({ subject: "", message: "" });
        expect(saved.evaluationMode).toBe("SHARED");
    });

    it("keeps Save disabled when an existing S3 schedule only changes fields that are hidden", async () => {
        const saved = savedS3Schedule({
            recipients: [CURRENT_USER_RECIPIENT],
            details: { subject: "", message: "" },
        });
        await renderDialog(dialogContextWith([EMAIL_CHANNEL, S3_CHANNEL], saved));

        await pickDestination(EMAIL_TITLE);
        fireEvent.change(screen.getByPlaceholderText(DASHBOARD_TITLE), { target: { value: "Changed" } });
        await pickDestination(S3_TITLE);

        expect(submitButton("Save")).toHaveAttribute("aria-disabled", "true");
    });

    it("starts an S3 schedule saved without recipients with its creator as the recipient when switching to e-mail", async () => {
        const saved = savedS3Schedule({ recipients: [], createdBy: CREATOR });
        await renderDialog(dialogContextWith([EMAIL_CHANNEL, S3_CHANNEL], saved));

        await pickDestination(EMAIL_TITLE);

        expect(screen.getByText("Pat Creator")).toBeInTheDocument();
        expect(submitButton("Save")).toHaveAttribute("aria-disabled", "false");
        await act(async () => {
            fireEvent.click(submitButton("Save"));
        });
        expect(saveScheduledEmail.mock.calls[0][0].recipients).toEqual([CREATOR_RECIPIENT]);
    });

    it("starts it with the signed-in user instead on a destination that allows only its creator", async () => {
        const saved = savedS3Schedule({ recipients: [], createdBy: CREATOR });
        await renderDialog(dialogContextWith([CREATOR_ONLY_EMAIL_CHANNEL, S3_CHANNEL], saved));

        await pickDestination(CREATOR_ONLY_EMAIL_TITLE);

        expect(screen.getByText(CURRENT_USER_RECIPIENT.id)).toBeInTheDocument();
        expect(submitButton("Save")).toHaveAttribute("aria-disabled", "false");
        await act(async () => {
            fireEvent.click(submitButton("Save"));
        });
        expect(saveScheduledEmail.mock.calls[0][0].recipients).toEqual([CURRENT_USER_RECIPIENT]);
    });

    it("hides only the subject and message for the notification panel, as today", async () => {
        await renderDialog(dialogContextWith([IN_PLATFORM_CHANNEL, S3_CHANNEL]));

        expect(emailFieldsShown()).toEqual({ ...ALL_SHOWN, subject: false, message: false });
    });

    it("does not render a Recipients slot for S3", async () => {
        await renderDialog(dialogContextWith([S3_CHANNEL]), { slots: { Recipients: CustomRecipients } });

        expect(screen.queryByTestId("custom-recipients")).not.toBeInTheDocument();
    });
});

describe("DefaultScheduledEmailDialog with a destination it does not list", () => {
    const DELETED_DESTINATION_MESSAGE = "The destination was deleted. Select another one.";

    it("saves an S3 schedule while S3 destinations are not loaded, without calling its destination deleted", async () => {
        await renderDialog(dialogContextWith([EMAIL_CHANNEL], savedS3Schedule()));

        expect(screen.queryByText(DELETED_DESTINATION_MESSAGE)).not.toBeInTheDocument();
        fireEvent.change(screen.getByDisplayValue(SCHEDULE_TITLE), {
            target: { value: "Monthly finance export, renamed" },
        });
        expect(submitButton("Save")).toHaveAttribute("aria-disabled", "false");
        await act(async () => {
            fireEvent.click(submitButton("Save"));
        });

        expect(saveScheduledEmail).toHaveBeenCalledTimes(1);
        expect(saveScheduledEmail.mock.calls[0][0].notificationChannel).toBe(S3_CHANNEL.id);
    });

    it("says a schedule's destination was deleted, the backend having cleared it, and blocks Save until another one is picked", async () => {
        await renderDialog(
            dialogContextWith(
                [EMAIL_CHANNEL, S3_CHANNEL],
                savedS3Schedule({ notificationChannel: undefined }),
            ),
        );

        expect(screen.getByText(DELETED_DESTINATION_MESSAGE)).toBeVisible();
        expect(destinationButton()).toHaveAccessibleDescription(DELETED_DESTINATION_MESSAGE);
        expect(submitButton("Save")).toHaveAttribute("aria-disabled", "true");
        await expect
            .poll(() => submitButton("Save"))
            .toHaveAccessibleDescription(DELETED_DESTINATION_MESSAGE);

        await pickDestination(EMAIL_TITLE);

        expect(screen.queryByText(DELETED_DESTINATION_MESSAGE)).not.toBeInTheDocument();
        expect(submitButton("Save")).toHaveAttribute("aria-disabled", "false");
        await expect
            .poll(() => submitButton("Save"))
            .not.toHaveAccessibleDescription(DELETED_DESTINATION_MESSAGE);
    });
});
