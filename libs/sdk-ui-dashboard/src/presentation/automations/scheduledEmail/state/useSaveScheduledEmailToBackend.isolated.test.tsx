// (C) 2026 GoodData Corporation

import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import {
    type IAutomationMetadataObject,
    type IAutomationMetadataObjectDefinition,
    type IAutomationRecipient,
    type INotificationChannelIdentifier,
} from "@gooddata/sdk-model";

import { IntlWrapper } from "../../../localization/IntlWrapper.js";

// ---------------------------------------------------------------------------
// Mocks
// ---------------------------------------------------------------------------

const createScheduledEmailMock =
    vi.fn<(a: IAutomationMetadataObjectDefinition) => Promise<IAutomationMetadataObject>>();
const saveScheduledEmailMock = vi.fn<(a: IAutomationMetadataObject) => Promise<IAutomationMetadataObject>>();

// What the mocked draft context returns; each test sets it through renderSaveHook.
const draftState = vi.hoisted(() => ({
    editedAutomation: undefined as unknown as IAutomationMetadataObject | IAutomationMetadataObjectDefinition,
}));

const { S3_CHANNEL, CURRENT_USER } = vi.hoisted(() => {
    const S3_CHANNEL: INotificationChannelIdentifier = {
        type: "notificationChannel",
        id: "s3-channel",
        destinationType: "s3",
        allowedRecipients: "creator",
    };
    const CURRENT_USER: IAutomationRecipient = { type: "user", id: "current-user", email: "me@example.com" };
    return { S3_CHANNEL, CURRENT_USER };
});

vi.mock("../../contexts/ScheduledEmailDialogContext.js", () => ({
    useScheduledEmailDialogContext: () => ({
        createScheduledEmail: createScheduledEmailMock,
        saveScheduledEmail: saveScheduledEmailMock,
        deleteScheduledEmail: vi.fn(),
        widgetLocalIdToTabIdMap: {},
        notificationChannels: [S3_CHANNEL],
    }),
}));

vi.mock("./ScheduledExportDraftContext.js", () => ({
    useScheduledExportDraft: () => ({ editedAutomation: draftState.editedAutomation }),
}));

vi.mock("./ScheduledExportDataContext.js", () => ({
    useScheduledExportData: () => ({
        defaultUser: CURRENT_USER,
        defaultRecipient: { type: "externalUser", id: "guest@example.com", email: "guest@example.com" },
    }),
}));

import { type IUseSaveScheduledEmailCallbacks } from "./types.js";
import { useSaveScheduledEmailToBackend } from "./useSaveScheduledEmailToBackend.js";

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

/** An automation without an id — triggers the create path. */
const newAutomation: IAutomationMetadataObjectDefinition = {
    type: "automation",
    title: "Test schedule",
} as unknown as IAutomationMetadataObjectDefinition;

/** An automation with an id — triggers the update path. */
const existingAutomation: IAutomationMetadataObject = {
    type: "automation",
    id: "auto-1",
    title: "Existing schedule",
    ref: { identifier: "auto-1" },
    uri: "/auto-1",
    identifier: "auto-1",
    description: "",
    production: true,
    deprecated: false,
    unlisted: false,
} as unknown as IAutomationMetadataObject;

const createdAutomation: IAutomationMetadataObject = {
    ...existingAutomation,
    id: "created-1",
} as IAutomationMetadataObject;

// ---------------------------------------------------------------------------
// Helper
// ---------------------------------------------------------------------------

function renderSaveHook(
    automation: IAutomationMetadataObject | IAutomationMetadataObjectDefinition,
    callbacks: IUseSaveScheduledEmailCallbacks = {},
) {
    draftState.editedAutomation = automation;
    return renderHook(() => useSaveScheduledEmailToBackend(callbacks), {
        wrapper: IntlWrapper,
    });
}

// ---------------------------------------------------------------------------
// Tests — Create path
// ---------------------------------------------------------------------------

