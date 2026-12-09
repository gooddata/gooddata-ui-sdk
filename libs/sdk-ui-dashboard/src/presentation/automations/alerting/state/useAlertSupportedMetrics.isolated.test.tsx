// (C) 2026 GoodData Corporation

import { renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
    type FilterContextItem,
    type IAutomationMetadataObject,
    type ICatalogAttribute,
    type ICatalogDateDataset,
    type IDateRangeParameterMetadataObject,
    type IInsight,
    type IInsightWidget,
    type IWidget,
    type ObjRef,
    idRef,
    newAllTimeDashboardDateFilter,
    newInsightDefinition,
    newParameterizedDateFilter,
    newRelativeDashboardDateFilter,
} from "@gooddata/sdk-model";

import { IntlWrapper } from "../../../localization/IntlWrapper.js";

// ---------------------------------------------------------------------------
// Mocks — vi.mock calls are hoisted, so factories must not reference top-level
// let/const declared after them. We use vi.fn() inline and retrieve spies via
// vi.mocked() after the import statements.
// ---------------------------------------------------------------------------

vi.mock("@gooddata/sdk-ui", async (importOriginal) => {
    const original = await importOriginal<typeof import("@gooddata/sdk-ui")>();
    return {
        ...original,
        fillMissingTitles: vi.fn(),
    };
});

vi.mock("../utils/items.js", async (importOriginal) => {
    const original = await importOriginal<typeof import("../utils/items.js")>();
    return {
        ...original,
        getSupportedInsightMeasuresByInsight: vi
            .fn<typeof original.getSupportedInsightMeasuresByInsight>()
            .mockReturnValue([]),
        getSupportedInsightAttributesByInsight: vi
            .fn<typeof original.getSupportedInsightAttributesByInsight>()
            .mockReturnValue([]),
    };
});

vi.mock("../utils/getters.js", async (importOriginal) => {
    const original = await importOriginal<typeof import("../utils/getters.js")>();
    return {
        ...original,
        getMeasureFormatsFromExecution: vi.fn().mockReturnValue({}),
    };
});

// Context mocks — the hooks read these via useAutomationsContext /
// useAlertingDialogContext. We inject the mock values through module mocking.

const executionResultByRefMock = vi.fn();
const noHiddenFilters: FilterContextItem[] = [];
const availableFiltersMock = vi.fn<() => FilterContextItem[]>();
const dateRangeCatalogMock = vi.fn<() => IDateRangeParameterMetadataObject[]>(() => []);

vi.mock("../../contexts/AutomationsContext.js", () => ({
    useAutomationsContext: () => ({
        locale: "en-US",
        catalogDateDatasets: [] as ICatalogDateDataset[],
        catalogAttributes: [] as ICatalogAttribute[],
        availableFilters: availableFiltersMock(),
        parameters: { dateRangeCatalog: dateRangeCatalogMock() },
    }),
}));

vi.mock("../../contexts/AlertingDialogContext.js", () => ({
    useAlertingDialogContext: () => ({
        executionResultByRef: executionResultByRefMock,
        hiddenFilters: noHiddenFilters,
    }),
}));

// ---------------------------------------------------------------------------
// Imports placed AFTER vi.mock() calls to pick up mocked versions
// ---------------------------------------------------------------------------

import { fillMissingTitles } from "@gooddata/sdk-ui";

import { getMeasureFormatsFromExecution } from "../utils/getters.js";
import {
    getSupportedInsightAttributesByInsight,
    getSupportedInsightMeasuresByInsight,
} from "../utils/items.js";

import { useAlertSupportedMetrics, type IUseAlertSupportedMetricsProps } from "./useAlertSupportedMetrics.js";

// ---------------------------------------------------------------------------
// Typed spy references (resolved after import)
// ---------------------------------------------------------------------------

const fillMissingTitlesSpy = vi.mocked(fillMissingTitles);
const getSupportedInsightMeasuresByInsightSpy = vi.mocked(getSupportedInsightMeasuresByInsight);
const getSupportedInsightAttributesByInsightSpy = vi.mocked(getSupportedInsightAttributesByInsight);
const getMeasureFormatsFromExecutionSpy = vi.mocked(getMeasureFormatsFromExecution);

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

