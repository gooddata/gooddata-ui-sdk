// (C) 2026 GoodData Corporation

import { act, fireEvent, render } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
    type FilterContextItem,
    type IAutomationMetadataObject,
    type IExportDefinitionMetadataObject,
    idRef,
} from "@gooddata/sdk-model";

const {
    mockUseAutomationsContext,
    mockUseScheduledEmailDialogContext,
    mockUseAutomationFiltersSelect,
    mockUseValidateExistingAutomationFilters,
    mockUseAutomationExportParameters,
} = vi.hoisted(() => ({
    mockUseAutomationsContext: vi.fn(),
    mockUseScheduledEmailDialogContext: vi.fn(),
    mockUseAutomationFiltersSelect: vi.fn(),
    mockUseValidateExistingAutomationFilters: vi.fn(),
    mockUseAutomationExportParameters: vi.fn(),
}));

vi.mock("../../contexts/AutomationsContext.js", () => ({
    useAutomationsContext: mockUseAutomationsContext,
}));

vi.mock("../../contexts/ScheduledEmailDialogContext.js", () => ({
    useScheduledEmailDialogContext: mockUseScheduledEmailDialogContext,
}));

vi.mock("../../shared/automationFilters/useAutomationFiltersSelect.js", () => ({
    useAutomationFiltersSelect: mockUseAutomationFiltersSelect,
}));

vi.mock("../../shared/automationFilters/hooks/useValidateExistingAutomationFilters.js", () => ({
    useValidateExistingAutomationFilters: mockUseValidateExistingAutomationFilters,
}));

vi.mock("../../shared/automationFilters/useAutomationExportParameters.js", () => ({
    useAutomationExportParameters: mockUseAutomationExportParameters,
}));

import { IntlWrapper } from "../../../localization/IntlWrapper.js";
import { AUTOMATIONS_CONTEXT, SCHEDULED_EMAIL_DIALOG_CONTEXT } from "../tests/scheduledEmail.test.helpers.js";
import { VALID_FILTERS_RESULT } from "../tests/scheduledEmailBlocks.test.helpers.js";

import { ScheduledEmailDialogStateProvider } from "./ScheduledEmailDialogStateProvider.js";
import { useScheduledExportActions } from "./ScheduledExportActionsContext.js";
import { useScheduledExportFilters } from "./ScheduledExportFiltersContext.js";
import { useSaveScheduledEmailToBackend } from "./useSaveScheduledEmailToBackend.js";

const valueFilter: FilterContextItem = {
    attributeFilter: {
        localIdentifier: "f1",
        displayForm: idRef("label.x", "displayForm"),
        negativeSelection: false,
        attributeElements: { uris: ["/e1"] },
    },
};

const allValuesFilter: FilterContextItem = {
    attributeFilter: {
        localIdentifier: "f2",
        displayForm: idRef("label.y", "displayForm"),
        negativeSelection: true,
        attributeElements: { uris: [] },
    },
};

const dashboardPdf = {
    id: "pdf-dash",
    type: "exportDefinition",
    title: "dash",
    requestPayload: {
        type: "dashboard",
        fileName: "dash",
        format: "PDF",
        content: { dashboard: "dashboard-1", filters: [valueFilter, allValuesFilter] },
    },
} as unknown as IExportDefinitionMetadataObject;

const widgetXlsx = {
    id: "xlsx-widget-b",
    type: "exportDefinition",
    title: "widget-b",
    requestPayload: {
        type: "visualizationObject",
        fileName: "widget-b",
        format: "XLSX",
        content: {
            widget: "widget-b",
            dashboard: "dashboard-1",
            visualizationObject: "vis-b",
            filters: [valueFilter, allValuesFilter],
        },
    },
} as unknown as IExportDefinitionMetadataObject;

const rewrittenWidgetXlsx = {
    ...widgetXlsx,
    requestPayload: {
        ...widgetXlsx.requestPayload,
        content: { ...widgetXlsx.requestPayload.content, filters: [valueFilter, allValuesFilter] },
    },
} as IExportDefinitionMetadataObject;

const storedSchedule = {
    type: "automation",
    id: "auto-1",
    identifier: "auto-1",
    ref: idRef("auto-1", "automation"),
    uri: "/auto-1",
    title: "Stored schedule",
    description: "",
    production: true,
    deprecated: false,
    unlisted: false,
    notificationChannel: SCHEDULED_EMAIL_DIALOG_CONTEXT.notificationChannels[0].id,
    recipients: [],
    schedule: { cron: "0 0 * * *", firstRun: "2026-01-01T00:00:00.000Z", timezone: "Europe/Prague" },
    details: { subject: "", message: "" },
    exportDefinitions: [dashboardPdf, widgetXlsx],
} as unknown as IAutomationMetadataObject;

const saveScheduledEmail = vi.fn((automation: IAutomationMetadataObject) => Promise.resolve(automation));