describe("useSaveScheduledEmailToBackend — create path", () => {
    it("calls onCreateSuccess with the created automation on resolution", async () => {
        const onCreateSuccess = vi.fn();

        let resolveCreate!: (value: IAutomationMetadataObject) => void;
        createScheduledEmailMock.mockReturnValue(
            new Promise<IAutomationMetadataObject>((resolve) => {
                resolveCreate = resolve;
            }),
        );

        const { result } = renderSaveHook(newAutomation, { onCreateSuccess });

        act(() => {
            result.current.handleSaveScheduledEmail();
        });

        expect(onCreateSuccess).not.toHaveBeenCalled();

        await act(async () => {
            resolveCreate(createdAutomation);
        });

        expect(onCreateSuccess).toHaveBeenCalledWith(createdAutomation);
    });

    it("on 400 error: sets savingErrorMessage and does NOT call onCreateError", async () => {
        const onCreateError = vi.fn();

        const error400 = Object.assign(new Error("Bad Request"), {
            cause: { response: { status: 400, data: { detail: "Invalid cron expression" } } },
        });
        createScheduledEmailMock.mockRejectedValue(error400);

        const { result } = renderSaveHook(newAutomation, { onCreateError });

        await act(async () => {
            result.current.handleSaveScheduledEmail();
        });

        expect(result.current.savingErrorMessage).toBe("Invalid cron expression");
        expect(onCreateError).not.toHaveBeenCalled();
    });

    it("on non-400 error: calls onCreateError and does NOT set savingErrorMessage", async () => {
        const onCreateError = vi.fn();

        const error500 = Object.assign(new Error("Internal Server Error"), {
            cause: { response: { status: 500 } },
        });
        createScheduledEmailMock.mockRejectedValue(error500);

        const { result } = renderSaveHook(newAutomation, { onCreateError });

        await act(async () => {
            result.current.handleSaveScheduledEmail();
        });

        expect(onCreateError).toHaveBeenCalledWith(error500);
        expect(result.current.savingErrorMessage).toBeUndefined();
    });

    it("isSavingScheduledEmail is true while in-flight, false after settle", async () => {
        let resolveCreate!: (value: IAutomationMetadataObject) => void;
        createScheduledEmailMock.mockReturnValue(
            new Promise<IAutomationMetadataObject>((resolve) => {
                resolveCreate = resolve;
            }),
        );

        const { result } = renderSaveHook(newAutomation, {});

        act(() => {
            result.current.handleSaveScheduledEmail();
        });

        expect(result.current.isSavingScheduledEmail).toBe(true);

        await act(async () => {
            resolveCreate(createdAutomation);
        });

        expect(result.current.isSavingScheduledEmail).toBe(false);
    });
});

// ---------------------------------------------------------------------------
// Tests — In-flight guard
// ---------------------------------------------------------------------------

describe("useSaveScheduledEmailToBackend — in-flight guard", () => {
    it("ignores a second save while one is in flight (create path)", async () => {
        let resolveCreate!: (value: IAutomationMetadataObject) => void;
        createScheduledEmailMock.mockReturnValue(
            new Promise<IAutomationMetadataObject>((resolve) => {
                resolveCreate = resolve;
            }),
        );

        const { result } = renderSaveHook(newAutomation, {});

        act(() => {
            result.current.handleSaveScheduledEmail();
            result.current.handleSaveScheduledEmail();
        });

        expect(createScheduledEmailMock).toHaveBeenCalledTimes(1);

        await act(async () => {
            resolveCreate(createdAutomation);
        });

        act(() => {
            result.current.handleSaveScheduledEmail();
        });

        expect(createScheduledEmailMock).toHaveBeenCalledTimes(2);
    });

    it("ignores a second save while one is in flight (update path)", async () => {
        let resolveUpdate!: (value: IAutomationMetadataObject) => void;
        saveScheduledEmailMock.mockReturnValue(
            new Promise<IAutomationMetadataObject>((resolve) => {
                resolveUpdate = resolve;
            }),
        );

        const { result } = renderSaveHook(existingAutomation, {});

        act(() => {
            result.current.handleSaveScheduledEmail();
            result.current.handleSaveScheduledEmail();
        });

        expect(saveScheduledEmailMock).toHaveBeenCalledTimes(1);

        await act(async () => {
            resolveUpdate(existingAutomation);
        });

        act(() => {
            result.current.handleSaveScheduledEmail();
        });

        expect(saveScheduledEmailMock).toHaveBeenCalledTimes(2);
    });
});

// ---------------------------------------------------------------------------
// Tests — Update path
// ---------------------------------------------------------------------------