const sentinelHydratedInsight: IInsight = {
    insight: { identifier: "hydrated-insight", title: "Hydrated", filters: [], buckets: [] },
} as unknown as IInsight;

const rawInsight: IInsight = {
    insight: { identifier: "raw-insight", title: "Raw", filters: [], buckets: [] },
} as unknown as IInsight;

const mockWidget: IWidget = {
    ref: { identifier: "widget-1" },
    localIdentifier: "widget-local-1",
} as unknown as IWidget;

const alertToEdit: IAutomationMetadataObject = {
    type: "automation",
    id: "alert-1",
    title: "Existing Alert",
    ref: { identifier: "alert-1" },
    uri: "/alert-1",
    identifier: "alert-1",
    description: "",
    production: true,
    deprecated: false,
    unlisted: false,
} as unknown as IAutomationMetadataObject;

// ---------------------------------------------------------------------------
// Reset mocks between tests
// ---------------------------------------------------------------------------

beforeEach(() => {
    vi.clearAllMocks();
    fillMissingTitlesSpy.mockResolvedValue(sentinelHydratedInsight);
    getSupportedInsightMeasuresByInsightSpy.mockReturnValue([]);
    getSupportedInsightAttributesByInsightSpy.mockReturnValue([]);
    getMeasureFormatsFromExecutionSpy.mockReturnValue({});
    executionResultByRefMock.mockReturnValue(undefined);
    availableFiltersMock.mockReturnValue([]);
});

// ---------------------------------------------------------------------------
// Helper
// ---------------------------------------------------------------------------

function renderSupportedMetricsHook(props: Partial<IUseAlertSupportedMetricsProps> = {}) {
    const mergedProps: IUseAlertSupportedMetricsProps = {
        insight: rawInsight,
        widget: mockWidget,
        alertToEdit: undefined,
        ...props,
    };
    return renderHook(() => useAlertSupportedMetrics(mergedProps), { wrapper: IntlWrapper });
}

// ---------------------------------------------------------------------------
// Tests — Case 1: measures use hydrated insight, attributes use raw insight
// ---------------------------------------------------------------------------

describe("useAlertSupportedMetrics — insight hydration routing", () => {
    it("calls getSupportedInsightMeasuresByInsight with the fillMissingTitles-hydrated insight once the effect settles", async () => {
        const { result } = renderSupportedMetricsHook({ insight: rawInsight });

        await waitFor(() => {
            expect(fillMissingTitlesSpy).toHaveBeenCalledWith(rawInsight, "en-US", 9999);
        });

        await waitFor(() => {
            expect(getSupportedInsightMeasuresByInsightSpy).toHaveBeenCalledWith(
                sentinelHydratedInsight,
                [],
                undefined,
                undefined,
            );
        });

        expect(result.current.supportedMeasures).toEqual([]);
    });

    it("calls getSupportedInsightAttributesByInsight with the RAW insight (not the hydrated one)", async () => {
        const { result } = renderSupportedMetricsHook({ insight: rawInsight });

        await waitFor(() => {
            expect(getSupportedInsightAttributesByInsightSpy).toHaveBeenCalledWith(
                rawInsight,
                [],
                [],
                undefined,
            );
        });

        expect(result.current.supportedAttributes).toEqual([]);
    });
});

// ---------------------------------------------------------------------------
// Tests — Case 2: alertToEdit threaded to measures
// ---------------------------------------------------------------------------

describe("useAlertSupportedMetrics — alertToEdit threading", () => {
    it("passes alertToEdit as the 4th argument to getSupportedInsightMeasuresByInsight", async () => {
        renderSupportedMetricsHook({ insight: rawInsight, alertToEdit });

        await waitFor(() => {
            expect(getSupportedInsightMeasuresByInsightSpy).toHaveBeenCalledWith(
                expect.anything(),
                [],
                alertToEdit,
                undefined,
            );
        });
    });

    it("passes alertToEdit as the 4th argument to getSupportedInsightAttributesByInsight", async () => {
        renderSupportedMetricsHook({ insight: rawInsight, alertToEdit });

        await waitFor(() => {
            expect(getSupportedInsightAttributesByInsightSpy).toHaveBeenCalledWith(
                rawInsight,
                [],
                [],
                alertToEdit,
            );
        });
    });
});

