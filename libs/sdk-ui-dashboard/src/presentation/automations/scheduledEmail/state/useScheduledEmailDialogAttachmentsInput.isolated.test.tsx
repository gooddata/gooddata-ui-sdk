// (C) 2026 GoodData Corporation

import { renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const { mockUseAutomationsContext, mockUseScheduledEmailDialogContext } = vi.hoisted(() => ({
    mockUseAutomationsContext: vi.fn(),
    mockUseScheduledEmailDialogContext: vi.fn(),
}));

vi.mock("../../contexts/AutomationsContext.js", () => ({
    useAutomationsContext: mockUseAutomationsContext,
}));

vi.mock("../../contexts/ScheduledEmailDialogContext.js", () => ({
    useScheduledEmailDialogContext: mockUseScheduledEmailDialogContext,
}));

import {
    SENTINEL_INSIGHT as insight,
    SENTINEL_WIDGET as widget,
} from "../tests/scheduledEmail.test.helpers.js";

import { useScheduledEmailDialogAttachmentsInput } from "./useScheduledEmailDialogAttachmentsInput.js";

function renderInput({
    storeFilters,
    dialog = {},
    enableScheduledExportMultipleAttachments = false,
    formatLocale,
}: {
    storeFilters: boolean;
    dialog?: { widget?: typeof widget; insight?: typeof insight };
    enableScheduledExportMultipleAttachments?: boolean;
    formatLocale?: string;
}) {
    mockUseAutomationsContext.mockReturnValue({
        settings: { formatLocale },
        features: {
            enableSlideshowExports: true,
            canExportTabular: true,
            enableScheduledExportMultipleAttachments,
        },
    });
    mockUseScheduledEmailDialogContext.mockReturnValue({ dashboardTitle: "Dashboard", ...dialog });
    return renderHook(() => useScheduledEmailDialogAttachmentsInput(storeFilters)).result.current;
}

describe("useScheduledEmailDialogAttachmentsInput", () => {
    it("stores the filters of a schedule of a single widget whatever the dialog is set to", () => {
        expect(renderInput({ storeFilters: false, dialog: { widget, insight } }).storesFilters).toBe(true);
    });

    it("follows the dialog for a schedule of the dashboard", () => {
        expect(renderInput({ storeFilters: false }).storesFilters).toBe(false);
        expect(renderInput({ storeFilters: true }).storesFilters).toBe(true);
    });

    it("follows the dialog when the schedule of a widget can hold more attachments", () => {
        const dialog = { widget, insight };
        const input = (storeFilters: boolean) =>
            renderInput({ storeFilters, dialog, enableScheduledExportMultipleAttachments: true });

        expect(input(false).storesFilters).toBe(false);
        expect(input(true).storesFilters).toBe(true);
    });

    it("takes the default PDF page size from the format locale", () => {
        expect(renderInput({ storeFilters: true }).defaultPdfPageSize).toBe("A4");
        expect(renderInput({ storeFilters: true, formatLocale: "en-US" }).defaultPdfPageSize).toBe("LETTER");
    });
});
