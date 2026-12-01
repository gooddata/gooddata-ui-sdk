// (C) 2026 GoodData Corporation

import { renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
    type FilterContextItem,
    type IAutomationMetadataObject,
    type IAutomationMetadataObjectDefinition,
    type IAutomationVisibleFilter,
    type IInsight,
    type IWidget,
    idRef,
    newAttribute,
    newMeasure,
    newParameterizedDateFilter,
    newPositiveAttributeFilter,
    newPreviousPeriodMeasure,
    newRelativeDateFilter,
} from "@gooddata/sdk-model";

import { type AlertAttribute, type AlertMetric, AlertMetricComparatorType } from "../types.js";

// ---------------------------------------------------------------------------
// Mocks — vi.mock calls are hoisted; factories must not reference top-level
// let/const declared after them. We use vi.fn() inline and retrieve spies via
// vi.mocked() after the import statements.
// ---------------------------------------------------------------------------

vi.mock("../../shared/filters/index.js", () => ({
    getAppliedWidgetFilters: vi.fn(),
    getVisibleFiltersByFilters: vi.fn(),
}));

vi.mock("../../contexts/AutomationsContext.js", () => ({
    useAutomationsContext: () => ({ isFilterRestricted: () => false }),
}));

vi.mock("../utils/transformation.js", async (importOriginal) => {
    const actual = await importOriginal<typeof import("../utils/transformation.js")>();
    return {
        ...actual,
        transformAlertByAttribute: vi.fn(),
        transformAlertByMetric: vi.fn(),
    };
});

// ---------------------------------------------------------------------------
// Imports placed AFTER vi.mock() calls to pick up mocked versions
// ---------------------------------------------------------------------------

import { getAppliedWidgetFilters, getVisibleFiltersByFilters } from "../../shared/filters/index.js";
import { transformAlertByAttribute, transformAlertByMetric } from "../utils/transformation.js";

import {
    useAlertDraftFilterWrites,
    type IUseAlertDraftFilterWritesProps,
} from "./useAlertDraftFilterWrites.js";

// ---------------------------------------------------------------------------
// Typed spy references (resolved after import)
// ---------------------------------------------------------------------------

const getAppliedWidgetFiltersSpy = vi.mocked(getAppliedWidgetFilters);
const getVisibleFiltersByFiltersSpy = vi.mocked(getVisibleFiltersByFilters);
const transformAlertByAttributeSpy = vi.mocked(transformAlertByAttribute);
const transformAlertByMetricSpy = vi.mocked(transformAlertByMetric);

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

const mockSetEditedAutomation = vi.fn();

// Minimal-but-valid IDashboardAttributeFilter — only localIdentifier varies between fixtures,
// the rest is filled with throwaway-but-type-correct values so no cast is needed.
function makeAttributeFilter(localIdentifier: string): FilterContextItem {
    return {
        attributeFilter: {
            displayForm: { identifier: "df1" },
            negativeSelection: false,
            attributeElements: { values: [] },
            localIdentifier,
        },
    };
}

const SENTINEL_FILTERS: FilterContextItem[] = [makeAttributeFilter("f1")];
const SENTINEL_HIDDEN_FILTERS: FilterContextItem[] = [makeAttributeFilter("hidden1")];
const SENTINEL_VISIBLE_FILTERS: IAutomationVisibleFilter[] = [{ localIdentifier: "vf1" }];