// ---------------------------------------------------------------------------
// Tests — Case 3: measureFormatMap derives from the exec result
// ---------------------------------------------------------------------------

describe("useAlertSupportedMetrics — measureFormatMap from exec result", () => {
    it("calls getMeasureFormatsFromExecution with executionResultByRef(widget.ref)?.executionResult", () => {
        // Provide a minimal executionResult with readAll so useAttributeValuesFromExecResults
        // doesn't throw when it tries to call readAll().
        const mockExecutionResult = {
            dimensions: [],
            readAll: vi
                .fn()
                .mockResolvedValue({ data: [], headerItems: [], count: [], offset: [], totalCount: [] }),
        } as unknown;
        const mockExecResult = { executionResult: mockExecutionResult };
        executionResultByRefMock.mockReturnValue(mockExecResult);

        const sentinelFormatMap = { "measure-1": "#,##0.00" };
        getMeasureFormatsFromExecutionSpy.mockReturnValue(sentinelFormatMap);

        const { result } = renderSupportedMetricsHook({ widget: mockWidget });

        expect(executionResultByRefMock).toHaveBeenCalledWith(mockWidget.ref);
        expect(getMeasureFormatsFromExecutionSpy).toHaveBeenCalledWith(mockExecutionResult);
        expect(result.current.measureFormatMap).toEqual(sentinelFormatMap);
    });
});

// ---------------------------------------------------------------------------
// Tests — Case 4: exec-result getters passed through
// ---------------------------------------------------------------------------

describe("useAlertSupportedMetrics — exec-result getters passthrough", () => {
    it("returns isResultLoading=true when no execResult envelope is available", () => {
        executionResultByRefMock.mockReturnValue(undefined);

        const { result } = renderSupportedMetricsHook({ widget: mockWidget });

        // No exec result envelope → isResultLoading is true
        expect(result.current.isResultLoading).toBe(true);
    });

    it("isResultLoading derives from the envelope's isLoading flag when executionResult is absent", () => {
        executionResultByRefMock.mockReturnValue({ isLoading: false });

        const { result } = renderSupportedMetricsHook({ widget: mockWidget });

        expect(result.current.isResultLoading).toBe(false);
    });

    it("getAttributeValues and getMetricValue are functions", () => {
        const { result } = renderSupportedMetricsHook({ widget: mockWidget });

        expect(typeof result.current.getAttributeValues).toBe("function");
        expect(typeof result.current.getMetricValue).toBe("function");
    });
});

// ---------------------------------------------------------------------------
// Tests — Case 5: no widget → undefined execResult, no throw
// ---------------------------------------------------------------------------

describe("useAlertSupportedMetrics — no widget", () => {
    it("calls executionResultByRef(undefined) when widget is absent and does not throw", () => {
        executionResultByRefMock.mockReturnValue(undefined);

        const { result } = renderSupportedMetricsHook({ widget: undefined, insight: rawInsight });

        expect(executionResultByRefMock).toHaveBeenCalledWith(undefined);
        expect(result.current.supportedMeasures).toEqual([]);
        expect(result.current.supportedAttributes).toEqual([]);
        expect(result.current.measureFormatMap).toEqual({});
        expect(typeof result.current.getAttributeValues).toBe("function");
        expect(typeof result.current.getMetricValue).toBe("function");
    });
});

// ---------------------------------------------------------------------------
// Tests — Case 6: the date range parameters the widget computes with reach the supported measures
// ---------------------------------------------------------------------------

