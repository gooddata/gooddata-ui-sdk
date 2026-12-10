// (C) 2026 GoodData Corporation

import { renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { type IAutomationMetadataObjectDefinition, idRef } from "@gooddata/sdk-model";

// ---------------------------------------------------------------------------
// Mocks
// ---------------------------------------------------------------------------

const widgetExistsByRefMock = vi.fn<(ref: { identifier: string }) => boolean>();
const features = vi.hoisted(() => ({ enableScheduledExportMultipleAttachments: false }));
const widgetLocalIdToTabIdMap = vi.hoisted((): Record<string, string> => ({}));

vi.mock("../../contexts/AutomationsContext.js", () => ({
    useAutomationsContext: () => ({
        widgetExistsByRef: widgetExistsByRefMock,
        widgetLocalIdToTabIdMap,
        features,
    }),
}));

import { useScheduleValidation } from "./useScheduleValidation.js";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function makeSchedule(
    hasDashboardExport: boolean,
    widgetLocalId?: string,
    ...moreWidgetLocalIds: string[]
): IAutomationMetadataObjectDefinition {
    const exportDefinitions: IAutomationMetadataObjectDefinition["exportDefinitions"] = [];
    if (hasDashboardExport) {
        exportDefinitions.push({
            requestPayload: {
                // The sdk-model type guard checks obj.type === "dashboard"
                type: "dashboard",
                format: "PDF",
                content: { dashboard: idRef("dash-1") },
            },
        } as any);
    }
    for (const localId of widgetLocalId ? [widgetLocalId, ...moreWidgetLocalIds] : []) {
        exportDefinitions.push({
            requestPayload: {
                // The sdk-model type guard checks obj.type === "visualizationObject"
                type: "visualizationObject",
                format: "XLSX",
                content: { widget: localId, visualizationObject: idRef("viz-1"), filters: [] },
            },
        } as any);
    }
    return {
        type: "automation",
        exportDefinitions,
    } as unknown as IAutomationMetadataObjectDefinition;
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe("useScheduleValidation (context-aware)", () => {
    it("is valid when the schedule has a dashboard export definition", () => {
        widgetExistsByRefMock.mockReturnValue(false);
        const { result } = renderHook(() => useScheduleValidation(makeSchedule(true)));
        expect(result.current.isValid).toBe(true);
    });

    it("is valid when there is no widget reference (pure dashboard schedule, no viz)", () => {
        widgetExistsByRefMock.mockReturnValue(false);
        const { result } = renderHook(() => useScheduleValidation(makeSchedule(false)));
        expect(result.current.isValid).toBe(true);
    });

    it("is valid when the widget reference resolves to an existing widget", () => {
        widgetExistsByRefMock.mockReturnValue(true);
        const { result } = renderHook(() => useScheduleValidation(makeSchedule(false, "widgetA")));
        expect(result.current.isValid).toBe(true);
    });

    it("is invalid when a widget was referenced but widgetExistsByRef returns false", () => {
        widgetExistsByRefMock.mockReturnValue(false);
        const { result } = renderHook(() => useScheduleValidation(makeSchedule(false, "widgetA")));
        expect(result.current.isValid).toBe(false);
    });

    it("calls widgetExistsByRef with an identifier ref for the widget localId", () => {
        widgetExistsByRefMock.mockReturnValue(false);
        renderHook(() => useScheduleValidation(makeSchedule(false, "someWidget")));
        expect(widgetExistsByRefMock).toHaveBeenCalledWith({ identifier: "someWidget" });
    });

    it("does not call widgetExistsByRef when there is no widget export definition", () => {
        widgetExistsByRefMock.mockClear();
        widgetExistsByRefMock.mockReturnValue(false);
        renderHook(() => useScheduleValidation(makeSchedule(true)));
        expect(widgetExistsByRefMock).not.toHaveBeenCalled();
    });

    describe("with multiple attachments", () => {
        beforeEach(() => {
            features.enableScheduledExportMultipleAttachments = true;
        });
        afterEach(() => {
            features.enableScheduledExportMultipleAttachments = false;
        });

        const existsUnless =
            (deletedId: string) =>
            (ref: { identifier: string }): boolean =>
                ref.identifier !== deletedId;

        it("is invalid when a deleted widget is sent with the dashboard", () => {
            widgetExistsByRefMock.mockImplementation(existsUnless("widgetA"));
            const { result } = renderHook(() => useScheduleValidation(makeSchedule(true, "widgetA")));
            expect(result.current.isValid).toBe(false);
        });

        it("is invalid when a widget other than the first one was deleted", () => {
            widgetExistsByRefMock.mockImplementation(existsUnless("widgetB"));
            const { result } = renderHook(() =>
                useScheduleValidation(makeSchedule(false, "widgetA", "widgetB")),
            );
            expect(result.current.isValid).toBe(false);
        });

        it("is valid once the deleted widget is removed from the edited schedule", () => {
            widgetExistsByRefMock.mockImplementation(existsUnless("widgetB"));
            const { result } = renderHook(() =>
                useScheduleValidation(
                    makeSchedule(false, "widgetA", "widgetB"),
                    makeSchedule(false, "widgetA"),
                ),
            );
            expect(result.current.isValid).toBe(true);
        });

        it("is valid when the widget is on a tab other than the open one", () => {
            widgetExistsByRefMock.mockReturnValue(false);
            widgetLocalIdToTabIdMap["widgetA"] = "tab-2";
            const { result } = renderHook(() => useScheduleValidation(makeSchedule(false, "widgetA")));
            delete widgetLocalIdToTabIdMap["widgetA"];
            expect(result.current.isValid).toBe(true);
        });
    });

    it("checks only the first widget of the stored schedule without multiple attachments", () => {
        widgetExistsByRefMock.mockImplementation((ref) => ref.identifier !== "widgetB");
        const { result } = renderHook(() =>
            useScheduleValidation(makeSchedule(false, "widgetA", "widgetB"), makeSchedule(false)),
        );
        expect(result.current.isValid).toBe(true);
    });
});