// IWidget/IInsight are large identity-bearing unions (ref/uri/id plus kind-specific required
// fields) whose shape is irrelevant here — getAppliedWidgetFilters/getVisibleFiltersByFilters
// are mocked and the test only asserts these were forwarded by reference. Building fully valid
// instances would be pure boilerplate, so we keep the assertion.
const SENTINEL_WIDGET: IWidget = {
    identifier: "widget1",
} as unknown as IWidget;
const SENTINEL_INSIGHT: IInsight = {
    insight: { identifier: "insight1" },
} as unknown as IInsight;
const SENTINEL_COMMON_DATE_FILTER_ID = "common-date-filter-id";
const SENTINEL_SUPPORTED_MEASURES: AlertMetric[] = [
    {
        measure: newMeasure("m1", (m) => m.localId("m1")),
        isPrimary: true,
        comparators: [],
    },
];
const SENTINEL_SUPPORTED_ATTRIBUTES: AlertAttribute[] = [
    {
        attribute: newAttribute("a1", (a) => a.localId("a1")),
        type: "attribute",
    },
];
const SENTINEL_MEASURE_FORMAT_MAP = { m1: "#,##0" };
const SENTINEL_MEASURE: AlertMetric = {
    measure: newMeasure("m1", (m) => m.localId("m1")),
    isPrimary: true,
    comparators: [],
};
const SENTINEL_ATTRIBUTE: AlertAttribute = {
    attribute: newAttribute("a1", (a) => a.localId("a1")),
    type: "attribute",
};
const SENTINEL_WEEK_START = "Monday" as const;
const SENTINEL_TIMEZONE = "Europe/Prague";

const SENTINEL_APPLIED_FILTERS = [newPositiveAttributeFilter("df1", ["applied-marker"])];
const SENTINEL_VISIBLE_FILTERS_RESULT: IAutomationVisibleFilter[] = [{ localIdentifier: "visible-marker" }];

// IAutomationMetadataObject additionally requires ref/id/uri/description/production/deprecated/unlisted;
// these are only ever compared by reference (toBe) as the mocked transform's return value, so a fully
// valid instance would add fields no assertion reads.
const SENTINEL_ATTRIBUTE_TRANSFORM_RESULT = {
    type: "automation",
    title: "attribute-transformed",
} as unknown as IAutomationMetadataObject;
const SENTINEL_METRIC_TRANSFORM_RESULT = {
    type: "automation",
    title: "metric-transformed",
} as unknown as IAutomationMetadataObject;

const BASE_PROPS: IUseAlertDraftFilterWritesProps = {
    setEditedAutomation: mockSetEditedAutomation,
    dashboardHiddenFilters: SENTINEL_HIDDEN_FILTERS,
    commonDateFilterId: SENTINEL_COMMON_DATE_FILTER_ID,
    widget: SENTINEL_WIDGET,
    insight: SENTINEL_INSIGHT,
    availableFiltersAsVisibleFilters: SENTINEL_VISIBLE_FILTERS,
    supportedMeasures: SENTINEL_SUPPORTED_MEASURES,
    supportedAttributes: SENTINEL_SUPPORTED_ATTRIBUTES,
    measureFormatMap: SENTINEL_MEASURE_FORMAT_MAP,
    selectedMeasure: SENTINEL_MEASURE,
    selectedAttribute: SENTINEL_ATTRIBUTE,
    selectedValue: "attr-value",
    weekStart: SENTINEL_WEEK_START,
    timezone: SENTINEL_TIMEZONE,
};

// ---------------------------------------------------------------------------
// Reset mocks between tests
// ---------------------------------------------------------------------------

beforeEach(() => {
    vi.clearAllMocks();
    getAppliedWidgetFiltersSpy.mockReturnValue(SENTINEL_APPLIED_FILTERS);
    getVisibleFiltersByFiltersSpy.mockReturnValue(SENTINEL_VISIBLE_FILTERS_RESULT);
    transformAlertByAttributeSpy.mockReturnValue(SENTINEL_ATTRIBUTE_TRANSFORM_RESULT);
    transformAlertByMetricSpy.mockReturnValue(SENTINEL_METRIC_TRANSFORM_RESULT);
});

// ---------------------------------------------------------------------------
// Helper
// ---------------------------------------------------------------------------

function renderDraftFilterWritesHook(props: Partial<IUseAlertDraftFilterWritesProps> = {}) {
    const mergedProps: IUseAlertDraftFilterWritesProps = { ...BASE_PROPS, ...props };
    return renderHook(() => useAlertDraftFilterWrites(mergedProps));
}

function makeState(
    overrides: Partial<IAutomationMetadataObjectDefinition> = {},
): IAutomationMetadataObjectDefinition {
    return {
        type: "automation",
        title: "Test Alert",
        // `alert.condition`/`alert.trigger` are required by IAutomationAlert but unread by the hook
        // (only `execution.filters` is spread) and unrelated to what these tests exercise, so the cast
        // stays rather than hand-authoring a meaningless comparison condition and trigger state.
        alert: {
            execution: { filters: [] },
        },
        metadata: {},
        ...overrides,
    } as unknown as IAutomationMetadataObjectDefinition;
}

