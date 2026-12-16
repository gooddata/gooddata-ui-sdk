// (C) 2026 GoodData Corporation

import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import {
    type IAutomationMetadataObject,
    type IAutomationMetadataObjectDefinition,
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
    widget: { identifier: "widget-a" } as { identifier: string } | undefined,
    multipleAttachments: false,
    attachmentWidgets: undefined as Array<{ widget: { identifier: string } }> | undefined,
    writtenExportKeys: undefined as string[] | undefined,
}));

const { S3_CHANNEL } = vi.hoisted(() => {
    const S3_CHANNEL: INotificationChannelIdentifier = {
        type: "notificationChannel",
        id: "s3-channel",
        destinationType: "s3",
        allowedRecipients: "creator",
    };
    return { S3_CHANNEL };
});

vi.mock("../../contexts/ScheduledEmailDialogContext.js", () => ({
    useScheduledEmailDialogContext: () => ({
        createScheduledEmail: createScheduledEmailMock,
        saveScheduledEmail: saveScheduledEmailMock,
        deleteScheduledEmail: vi.fn(),
        widgetLocalIdToTabIdMap: {},
        notificationChannels: [S3_CHANNEL],
        widget: draftState.widget,
        attachmentWidgets: draftState.attachmentWidgets,
    }),
}));

vi.mock("../../contexts/AutomationsContext.js", () => ({
    useAutomationsContext: () => ({
        features: { enableScheduledExportMultipleAttachments: draftState.multipleAttachments },
    }),
}));

vi.mock("./ScheduledExportDraftContext.js", () => ({
    useScheduledExportDraft: () => ({ editedAutomation: draftState.editedAutomation }),
}));

vi.mock("./ScheduledExportFilterWritesContext.js", async (importOriginal) => {
    const actual = await importOriginal<typeof import("./ScheduledExportFilterWritesContext.js")>();
    return {
        ...actual,
        useHasDialogWrittenExportFilters: () =>
            draftState.writtenExportKeys &&
            ((exportDefinition: Parameters<typeof actual.getExportDefinitionKey>[0]) =>
                draftState.writtenExportKeys!.includes(actual.getExportDefinitionKey(exportDefinition))),
    };
});

import { getExportDefinitionKey } from "./ScheduledExportFilterWritesContext.js";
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
// Tests — "All values" filters of export definitions
// ---------------------------------------------------------------------------

