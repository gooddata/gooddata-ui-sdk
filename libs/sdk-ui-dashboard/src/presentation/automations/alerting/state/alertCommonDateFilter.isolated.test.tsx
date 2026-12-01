// (C) 2026 GoodData Corporation

import { type PropsWithChildren } from "react";

import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
    type FilterContextItem,
    type IAutomationMetadataObject,
    type IAutomationMetadataObjectDefinition,
    type IDateRangeParameterMetadataObject,
    type IInsight,
    type IInsightWidget,
    areObjRefsEqual,
    dashboardFilterLocalIdentifier,
    filterLocalIdentifier,
    filterObjRef,
    idRef,
    isDashboardCommonDateFilterOfAnyType,
    isDateFilterOfAnyType,
    newAllTimeDashboardDateFilter,
    newDashboardParameterizedDateFilter,
    newInsightDefinition,
    newParameterizedDateFilter,
    newRelativeDashboardDateFilter,
} from "@gooddata/sdk-model";

import { dashboardFilterToFilterContextItem } from "../../../../_staging/dashboard/dashboardFilterContext.js";
import { getDashboardFiltersOnly } from "../../../../model/commandHandlers/scheduledEmail/initializeAutomationsHandler.js";
import { IntlWrapper } from "../../../localization/IntlWrapper.js";
import { AlertingDialogContextProvider } from "../../contexts/AlertingDialogContext.js";
import { AutomationsContextProvider } from "../../contexts/AutomationsContext.js";
import { type useValidateExistingAutomationFilters } from "../../shared/automationFilters/hooks/useValidateExistingAutomationFilters.js";
import {
    ALERTING_DIALOG_CONTEXT,
    AUTOMATIONS_CONTEXT,
    NEXT_FILTER,
    SENTINEL_MEASURE,
    SENTINEL_WIDGET,
} from "../tests/alerting.test.helpers.js";

import { useAlertFilters } from "./AlertFiltersContext.js";
import { AlertingDialogStateProvider } from "./AlertingDialogStateProvider.js";
import { useAlertDialogValidity } from "./useAlertDialogValidity.js";
import { useAlertSubmit } from "./useAlertSubmit.js";
import { type useAlertSupportedMetrics } from "./useAlertSupportedMetrics.js";

// Measures come from an execution result and staleness from the dashboard store; the draft, its filter
// writes and the submit run for real.
const { mockUseAlertSupportedMetrics, mockUseValidateExistingAutomationFilters } = vi.hoisted(() => ({
    mockUseAlertSupportedMetrics: vi.fn<typeof useAlertSupportedMetrics>(),
    mockUseValidateExistingAutomationFilters: vi.fn<typeof useValidateExistingAutomationFilters>(),
}));

vi.mock("./useAlertSupportedMetrics.js", () => ({
    useAlertSupportedMetrics: mockUseAlertSupportedMetrics,
}));

vi.mock("../../shared/automationFilters/hooks/useValidateExistingAutomationFilters.js", () => ({
    useValidateExistingAutomationFilters: mockUseValidateExistingAutomationFilters,
}));

const createAlert =
    vi.fn<(alert: IAutomationMetadataObjectDefinition) => Promise<IAutomationMetadataObject>>();
const saveAlert = vi.fn<(alert: IAutomationMetadataObject) => Promise<IAutomationMetadataObject>>();

beforeEach(() => {
    mockUseAlertSupportedMetrics.mockReturnValue({
        measureFormatMap: {},
        supportedMeasures: [SENTINEL_MEASURE],
        supportedAttributes: [],
        isResultLoading: false,
        getAttributeValues: vi.fn(),
        getMetricValue: vi.fn(),
    });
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
    createAlert.mockResolvedValue(alertWithCommonPeriod);
    saveAlert.mockImplementation((alert) => Promise.resolve(alert));
});

const CLOSED = idRef("closed", "dataSet");
const CREATED = idRef("created", "dataSet");
const LAST_QUARTER = idRef("last_quarter", "parameter");
const THIS_YEAR = idRef("this_year", "parameter");
const COMMON_DATE_FILTER_ID = "common_date";

const lastQuarter: IDateRangeParameterMetadataObject = {
    type: "parameter",
    definition: { type: "DATE_RANGE", defaultValue: { granularity: "GDC.time.quarter", from: "2026-01" } },
    id: "last_quarter",
    ref: LAST_QUARTER,
    uri: "/parameters/last_quarter",
    title: "Last quarter",
    description: "",
    production: true,
    deprecated: false,
    unlisted: false,
};

const widget: IInsightWidget = { ...SENTINEL_WIDGET, dateDataSet: CLOSED };
const commonPeriod = newDashboardParameterizedDateFilter(LAST_QUARTER, {
    localIdentifier: COMMON_DATE_FILTER_ID,
});
const commonAllTime = newAllTimeDashboardDateFilter(undefined, COMMON_DATE_FILTER_ID);