// ---------------------------------------------------------------------------
// Case 1: applyFiltersToDraft calls setEditedAutomation with an updater
// ---------------------------------------------------------------------------

describe("useAlertDraftFilterWrites — restricted filter fallback", () => {
    it("hands the loaded alert's stored visible filters to getVisibleFiltersByFilters", () => {
        const storedVisibleFilters = [
            { localIdentifier: "restricted", title: "Region", isAllTimeDateFilter: false },
        ];
        const { result } = renderDraftFilterWritesHook({
            alertToEdit: { metadata: { visibleFilters: storedVisibleFilters } } as IAutomationMetadataObject,
        });

        result.current.applyFiltersToDraft(SENTINEL_FILTERS);
        mockSetEditedAutomation.mock.calls[0][0](makeState({ metadata: {} }));

        expect(getVisibleFiltersByFiltersSpy).toHaveBeenCalledWith(
            SENTINEL_FILTERS,
            SENTINEL_VISIBLE_FILTERS,
            true,
            { storedVisibleFilters, isFilterRestricted: expect.any(Function) },
        );
    });
});

describe("useAlertDraftFilterWrites — applyFiltersToDraft wiring", () => {
    it("calls setEditedAutomation with an updater that invokes the 4 reconciliation helpers with the exact expected args and merges the shape", () => {
        const { result } = renderDraftFilterWritesHook();

        result.current.applyFiltersToDraft(SENTINEL_FILTERS);

        expect(mockSetEditedAutomation).toHaveBeenCalledOnce();
        const updater = mockSetEditedAutomation.mock.calls[0][0];
        expect(typeof updater).toBe("function");

        const state = makeState({ metadata: {} });

        const returnValue = updater(state);

        expect(getAppliedWidgetFiltersSpy).toHaveBeenCalledWith(
            SENTINEL_FILTERS,
            SENTINEL_HIDDEN_FILTERS,
            SENTINEL_WIDGET,
            SENTINEL_INSIGHT,
            SENTINEL_COMMON_DATE_FILTER_ID,
            true,
            !state.metadata?.widget,
        );
        expect(getVisibleFiltersByFiltersSpy).toHaveBeenCalledWith(
            SENTINEL_FILTERS,
            SENTINEL_VISIBLE_FILTERS,
            true,
            { storedVisibleFilters: undefined, isFilterRestricted: expect.any(Function) },
        );

        const mergedArg = transformAlertByAttributeSpy.mock.calls[0][1];
        expect(mergedArg).toMatchObject({
            alert: {
                execution: {
                    filters: SENTINEL_APPLIED_FILTERS,
                },
            },
            metadata: {
                visibleFilters: SENTINEL_VISIBLE_FILTERS_RESULT,
            },
        });

        expect(transformAlertByAttributeSpy).toHaveBeenCalledWith(
            SENTINEL_SUPPORTED_ATTRIBUTES,
            mergedArg,
            SENTINEL_ATTRIBUTE,
            { name: "attr-value", title: "", value: "" },
        );

        // selectedMeasure is truthy in BASE_PROPS → metric transform applies and its result is returned
        expect(transformAlertByMetricSpy).toHaveBeenCalledWith(
            SENTINEL_SUPPORTED_MEASURES,
            SENTINEL_ATTRIBUTE_TRANSFORM_RESULT,
            { ...SENTINEL_MEASURE, comparisonsOffered: true },
            SENTINEL_MEASURE_FORMAT_MAP,
            SENTINEL_WEEK_START,
            SENTINEL_TIMEZONE,
        );
        expect(returnValue).toBe(SENTINEL_METRIC_TRANSFORM_RESULT);
    });
});

