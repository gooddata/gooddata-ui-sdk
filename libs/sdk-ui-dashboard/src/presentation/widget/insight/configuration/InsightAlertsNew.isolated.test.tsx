// (C) 2026 GoodData Corporation

import { type ReactNode } from "react";

import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { type IAutomationMetadataObject } from "@gooddata/sdk-model";
import { ToastsCenterContextProvider } from "@gooddata/sdk-ui-kit";

import { useAlertingManagementDialogContext } from "../../../automations/contexts/AlertingManagementDialogContext.js";
import { useAutomationsContext } from "../../../automations/contexts/AutomationsContext.js";

const fixtures = vi.hoisted(() => ({
    automationsContext: { locale: "en-US" },
    managementContext: {
        canManageWorkspace: true,
        currentUser: { login: "user" },
        dashboardId: "dashboard-1",
        dashboardTitle: "Dashboard",
        isAlertDialogOpen: false,
        managementDialogContext: {},
        enableAccessibilityMode: false,
        getWidgetByRef: () => undefined,
        getInsightByWidgetRef: () => undefined,
        pauseAlert: vi.fn(),
        resumeAlert: vi.fn(),
    },
    // whether pausing, resuming and deleting an alert reach the backend
    backendSucceeds: true,
}));

vi.mock("@gooddata/sdk-ui", async (importOriginal) => ({
    ...(await importOriginal<typeof import("@gooddata/sdk-ui")>()),
    fillMissingTitles: vi.fn((insight) => Promise.resolve(insight)),
    useBackendStrict: () => ({
        workspace: () => ({
            automations: () => {
                const call = () =>
                    fixtures.backendSucceeds ? Promise.resolve() : Promise.reject(new Error("backend"));
                return { deleteAutomation: call, unsubscribeAutomation: call };
            },
        }),
    }),
    useWorkspaceStrict: () => "workspace-id",
}));

vi.mock("@gooddata/sdk-ui-kit", async () => {
    const actual = await vi.importActual<Record<string, unknown>>("@gooddata/sdk-ui-kit");
    return {
        ...actual,
        OverlayController: { getInstance: () => ({}) },
        OverlayControllerProvider: ({ children }: { children: ReactNode }) => children,
        ScrollablePanel: ({ children }: { children: ReactNode }) => <div>{children}</div>,
    };
});

vi.mock("../../../../model/react/DashboardStoreProvider.js", () => ({
    useDashboardSelector: vi.fn((selector: () => unknown) => selector()),
}));

vi.mock("../../../../model/react/useDashboardAlerting/useDashboardAlerts.js", () => ({
    useDashboardAlerts: () => ({ onAlertingOpen: vi.fn() }),
}));

vi.mock("../../../../model/react/useDashboardAutomations/useDashboardAutomations.js", () => ({
    useDashboardAutomations: () => ({ refreshAutomations: vi.fn() }),
}));

vi.mock("../../../../model/store/automations/automationsSelectors.js", () => ({
    selectAllAutomationsCount: () => 1,
    selectAutomationsIsLoading: () => false,
    selectDashboardUserAutomationAlertsInContext: () => () => [
        { id: "alert-1", title: "Alert 1", alert: { trigger: { state: "ACTIVE" } } },
    ],
}));

vi.mock("../../../../model/store/catalog/catalogSelectors.js", () => ({
    selectCatalogDateDatasets: () => [],
}));

vi.mock("../../../../model/store/config/configSelectors.js", () => ({
    selectEnableComparisonInAlerting: () => false,
    selectLocale: () => "en-US",
}));

vi.mock("../../../../model/store/entitlements/entitlementsSelectors.js", () => ({
    selectEntitlementMaxAutomations: () => ({ value: "10" }),
    selectEntitlementUnlimitedAutomations: () => false,
}));

vi.mock("../../../../model/store/insights/insightsSelectors.js", () => ({
    selectInsightByWidgetRef: () => () => ({ insight: { identifier: "insight-1" } }),
}));

vi.mock("../../../../model/store/permissions/permissionsSelectors.js", () => ({
    selectCanCreateAutomation: () => true,
    selectCanManageWorkspace: () => true,
}));

vi.mock("../../../../model/store/ui/uiSelectors.js", () => ({
    selectExecutionTimestamp: () => undefined,
}));

vi.mock("../../../../model/store/user/userSelectors.js", () => ({
    selectCurrentUser: () => ({ login: "user" }),
}));

