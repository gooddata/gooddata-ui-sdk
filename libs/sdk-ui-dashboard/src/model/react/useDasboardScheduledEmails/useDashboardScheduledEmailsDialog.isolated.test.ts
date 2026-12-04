// (C) 2026 GoodData Corporation

import { renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import {
    type IAutomationMetadataObject,
    type IExportDefinitionMetadataObject,
    type IInsight,
    type IInsightWidget,
    idRef,
} from "@gooddata/sdk-model";

import { type AutomationInteractionData } from "../../events/userInteraction.js";
import { selectInsights } from "../../store/insights/insightsSelectors.js";
import { selectNotificationChannels } from "../../store/notificationChannels/notificationChannelsSelectors.js";
import { selectWidgets } from "../../store/tabs/layout/layoutSelectors.js";

import { useDashboardScheduledEmailsDialog } from "./useDashboardScheduledEmailsDialog.js";

const { state, automationInteraction } = vi.hoisted(() => ({
    state: new Map<unknown, unknown>(),
    automationInteraction: vi.fn<(data: AutomationInteractionData) => void>(),
}));

vi.mock("../DashboardStoreProvider.js", () => ({
    useDashboardDispatch: () => vi.fn(),
    useDashboardSelector: (selector: unknown) => state.get(selector),
}));

vi.mock("../useDashboardUserInteraction.js", () => ({
    useDashboardUserInteraction: () => ({ automationInteraction }),
}));

vi.mock("@gooddata/sdk-ui-kit", async (importOriginal) => {
    const actual = await importOriginal<typeof import("@gooddata/sdk-ui-kit")>();
    return { ...actual, useToastMessage: () => ({ addSuccess: vi.fn(), addError: vi.fn() }) };
});

const WIDGET: IInsightWidget = {
    type: "insight",
    insight: idRef("insight", "insight"),
    ref: idRef("widget"),
    uri: "/widget",
    identifier: "widget",
    localIdentifier: "widget",
    title: "Widget",
    description: "",
    ignoreDashboardFilters: [],
    drills: [],
};

const INSIGHT: IInsight = {
    insight: {
        identifier: "insight",
        uri: "/insight",
        ref: idRef("insight", "insight"),
        title: "Insight",
        visualizationUrl: "local:table",
        buckets: [],
        filters: [],
        sorts: [],
        properties: {},
    },
};

const widgetExport = (format: "PNG" | "XLSX"): IExportDefinitionMetadataObject => ({
    type: "exportDefinition",
    id: format,
    ref: idRef(format, "exportDefinition"),
    uri: `/${format}`,
    title: "",
    description: "",
    production: true,
    deprecated: false,
    unlisted: false,
    requestPayload: {
        type: "visualizationObject",
        fileName: "widget",
        format,
        content: { visualizationObject: "insight", widget: "widget", dashboard: "dashboard" },
    },
});

const SCHEDULE: IAutomationMetadataObject = {
    type: "automation",
    id: "schedule",
    ref: idRef("schedule", "automation"),
    uri: "/schedule",
    title: "Schedule",
    description: "",
    production: true,
    deprecated: false,
    unlisted: false,
    exportDefinitions: [widgetExport("PNG"), widgetExport("XLSX")],
};

describe("useDashboardScheduledEmailsDialog", () => {
    it("reports the object and the formats of a created schedule", () => {
        state.set(selectWidgets, [WIDGET]);
        state.set(selectInsights, [INSIGHT]);
        state.set(selectNotificationChannels, []);
        const { result } = renderHook(() => useDashboardScheduledEmailsDialog());

        result.current.onScheduleEmailingCreateSuccess(SCHEDULE);

        expect(automationInteraction).toHaveBeenCalledExactlyOnceWith(
            expect.objectContaining({
                type: "scheduledExportCreated",
                automation_source: "widget",
                automation_visualization_type: "local:table",
                automation_attachments: [
                    { object_type: "widget", visualization_type: "local:table", formats: ["PNG", "XLSX"] },
                ],
            }),
        );
    });
});