describe("useAlertDraftFilterWrites — filters that bring in a period", () => {
    it("hands the selected metric to the metric transform with its comparisons not offered", () => {
        getAppliedWidgetFiltersSpy.mockReturnValueOnce([
            newParameterizedDateFilter(idRef("date", "dataSet"), idRef("last_quarter", "parameter")),
        ]);
        const { result } = renderDraftFilterWritesHook();

        result.current.applyFiltersToDraft(SENTINEL_FILTERS);
        mockSetEditedAutomation.mock.calls[0][0](makeState());

        expect(transformAlertByMetricSpy).toHaveBeenCalledWith(
            SENTINEL_SUPPORTED_MEASURES,
            SENTINEL_ATTRIBUTE_TRANSFORM_RESULT,
            { ...SENTINEL_MEASURE, comparisonsOffered: false },
            SENTINEL_MEASURE_FORMAT_MAP,
            SENTINEL_WEEK_START,
            SENTINEL_TIMEZONE,
        );
    });
});

describe("useAlertDraftFilterWrites — filters that take a period away", () => {
    it("keeps the comparison of an alert loaded with a period", async () => {
        const actual = await vi.importActual<typeof import("../utils/transformation.js")>(
            "../utils/transformation.js",
        );
        transformAlertByMetricSpy.mockImplementationOnce(actual.transformAlertByMetric);
        transformAlertByAttributeSpy.mockImplementationOnce((_attributes, alert) => alert);
        getAppliedWidgetFiltersSpy.mockReturnValueOnce([
            newRelativeDateFilter(idRef("date", "dataSet"), "GDC.time.month", -3, -1),
        ]);
        const revenue = newMeasure("revenue", (m) => m.localId("revenue"));
        const previousPeriodRevenue = newPreviousPeriodMeasure(
            "revenue",
            [{ dataSet: idRef("date", "dataSet"), periodsAgo: 1 }],
            (m) => m.localId("revenue_pp"),
        );
        // the supported measures were derived while the alert's period applied
        const revenueLoadedWithPeriod: AlertMetric = {
            measure: revenue,
            isPrimary: true,
            comparators: [
                {
                    comparator: AlertMetricComparatorType.PreviousPeriod,
                    isPrimary: false,
                    measure: previousPeriodRevenue,
                },
            ],
            comparisonsOffered: false,
        };
        const draft: IAutomationMetadataObjectDefinition = {
            type: "automation",
            title: "Revenue change",
            alert: {
                condition: {
                    type: "relative",
                    operator: "INCREASES_BY",
                    measure: {
                        operator: "CHANGE",
                        left: { id: "revenue" },
                        right: { id: "revenue_pp" },
                    },
                    threshold: 10,
                },
                execution: {
                    measures: [revenue, previousPeriodRevenue],
                    filters: [
                        newParameterizedDateFilter(
                            idRef("date", "dataSet"),
                            idRef("last_quarter", "parameter"),
                        ),
                    ],
                    attributes: [],
                },
                trigger: { state: "ACTIVE", mode: "ALWAYS" },
            },
            metadata: { widget: "widget-local-id" },
        };
        const { result } = renderDraftFilterWritesHook({
            supportedMeasures: [revenueLoadedWithPeriod],
            selectedMeasure: revenueLoadedWithPeriod,
        });

        result.current.applyFiltersToDraft(SENTINEL_FILTERS);
        const updated = mockSetEditedAutomation.mock.calls[0][0](draft);

        expect(updated.alert.condition.type).toBe("relative");
    });
});

// ---------------------------------------------------------------------------
// Case 2: selectedMeasure branch
// ---------------------------------------------------------------------------

describe("useAlertDraftFilterWrites — selectedMeasure branch", () => {
    it("returns transformAlertByMetric's result when selectedMeasure is truthy", () => {
        const { result } = renderDraftFilterWritesHook({
            selectedMeasure: SENTINEL_MEASURE,
        });

        result.current.applyFiltersToDraft(SENTINEL_FILTERS);
        const updater = mockSetEditedAutomation.mock.calls[0][0];

        const returnValue = updater(makeState());

        expect(transformAlertByMetricSpy).toHaveBeenCalledOnce();
        expect(returnValue).toBe(SENTINEL_METRIC_TRANSFORM_RESULT);
    });

    it("returns the transformAlertByAttribute output unchanged when selectedMeasure is undefined, no metric call", () => {
        const { result } = renderDraftFilterWritesHook({ selectedMeasure: undefined });

        result.current.applyFiltersToDraft(SENTINEL_FILTERS);
        const updater = mockSetEditedAutomation.mock.calls[0][0];

        const returnValue = updater(makeState());

        expect(transformAlertByMetricSpy).not.toHaveBeenCalled();
        expect(returnValue).toBe(SENTINEL_ATTRIBUTE_TRANSFORM_RESULT);
    });
});

