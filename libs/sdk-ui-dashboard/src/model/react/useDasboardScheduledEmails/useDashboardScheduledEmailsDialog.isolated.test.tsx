// (C) 2026 GoodData Corporation

import { type ReactNode } from "react";

import { act, renderHook, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import {
    type IAutomationMetadataObject,
    type IExportDefinitionMetadataObject,
    type IInsight,
    type IInsightWidget,
    type INotificationChannelIdentifier,
    type NotificationChannelDestinationType,
    idRef,
} from "@gooddata/sdk-model";
import { ToastsCenterContextProvider } from "@gooddata/sdk-ui-kit";

import { IntlWrapper } from "../../../presentation/localization/IntlWrapper.js";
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

// the toasts the hook adds render in English, as a person sees them
function DashboardToasts({ children }: { children: ReactNode }) {
    return (
        <IntlWrapper>
            <ToastsCenterContextProvider>{children}</ToastsCenterContextProvider>
        </IntlWrapper>
    );
}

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
        const { result } = renderHook(() => useDashboardScheduledEmailsDialog(), {
            wrapper: DashboardToasts,
        });

        act(() => result.current.onScheduleEmailingCreateSuccess(SCHEDULE));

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

    it.each<[string, NotificationChannelDestinationType]>([
        ["email", "smtp"],
        ["a webhook", "webhook"],
        ["the Notification Panel", "inPlatform"],
        ["Amazon S3", "s3"],
    ])("tells a person the export is scheduled when it goes to %s", async (_, destinationType) => {
        const destination: INotificationChannelIdentifier = {
            type: "notificationChannel",
            id: "destination",
            title: "Destination",
            destinationType,
        };
        state.set(selectWidgets, [WIDGET]);
        state.set(selectInsights, [INSIGHT]);
        state.set(selectNotificationChannels, [destination]);
        const { result } = renderHook(() => useDashboardScheduledEmailsDialog(), {
            wrapper: DashboardToasts,
        });

        act(() =>
            result.current.onScheduleEmailingCreateSuccess({
                ...SCHEDULE,
                notificationChannel: destination.id,
            }),
        );

        const toasts = await screen.findByRole("region");
        expect(within(toasts).getByText("Success: Export scheduled.")).toBeInTheDocument();
    });

    it.each<[string, (dialog: ReturnType<typeof useDashboardScheduledEmailsDialog>) => void, string]>([
        [
            "the export could not be scheduled",
            (dialog) => dialog.onScheduleEmailingCreateError(),
            "Error: Unable to schedule the export — try again later.",
        ],
        [
            "the schedule is saved",
            (dialog) => dialog.onScheduleEmailingUpdateSuccess(),
            "Success: Schedule saved.",
        ],
        [
            "the schedule could not be saved",
            (dialog) => dialog.onScheduleEmailingUpdateError(),
            "Error: Unable to save the schedule — try again later.",
        ],
    ])("tells a person %s, whatever its destination", async (_, callback, text) => {
        state.set(selectWidgets, []);
        state.set(selectInsights, []);
        state.set(selectNotificationChannels, []);
        const { result } = renderHook(() => useDashboardScheduledEmailsDialog(), {
            wrapper: DashboardToasts,
        });

        act(() => callback(result.current));

        const toasts = await screen.findByRole("region");
        expect(within(toasts).getByText(text)).toBeInTheDocument();
    });
});