// the catalog does not have the parameter unless a test adds it
describe("useAlertSupportedMetrics — widget filtered by a date range parameter", () => {
    const DATE_DATA_SET = idRef("date.dataset", "dataSet");
    const LAST_QUARTER = idRef("last_quarter", "parameter");
    const lastQuarterParameter: IDateRangeParameterMetadataObject = {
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

    const dashboardPeriod: FilterContextItem = {
        dashboardParameterizedDateFilter: { parameter: LAST_QUARTER },
    };
    const dashboardAllTime: FilterContextItem = newAllTimeDashboardDateFilter();

    const insightWithOwnPeriod = (): IInsight => {
        const definition = newInsightDefinition("local:table", (b) =>
            b
                .title("Revenue in the last quarter")
                .filters([newParameterizedDateFilter(DATE_DATA_SET, LAST_QUARTER)]),
        );
        return {
            insight: {
                ...definition.insight,
                identifier: "period-insight",
                uri: "/period-insight",
                ref: idRef("period-insight", "insight"),
            },
        };
    };

    const insightWidget = (dateDataSet?: ObjRef): IInsightWidget => ({
        type: "insight",
        insight: idRef("period-insight", "insight"),
        ref: idRef("widget-1"),
        uri: "/widget-1",
        identifier: "widget-1",
        title: "Revenue in the last quarter",
        description: "",
        drills: [],
        dateDataSet,
        ignoreDashboardFilters: [],
    });

    const expectFilteredByPeriod = async (filteredByUnavailablePeriod: boolean) => {
        await waitFor(() => {
            expect(getSupportedInsightMeasuresByInsightSpy).toHaveBeenCalledWith(
                expect.anything(),
                [],
                undefined,
                filteredByUnavailablePeriod ? "unavailablePeriod" : undefined,
            );
        });
    };

    beforeEach(() => {
        dateRangeCatalogMock.mockReturnValue([]);
    });

    it("reports the period when the dashboard's common date filter is one the widget uses", async () => {
        availableFiltersMock.mockReturnValue([dashboardPeriod]);

        renderSupportedMetricsHook({ widget: insightWidget(DATE_DATA_SET) });

        await expectFilteredByPeriod(true);
    });

    it("reports a period the catalog has without an end as open-ended", async () => {
        availableFiltersMock.mockReturnValue([dashboardPeriod]);
        dateRangeCatalogMock.mockReturnValue([lastQuarterParameter]);

        renderSupportedMetricsHook({ widget: insightWidget(DATE_DATA_SET) });

        await waitFor(() => {
            expect(getSupportedInsightMeasuresByInsightSpy).toHaveBeenCalledWith(
                expect.anything(),
                [],
                undefined,
                "openEndedPeriod",
            );
        });
    });

    it("reports no period when the widget has no date data set for that filter", async () => {
        availableFiltersMock.mockReturnValue([dashboardPeriod]);

        renderSupportedMetricsHook({ widget: insightWidget() });

        await expectFilteredByPeriod(false);
    });

    it("reports the insight's own period when no dashboard date filter reaches the widget", async () => {
        availableFiltersMock.mockReturnValue([dashboardAllTime]);

        renderSupportedMetricsHook({ insight: insightWithOwnPeriod(), widget: insightWidget() });

        await expectFilteredByPeriod(true);
    });

    it("reports the insight's own period once the dialog drops the dashboard filter replacing it", async () => {
        const lastMonth = newRelativeDashboardDateFilter("GDC.time.month", -1, -1);
        availableFiltersMock.mockReturnValue([lastMonth]);

        renderSupportedMetricsHook({
            insight: insightWithOwnPeriod(),
            widget: insightWidget(DATE_DATA_SET),
            selectedFilters: [],
        });

        await expectFilteredByPeriod(true);
    });

    it("reports no period while the dialog keeps the dashboard filter replacing it", async () => {
        const lastMonth = newRelativeDashboardDateFilter("GDC.time.month", -1, -1);
        availableFiltersMock.mockReturnValue([]);

        renderSupportedMetricsHook({
            insight: insightWithOwnPeriod(),
            widget: insightWidget(DATE_DATA_SET),
            selectedFilters: [lastMonth],
        });

        await expectFilteredByPeriod(false);
    });

    it("reports no period when the dashboard's All time replaces the insight's own period", async () => {
        availableFiltersMock.mockReturnValue([dashboardAllTime]);

        renderSupportedMetricsHook({ insight: insightWithOwnPeriod(), widget: insightWidget(DATE_DATA_SET) });

        await expectFilteredByPeriod(false);
    });
});
