// (C) 2026 GoodData Corporation

import { describe, expect, it } from "vitest";

import { type CatalogCollectionResolution } from "@gooddata/api-client-tiger";
import { type ICatalogCollectionResolution } from "@gooddata/sdk-model";

import { convertCatalogCollectionResolution } from "./CatalogCollectionConverter.js";

describe("convertCatalogCollectionResolution", () => {
    it("converts a collection with a folder and dashboards", () => {
        const resolution: CatalogCollectionResolution = {
            activeCollection: {
                id: "sales",
                title: "Sales",
                catchAll: true,
                orderMode: "MANUAL",
                items: [
                    {
                        type: "catalogCollection",
                        id: "sales.orders",
                        title: "Orders",
                        orderMode: "MANUAL",
                        items: [
                            { type: "analyticalDashboard", id: "orders_overview" },
                            { type: "analyticalDashboard", id: "orders_by_region" },
                        ],
                    },
                    { type: "analyticalDashboard", id: "sales_summary" },
                ],
            },
            availableCollections: [
                { id: "sales", title: "Sales" },
                { id: "operations", title: "Operations" },
            ],
        };

        expect(convertCatalogCollectionResolution(resolution)).toEqual<ICatalogCollectionResolution>({
            activeCollection: {
                ref: { identifier: "sales", type: "catalogCollection" },
                title: "Sales",
                catchAll: true,
                items: [
                    {
                        ref: { identifier: "sales.orders", type: "catalogCollection" },
                        title: "Orders",
                        items: [
                            { ref: { identifier: "orders_overview", type: "analyticalDashboard" } },
                            { ref: { identifier: "orders_by_region", type: "analyticalDashboard" } },
                        ],
                    },
                    { ref: { identifier: "sales_summary", type: "analyticalDashboard" } },
                ],
            },
            availableCollections: [
                { ref: { identifier: "sales", type: "catalogCollection" }, title: "Sales" },
                { ref: { identifier: "operations", type: "catalogCollection" }, title: "Operations" },
            ],
        });
    });

    it("converts nested folders and maps each supported object type", () => {
        const resolution: CatalogCollectionResolution = {
            activeCollection: {
                id: "root",
                title: "Root",
                catchAll: false,
                orderMode: "ASCENDING",
                items: [
                    {
                        type: "catalogCollection",
                        id: "outer",
                        title: "Outer",
                        orderMode: "MANUAL",
                        items: [
                            {
                                type: "catalogCollection",
                                id: "inner",
                                title: "Inner",
                                orderMode: "ASCENDING",
                                items: [
                                    { type: "attribute", id: "region" },
                                    { type: "computedAttribute", id: "bucket" },
                                    { type: "fact", id: "amount" },
                                    { type: "metric", id: "revenue" },
                                ],
                            },
                        ],
                    },
                ],
            },
            availableCollections: [{ id: "root", title: "Root" }],
        };

        expect(convertCatalogCollectionResolution(resolution).activeCollection).toEqual({
            ref: { identifier: "root", type: "catalogCollection" },
            title: "Root",
            catchAll: false,
            items: [
                {
                    ref: { identifier: "outer", type: "catalogCollection" },
                    title: "Outer",
                    items: [
                        {
                            ref: { identifier: "inner", type: "catalogCollection" },
                            title: "Inner",
                            items: [
                                { ref: { identifier: "region", type: "attribute" } },
                                { ref: { identifier: "bucket", type: "computedAttribute" } },
                                { ref: { identifier: "amount", type: "fact" } },
                                { ref: { identifier: "revenue", type: "measure" } },
                            ],
                        },
                    ],
                },
            ],
        });
    });

    it("leaves out the active collection when the server sends null", () => {
        const resolution: CatalogCollectionResolution = {
            activeCollection: null,
            availableCollections: [{ id: "sales", title: "Sales" }],
        };

        const converted = convertCatalogCollectionResolution(resolution);

        expect(converted).not.toHaveProperty("activeCollection");
        expect(converted.availableCollections).toEqual([
            { ref: { identifier: "sales", type: "catalogCollection" }, title: "Sales" },
        ]);
    });

    it("converts empty available collections", () => {
        const resolution: CatalogCollectionResolution = { activeCollection: null, availableCollections: [] };

        expect(convertCatalogCollectionResolution(resolution)).toEqual({ availableCollections: [] });
    });

    it("drops a node of an unknown type and keeps the folder that becomes empty", () => {
        const resolution: CatalogCollectionResolution = JSON.parse(`{
            "activeCollection": {
                "id": "sales",
                "title": "Sales",
                "catchAll": true,
                "orderMode": "MANUAL",
                "items": [
                    {
                        "type": "catalogCollection",
                        "id": "future",
                        "title": "Future",
                        "orderMode": "MANUAL",
                        "items": [{ "type": "dateDataset", "id": "date" }]
                    }
                ]
            },
            "availableCollections": []
        }`);

        expect(convertCatalogCollectionResolution(resolution).activeCollection?.items).toEqual([
            { ref: { identifier: "future", type: "catalogCollection" }, title: "Future", items: [] },
        ]);
    });

    it("keeps a supported sibling when a label node and an unknown node are dropped", () => {
        const resolution: CatalogCollectionResolution = JSON.parse(`{
            "activeCollection": {
                "id": "sales",
                "title": "Sales",
                "catchAll": true,
                "orderMode": "MANUAL",
                "items": [
                    { "type": "label", "id": "region_name" },
                    { "type": "metric", "id": "revenue" },
                    { "type": "visualization", "id": "chart" }
                ]
            },
            "availableCollections": []
        }`);

        expect(convertCatalogCollectionResolution(resolution).activeCollection?.items).toEqual([
            { ref: { identifier: "revenue", type: "measure" } },
        ]);
    });
});
