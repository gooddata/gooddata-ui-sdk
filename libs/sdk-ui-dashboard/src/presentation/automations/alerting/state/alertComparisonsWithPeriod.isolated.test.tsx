// (C) 2026 GoodData Corporation

import { type PropsWithChildren } from "react";

import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
    type FilterContextItem,
    type IAutomationMetadataObject,
    type IDateRangeParameterMetadataObject,
    type IInsight,
    idRef,
    isParameterizedDateFilter,
    newBucket,
    newDashboardParameterizedDateFilter,
    newInsightDefinition,
    newPreviousPeriodMeasure,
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
import { AlertMetricComparatorType } from "../types.js";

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
    {
        alertToEdit,
        insight,
        dateRangeCatalog = [],
    }: {
        alertToEdit?: IAutomationMetadataObject;
        insight?: IInsight;
        dateRangeCatalog?: IDateRangeParameterMetadataObject[];
    },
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
                        parameters: { ...AUTOMATIONS_CONTEXT.parameters, dateRangeCatalog },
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
// no end, which the comparisons do not need: they shift the current period of the alert's granularity
const lastQuarter: IDateRangeParameterMetadataObject = {
    type: "parameter",
    id: "last_quarter",
    uri: "/last_quarter",
    ref: LAST_QUARTER,
    title: "Last quarter",
    description: "",
    production: true,
    deprecated: false,
    unlisted: false,
    definition: { type: "DATE_RANGE", defaultValue: { granularity: "GDC.time.quarter", from: "2026-3" } },
};

function expectComparisonsOffered(
    result: ReturnType<typeof renderAlertingDialog>["result"],
    savesPeriod: boolean,
    offered: boolean,
) {
    const savedFilters = result.current.draft.editedAutomation?.alert?.execution.filters ?? [];
    expect(savedFilters.some(isParameterizedDateFilter)).toBe(savesPeriod);
    expect(
        result.current.data.supportedMeasures.map((measure) => measure.comparisonsOffered !== false),
    ).toEqual([offered]);
}

describe("the comparisons an alert without a widget offers", () => {
    it.each<[string, FilterContextItem, IDateRangeParameterMetadataObject[], boolean, boolean]>([
        ["not with a period the catalog does not have an edited alert saves", period, [], true, false],
        ["with a period the catalog has an edited alert saves", period, [lastQuarter], true, true],
        ["with another date filter an edited alert saves", lastMonth, [], false, true],
    ])("are offered %s", (_, dateFilter, dateRangeCatalog, savesPeriod, offered) => {
        const { result } = renderAlertingDialog([dateFilter], {
            alertToEdit: alertWithoutWidget,
            dateRangeCatalog,
        });

        act(() => result.current.filters.onFiltersChange([dateFilter]));

        expectComparisonsOffered(result, savesPeriod, offered);
    });

    // a new alert has measures without a widget only from an insight a context decorator gives
    it.each<[string, FilterContextItem, IDateRangeParameterMetadataObject[], boolean, boolean]>([
        ["not with a period the catalog does not have a new alert saves", period, [], true, false],
        ["with a period the catalog has a new alert saves", period, [lastQuarter], true, true],
        ["with another date filter a new alert saves", lastMonth, [], false, true],
    ])("are offered %s", (_, dateFilter, dateRangeCatalog, savesPeriod, offered) => {
        const { result } = renderAlertingDialog([dateFilter], { insight, dateRangeCatalog });

        expectComparisonsOffered(result, savesPeriod, offered);
    });
});

describe("the previous period an alert offers with a headline that compares with its own measure", () => {
    const previousPeriod = newPreviousPeriodMeasure("m1", [{ dataSet: CLOSED, periodsAgo: 1 }], (m) =>
        m.localId("m1_previous_period"),
    );
    const headlineWithPreviousPeriod: IInsight = {
        insight: {
            ...newInsightDefinition("local:headline", (b) =>
                b.buckets([
                    newBucket("measures", SENTINEL_MEASURE.measure),
                    newBucket("secondary_measures", previousPeriod),
                ]),
            ).insight,
            identifier: "insight-2",
            uri: "/insight-2",
            ref: idRef("insight-2", "insight"),
        },
    };
    const withRange = (to?: string): IDateRangeParameterMetadataObject => ({
        ...lastQuarter,
        definition: {
            type: "DATE_RANGE",
            defaultValue: { granularity: "GDC.time.quarter", from: "2026-3", ...(to ? { to } : {}) },
        },
    });

    // the headline has no granularity, so its comparison reads the parameter's range, which needs both ends
    it.each<[string, IDateRangeParameterMetadataObject, boolean]>([
        ["with both ends", withRange("2026-4"), true],
        ["not without an end", withRange(), false],
    ])("is offered %s", (_, parameter, offered) => {
        const { result } = renderAlertingDialog([period], {
            insight: headlineWithPreviousPeriod,
            dateRangeCatalog: [parameter],
        });

        const [metric] = result.current.data.supportedMeasures;
        expect(metric.comparators.map((comparator) => comparator.comparator)).toEqual([
            AlertMetricComparatorType.PreviousPeriod,
        ]);
        expect(metric.comparisonsOffered !== false).toBe(offered);
    });
});
