// (C) 2026 GoodData Corporation

import { useState } from "react";

import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { type IAutomationMetadataObjectDefinition } from "@gooddata/sdk-model";

import { useScheduledExportFilterWrites } from "./ScheduledExportFilterWritesContext.js";

type ExportDefinition = NonNullable<IAutomationMetadataObjectDefinition["exportDefinitions"]>[number];

const dashboardPdf = {
    type: "exportDefinition",
    title: "dash",
    requestPayload: { type: "dashboard", fileName: "dash", format: "PDF", content: { dashboard: "dash-1" } },
} as unknown as ExportDefinition;

const widgetXlsx = (widget: string, filters: unknown[] = []) =>
    ({
        type: "exportDefinition",
        title: widget,
        requestPayload: {
            type: "visualizationObject",
            fileName: widget,
            format: "XLSX",
            content: { widget, dashboard: "dash-1", visualizationObject: "vis", filters },
        },
    }) as unknown as ExportDefinition;

function renderFilterWrites(exportDefinitions: ExportDefinition[]) {
    return renderHook(() => {
        const [automation, setAutomation] = useState<IAutomationMetadataObjectDefinition>({
            type: "automation",
            exportDefinitions,
        } as IAutomationMetadataObjectDefinition);
        return { automation, ...useScheduledExportFilterWrites(setAutomation) };
    });
}

describe("useScheduledExportFilterWrites", () => {
    it("marks nothing for a stored schedule the dialog did not change", () => {
        const { result } = renderFilterWrites([dashboardPdf, widgetXlsx("widget-a")]);

        expect(
            result.current.automation.exportDefinitions!.map(result.current.hasDialogWrittenExportFilters),
        ).toEqual([false, false]);
    });

    it("marks the definitions a filter write changes and keeps the others unmarked", () => {
        const widgetB = widgetXlsx("widget-b");
        const { result } = renderFilterWrites([dashboardPdf, widgetXlsx("widget-a"), widgetB]);

        act(() => {
            result.current.setEditedAutomationWritingFilters((automation) => ({
                ...automation,
                exportDefinitions: automation.exportDefinitions!.map((definition) =>
                    definition === widgetB ? definition : { ...definition },
                ),
            }));
        });

        expect(
            result.current.automation.exportDefinitions!.map(result.current.hasDialogWrittenExportFilters),
        ).toEqual([true, true, false]);
    });

    it("keeps a definition marked after a later option change", () => {
        const { result } = renderFilterWrites([widgetXlsx("widget-a")]);

        act(() => {
            result.current.setEditedAutomationWritingFilters((automation) => ({
                ...automation,
                exportDefinitions: [widgetXlsx("widget-a", ["new filter"])],
            }));
        });
        act(() => {
            result.current.setEditedAutomationAddingExports((automation) => ({
                ...automation,
                exportDefinitions: [{ ...automation.exportDefinitions![0] }],
            }));
        });

        expect(
            result.current.hasDialogWrittenExportFilters(result.current.automation.exportDefinitions![0]),
        ).toBe(true);
    });

    it("marks only the added definitions when the attachments change", () => {
        const { result } = renderFilterWrites([dashboardPdf, widgetXlsx("widget-a")]);

        act(() => {
            result.current.setEditedAutomationAddingExports((automation) => ({
                ...automation,
                exportDefinitions: [
                    ...automation.exportDefinitions!.map((definition) => ({ ...definition })),
                    widgetXlsx("widget-b"),
                ],
            }));
        });

        expect(
            result.current.automation.exportDefinitions!.map(result.current.hasDialogWrittenExportFilters),
        ).toEqual([false, false, true]);
    });

    it("keeps separate marks for two exports of one widget in the same format", () => {
        const first = { ...widgetXlsx("widget-a"), id: "xlsx-1" } as ExportDefinition;
        const second = { ...widgetXlsx("widget-a"), id: "xlsx-2" } as ExportDefinition;
        const { result } = renderFilterWrites([first, second]);

        act(() => {
            result.current.setEditedAutomationWritingFilters((automation) => ({
                ...automation,
                exportDefinitions: [{ ...first }, second],
            }));
        });

        expect(
            result.current.automation.exportDefinitions!.map(result.current.hasDialogWrittenExportFilters),
        ).toEqual([true, false]);
    });
});