describe("useSaveScheduledEmailToBackend — update path", () => {
    it("calls onUpdateSuccess with the backend's returned automation, not the pre-request draft", async () => {
        const onUpdateSuccess = vi.fn();

        // Distinct title so the assertion fails if the hook fires the draft instead.
        const savedAutomationFromBackend: IAutomationMetadataObject = {
            ...existingAutomation,
            title: "Backend-assigned title",
        };

        let resolveUpdate!: (value: IAutomationMetadataObject) => void;
        saveScheduledEmailMock.mockReturnValue(
            new Promise<IAutomationMetadataObject>((resolve) => {
                resolveUpdate = resolve;
            }),
        );

        const { result } = renderSaveHook(existingAutomation, { onUpdateSuccess });

        act(() => {
            result.current.handleSaveScheduledEmail();
        });

        expect(onUpdateSuccess).not.toHaveBeenCalled();

        await act(async () => {
            resolveUpdate(savedAutomationFromBackend);
        });

        expect(onUpdateSuccess).toHaveBeenCalledTimes(1);
        expect(onUpdateSuccess).toHaveBeenCalledWith(savedAutomationFromBackend);
    });

    it("on 400 error: sets savingErrorMessage and does NOT call onUpdateError", async () => {
        const onUpdateError = vi.fn();

        const error400 = Object.assign(new Error("Bad Request"), {
            cause: { response: { status: 400, data: { detail: "Title too long" } } },
        });
        saveScheduledEmailMock.mockRejectedValue(error400);

        const { result } = renderSaveHook(existingAutomation, { onUpdateError });

        await act(async () => {
            result.current.handleSaveScheduledEmail();
        });

        expect(result.current.savingErrorMessage).toBe("Title too long");
        expect(onUpdateError).not.toHaveBeenCalled();
    });

    it("on non-400 error: calls onUpdateError and does NOT set savingErrorMessage", async () => {
        const onUpdateError = vi.fn();

        const error503 = Object.assign(new Error("Service Unavailable"), {
            cause: { response: { status: 503 } },
        });
        saveScheduledEmailMock.mockRejectedValue(error503);

        const { result } = renderSaveHook(existingAutomation, { onUpdateError });

        await act(async () => {
            result.current.handleSaveScheduledEmail();
        });

        expect(onUpdateError).toHaveBeenCalledWith(error503);
        expect(result.current.savingErrorMessage).toBeUndefined();
    });

    it("isSavingScheduledEmail is true while in-flight, false after settle", async () => {
        let resolveUpdate!: (value: IAutomationMetadataObject) => void;
        saveScheduledEmailMock.mockReturnValue(
            new Promise<IAutomationMetadataObject>((resolve) => {
                resolveUpdate = resolve;
            }),
        );

        const { result } = renderSaveHook(existingAutomation, {});

        act(() => {
            result.current.handleSaveScheduledEmail();
        });

        expect(result.current.isSavingScheduledEmail).toBe(true);

        await act(async () => {
            resolveUpdate(existingAutomation);
        });

        expect(result.current.isSavingScheduledEmail).toBe(false);
    });
});

// ---------------------------------------------------------------------------
// Tests — S3 destination
// ---------------------------------------------------------------------------

describe("useSaveScheduledEmailToBackend — S3 destination", () => {
    const leftoverEmailFields = {
        notificationChannel: S3_CHANNEL.id,
        recipients: [
            { type: "user", id: "colleague", email: "colleague@example.com" },
            { type: "externalUser", id: "guest@example.com", email: "guest@example.com" },
        ],
        details: { subject: "Weekly numbers", message: "Hi team", widgetName: "Revenue" },
        evaluationMode: "SHARED",
    } satisfies Partial<IAutomationMetadataObjectDefinition>;

    it("creates the schedule with the current user as the only recipient and no subject or message", async () => {
        createScheduledEmailMock.mockResolvedValue(createdAutomation);
        const { result } = renderSaveHook({ ...newAutomation, ...leftoverEmailFields });

        await act(async () => {
            result.current.handleSaveScheduledEmail();
        });

        expect(createScheduledEmailMock).toHaveBeenCalledWith(
            expect.objectContaining({
                notificationChannel: S3_CHANNEL.id,
                recipients: [CURRENT_USER],
                details: { subject: "", message: "", widgetName: "Revenue" },
                evaluationMode: "SHARED",
            }),
        );
    });

    it("updates the schedule stripped the same way", async () => {
        saveScheduledEmailMock.mockResolvedValue(existingAutomation);
        const { result } = renderSaveHook({ ...existingAutomation, ...leftoverEmailFields });

        await act(async () => {
            result.current.handleSaveScheduledEmail();
        });

        expect(saveScheduledEmailMock).toHaveBeenCalledWith(
            expect.objectContaining({
                id: existingAutomation.id,
                recipients: [CURRENT_USER],
                details: { subject: "", message: "", widgetName: "Revenue" },
            }),
        );
    });

    it("updates another user's schedule with that user as the only recipient", async () => {
        // A workspace manager edits it. The backend runs an S3 export only for the schedule's creator.
        saveScheduledEmailMock.mockResolvedValue(existingAutomation);
        const { result } = renderSaveHook({
            ...existingAutomation,
            ...leftoverEmailFields,
            createdBy: { ref: { identifier: "creator" }, login: "creator", email: "creator@example.com" },
        });

        await act(async () => {
            result.current.handleSaveScheduledEmail();
        });

        expect(saveScheduledEmailMock).toHaveBeenCalledWith(
            expect.objectContaining({
                recipients: [{ type: "user", id: "creator", email: "creator@example.com" }],
            }),
        );
    });

    it("keeps the recipients, subject and message of a destination missing from the list", async () => {
        createScheduledEmailMock.mockResolvedValue(createdAutomation);
        const { result } = renderSaveHook({
            ...newAutomation,
            ...leftoverEmailFields,
            notificationChannel: "deleted-channel",
        });

        await act(async () => {
            result.current.handleSaveScheduledEmail();
        });

        expect(createScheduledEmailMock).toHaveBeenCalledWith(
            expect.objectContaining({
                recipients: leftoverEmailFields.recipients,
                details: leftoverEmailFields.details,
            }),
        );
    });
});