const alertWithCommonPeriod: IAutomationMetadataObject = {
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
            filters: [
                newParameterizedDateFilter(CLOSED, LAST_QUARTER, { localIdentifier: COMMON_DATE_FILTER_ID }),
            ],
        },
        trigger: { state: "ACTIVE" },
    },
    metadata: {
        widget: "widget-1",
        visibleFilters: [
            { localIdentifier: COMMON_DATE_FILTER_ID, title: "Date range", isAllTimeDateFilter: false },
        ],
        commonDateFilter: { localIdentifier: COMMON_DATE_FILTER_ID },
    },
};

function renderAlertingDialog({
    selectedFilters = [],
    hiddenFilters = [],
    alertToEdit,
    insight,
}: {
    selectedFilters?: FilterContextItem[];
    hiddenFilters?: FilterContextItem[];
    alertToEdit?: IAutomationMetadataObject;
    insight?: IInsight;
}) {
    // as the dashboard reads it, also without one
    const commonDateFilterId = dashboardFilterLocalIdentifier(
        [...selectedFilters, ...hiddenFilters].find(isDashboardCommonDateFilterOfAnyType) ?? commonAllTime,
    );

    function Wrapper({ children }: PropsWithChildren) {
        return (
            <IntlWrapper>
                <AutomationsContextProvider
                    value={{
                        ...AUTOMATIONS_CONTEXT,
                        commonDateFilterId,
                        availableFilters: [...selectedFilters, ...hiddenFilters],
                        defaultSelectedFilters: selectedFilters,
                        automationAvailableFilters: selectedFilters,
                        hiddenFilters,
                        parameters: { ...AUTOMATIONS_CONTEXT.parameters, dateRangeCatalog: [lastQuarter] },
                    }}
                >
                    <AlertingDialogContextProvider
                        value={{
                            ...ALERTING_DIALOG_CONTEXT,
                            mode: alertToEdit ? "edit" : "create",
                            widget,
                            insight,
                            hiddenFilters,
                            commonDateFilterId,
                            alertToEdit,
                            createAlert,
                            saveAlert,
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
            submit: useAlertSubmit({}).submit,
            filters: useAlertFilters(),
            isSubmitDisabled: useAlertDialogValidity().isSubmitDisabled,
        }),
        { wrapper: Wrapper },
    );
}

async function createdAlert(props: Parameters<typeof renderAlertingDialog>[0]) {
    const { result, unmount } = renderAlertingDialog(props);
    await act(() => result.current.submit());
    unmount();
    const definition = createAlert.mock.calls.at(-1)?.[0];
    if (!definition) {
        throw new Error("The alert was not created.");
    }
    // an alert has no export definitions
    const { exportDefinitions: _exportDefinitions, ...alertDefinition } = definition;
    const alert: IAutomationMetadataObject = {
        ...alertDefinition,
        type: "automation",
        id: "alert-2",
        ref: idRef("alert-2", "automation"),
        uri: "/alert-2",
        title: definition.title ?? "",
        description: definition.description ?? "",
        production: true,
        deprecated: false,
        unlisted: false,
    };
    return alert;
}

// the date filter the alert stores for the common date filter, on the widget's date data set
function storedCommonDateFilterId(alert: IAutomationMetadataObjectDefinition) {
    const storedCommonDateFilter = alert.alert?.execution.filters
        .filter(isDateFilterOfAnyType)
        .find((filter) => areObjRefsEqual(filterObjRef(filter), CLOSED));
    return storedCommonDateFilter && filterLocalIdentifier(storedCommonDateFilter);
}

describe("the common date filter an alert saves", () => {
    it.each([
        ["visible with a period", [commonPeriod], [], { localIdentifier: COMMON_DATE_FILTER_ID }],
        ["hidden with a period", [], [commonPeriod], { localIdentifier: COMMON_DATE_FILTER_ID }],
        [
            "visible at All time",
            [commonAllTime],
            [],
            { localIdentifier: COMMON_DATE_FILTER_ID, isAllTimeDateFilter: true },
        ],
        [
            "hidden at All time",
            [],
            [commonAllTime],
            { localIdentifier: COMMON_DATE_FILTER_ID, isAllTimeDateFilter: true },
        ],
    ])(
        "records the dashboard's common date filter %s",
        async (_desc, selectedFilters, hiddenFilters, expected) => {
            const { result } = renderAlertingDialog({ selectedFilters, hiddenFilters });

            await act(() => result.current.submit());

            expect(createAlert).toHaveBeenCalledOnce();
            expect(createAlert.mock.calls[0]?.[0].metadata?.commonDateFilter).toEqual(expected);
        },
    );

    it("keeps the recorded common date filter when an edit leaves the filters as they are", async () => {
        const { result } = renderAlertingDialog({
            selectedFilters: [commonAllTime],
            alertToEdit: alertWithCommonPeriod,
        });

        await act(() => result.current.submit());

        expect(saveAlert.mock.calls[0]?.[0].metadata?.commonDateFilter).toEqual({
            localIdentifier: COMMON_DATE_FILTER_ID,
        });
    });

    it("records the common date filter again when an edit changes the filters", async () => {
        const { result } = renderAlertingDialog({
            selectedFilters: [commonPeriod],
            alertToEdit: alertWithCommonPeriod,
        });

        act(() => result.current.filters.onFiltersChange([commonAllTime]));
        await act(() => result.current.submit());

        expect(saveAlert.mock.calls[0]?.[0].metadata?.commonDateFilter).toEqual({
            localIdentifier: COMMON_DATE_FILTER_ID,
            isAllTimeDateFilter: true,
        });
    });
});

describe("a common date filter without a local identifier", () => {
    const commonPeriodWithoutId = newDashboardParameterizedDateFilter(LAST_QUARTER);
    const commonRangeWithoutId = newRelativeDashboardDateFilter("GDC.time.month", -3, -1);
    const closedAllTime = newAllTimeDashboardDateFilter(CLOSED, "closed_all_time");
    const insightFilteredByCreated: IInsight = {
        insight: {
            ...newInsightDefinition("local:table", (b) =>
                b.title("Deals").filters([newParameterizedDateFilter(CREATED, THIS_YEAR)]),
            ).insight,
            identifier: "deals",
            uri: "/deals",
            ref: idRef("deals", "insight"),
        },
    };

    it.each([
        ["a period", "visible", commonPeriodWithoutId],
        ["a period", "hidden", commonPeriodWithoutId],
        ["a range", "visible", commonRangeWithoutId],
        ["a range", "hidden", commonRangeWithoutId],
    ])(
        "gives the common date filter with %s, %s, one local identifier in the stored filter and the record",
        async (_kind, visibility, commonDateFilter) => {
            const alert = await createdAlert({
                selectedFilters: visibility === "visible" ? [commonDateFilter] : [],
                hiddenFilters: visibility === "hidden" ? [commonDateFilter] : [],
            });

            expect(storedCommonDateFilterId(alert)).toBe("0_dateFilter");
            expect(alert.metadata?.commonDateFilter).toEqual({ localIdentifier: "0_dateFilter" });
        },
    );

    it.each([
        [
            "a period",
            commonPeriodWithoutId,
            newDashboardParameterizedDateFilter(LAST_QUARTER, { localIdentifier: "0_dateFilter" }),
        ],
        [
            "a range",
            commonRangeWithoutId,
            newRelativeDashboardDateFilter("GDC.time.month", -3, -1, undefined, "0_dateFilter"),
        ],
    ])(
        "restores the common date filter with %s after a date filter at All time left the dashboard",
        async (_kind, commonDateFilter, restoredCommonDateFilter) => {
            const alert = await createdAlert({
                selectedFilters: [commonDateFilter, closedAllTime],
                insight: insightFilteredByCreated,
            });
            // the date filter at All time left, and the dashboard is at All time
            const dashboardAtAllTime = [newAllTimeDashboardDateFilter(undefined, "0_dateFilter")];

            const restored = getDashboardFiltersOnly(
                alert.alert?.execution.filters ?? [],
                insightFilteredByCreated,
                widget,
                dashboardAtAllTime,
                alert.metadata?.visibleFilters,
                alert.metadata?.commonDateFilter,
            );

            expect(restored.map((filter) => dashboardFilterToFilterContextItem(filter, true))).toEqual([
                restoredCommonDateFilter,
            ]);
        },
    );

    it("leaves an alert with a hidden one valid when it opens again", async () => {
        const alert = await createdAlert({
            hiddenFilters: [commonPeriodWithoutId],
        });
        const actual = await vi.importActual<
            typeof import("../../shared/automationFilters/hooks/useValidateExistingAutomationFilters.js")
        >("../../shared/automationFilters/hooks/useValidateExistingAutomationFilters.js");
        mockUseValidateExistingAutomationFilters.mockImplementation(
            actual.useValidateExistingAutomationFilters,
        );

        const { result } = renderAlertingDialog({
            hiddenFilters: [commonPeriodWithoutId],
            alertToEdit: alert,
        });

        expect(result.current.filters.filtersAreStale).toBe(false);
        expect(result.current.filters.automationIsValid).toBe(true);
    });

    it("reports no change when an edit writes the same filters again", async () => {
        const alert = await createdAlert({
            hiddenFilters: [commonPeriodWithoutId],
        });

        const { result } = renderAlertingDialog({
            hiddenFilters: [commonPeriodWithoutId],
            alertToEdit: alert,
        });
        act(() => result.current.filters.onFiltersChange(result.current.filters.selectedFilters));

        expect(result.current.isSubmitDisabled).toBe(true);
    });

    it("keeps the stored filter and the record in sync when an edit changes the filters", async () => {
        const alert = await createdAlert({
            hiddenFilters: [commonPeriodWithoutId],
        });

        const { result } = renderAlertingDialog({
            hiddenFilters: [commonPeriodWithoutId],
            alertToEdit: alert,
        });
        act(() => result.current.filters.onFiltersChange([NEXT_FILTER]));
        await act(() => result.current.submit());

        const saved = saveAlert.mock.calls[0]?.[0];
        expect(saved && storedCommonDateFilterId(saved)).toBe("0_dateFilter");
        expect(saved?.metadata?.commonDateFilter).toEqual({ localIdentifier: "0_dateFilter" });
    });
});
