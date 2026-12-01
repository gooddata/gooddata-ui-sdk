// (C) 2026 GoodData Corporation

import { renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import {
    type FilterContextItem,
    type IAutomationMetadataObject,
    idRef,
    newAllTimeDashboardDateFilter,
    newDashboardParameterizedDateFilter,
} from "@gooddata/sdk-model";

import { uiActions } from "../../store/ui/index.js";

import { useDashboardAlertsCommands } from "./useDashboardAlertsCommands.js";

const { dispatch } = vi.hoisted(() => {
    return { dispatch: vi.fn<(action: unknown) => void>() };
});

vi.mock("../DashboardStoreProvider.js", () => ({
    useDashboardDispatch: () => dispatch,
    useDashboardSelector: () => [],
}));

vi.mock("../useDashboardUserInteraction.js", () => ({
    useDashboardUserInteraction: () => ({ automationInteraction: vi.fn<(event: unknown) => void>() }),
}));

const alert = (filters: FilterContextItem[]): IAutomationMetadataObject => ({
    type: "automation",
    id: "alert",
    ref: idRef("alert", "automation"),
    uri: "alert",
    title: "",
    description: "",
    production: true,
    deprecated: false,
    unlisted: false,
    exportDefinitions: [
        {
            type: "exportDefinition",
            id: "export",
            ref: idRef("export", "exportDefinition"),
            uri: "export",
            title: "",
            description: "",
            production: true,
            deprecated: false,
            unlisted: false,
            requestPayload: {
                type: "visualizationObject",
                fileName: "export",
                format: "XLSX",
                content: { visualizationObject: "visualization", filters },
            },
        },
    ],
});

describe("useDashboardAlertsCommands", () => {
    it.each<[string, FilterContextItem]>([
        ["a parameterized date filter", newDashboardParameterizedDateFilter(idRef("period", "parameter"))],
        [
            "an absolute date filter with granularity",
            { dashboardAbsoluteGranularityDateFilter: { granularity: "GDC.time.month", from: "2026-01" } },
        ],
        ["another date filter", newAllTimeDashboardDateFilter()],
    ])("opens the edit dialog for an alert with %s", (_desc, filter) => {
        const alertToEdit = alert([filter]);
        const { result } = renderHook(() => useDashboardAlertsCommands());

        result.current.openAlertDialog(undefined, alertToEdit);

        expect(dispatch).toHaveBeenCalledWith(uiActions.openAlertingDialog({ alert: alertToEdit }));
    });
});
