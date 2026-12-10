// (C) 2026 GoodData Corporation

import { type ReactNode } from "react";

import { act, renderHook, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { ToastsCenterContextProvider } from "@gooddata/sdk-ui-kit";

import { IntlWrapper } from "../../../presentation/localization/IntlWrapper.js";

import { useDashboardScheduledEmailsManagementDialog } from "./useDashboardScheduledEmailsManagementDialog.js";

vi.mock("../DashboardStoreProvider.js", () => ({
    useDashboardDispatch: () => vi.fn(),
    useDashboardSelector: () => undefined,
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

describe("useDashboardScheduledEmailsManagementDialog", () => {
    it("tells a person the schedule is deleted, whatever its destination", async () => {
        const { result } = renderHook(() => useDashboardScheduledEmailsManagementDialog(), {
            wrapper: DashboardToasts,
        });

        act(() => result.current.onScheduleEmailingDeleteSuccess());

        const toasts = await screen.findByRole("region");
        expect(within(toasts).getByText("Success: Schedule deleted.")).toBeInTheDocument();
    });

    it("tells a person the schedule could not be deleted, whatever its destination", async () => {
        const { result } = renderHook(() => useDashboardScheduledEmailsManagementDialog(), {
            wrapper: DashboardToasts,
        });

        act(() => result.current.onScheduleEmailingDeleteError());

        const toasts = await screen.findByRole("region");
        expect(
            within(toasts).getByText("Error: Unable to delete the schedule — try again later."),
        ).toBeInTheDocument();
    });

    it("tells a person the scheduled exports could not be loaded", async () => {
        const { result } = renderHook(() => useDashboardScheduledEmailsManagementDialog(), {
            wrapper: DashboardToasts,
        });

        act(() => result.current.onScheduleEmailingManagementLoadingError());

        const toasts = await screen.findByRole("region");
        expect(
            within(toasts).getByText("Error: Unable to load scheduled exports — try again later."),
        ).toBeInTheDocument();
    });
});