function savedFilters(): Record<string, unknown> {
    const saved = saveScheduledEmail.mock.calls.at(-1)![0];
    return Object.fromEntries(
        (saved.exportDefinitions ?? []).map((exportDefinition) => [
            exportDefinition.id,
            exportDefinition.requestPayload.content.filters,
        ]),
    );
}

function Probe() {
    const { onFiltersChange } = useScheduledExportFilters();
    const { setEditedAutomation } = useScheduledExportActions();
    const { handleSaveScheduledEmail } = useSaveScheduledEmailToBackend({});

    return (
        <>
            <button
                data-testid="change-filters"
                onClick={() => onFiltersChange([valueFilter, allValuesFilter])}
            >
                change filters
            </button>
            <button
                data-testid="custom-write"
                onClick={() =>
                    setEditedAutomation((automation) => ({
                        ...automation,
                        exportDefinitions: automation.exportDefinitions?.map((exportDefinition) =>
                            exportDefinition.id === widgetXlsx.id ? rewrittenWidgetXlsx : exportDefinition,
                        ),
                    }))
                }
            >
                custom write
            </button>
            <button data-testid="save" onClick={handleSaveScheduledEmail}>
                save
            </button>
        </>
    );
}

function renderProvider() {
    return render(
        <IntlWrapper>
            <ScheduledEmailDialogStateProvider>
                <Probe />
            </ScheduledEmailDialogStateProvider>
        </IntlWrapper>,
    );
}

async function click(element: HTMLElement) {
    await act(async () => {
        fireEvent.click(element);
    });
}

beforeEach(() => {
    vi.clearAllMocks();
    mockUseAutomationsContext.mockReturnValue({
        ...AUTOMATIONS_CONTEXT,
        features: { ...AUTOMATIONS_CONTEXT.features, enableScheduledExportMultipleAttachments: true },
    });
    mockUseScheduledEmailDialogContext.mockReturnValue({
        ...SCHEDULED_EMAIL_DIALOG_CONTEXT,
        scheduledExportToEdit: storedSchedule,
        saveScheduledEmail,
        attachmentWidgets: [
            {
                widget: { type: "insight", identifier: "widget-b" },
                tabId: "tab-1",
                isOnActiveTab: true,
            },
        ],
    });
    mockUseAutomationFiltersSelect.mockReturnValue({
        editedAutomationFilters: [valueFilter, allValuesFilter],
        setEditedAutomationFilters: vi.fn(),
        storeFilters: true,
        setStoreFilters: vi.fn(),
        availableFilters: [],
        availableFiltersAsVisibleFilters: undefined,
        filtersForNewAutomation: [],
        filtersByTab: undefined,
        editedAutomationFiltersByTab: undefined,
        setEditedAutomationFiltersByTab: vi.fn(),
        availableFiltersAsVisibleFiltersByTab: undefined,
    });
    mockUseValidateExistingAutomationFilters.mockReturnValue(VALID_FILTERS_RESULT);
    mockUseAutomationExportParameters.mockReturnValue({
        parametersEnabled: false,
        visibleParametersByTab: {},
        availableParametersByTab: {},
        flatTabId: undefined,
        onParameterAdd: vi.fn(),
        onParameterChange: vi.fn(),
        onParameterDelete: vi.fn(),
        onParameterAddByTab: vi.fn(),
        onParameterChangeByTab: vi.fn(),
        onParameterDeleteByTab: vi.fn(),
        applyLatest: vi.fn(),
        onStoreParametersChange: vi.fn(),
    });
});

describe("ScheduledEmailDialogStateProvider — 'all values' filters of a stored schedule with multiple attachments", () => {
    it("keeps them when the schedule is saved without edits", async () => {
        const { getByTestId } = renderProvider();

        await click(getByTestId("save"));

        expect(savedFilters()).toEqual({
            [dashboardPdf.id]: [valueFilter, allValuesFilter],
            [widgetXlsx.id]: [valueFilter, allValuesFilter],
        });
    });

    it("removes them from the exports that a filter change writes", async () => {
        const { getByTestId } = renderProvider();

        await click(getByTestId("change-filters"));
        await click(getByTestId("save"));

        expect(savedFilters()).toEqual({
            [dashboardPdf.id]: [valueFilter],
            // the attachment widget has no loaded insight, so the filter change does not write its export
            [widgetXlsx.id]: [valueFilter, allValuesFilter],
        });
    });

    it("removes them from the exports that the public setEditedAutomation action writes", async () => {
        const { getByTestId } = renderProvider();

        await click(getByTestId("custom-write"));
        await click(getByTestId("save"));

        expect(savedFilters()).toEqual({
            [dashboardPdf.id]: [valueFilter, allValuesFilter],
            [widgetXlsx.id]: [valueFilter],
        });
    });
});
