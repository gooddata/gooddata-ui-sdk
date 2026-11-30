// (C) 2026 GoodData Corporation

import {
    type IPublisherDocumentDefinitionV2,
    type IPublisherPageBodyV2,
    type IPublisherPageTemplateDefinitionV2,
    type PublisherDocumentContentV2,
} from "@gooddata/sdk-model";

export const salesPageBodyV2: IPublisherPageBodyV2 = {
    kind: "content",
    layout: {
        type: "row",
        children: [
            {
                type: "visualization",
                id: "revenue",
                visualization: { identifier: "revenue_by_month", type: "insight" },
                dateDataSet: { identifier: "order_date", type: "dataSet" },
                ignoreDocumentFilters: [
                    {
                        type: "attributeFilterReference",
                        displayForm: { identifier: "region.name", type: "displayForm" },
                    },
                    {
                        type: "measureValueFilterReference",
                        measure: { identifier: "revenue", type: "measure" },
                    },
                ],
            },
            {
                type: "takeaway",
                id: "takeaway",
                generation: { context: { widgets: ["revenue"], filters: true } },
            },
        ],
    },
};

export const salesPageBodyV3 = {
    kind: "content",
    layout: {
        type: "row",
        children: [
            {
                type: "visualization",
                id: "revenue",
                visualization: { identifier: { id: "revenue_by_month", type: "visualizationObject" } },
                dateDataSet: { identifier: { id: "order_date", type: "dataset" } },
                ignoreDocumentFilters: [
                    {
                        type: "attributeFilterReference",
                        displayForm: { identifier: { id: "region.name", type: "label" } },
                    },
                    {
                        type: "measureValueFilterReference",
                        measure: { identifier: { id: "revenue", type: "metric" } },
                    },
                ],
            },
            {
                type: "takeaway",
                id: "takeaway",
                generation: { context: { widgets: ["revenue"], filters: true } },
            },
        ],
    },
};

export const salesContentV2: PublisherDocumentContentV2 = {
    filters: [
        {
            attributeFilter: {
                displayForm: { identifier: "region.name", type: "displayForm" },
                negativeSelection: false,
                attributeElements: { values: ["EMEA"] },
                localIdentifier: "region",
                filterElementsBy: [
                    {
                        filterLocalIdentifier: "ship_date",
                        over: { attributes: [{ identifier: "region", type: "attribute" }] },
                    },
                ],
            },
        },
        {
            dateFilter: {
                type: "relative",
                granularity: "GDC.time.month",
                from: -3,
                to: -1,
                dataSet: { identifier: "ship_date", type: "dataSet" },
                localIdentifier: "ship_date",
            },
        },
    ],
    attributeFilterConfigs: [
        { localIdentifier: "region", displayAsLabel: { identifier: "region.code", type: "displayForm" } },
    ],
    pages: [{ ...salesPageBodyV2, id: "sales" }],
};

export const salesContentV3 = {
    filters: [
        {
            attributeFilter: {
                displayForm: { identifier: { id: "region.name", type: "label" } },
                negativeSelection: false,
                attributeElements: { values: ["EMEA"] },
                localIdentifier: "region",
                filterElementsBy: [
                    {
                        filterLocalIdentifier: "ship_date",
                        over: { attributes: [{ identifier: { id: "region", type: "attribute" } }] },
                    },
                ],
            },
        },
        {
            dateFilter: {
                type: "relative",
                granularity: "GDC.time.month",
                from: -3,
                to: -1,
                dataSet: { identifier: { id: "ship_date", type: "dataset" } },
                localIdentifier: "ship_date",
            },
        },
    ],
    attributeFilterConfigs: [
        { localIdentifier: "region", displayAsLabel: { identifier: { id: "region.code", type: "label" } } },
    ],
    pages: [{ ...salesPageBodyV3, id: "sales" }],
};

export const salesDocumentV2: IPublisherDocumentDefinitionV2 = {
    type: "document",
    title: "Sales review",
    version: "2",
    period: { type: "relative", granularity: "GDC.time.month", from: -3, to: -1 },
    content: salesContentV2,
};

export const salesPageTemplateV2: IPublisherPageTemplateDefinitionV2 = {
    type: "pageTemplate",
    title: "Sales page",
    version: "2",
    content: salesPageBodyV2,
};
