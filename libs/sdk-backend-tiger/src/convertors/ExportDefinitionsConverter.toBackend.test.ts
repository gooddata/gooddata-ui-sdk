// (C) 2026 GoodData Corporation

import { describe, expect, it } from "vitest";

import {
    type DashboardTabularExportRequestV2,
    type TabularExportRequest,
    type VisualExportRequest,
} from "@gooddata/api-client-tiger";
import {
    type FilterContextItem,
    type IDashboardAttributeFilter,
    type IDashboardExportParameter,
    type IExecutionDefinition,
    type IExportDefinitionDashboardRequestPayload,
    type IExportDefinitionVisualizationObjectRequestPayload,
    type IFilter,
    idRef,
    newAbsoluteDateFilter,
    newDashboardParameterizedDateFilter,
    newMeasureValueFilterWithOptions,
} from "@gooddata/sdk-model";

import {
    convertExportDefinitionRequestPayload,
    convertToDashboardTabularExportRequest,
    convertToImageExportRequest,
    convertToRawExportRequest,
    convertToSlidesExportRequest,
    convertToTabularExportRequest,
    convertToVisualExportRequest,
    convertVisualizationToDashboardTabularExportRequest,
} from "./toBackend/ExportDefinitionsConverter.js";

describe("ExportDefinitionsConverter toBackend", () => {
    it("converts compound MVF in visualization tabular export", () => {
        const request: IExportDefinitionVisualizationObjectRequestPayload = {
            type: "visualizationObject",
            fileName: "tabular",
            format: "CSV",
            content: {
                visualizationObject: "visId",
                widget: "widgetId",
                dashboard: "dashboardId",
                filters: [
                    newMeasureValueFilterWithOptions(idRef("m1", "measure"), {
                        conditions: [
                            { operator: "GREATER_THAN", value: 10 },
                            { operator: "BETWEEN", from: 1, to: 5 },
                        ],
                        treatNullValuesAs: 7,
                    }),
                ],
            },
        };

        const result = convertToTabularExportRequest(request);
        const filters = result.visualizationObjectCustomFilters as Array<{
            measureValueFilter?: {
                condition?: { compound?: { conditions: unknown[]; treatNullValuesAs?: number } };
            };
        }>;

        expect(filters).toHaveLength(1);
        expect(filters[0].measureValueFilter?.condition?.compound?.treatNullValuesAs).toBe(7);
        expect(filters[0].measureValueFilter?.condition?.compound?.conditions).toHaveLength(2);
    });

    it("passes CSV delimiter to visualization tabular export", () => {
        const request: IExportDefinitionVisualizationObjectRequestPayload = {
            type: "visualizationObject",
            fileName: "tabular",
            format: "CSV",
            settings: {
                delimiter: ";",
            },
            content: {
                visualizationObject: "visId",
                widget: "widgetId",
                dashboard: "dashboardId",
            },
        };

        const result = convertToTabularExportRequest(request);

        expect(result.settings?.delimiter).toBe(";");
    });

    it("passes CSV delimiter to raw export", () => {
        const request: IExportDefinitionVisualizationObjectRequestPayload = {
            type: "visualizationObject",
            fileName: "raw-export",
            format: "CSV_RAW",
            settings: {
                delimiter: "|",
            },
            content: {
                visualizationObject: "visId",
                widget: "widgetId",
                dashboard: "dashboardId",
            },
        };
        const widgetExecution: IExecutionDefinition = {
            workspace: "workspaceId",
            buckets: [],
            attributes: [],
            measures: [],
            filters: [],
            sortBy: [],
            dimensions: [],
        };

        const result = convertToRawExportRequest(request, widgetExecution);

        expect(result.delimiter).toBe("|");
    });

    it("routes executionConfig.parameterValues to execution.parameters in raw export", () => {
        const request: IExportDefinitionVisualizationObjectRequestPayload = {
            type: "visualizationObject",
            fileName: "raw-export",
            format: "CSV_RAW",
            content: {
                visualizationObject: "visId",
                widget: "widgetId",
                dashboard: "dashboardId",
            },
        };
        const widgetExecution: IExecutionDefinition = {
            workspace: "workspaceId",
            buckets: [],
            attributes: [],
            measures: [],
            filters: [],
            sortBy: [],
            dimensions: [],
            executionConfig: {
                parameterValues: [{ ref: idRef("topN", "parameter"), value: 5 }],
            },
        };

        const result = convertToRawExportRequest(request, widgetExecution);

        expect(result.execution.parameters).toEqual([
            { parameter: { identifier: { id: "topN", type: "parameter" } }, value: "5" },
        ]);
        // parameterValues must not leak into executionSettings (backend rejects unknown fields there)
        expect(result.executionSettings).toBeUndefined();
    });

    it("keeps real execution settings in executionSettings, stripped of parameterValues, in raw export", () => {
        const request: IExportDefinitionVisualizationObjectRequestPayload = {
            type: "visualizationObject",
            fileName: "raw-export",
            format: "CSV_RAW",
            content: {
                visualizationObject: "visId",
                widget: "widgetId",
                dashboard: "dashboardId",
            },
        };
        const widgetExecution: IExecutionDefinition = {
            workspace: "workspaceId",
            buckets: [],
            attributes: [],
            measures: [],
            filters: [],
            sortBy: [],
            dimensions: [],
            executionConfig: {
                dataSamplingPercentage: 50,
                parameterValues: [{ ref: idRef("topN", "parameter"), value: 5 }],
            },
        };

        const result = convertToRawExportRequest(request, widgetExecution);

        expect(result.executionSettings).toEqual({ dataSamplingPercentage: 50 });
        expect(result.execution.parameters).toHaveLength(1);
    });

    it("routes executionConfig.measureDefinitionOverrides to execution.measureDefinitionOverrides in raw export", () => {
        const request: IExportDefinitionVisualizationObjectRequestPayload = {
            type: "visualizationObject",
            fileName: "raw-export",
            format: "CSV_RAW",
            content: {
                visualizationObject: "visId",
                widget: "widgetId",
                dashboard: "dashboardId",
            },
        };
        const widgetExecution: IExecutionDefinition = {
            workspace: "workspaceId",
            buckets: [],
            attributes: [],
            measures: [],
            filters: [],
            sortBy: [],
            dimensions: [],
            executionConfig: {
                measureDefinitionOverrides: [
                    {
                        item: { identifier: { id: "m1", type: "metric" } },
                        definition: { inline: { maql: "SELECT 1" } },
                    },
                ],
            },
        };

        const result = convertToRawExportRequest(request, widgetExecution);

        expect(result.execution.measureDefinitionOverrides).toEqual([
            {
                item: { identifier: { id: "m1", type: "metric" } },
                definition: { inline: { maql: "SELECT 1" } },
            },
        ]);
        // like parameterValues, overrides must not leak into executionSettings
        expect(result.executionSettings).toBeUndefined();
    });

    it("emits metadata.parametersByTab from viz-object content in raw export", () => {
        const parameter: IDashboardExportParameter = { id: "topN", value: "5", title: "Top N" };
        const request: IExportDefinitionVisualizationObjectRequestPayload = {
            type: "visualizationObject",
            fileName: "raw-export",
            format: "CSV_RAW",
            content: {
                visualizationObject: "visId",
                widget: "widgetId",
                dashboard: "dashboardId",
                parametersByTab: { tabOwning: [parameter] },
            },
        };
        const widgetExecution: IExecutionDefinition = {
            workspace: "workspaceId",
            buckets: [],
            attributes: [],
            measures: [],
            filters: [],
            sortBy: [],
            dimensions: [],
        };

        const result = convertToRawExportRequest(request, widgetExecution);
        const metadata = result.metadata as {
            parametersByTab?: Record<string, IDashboardExportParameter[]>;
        };

        expect(metadata.parametersByTab?.["tabOwning"]).toEqual([parameter]);
    });

    it("emits metadata.parametersByTab from viz-object content in formatted CSV export", () => {
        const parameter: IDashboardExportParameter = { id: "topN", value: "5", title: "Top N" };
        const request: IExportDefinitionVisualizationObjectRequestPayload = {
            type: "visualizationObject",
            fileName: "formatted-csv",
            format: "CSV",
            content: {
                visualizationObject: "visId",
                widget: "widgetId",
                dashboard: "dashboardId",
                parametersByTab: { tabOwning: [parameter] },
            },
        };

        const result = convertToTabularExportRequest(request);
        const metadata = result.metadata as {
            parametersByTab?: Record<string, IDashboardExportParameter[]>;
        };

        expect(metadata.parametersByTab?.["tabOwning"]).toEqual([parameter]);
    });

    it("omits metadata.parametersByTab from formatted CSV export when content has none", () => {
        const request: IExportDefinitionVisualizationObjectRequestPayload = {
            type: "visualizationObject",
            fileName: "formatted-csv",
            format: "CSV",
            content: {
                visualizationObject: "visId",
                widget: "widgetId",
                dashboard: "dashboardId",
            },
        };

        const result = convertToTabularExportRequest(request);
        const metadata = result.metadata as {
            parametersByTab?: Record<string, IDashboardExportParameter[]>;
        };

        expect(metadata.parametersByTab).toBeUndefined();
    });

    it("sends visualizationObjectCustomParameters flattened from parametersByTab in formatted CSV export", () => {
        const paramA: IDashboardExportParameter = { id: "topN", value: "5", title: "Top N" };
        const paramB: IDashboardExportParameter = { id: "year", value: "2026", title: "Year" };
        const request: IExportDefinitionVisualizationObjectRequestPayload = {
            type: "visualizationObject",
            fileName: "formatted-csv",
            format: "CSV",
            content: {
                visualizationObject: "visId",
                widget: "widgetId",
                dashboard: "dashboardId",
                parametersByTab: { tab1: [paramA], tab2: [paramB] },
            },
        };

        const result = convertToTabularExportRequest(request);

        expect(result.visualizationObjectCustomParameters).toEqual([paramA, paramB]);
    });

    it("omits visualizationObjectCustomParameters when there are no parameter overrides", () => {
        const request: IExportDefinitionVisualizationObjectRequestPayload = {
            type: "visualizationObject",
            fileName: "formatted-csv",
            format: "CSV",
            content: {
                visualizationObject: "visId",
                widget: "widgetId",
                dashboard: "dashboardId",
            },
        };

        const result = convertToTabularExportRequest(request);

        expect(result.visualizationObjectCustomParameters).toBeUndefined();
    });

    it("converts dashboard filter context metadata in visual export", () => {
        const dashboardFilter: FilterContextItem = {
            attributeFilter: {
                displayForm: idRef("attr.df", "displayForm"),
                negativeSelection: false,
                attributeElements: { values: ["North"] },
            },
        };

        const request: IExportDefinitionDashboardRequestPayload = {
            type: "dashboard",
            fileName: "dashboard-visual",
            format: "PDF",
            content: {
                dashboard: "dashboardId",
                filters: [dashboardFilter],
                filtersByTab: {
                    tab1: [dashboardFilter],
                },
            },
        };

        const result = convertToVisualExportRequest(request, "My title");
        const metadata = result.metadata as {
            title?: string;
            filters?: FilterContextItem[];
            filtersByTab?: Record<string, FilterContextItem[]>;
        };

        expect(metadata.title).toBe("My title");
        expect(metadata.filters).toHaveLength(1);
        expect(metadata.filtersByTab?.["tab1"]).toHaveLength(1);

        const convertedFilter = metadata.filters?.[0] as IDashboardAttributeFilter;
        expect(convertedFilter.attributeFilter.displayForm).toEqual({
            identifier: { id: "attr.df", type: "label" },
        });
    });

    it("preserves common date filter without dataSet in dashboard override", () => {
        const commonDateFilter: FilterContextItem = {
            dateFilter: {
                type: "relative",
                granularity: "GDC.time.date",
                from: -29,
                to: 0,
            },
        };

        const request: IExportDefinitionVisualizationObjectRequestPayload = {
            type: "visualizationObject",
            fileName: "xlsx-export",
            format: "XLSX",
            content: {
                visualizationObject: "visId",
                widget: "widgetId",
                dashboard: "dashboardId",
                filters: [commonDateFilter],
            },
        };

        const result = convertVisualizationToDashboardTabularExportRequest(request);
        expect(result.dashboardFiltersOverride).toHaveLength(1);
    });

    it("keeps dashboard override empty for non-FilterContextItem filters", () => {
        const request: IExportDefinitionVisualizationObjectRequestPayload = {
            type: "visualizationObject",
            fileName: "xlsx-export",
            format: "XLSX",
            content: {
                visualizationObject: "visId",
                widget: "widgetId",
                dashboard: "dashboardId",
                filters: [
                    newMeasureValueFilterWithOptions(idRef("m1", "measure"), {
                        conditions: [{ operator: "GREATER_THAN", value: 10 }],
                    }),
                ],
            },
        };

        const result = convertVisualizationToDashboardTabularExportRequest(request);
        expect(result.dashboardFiltersOverride).toEqual([]);
    });

    it("sends the absolute date filter with granularity in a widget tabular export", () => {
        const request: IExportDefinitionVisualizationObjectRequestPayload = {
            type: "visualizationObject",
            fileName: "xlsx-export",
            format: "XLSX",
            content: {
                visualizationObject: "visId",
                widget: "widgetId",
                dashboard: "dashboardId",
                filters: [
                    {
                        dashboardAbsoluteGranularityDateFilter: {
                            dataSet: idRef("date1", "dataSet"),
                            granularity: "GDC.time.month",
                            from: "2026-01",
                            to: "2026-03",
                        },
                    },
                ],
            },
        };

        expect(convertVisualizationToDashboardTabularExportRequest(request).dashboardFiltersOverride).toEqual(
            [
                {
                    dashboardAbsoluteGranularityDateFilter: {
                        dataSet: { identifier: { id: "date1", type: "dataset" } },
                        granularity: "GDC.time.month",
                        from: "2026-01",
                        to: "2026-03",
                    },
                },
            ],
        );
    });

    it.each(["CSV", "XLSX"] as const)(
        "keeps the absolute date filter with granularity in %s visualization tabular export custom filters",
        (format) => {
            const result = convertToTabularExportRequest({
                type: "visualizationObject",
                fileName: "tabular",
                format,
                content: {
                    visualizationObject: "visId",
                    widget: "widgetId",
                    dashboard: "dashboardId",
                    filters: [
                        {
                            dashboardAbsoluteGranularityDateFilter: {
                                dataSet: idRef("date1", "dataSet"),
                                granularity: "GDC.time.month",
                                from: "2026-01",
                                to: "2026-03",
                            },
                        },
                    ],
                },
            });

            expect(result.visualizationObjectCustomFilters).toEqual([
                {
                    dashboardAbsoluteGranularityDateFilter: {
                        dataSet: { identifier: { id: "date1", type: "dataset" } },
                        granularity: "GDC.time.month",
                        from: "2026-01",
                        to: "2026-03",
                    },
                },
            ]);
        },
    );

    describe("parameterized date filter in a dashboard tabular export", () => {
        const parameterizedDateFilter = newDashboardParameterizedDateFilter(idRef("period", "parameter"), {
            localIdentifier: "periodFilter",
        });
        const tigerParameterizedDateFilter = {
            dashboardParameterizedDateFilter: {
                parameter: { identifier: { id: "period", type: "parameter" } },
                localIdentifier: "periodFilter",
            },
        };

        it("is kept for a widget", () => {
            const result = convertVisualizationToDashboardTabularExportRequest({
                type: "visualizationObject",
                fileName: "xlsx-export",
                format: "XLSX",
                content: {
                    visualizationObject: "visId",
                    widget: "widgetId",
                    dashboard: "dashboardId",
                    filters: [parameterizedDateFilter],
                },
            });

            expect(result.dashboardFiltersOverride).toEqual([tigerParameterizedDateFilter]);
        });

        it("is kept for a dashboard and its tabs", () => {
            const result = convertToDashboardTabularExportRequest({
                type: "dashboard",
                fileName: "dashboard-tabular",
                format: "XLSX",
                content: {
                    dashboard: "dashboardId",
                    filters: [parameterizedDateFilter],
                    filtersByTab: { tab1: [parameterizedDateFilter] },
                },
            });

            expect(result.dashboardFiltersOverride).toEqual([tigerParameterizedDateFilter]);
            expect(result.dashboardTabsFiltersOverrides).toEqual({ tab1: [tigerParameterizedDateFilter] });
        });
    });

    it("emits metadata.parametersByTab from dashboard content in visual export", () => {
        const parameter: IDashboardExportParameter = { id: "p1", value: "42", title: "Param 1" };
        const request: IExportDefinitionDashboardRequestPayload = {
            type: "dashboard",
            fileName: "dashboard-visual",
            format: "PDF",
            content: {
                dashboard: "dashboardId",
                parametersByTab: { tab1: [parameter] },
            },
        };

        const result = convertToVisualExportRequest(request);
        const metadata = result.metadata as {
            parametersByTab?: Record<string, IDashboardExportParameter[]>;
        };

        expect(metadata.parametersByTab?.["tab1"]).toEqual([parameter]);
    });

    it("emits per-tab params flat alongside viz-object filters in image (PNG) export", () => {
        const parameter: IDashboardExportParameter = { id: "p1", value: "7", title: "Param 1" };
        const widgetFilter: FilterContextItem = {
            attributeFilter: {
                displayForm: idRef("attr.df", "displayForm"),
                negativeSelection: false,
                attributeElements: { values: ["North"] },
            },
        };
        const request: IExportDefinitionVisualizationObjectRequestPayload = {
            type: "visualizationObject",
            fileName: "widget-png",
            format: "PNG",
            content: {
                visualizationObject: "visId",
                widget: "widgetId",
                dashboard: "dashboardId",
                filters: [widgetFilter],
                parametersByTab: { tabOwning: [parameter] },
            },
        };

        const result = convertToImageExportRequest(request);
        const metadata = result.metadata as {
            filters?: FilterContextItem[];
            parametersByTab?: Record<string, IDashboardExportParameter[]>;
        };

        expect(metadata.parametersByTab?.["tabOwning"]).toEqual([parameter]);
        expect(metadata.filters).toHaveLength(1);
    });

    it("emits metadata.parametersByTab from dashboard content in slides export", () => {
        const parameter: IDashboardExportParameter = { id: "p1", value: "42", title: "Param 1" };
        const request: IExportDefinitionDashboardRequestPayload = {
            type: "dashboard",
            fileName: "dashboard-slides",
            format: "PDF_SLIDES",
            content: {
                dashboard: "dashboardId",
                parametersByTab: { tab1: [parameter] },
            },
        };

        const result = convertToSlidesExportRequest(request);
        const metadata = result.metadata as {
            parametersByTab?: Record<string, IDashboardExportParameter[]>;
        };

        expect(metadata.parametersByTab?.["tab1"]).toEqual([parameter]);
    });

    it("emits metadata.parametersByTab from viz-object content in widget slides export", () => {
        const parameter: IDashboardExportParameter = { id: "p1", value: "9", title: "Param 1" };
        const request: IExportDefinitionVisualizationObjectRequestPayload = {
            type: "visualizationObject",
            fileName: "widget-slides",
            format: "PPTX",
            content: {
                visualizationObject: "visId",
                widget: "widgetId",
                dashboard: "dashboardId",
                parametersByTab: { tabOwning: [parameter] },
            },
        };

        const result = convertToSlidesExportRequest(request);
        const metadata = result.metadata as {
            parametersByTab?: Record<string, IDashboardExportParameter[]>;
        };

        expect(metadata.parametersByTab?.["tabOwning"]).toEqual([parameter]);
    });

    it("emits metadata.parametersByTab from dashboard content in standalone export definition", () => {
        const parameter: IDashboardExportParameter = { id: "p1", value: "42", title: "Param 1" };
        const request: IExportDefinitionDashboardRequestPayload = {
            type: "dashboard",
            fileName: "dashboard-export-definition",
            format: "PDF",
            content: {
                dashboard: "dashboardId",
                parametersByTab: { tab1: [parameter] },
            },
        };

        const result = convertExportDefinitionRequestPayload(request);
        const metadata = result.metadata as {
            parametersByTab?: Record<string, IDashboardExportParameter[]>;
        };

        expect(metadata.parametersByTab?.["tab1"]).toEqual([parameter]);
    });

    it("sends visualizationObjectCustomParameters from viz-object content in standalone export definition", () => {
        const paramA: IDashboardExportParameter = { id: "topN", value: "5", title: "Top N" };
        const paramB: IDashboardExportParameter = { id: "year", value: "2026", title: "Year" };
        const request: IExportDefinitionVisualizationObjectRequestPayload = {
            type: "visualizationObject",
            fileName: "viz-export-definition",
            format: "CSV",
            content: {
                visualizationObject: "visId",
                widget: "widgetId",
                dashboard: "dashboardId",
                parametersByTab: { tab1: [paramA], tab2: [paramB] },
            },
        };

        const result = convertExportDefinitionRequestPayload(request) as TabularExportRequest;

        expect(result.visualizationObjectCustomParameters).toEqual([paramA, paramB]);
    });

    it("emits metadata.parametersByTab from viz-object content in standalone export definition", () => {
        const parameter: IDashboardExportParameter = { id: "topN", value: "5", title: "Top N" };
        const request: IExportDefinitionVisualizationObjectRequestPayload = {
            type: "visualizationObject",
            fileName: "viz-export-definition",
            format: "CSV",
            content: {
                visualizationObject: "visId",
                widget: "widgetId",
                dashboard: "dashboardId",
                parametersByTab: { tabOwning: [parameter] },
            },
        };

        const result = convertExportDefinitionRequestPayload(request);
        const metadata = result.metadata as {
            parametersByTab?: Record<string, IDashboardExportParameter[]>;
        };

        expect(metadata.parametersByTab?.["tabOwning"]).toEqual([parameter]);
    });

    it("maps FilterContextItem filters to dashboard override in dashboard tabular export", () => {
        const dashboardFilter: FilterContextItem = {
            dateFilter: {
                type: "absolute",
                granularity: "GDC.time.date",
                from: "2020-01-01",
                to: "2020-01-31",
                dataSet: idRef("date.ds", "dataSet"),
            },
        };

        const request: IExportDefinitionDashboardRequestPayload = {
            type: "dashboard",
            fileName: "dashboard-tabular",
            format: "XLSX",
            content: {
                dashboard: "dashboardId",
                filters: [dashboardFilter],
            },
        };

        const result: DashboardTabularExportRequestV2 = convertToDashboardTabularExportRequest(request);
        expect(result.dashboardFiltersOverride).toHaveLength(1);
    });

    const granularityDateFilterItem: FilterContextItem = {
        dashboardAbsoluteGranularityDateFilter: {
            dataSet: idRef("date1", "dataSet"),
            granularity: "GDC.time.month",
            from: "2026-01",
            to: "2026-03",
        },
    };

    const expectedGranularityDateFilterItem = {
        dashboardAbsoluteGranularityDateFilter: {
            dataSet: { identifier: { id: "date1", type: "dataset" } },
            granularity: "GDC.time.month",
            from: "2026-01",
            to: "2026-03",
        },
    };

    it("sends the absolute date filter with granularity in the filters of a dashboard tabular export", () => {
        const result = convertToDashboardTabularExportRequest({
            type: "dashboard",
            fileName: "dashboard-tabular",
            format: "XLSX",
            content: { dashboard: "dashboardId", filters: [granularityDateFilterItem] },
        });

        expect(result.dashboardFiltersOverride).toEqual([expectedGranularityDateFilterItem]);
    });

    it("sends the absolute date filter with granularity in the filters of a tab of a dashboard tabular export", () => {
        const result = convertToDashboardTabularExportRequest({
            type: "dashboard",
            fileName: "dashboard-tabular",
            format: "XLSX",
            content: {
                dashboard: "dashboardId",
                filtersByTab: { tab1: [], tab2: [granularityDateFilterItem] },
            },
        });

        expect(result.dashboardTabsFiltersOverrides).toEqual({
            tab1: [],
            tab2: [expectedGranularityDateFilterItem],
        });
    });

    it("maps content.parametersByTab to dashboardTabsParametersOverrides in dashboard tabular export", () => {
        const request: IExportDefinitionDashboardRequestPayload = {
            type: "dashboard",
            fileName: "dashboard-tabular",
            format: "XLSX",
            content: {
                dashboard: "dashboardId",
                parametersByTab: {
                    tab1: [{ id: "topN", value: "5", title: "Top N" }],
                    tab2: [{ id: "limit", value: "10", title: "Limit" }],
                },
            },
        };

        const result = convertToDashboardTabularExportRequest(request);

        expect(result.dashboardTabsParametersOverrides).toEqual({
            tab1: [{ id: "topN", value: "5", title: "Top N" }],
            tab2: [{ id: "limit", value: "10", title: "Limit" }],
        });
    });

    it("omits dashboardTabsParametersOverrides when content has no parametersByTab", () => {
        const request: IExportDefinitionDashboardRequestPayload = {
            type: "dashboard",
            fileName: "dashboard-tabular",
            format: "XLSX",
            content: { dashboard: "dashboardId" },
        };

        expect(
            convertToDashboardTabularExportRequest(request).dashboardTabsParametersOverrides,
        ).toBeUndefined();
    });

    it("maps content.parametersByTab to dashboardTabsParametersOverrides in widget tabular export", () => {
        const request: IExportDefinitionVisualizationObjectRequestPayload = {
            type: "visualizationObject",
            fileName: "widget-tabular",
            format: "XLSX",
            content: {
                visualizationObject: "visId",
                widget: "widgetId",
                dashboard: "dashboardId",
                parametersByTab: {
                    tabOwning: [{ id: "topN", value: "5", title: "Top N" }],
                },
            },
        };

        const result = convertVisualizationToDashboardTabularExportRequest(request);

        expect(result.dashboardTabsParametersOverrides).toEqual({
            tabOwning: [{ id: "topN", value: "5", title: "Top N" }],
        });
    });

    describe("absolute date filter granularity", () => {
        const monthFilter = newAbsoluteDateFilter(idRef("date1", "dataSet"), "2026-03-01", "2026-04-30", {
            granularity: "GDC.time.month",
        });
        const storedMonthFilter = {
            absoluteDateFilter: {
                dataSet: { identifier: { id: "date1", type: "dataset" } },
                from: "2026-03-01",
                to: "2026-04-30",
                granularity: "GDC.time.month",
            },
        };
        const widgetContent = { visualizationObject: "visId", widget: "widgetId", dashboard: "dashboardId" };
        const rawExport = (filter: IFilter) =>
            convertToRawExportRequest(
                {
                    type: "visualizationObject",
                    fileName: "raw-export",
                    format: "CSV_RAW",
                    content: { ...widgetContent, filters: [filter] },
                },
                {
                    workspace: "workspaceId",
                    buckets: [],
                    attributes: [],
                    measures: [],
                    filters: [filter],
                    sortBy: [],
                    dimensions: [],
                },
            );

        it("keeps the granularity in raw export metadata and sends the execution filter as days", () => {
            const result = rawExport(monthFilter);

            expect((result.metadata as { filters?: unknown[] }).filters).toEqual([storedMonthFilter]);
            expect(result.execution.filters).toEqual([
                {
                    absoluteDateFilter: {
                        dataset: { identifier: { id: "date1", type: "dataset" } },
                        from: "2026-03-01",
                        to: "2026-04-30",
                        localIdentifier: undefined,
                    },
                },
            ]);
        });

        it("keeps the granularity in visualization tabular export custom filters", () => {
            const result = convertToTabularExportRequest({
                type: "visualizationObject",
                fileName: "tabular",
                format: "CSV",
                content: { ...widgetContent, filters: [monthFilter] },
            });

            expect(result.visualizationObjectCustomFilters).toEqual([storedMonthFilter]);
        });

        it("keeps the granularity in standalone export definition custom filters", () => {
            const result = convertExportDefinitionRequestPayload({
                type: "visualizationObject",
                fileName: "viz-export-definition",
                format: "CSV",
                content: { ...widgetContent, filters: [monthFilter] },
            }) as TabularExportRequest;

            expect(result.visualizationObjectCustomFilters).toEqual([storedMonthFilter]);
        });

        it("keeps the granularity in widget slides export metadata", () => {
            const result = convertToSlidesExportRequest({
                type: "visualizationObject",
                fileName: "widget-slides",
                format: "PPTX",
                content: { ...widgetContent, filters: [monthFilter] },
            });

            expect((result.metadata as { filters?: unknown[] }).filters).toEqual([storedMonthFilter]);
        });
    });

    describe("timezoneId propagation", () => {
        const TIMEZONE = "Europe/Prague";
        const dashboardRequest: IExportDefinitionDashboardRequestPayload = {
            type: "dashboard",
            fileName: "dashboard",
            format: "PDF",
            content: { dashboard: "dashboardId" },
            timezoneId: TIMEZONE,
        };
        const widgetRequest: IExportDefinitionVisualizationObjectRequestPayload = {
            type: "visualizationObject",
            fileName: "widget",
            format: "CSV",
            content: { visualizationObject: "visId", widget: "widgetId", dashboard: "dashboardId" },
            timezoneId: TIMEZONE,
        };
        const widgetExecution: IExecutionDefinition = {
            workspace: "workspaceId",
            buckets: [],
            attributes: [],
            measures: [],
            filters: [],
            sortBy: [],
            dimensions: [],
        };

        it("sends timezoneId in visual export request", () => {
            expect(convertToVisualExportRequest(dashboardRequest).timezoneId).toBe(TIMEZONE);
        });

        it("mirrors timezoneId into visual and slides export metadata for the headless render", () => {
            const visual = convertToVisualExportRequest(dashboardRequest);
            expect((visual.metadata as { timezoneId?: string })?.timezoneId).toBe(TIMEZONE);
            const slides = convertToSlidesExportRequest({ ...dashboardRequest, format: "PDF_SLIDES" });
            expect((slides.metadata as { timezoneId?: string })?.timezoneId).toBe(TIMEZONE);
        });

        it("sends timezoneId in dashboard slides export request", () => {
            const result = convertToSlidesExportRequest({ ...dashboardRequest, format: "PDF_SLIDES" });
            expect(result.timezoneId).toBe(TIMEZONE);
        });

        it("sends timezoneId in widget slides export request", () => {
            const result = convertToSlidesExportRequest({ ...widgetRequest, format: "PPTX" });
            expect(result.timezoneId).toBe(TIMEZONE);
        });

        it("sends executionSettings.timezone in dashboard tabular export request", () => {
            const result = convertToDashboardTabularExportRequest({ ...dashboardRequest, format: "XLSX" });
            expect(result.executionSettings?.timezone).toBe(TIMEZONE);
        });

        it("sends executionSettings.timezone in widget tabular export request", () => {
            expect(convertToTabularExportRequest(widgetRequest).executionSettings?.timezone).toBe(TIMEZONE);
        });

        it("sends executionSettings.timezone in widget dashboard tabular export request", () => {
            const result = convertVisualizationToDashboardTabularExportRequest({
                ...widgetRequest,
                format: "XLSX",
            });
            expect(result.executionSettings?.timezone).toBe(TIMEZONE);
        });

        it("sends timezoneId in image export request", () => {
            const result = convertToImageExportRequest({ ...widgetRequest, format: "PNG" });
            expect(result.timezoneId).toBe(TIMEZONE);
        });

        it("mirrors timezoneId into image export metadata for the headless render", () => {
            const result = convertToImageExportRequest({ ...widgetRequest, format: "PNG" });
            expect((result.metadata as { timezoneId?: string })?.timezoneId).toBe(TIMEZONE);
        });

        it("sends executionSettings.timezone in raw export request", () => {
            const result = convertToRawExportRequest(
                { ...widgetRequest, format: "CSV_RAW" },
                widgetExecution,
            );
            expect(result.executionSettings?.timezone).toBe(TIMEZONE);
        });

        it("sends the timezone in standalone export definition payloads", () => {
            const dashboardResult = convertExportDefinitionRequestPayload(
                dashboardRequest,
            ) as VisualExportRequest;
            expect(dashboardResult.timezoneId).toBe(TIMEZONE);
            const widgetResult = convertExportDefinitionRequestPayload(widgetRequest) as TabularExportRequest;
            expect(widgetResult.executionSettings?.timezone).toBe(TIMEZONE);
        });

        it("omits the timezone when not set", () => {
            const withoutTimezone = { ...dashboardRequest, timezoneId: undefined };
            expect(convertToVisualExportRequest(withoutTimezone)).not.toHaveProperty("timezoneId");
            expect(convertExportDefinitionRequestPayload(withoutTimezone)).not.toHaveProperty("timezoneId");
            expect(
                convertToTabularExportRequest({ ...widgetRequest, timezoneId: undefined }),
            ).not.toHaveProperty("executionSettings");
        });
    });
});