// ---------------------------------------------------------------------------
// Case 3: `!s.metadata?.widget` flag
// ---------------------------------------------------------------------------

describe("useAlertDraftFilterWrites — !s.metadata?.widget flag", () => {
    it("passes true as the 7th getAppliedWidgetFilters arg when state has no metadata.widget", () => {
        const { result } = renderDraftFilterWritesHook();

        result.current.applyFiltersToDraft(SENTINEL_FILTERS);
        const updater = mockSetEditedAutomation.mock.calls[0][0];

        updater(makeState({ metadata: {} }));

        expect(getAppliedWidgetFiltersSpy).toHaveBeenCalledWith(
            SENTINEL_FILTERS,
            SENTINEL_HIDDEN_FILTERS,
            SENTINEL_WIDGET,
            SENTINEL_INSIGHT,
            SENTINEL_COMMON_DATE_FILTER_ID,
            true,
            true,
        );
    });

    it("passes false as the 7th getAppliedWidgetFilters arg when state has metadata.widget", () => {
        const { result } = renderDraftFilterWritesHook();

        result.current.applyFiltersToDraft(SENTINEL_FILTERS);
        const updater = mockSetEditedAutomation.mock.calls[0][0];

        updater(makeState({ metadata: { widget: "widget-local-id" } }));

        expect(getAppliedWidgetFiltersSpy).toHaveBeenCalledWith(
            SENTINEL_FILTERS,
            SENTINEL_HIDDEN_FILTERS,
            SENTINEL_WIDGET,
            SENTINEL_INSIGHT,
            SENTINEL_COMMON_DATE_FILTER_ID,
            true,
            false,
        );
    });
});

// ---------------------------------------------------------------------------
// Case 4: undefined state
// ---------------------------------------------------------------------------

describe("useAlertDraftFilterWrites — undefined state", () => {
    it("returns undefined without throwing when the updater is applied to undefined", () => {
        const { result } = renderDraftFilterWritesHook();

        result.current.applyFiltersToDraft(SENTINEL_FILTERS);

        const updater = mockSetEditedAutomation.mock.calls[0][0];

        expect(() => updater(undefined)).not.toThrow();
        expect(updater(undefined)).toBeUndefined();
        expect(getAppliedWidgetFiltersSpy).not.toHaveBeenCalled();
    });
});

// ---------------------------------------------------------------------------
// Case 5: selectedValue nullish
// ---------------------------------------------------------------------------

describe("useAlertDraftFilterWrites — selectedValue nullish", () => {
    it("keeps the attribute at All (no value) when selectedValue is undefined", () => {
        const { result } = renderDraftFilterWritesHook({ selectedValue: undefined });

        result.current.applyFiltersToDraft(SENTINEL_FILTERS);
        const updater = mockSetEditedAutomation.mock.calls[0][0];
        updater(makeState());

        expect(transformAlertByAttributeSpy).toHaveBeenCalledWith(
            SENTINEL_SUPPORTED_ATTRIBUTES,
            expect.anything(),
            SENTINEL_ATTRIBUTE,
            undefined,
        );
    });

    it("passes name: '' to transformAlertByAttribute when selectedValue is null", () => {
        const { result } = renderDraftFilterWritesHook({ selectedValue: null });

        result.current.applyFiltersToDraft(SENTINEL_FILTERS);
        const updater = mockSetEditedAutomation.mock.calls[0][0];
        updater(makeState());

        expect(transformAlertByAttributeSpy).toHaveBeenCalledWith(
            SENTINEL_SUPPORTED_ATTRIBUTES,
            expect.anything(),
            SENTINEL_ATTRIBUTE,
            { name: "", title: "", value: "" },
        );
    });
});
