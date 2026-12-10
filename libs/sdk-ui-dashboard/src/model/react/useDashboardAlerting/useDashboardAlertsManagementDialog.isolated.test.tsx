// (C) 2026 GoodData Corporation

import { type ReactNode } from "react";

import { act, renderHook, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { ToastsCenterContextProvider } from "@gooddata/sdk-ui-kit";

import { IntlWrapper } from "../../../presentation/localization/IntlWrapper.js";

import { useDashboardAlertsManagementDialog } from "./useDashboardAlertsManagementDialog.js";

vi.mock("../DashboardStoreProvider.js", () => ({
    useDashboardDispatch: () => vi.fn(),
    useDashboardSelector: () => ({}),
}));

// the toasts the hook adds render in English, as a person sees them
function DashboardToasts({ children }: { children: ReactNode }) {
    return (
        <IntlWrapper>
            <ToastsCenterContextProvider>{children}</ToastsCenterContextProvider>
        </IntlWrapper>
    );
}

describe("useDashboardAlertsManagementDialog", () => {
    it.each<[string, (dialog: ReturnType<typeof useDashboardAlertsManagementDialog>) => void, string]>([
        ["the alert is deleted", (dialog) => dialog.onAlertingDeleteSuccess(), "Success: Alert deleted."],
        [
            "the alert could not be deleted",
            (dialog) => dialog.onAlertingDeleteError(),
            "Error: Unable to delete the alert — try again later.",
        ],
        [
            "the alerts could not be loaded",
            (dialog) => dialog.onAlertingManagementLoadingError(),
            "Error: Unable to load alerts — try again later.",
        ],
    ])("tells a person %s", async (_, callback, text) => {
        const { result } = renderHook(() => useDashboardAlertsManagementDialog(), {
            wrapper: DashboardToasts,
        });

        act(() => callback(result.current));

        const toasts = await screen.findByRole("region");
        expect(within(toasts).getByText(text)).toBeInTheDocument();
    });
});
