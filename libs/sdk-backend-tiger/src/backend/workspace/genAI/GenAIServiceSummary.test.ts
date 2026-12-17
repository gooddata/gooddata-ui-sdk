// (C) 2026 GoodData Corporation

import { beforeEach, describe, expect, it, vi } from "vitest";

import type { GenAiApiSummarizeDashboardResponse } from "@gooddata/api-client-tiger/endpoints/genAI";
import { type FilterContextItem, idRef, newPositiveAttributeFilter } from "@gooddata/sdk-model";

import type { TigerAuthenticatedCallGuard } from "../../../types/index.js";

import { GenAIService } from "./index.js";

describe("GenAIService.summarizeDashboard", () => {
    const request = vi.fn();
    const service = () =>
        new GenAIService(
            vi.fn(async (callback) =>
                callback({ axios: { request }, basePath: "" }),
            ) as TigerAuthenticatedCallGuard,
            "workspace",
            (value) => value ?? "",
        );
    const dashboardSummary: GenAiApiSummarizeDashboardResponse = {
        summary: "Clothing sold most.",
        filterContext: [],
        visualizationsIncluded: [{ visualizationId: "revenue", title: "Revenue" }],
        visualizationsExcluded: [],
        generatedAt: "2026-12-16T00:00:00Z",
        noData: false,
        contextOmitted: [],
    };
    const sentBody = () => JSON.parse(request.mock.calls[0][0].data);

    const categoryFilter: FilterContextItem = {
        attributeFilter: {
            displayForm: idRef("product_category", "displayForm"),
            negativeSelection: false,
            attributeElements: { values: ["Clothing"] },
            localIdentifier: "qa_cat",
            filterElementsBy: [
                {
                    filterLocalIdentifier: "qa_region",
                    over: { attributes: [idRef("region", "attribute")] },
                },
            ],
        },
    };
    const processDateFilter: FilterContextItem = {
        dateFilter: {
            type: "relative",
            granularity: "GDC.time.month",
            from: -11,
            to: 0,
            dataSet: idRef("process_date", "dataSet"),
            localIdentifier: "process_date_filter",
        },
    };
    const commonDateFilter: FilterContextItem = {
        dateFilter: {
            type: "absolute",
            granularity: "GDC.time.date",
            from: "2024-07-01 00:00",
            to: "2024-09-30 23:59",
            localIdentifier: "common_date_filter",
        },
    };

    beforeEach(() => {
        request.mockReset();
        request.mockResolvedValue({ status: 200, data: dashboardSummary });
    });

    it("wraps filter refs the way /summary takes them", async () => {
        await service().summarizeDashboard({
            dashboardId: "qa30757_tabbed",
            filterContext: [categoryFilter, processDateFilter, commonDateFilter],
        });

        expect(request.mock.calls[0][0]).toMatchObject({
            method: "POST",
            url: "/api/v1/ai/workspaces/workspace/summary",
        });
        expect(sentBody().filterContext).toEqual([
            {
                attributeFilter: {
                    displayForm: { identifier: { id: "product_category", type: "label" } },
                    negativeSelection: false,
                    attributeElements: { values: ["Clothing"] },
                    localIdentifier: "qa_cat",
                    filterElementsBy: [
                        {
                            filterLocalIdentifier: "qa_region",
                            over: { attributes: [{ identifier: { id: "region", type: "attribute" } }] },
                        },
                    ],
                },
            },
            {
                dateFilter: {
                    type: "relative",
                    granularity: "GDC.time.month",
                    from: -11,
                    to: 0,
                    dataSet: { identifier: { id: "process_date", type: "dataset" } },
                    localIdentifier: "process_date_filter",
                },
            },
            {
                dateFilter: {
                    type: "absolute",
                    granularity: "GDC.time.date",
                    from: "2024-07-01 00:00",
                    to: "2024-09-30 23:59",
                    localIdentifier: "common_date_filter",
                },
            },
        ]);
    });

    it("fills match filter defaults and reshapes measure value filter conditions", async () => {
        await service().summarizeDashboard({
            dashboardId: "qa30757_tabbed",
            filterContext: [
                {
                    matchAttributeFilter: {
                        displayForm: idRef("product_name", "displayForm"),
                        operator: "contains",
                        literal: "shirt",
                        localIdentifier: "qa_name",
                    },
                },
                {
                    dashboardMeasureValueFilter: {
                        measure: idRef("revenue", "measure"),
                        localIdentifier: "qa_revenue",
                        conditions: [{ comparison: { operator: "GREATER_THAN", value: 100 } }],
                    },
                },
            ],
        });

        expect(sentBody().filterContext).toEqual([
            {
                matchAttributeFilter: {
                    displayForm: { identifier: { id: "product_name", type: "label" } },
                    operator: "contains",
                    literal: "shirt",
                    caseSensitive: false,
                    negativeSelection: false,
                    localIdentifier: "qa_name",
                },
            },
            {
                dashboardMeasureValueFilter: {
                    measure: { identifier: { id: "revenue", type: "metric" } },
                    localIdentifier: "qa_revenue",
                    conditions: [{ comparison: { operator: "GREATER_THAN", value: 100 } }],
                },
            },
        ]);
    });

    it("sends no filterContext when none is given", async () => {
        await service().summarizeDashboard({ dashboardId: "qa30757_tabbed" });

        expect(sentBody()).toEqual({ dashboardId: "qa30757_tabbed" });
    });

    it("forwards excludeVisualizations and agentId", async () => {
        await service().summarizeDashboard({
            dashboardId: "qa30757_tabbed",
            excludeVisualizations: ["kpi_1"],
            agentId: "sales_agent",
        });

        expect(sentBody()).toEqual({
            dashboardId: "qa30757_tabbed",
            excludeVisualizations: ["kpi_1"],
            agentId: "sales_agent",
        });
    });

    it.each([[null], [[]]])("sends filterContext %j as given", async (filterContext) => {
        await service().summarizeDashboard({ dashboardId: "qa30757_tabbed", filterContext });

        expect(sentBody().filterContext).toEqual(filterContext);
    });

    it("returns the applied filters as sdk-model", async () => {
        request.mockResolvedValue({
            status: 200,
            data: {
                ...dashboardSummary,
                filterContext: [
                    {
                        attributeFilter: {
                            displayForm: { identifier: { id: "product_category", type: "label" } },
                            negativeSelection: false,
                            attributeElements: { values: ["Clothing"] },
                            localIdentifier: "qa_cat",
                        },
                    },
                ],
            },
        });

        const result = await service().summarizeDashboard({ dashboardId: "qa30757_tabbed" });

        expect(result.filterContext).toEqual([
            {
                attributeFilter: {
                    displayForm: idRef("product_category", "displayForm"),
                    negativeSelection: false,
                    attributeElements: { values: ["Clothing"] },
                    localIdentifier: "qa_cat",
                },
            },
        ]);
    });

    it("returns noData, contextOmitted, agentId and why each chart was left out", async () => {
        request.mockResolvedValue({
            status: 200,
            data: {
                ...dashboardSummary,
                noData: true,
                contextOmitted: ["memory"],
                agentId: "sales_agent",
                visualizationsIncluded: [],
                visualizationsExcluded: [
                    {
                        visualizationId: "kpi_1",
                        code: "EXCLUDED_BY_CALLER",
                        reason: "The request listed it in excludeVisualizations.",
                        title: null,
                    },
                ],
            },
        });

        const result = await service().summarizeDashboard({ dashboardId: "qa30757_tabbed" });

        expect(result).toMatchObject({
            noData: true,
            contextOmitted: ["memory"],
            agentId: "sales_agent",
            visualizationsIncluded: [],
            visualizationsExcluded: [
                {
                    visualizationId: "kpi_1",
                    code: "EXCLUDED_BY_CALLER",
                    reason: "The request listed it in excludeVisualizations.",
                    title: null,
                },
            ],
        });
    });
});

describe("GenAIService.summarizeVisualizations", () => {
    it("keeps the AFM filters it gets back and has no omitted context", async () => {
        const request = vi.fn();
        const afmFilter = {
            positiveAttributeFilter: {
                label: { identifier: { id: "product_category", type: "label" } },
                in: { values: ["Clothing"] },
            },
        };
        const response = {
            summary: "Clothing sold most.",
            filterContext: [afmFilter],
            visualizationsIncluded: [],
            visualizationsExcluded: [],
            generatedAt: "2026-12-16T00:00:00Z",
            noData: false,
        };
        request.mockResolvedValue({ status: 200, data: response });
        const service = new GenAIService(
            vi.fn(async (callback) =>
                callback({ axios: { request }, basePath: "" }),
            ) as TigerAuthenticatedCallGuard,
            "workspace",
            (value) => value ?? "",
        );

        const result = await service.summarizeVisualizations({
            visualizations: ["revenue"],
            filters: [newPositiveAttributeFilter(idRef("product_category", "displayForm"), ["Clothing"])],
        });

        expect(result.filterContext).toEqual([afmFilter]);
        expect(result.contextOmitted).toEqual([]);
        expect(result.noData).toBe(false);
    });
});