vi.mock("../../../automations/alerting/DefaultAlertingDialog/components/AlertDeleteDialog.js", () => ({
    AlertDeleteDialog: ({ onDelete }: { onDelete: () => void }) => (
        <button onClick={onDelete}>confirm delete</button>
    ),
}));

vi.mock("../../../automations/alerting/utils/items.js", () => ({
    getSupportedInsightMeasuresByInsight: () => [{ id: "measure-1" }],
}));

vi.mock("../../../automations/contexts/AutomationsContext.js", () => ({
    useAutomationsContext: () => fixtures.automationsContext,
    AutomationsContextProvider: ({ children }: { children: ReactNode }) => children,
}));

vi.mock("../../../automations/contexts/AlertingManagementDialogContext.js", () => ({
    useAlertingManagementDialogContext: () => fixtures.managementContext,
    AlertingManagementDialogContextProvider: ({ children }: { children: ReactNode }) => children,
}));

vi.mock("./InsightAlertConfig/hooks/useSaveAlertToBackend.js", () => ({
    useSaveAlertToBackend: (callbacks: {
        onPauseSuccess: () => void;
        onPauseError: () => void;
        onResumeSuccess: () => void;
        onResumeError: () => void;
    }) => ({
        handlePauseAlert: () =>
            fixtures.backendSucceeds ? callbacks.onPauseSuccess() : callbacks.onPauseError(),
        handleResumeAlert: () =>
            fixtures.backendSucceeds ? callbacks.onResumeSuccess() : callbacks.onResumeError(),
        isSavingAlert: false,
    }),
}));

vi.mock("./InsightAlertConfig/AlertsList.js", () => ({
    AlertsList: ({
        alerts,
        onPauseAlert,
        onResumeAlert,
        onDeleteAlert,
    }: {
        alerts: IAutomationMetadataObject[];
        onPauseAlert: (alert: IAutomationMetadataObject) => void;
        onResumeAlert: (alert: IAutomationMetadataObject) => void;
        onDeleteAlert: (alert: IAutomationMetadataObject) => void;
    }) => {
        useAutomationsContext();
        useAlertingManagementDialogContext();

        return (
            <div>
                alerts list
                <button onClick={() => onPauseAlert(alerts[0])}>pause</button>
                <button onClick={() => onResumeAlert(alerts[0])}>resume</button>
                <button onClick={() => onDeleteAlert(alerts[0])}>delete</button>
            </div>
        );
    },
}));

vi.mock("./InsightAlertConfig/NoAvailableAlerts.js", () => ({
    NoAvailableMeasures: () => <div>no measures</div>,
}));

import { IntlWrapper } from "../../../localization/IntlWrapper.js";

import { InsightAlertsNew } from "./InsightAlertsNew.js";

// the toasts render in English, as a person sees them
function renderAlerts() {
    render(
        <IntlWrapper>
            <ToastsCenterContextProvider>
                <InsightAlertsNew
                    widget={{ ref: { identifier: "widget-1" }, localIdentifier: "widget-1" } as never}
                    onClose={vi.fn()}
                    onGoBack={vi.fn()}
                />
            </ToastsCenterContextProvider>
        </IntlWrapper>,
    );
}

beforeEach(() => {
    fixtures.backendSucceeds = true;
});

describe("InsightAlertsNew", () => {
    it("renders the alerts list when automation contexts are provided", () => {
        renderAlerts();

        expect(screen.getByText("alerts list")).toBeInTheDocument();
    });

    it.each([
        ["the alert is paused", true, ["pause"], "Success: Alert paused."],
        ["the alert is resumed", true, ["resume"], "Success: Alert resumed."],
        [
            "the alert could not be paused",
            false,
            ["pause"],
            "Error: Unable to save the alert — try again later.",
        ],
        [
            "the alert could not be resumed",
            false,
            ["resume"],
            "Error: Unable to save the alert — try again later.",
        ],
        ["the alert is deleted", true, ["delete", "confirm delete"], "Success: Alert deleted."],
        [
            "the alert could not be deleted",
            false,
            ["delete", "confirm delete"],
            "Error: Unable to delete the alert — try again later.",
        ],
    ])("tells a person %s", async (_, backendSucceeds, clicks, text) => {
        fixtures.backendSucceeds = backendSucceeds;
        renderAlerts();

        for (const name of clicks) {
            fireEvent.click(screen.getByRole("button", { name }));
        }

        const toasts = await screen.findByRole("region");
        expect(await within(toasts).findByText(text)).toBeInTheDocument();
    });
});
