// (C) 2026 GoodData Corporation

import { type ReactNode } from "react";

import { act, renderHook, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { type IAutomationMetadataObject, idRef } from "@gooddata/sdk-model";
import { ToastsCenterContextProvider } from "@gooddata/sdk-ui-kit";

import { IntlWrapper } from "../../../presentation/localization/IntlWrapper.js";
import { selectInsights } from "../../store/insights/insightsSelectors.js";
import { selectNotificationChannels } from "../../store/notificationChannels/notificationChannelsSelectors.js";
import { selectWidgets } from "../../store/tabs/layout/layoutSelectors.js";

import { useDashboardAlertsDialog } from "./useDashboardAlertsDialog.js";

const { state } = vi.hoisted(() => ({
    state: new Map<unknown, unknown>(),
}));

vi.mock("../DashboardStoreProvider.js", () => ({
    useDashboardDispatch: () => vi.fn(),
    useDashboardSelector: (selector: unknown) => state.get(selector),
}));

vi.mock("../useDashboardUserInteraction.js", () => ({
    useDashboardUserInteraction: () => ({ automationInteraction: vi.fn() }),
}));

// the toasts the hook adds render in English, as a person sees them
function DashboardToasts({ children }: { children: ReactNode }) {
    return (
        <IntlWrapper>
            <ToastsCenterContextProvider>{children}</ToastsCenterContextProvider>
        </IntlWrapper>
    );
}

const ALERT: IAutomationMetadataObject = {
    type: "automation",
    id: "alert",
    ref: idRef("alert", "automation"),
    uri: "/alert",
    title: "Alert",
    description: "",
    production: true,
    deprecated: false,
    unlisted: false,
};

describe("useDashboardAlertsDialog", () => {
    it.each<[string, (dialog: ReturnType<typeof useDashboardAlertsDialog>) => void, string]>([
        [
            "the alert is created",
            (dialog) => dialog.onAlertingCreateSuccess(ALERT),
            "Success: Alert created.",
        ],
        [
            "the alert could not be created",
            (dialog) => dialog.onAlertingCreateError(),
            "Error: Unable to create the alert — try again later.",
        ],
        ["the alert is saved", (dialog) => dialog.onAlertingUpdateSuccess(), "Success: Alert saved."],
        [
            "the alert could not be saved",
            (dialog) => dialog.onAlertingUpdateError(),
            "Error: Unable to save the alert — try again later.",
        ],
    ])("tells a person %s", async (_, callback, text) => {
        state.set(selectWidgets, []);
        state.set(selectInsights, []);
        state.set(selectNotificationChannels, []);
        const { result } = renderHook(() => useDashboardAlertsDialog(), { wrapper: DashboardToasts });

        act(() => callback(result.current));

        const toasts = await screen.findByRole("region");
        expect(within(toasts).getByText(text)).toBeInTheDocument();
    });
});