describe("useSaveScheduledEmailToBackend — stored 'all values' filters", () => {
    const valueFilter = {
        attributeFilter: {
            displayForm: { identifier: "label.x", type: "displayForm" },
            negativeSelection: false,
            attributeElements: { uris: ["v1"] },
            localIdentifier: "f1",
        },
    };
    const allValuesFilter = {
        attributeFilter: {
            displayForm: { identifier: "label.y", type: "displayForm" },
            negativeSelection: true,
            attributeElements: { uris: [] },
            localIdentifier: "f2",
        },
    };
    const xlsxDefinition = (widget: string) => ({
        id: `xlsx-${widget}`,
        type: "exportDefinition",
        requestPayload: {
            type: "visualizationObject",
            fileName: widget,
            format: "XLSX",
            content: { widget, dashboard: "dash-1", filters: [valueFilter, allValuesFilter] },
        },
    });

    function markWritten(...exportDefinitions: unknown[]) {
        draftState.writtenExportKeys = exportDefinitions.map((exportDefinition) =>
            getExportDefinitionKey(exportDefinition as Parameters<typeof getExportDefinitionKey>[0]),
        );
    }

    it("strips them from the dialog's own export only and keeps the other widget's export unchanged", async () => {
        saveScheduledEmailMock.mockResolvedValue(existingAutomation);
        const own = xlsxDefinition("widget-a");
        const other = xlsxDefinition("widget-b");
        const { result } = renderSaveHook({
            ...existingAutomation,
            exportDefinitions: [own, other],
        } as unknown as IAutomationMetadataObject);

        await act(async () => {
            result.current.handleSaveScheduledEmail();
        });

        const saved = saveScheduledEmailMock.mock.calls[0][0].exportDefinitions as unknown as Array<
            ReturnType<typeof xlsxDefinition>
        >;
        // the dialog's own object keeps the F1-2277 cleanup
        expect(saved[0].requestPayload.content.filters).toEqual([valueFilter]);
        // the definition of the object the dialog does not edit passes through unchanged
        expect(saved[1]).toEqual(other);
    });

    it("keeps widget exports unchanged when the dialog is opened for the dashboard", async () => {
        draftState.widget = undefined;
        try {
            saveScheduledEmailMock.mockResolvedValue(existingAutomation);
            const dashboardDefinition = {
                id: "pdf-dash",
                type: "exportDefinition",
                requestPayload: {
                    type: "dashboard",
                    fileName: "dash",
                    format: "PDF",
                    content: {
                        dashboard: "dash-1",
                        filters: [
                            {
                                attributeFilter: {
                                    displayForm: { identifier: "label.x", type: "displayForm" },
                                    negativeSelection: false,
                                    attributeElements: { uris: ["v1"] },
                                    localIdentifier: "d1",
                                },
                            },
                            {
                                attributeFilter: {
                                    displayForm: { identifier: "label.y", type: "displayForm" },
                                    negativeSelection: true,
                                    attributeElements: { uris: [] },
                                    localIdentifier: "d2",
                                },
                            },
                        ],
                    },
                },
            };
            const other = xlsxDefinition("widget-b");
            const { result } = renderSaveHook({
                ...existingAutomation,
                exportDefinitions: [dashboardDefinition, other],
            } as unknown as IAutomationMetadataObject);

            await act(async () => {
                result.current.handleSaveScheduledEmail();
            });

            const saved = saveScheduledEmailMock.mock.calls[0][0].exportDefinitions as unknown as Array<{
                requestPayload: { content: { filters: unknown[] } };
            }>;
            expect(saved[0].requestPayload.content.filters).toEqual([
                dashboardDefinition.requestPayload.content.filters[0],
            ]);
            expect(saved[1]).toEqual(other);
        } finally {
            draftState.widget = { identifier: "widget-a" };
        }
    });

    it("cleans a widget export stored without a widget when the dialog is opened for a widget", async () => {
        saveScheduledEmailMock.mockResolvedValue(existingAutomation);
        const widgetless = xlsxDefinition("widget-a");
        delete (widgetless.requestPayload.content as { widget?: string }).widget;
        const { result } = renderSaveHook({
            ...existingAutomation,
            exportDefinitions: [widgetless],
        } as unknown as IAutomationMetadataObject);

        await act(async () => {
            result.current.handleSaveScheduledEmail();
        });

        const saved = saveScheduledEmailMock.mock.calls[0][0].exportDefinitions as unknown as Array<
            ReturnType<typeof xlsxDefinition>
        >;
        expect(saved[0].requestPayload.content.filters).toEqual([valueFilter]);
    });

    describe.each([
        ["the dialog is opened for the dashboard", undefined],
        ["the dialog is opened for a widget", { identifier: "widget-a" }],
    ])("with multiple attachments, when %s", (_name, dialogWidget) => {
        it("cleans the dashboard and attachment exports and keeps other widgets' exports", async () => {
            draftState.widget = dialogWidget;
            draftState.multipleAttachments = true;
            draftState.attachmentWidgets = [{ widget: { identifier: "widget-b" } }];
            try {
                saveScheduledEmailMock.mockResolvedValue(existingAutomation);
                const dashboardDefinition = {
                    id: "pdf-dash",
                    type: "exportDefinition",
                    requestPayload: {
                        type: "dashboard",
                        fileName: "dash",
                        format: "PDF",
                        content: {
                            dashboard: "dash-1",
                            filters: [
                                {
                                    attributeFilter: {
                                        displayForm: { identifier: "label.x", type: "displayForm" },
                                        negativeSelection: true,
                                        attributeElements: { uris: [] },
                                        localIdentifier: "d1",
                                    },
                                },
                            ],
                        },
                    },
                };
                const attached = xlsxDefinition("widget-b");
                const unrelated = xlsxDefinition("widget-c");
                markWritten(dashboardDefinition, attached, unrelated);
                const { result } = renderSaveHook({
                    ...existingAutomation,
                    exportDefinitions: [dashboardDefinition, attached, unrelated],
                } as unknown as IAutomationMetadataObject);

                await act(async () => {
                    result.current.handleSaveScheduledEmail();
                });

                const saved = saveScheduledEmailMock.mock.calls[0][0].exportDefinitions as unknown as Array<
                    ReturnType<typeof xlsxDefinition>
                >;
                expect(saved[0].requestPayload.content.filters).toEqual([]);
                expect(saved[1].requestPayload.content.filters).toEqual([valueFilter]);
                expect(saved[2]).toEqual(unrelated);
            } finally {
                draftState.widget = { identifier: "widget-a" };
                draftState.multipleAttachments = false;
                draftState.attachmentWidgets = undefined;
                draftState.writtenExportKeys = undefined;
            }
        });
    });

    describe("with multiple attachments, when a stored schedule is edited", () => {
        const dashboardDefinition = () => ({
            id: "pdf-dash",
            type: "exportDefinition",
            requestPayload: {
                type: "dashboard",
                fileName: "dash",
                format: "PDF",
                content: { dashboard: "dash-1", filters: [valueFilter, allValuesFilter] },
            },
        });

        async function saveWithWrittenExports(
            writtenExportIds: string[],
            automation: IAutomationMetadataObject | IAutomationMetadataObjectDefinition = existingAutomation,
            emptyFilterIds: string[] = [],
        ) {
            draftState.widget = undefined;
            draftState.multipleAttachments = true;
            draftState.attachmentWidgets = [
                { widget: { identifier: "widget-a" } },
                { widget: { identifier: "widget-b" } },
            ];
            try {
                saveScheduledEmailMock.mockResolvedValue(existingAutomation);
                createScheduledEmailMock.mockResolvedValue(createdAutomation);
                const definitions = [
                    dashboardDefinition(),
                    xlsxDefinition("widget-a"),
                    xlsxDefinition("widget-b"),
                ];
                definitions.forEach((definition) => {
                    if (emptyFilterIds.includes(definition.id)) {
                        definition.requestPayload.content.filters = [];
                    }
                });
                markWritten(...definitions.filter((definition) => writtenExportIds.includes(definition.id)));
                const { result } = renderSaveHook({
                    ...automation,
                    exportDefinitions: definitions,
                } as unknown as IAutomationMetadataObject);

                await act(async () => {
                    result.current.handleSaveScheduledEmail();
                });

                const mock = automation.id ? saveScheduledEmailMock : createScheduledEmailMock;
                return {
                    definitions,
                    saved: mock.mock.calls.at(-1)![0].exportDefinitions as unknown as typeof definitions,
                };
            } finally {
                draftState.widget = { identifier: "widget-a" };
                draftState.multipleAttachments = false;
                draftState.attachmentWidgets = undefined;
                draftState.writtenExportKeys = undefined;
            }
        }

        it("keeps the stored filters of the exports whose filters the dialog did not write", async () => {
            const { definitions, saved } = await saveWithWrittenExports([]);

            expect(saved).toEqual(definitions);
        });

        it("keeps an empty filter list of an export the dialog did not write", async () => {
            const { definitions, saved } = await saveWithWrittenExports([], existingAutomation, [
                "xlsx-widget-a",
                "pdf-dash",
            ]);

            expect(saved[0].requestPayload.content.filters).toEqual([]);
            expect(saved[1].requestPayload.content.filters).toEqual([]);
            expect(saved).toEqual(definitions);
        });

        it("cleans every export the dialog wrote the filters of", async () => {
            const { definitions, saved } = await saveWithWrittenExports(["pdf-dash", "xlsx-widget-b"]);

            expect(saved[0].requestPayload.content.filters).toEqual([valueFilter]);
            expect(saved[1]).toEqual(definitions[1]);
            expect(saved[2].requestPayload.content.filters).toEqual([valueFilter]);
        });

        it("cleans every export of a new schedule", async () => {
            const { saved } = await saveWithWrittenExports([], newAutomation);

            expect(saved.map((d) => d.requestPayload.content.filters)).toEqual([
                [valueFilter],
                [valueFilter],
                [valueFilter],
            ]);
        });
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

    it("creates the schedule without recipients and with no subject or message", async () => {
        createScheduledEmailMock.mockResolvedValue(createdAutomation);
        const { result } = renderSaveHook({ ...newAutomation, ...leftoverEmailFields });

        await act(async () => {
            result.current.handleSaveScheduledEmail();
        });

        expect(createScheduledEmailMock).toHaveBeenCalledWith(
            expect.objectContaining({
                notificationChannel: S3_CHANNEL.id,
                recipients: [],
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
                recipients: [],
                details: { subject: "", message: "", widgetName: "Revenue" },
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
