// (C) 2026 GoodData Corporation

import { type PropsWithChildren } from "react";

import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
    type FilterContextItem,
    type IAutomationMetadataObject,
    type IInsight,
    idRef,
    isParameterizedDateFilter,
    newBucket,
    newDashboardParameterizedDateFilter,
    newInsightDefinition,
    newRelativeDashboardDateFilter,
} from "@gooddata/sdk-model";

import { IntlWrapper } from "../../../localization/IntlWrapper.js";
import { AlertingDialogContextProvider } from "../../contexts/AlertingDialogContext.js";
import { AutomationsContextProvider } from "../../contexts/AutomationsContext.js";
import { type useValidateExistingAutomationFilters } from "../../shared/automationFilters/hooks/useValidateExistingAutomationFilters.js";
import {
    ALERTING_DIALOG_CONTEXT,
    AUTOMATIONS_CONTEXT,
    SENTINEL_MEASURE,
} from "../tests/alerting.test.helpers.js";

import { useAlertData } from "./AlertDataContext.js";
import { useAlertDraft } from "./AlertDraftContext.js";
import { useAlertFilters } from "./AlertFiltersContext.js";
import { AlertingDialogStateProvider } from "./AlertingDialogStateProvider.js";

// Staleness comes from the dashboard store; the supported measures and the draft's filter writes run
// for real.
const { mockUseValidateExistingAutomationFilters } = vi.hoisted(() => ({
    mockUseValidateExistingAutomationFilters: vi.fn<typeof useValidateExistingAutomationFilters>(),
}));

vi.mock("../../shared/automationFilters/hooks/useValidateExistingAutomationFilters.js", () => ({
    useValidateExistingAutomationFilters: mockUseValidateExistingAutomationFilters,
}));

beforeEach(() => {
    mockUseValidateExistingAutomationFilters.mockReturnValue({
        isValid: true,
        hiddenFilterIsMissingInSavedFilters: false,
        hiddenFilterHasDifferentValueInSavedFilter: false,
        lockedFilterIsMissingInSavedFilters: false,
        lockedFilterHasDifferentValueInSavedFilter: false,
        ignoredFilterIsAppliedInSavedFilters: false,
        removedFilterIsAppliedInSavedFilters: false,
        commonDateFilterIsMissingInSavedVisibleFilters: false,
        visibleFilterIsMissingInSavedFilters: false,
        visibleFiltersAreMissing: false,
        incompatibleSelectionTypeIsAppliedInSavedFilters: false,
        filtersAreStale: false,
    });
});

const CLOSED = idRef("closed", "dataSet");
const LAST_QUARTER = idRef("last_quarter", "parameter");

// as the AI assistant creates it
const alertWithoutWidget: IAutomationMetadataObject = {
    type: "automation",
    id: "alert-1",
    ref: idRef("alert-1", "automation"),
    uri: "/alert-1",
    title: "Alert",
    description: "",
    production: true,
    deprecated: false,
    unlisted: false,
    notificationChannel: "channel-1",
    alert: {
        condition: {
            type: "comparison",
            operator: "GREATER_THAN",
            left: { id: "m1", format: "#,##0", title: "M1" },
            right: 100,
        },
        execution: {
            attributes: [],
            measures: [SENTINEL_MEASURE.measure],
            filters: [],
        },
        trigger: { state: "ACTIVE" },
    },
    metadata: {},
};

const insight: IInsight = {
    insight: {
        ...newInsightDefinition("local:headline", (b) =>
            b.buckets([newBucket("measures", SENTINEL_MEASURE.measure)]),
        ).insight,
        identifier: "insight-1",
        uri: "/insight-1",
        ref: idRef("insight-1", "insight"),
    },
};

function renderAlertingDialog(
    dashboardFilters: FilterContextItem[],
    { alertToEdit, insight }: { alertToEdit?: IAutomationMetadataObject; insight?: IInsight },
) {
    function Wrapper({ children }: PropsWithChildren) {
        return (
            <IntlWrapper>
                <AutomationsContextProvider
                    value={{
                        ...AUTOMATIONS_CONTEXT,
                        availableFilters: dashboardFilters,
                        defaultSelectedFilters: dashboardFilters,
                        automationAvailableFilters: dashboardFilters,
                    }}
                >
                    <AlertingDialogContextProvider
                        value={{
                            ...ALERTING_DIALOG_CONTEXT,
                            mode: alertToEdit ? "edit" : "create",
                            widget: undefined,
                            insight,
                            alertToEdit,
                        }}
                    >
                        <AlertingDialogStateProvider>{children}</AlertingDialogStateProvider>
                    </AlertingDialogContextProvider>
                </AutomationsContextProvider>
            </IntlWrapper>
        );
    }

    return renderHook(
        () => ({
            draft: useAlertDraft(),
            data: useAlertData(),
            filters: useAlertFilters(),
        }),
        { wrapper: Wrapper },
    );
}

const period = newDashboardParameterizedDateFilter(LAST_QUARTER, {
    dataSet: CLOSED,
    localIdentifier: "closed",
});
const lastMonth = newRelativeDashboardDateFilter("GDC.time.month", -1, -1, CLOSED, "closed");

function expectComparisonsOffered(
    result: ReturnType<typeof renderAlertingDialog>["result"],
    offered: boolean,
) {
    const savedFilters = result.current.draft.editedAutomation?.alert?.execution.filters ?? [];
    expect(savedFilters.some(isParameterizedDateFilter)).toBe(!offered);
    expect(
        result.current.data.supportedMeasures.map((measure) => measure.comparisonsOffered !== false),
    ).toEqual([offered]);
}

describe("the comparisons an alert without a widget offers", () => {
    it.each<[string, FilterContextItem, boolean]>([
        ["not with a period an edited alert saves", period, false],
        ["with another date filter an edited alert saves", lastMonth, true],
    ])("are offered %s", (_, dateFilter, offered) => {
        const { result } = renderAlertingDialog([dateFilter], { alertToEdit: alertWithoutWidget });

        act(() => result.current.filters.onFiltersChange([dateFilter]));

        expectComparisonsOffered(result, offered);
    });

    // a new alert has measures without a widget only from an insight a context decorator gives
    it.each<[string, FilterContextItem, boolean]>([
        ["not with a period a new alert saves", period, false],
        ["with another date filter a new alert saves", lastMonth, true],
    ])("are offered %s", (_, dateFilter, offered) => {
        const { result } = renderAlertingDialog([dateFilter], { insight });

        expectComparisonsOffered(result, offered);
    });
});
