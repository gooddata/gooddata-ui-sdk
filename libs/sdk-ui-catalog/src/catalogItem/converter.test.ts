// (C) 2025-2026 GoodData Corporation

import { describe, expect, it } from "vitest";

import type { IPublisherDocumentSummaryV2 } from "@gooddata/sdk-backend-spi";
import {
    type IAttributeMetadataObject,
    type IComputedAttributeMetadataObject,
    type IInsight,
    type IMeasureMetadataObject,
    type IParameterMetadataObject,
    type MetricType,
    idRef,
    newInsightDefinition,
} from "@gooddata/sdk-model";

import { createLabel } from "./catalogItem.test.helpers.js";
import {
    convertAttributeToCatalogItem,
    convertComputedAttributeToCatalogItem,
    convertDocumentToCatalogItem,
    convertEntityToCatalogItem,
    convertInsightToCatalogItem,
    convertMeasureToCatalogItem,
    convertParameterToCatalogItem,
} from "./converter.js";

function createMeasure(overrides: Partial<IMeasureMetadataObject> = {}): IMeasureMetadataObject {
    const base: IMeasureMetadataObject = {
        id: "metric.id",
        uri: "/gdc/md/metric.id",
        type: "measure",
        unlisted: false,
        ref: { identifier: "metric.id", type: "measure" },
        title: "Revenue",
        description: "Total revenue",
        expression: "SELECT 1",
        format: "#,##0.00",
        tags: ["finance"],
        production: true,
        created: "2024-01-01",
        updated: "2024-01-02",
        isLocked: false,
        isHidden: false,
        deprecated: false,
        metricType: "CURRENCY" as MetricType,
    };

    return {
        ...base,
        ...overrides,
    };
}

describe("convertMeasureToCatalogItem", () => {
    it("should include metric type and format for measures", () => {
        const catalogItem = convertMeasureToCatalogItem(createMeasure());

        expect(catalogItem.metricType).toBe("CURRENCY");
        expect(catalogItem.format).toBe("#,##0.00");
    });

    it("should normalize missing format to null", () => {
        const catalogItem = convertMeasureToCatalogItem(createMeasure({ format: "" }));

        expect(catalogItem.format).toBeNull();
    });

    it("should carry the metric object-level permissions", () => {
        expect(
            convertMeasureToCatalogItem(createMeasure({ permissions: ["VIEW", "EDIT"] })).permissions,
        ).toEqual(["VIEW", "EDIT"]);
    });

    it("should leave the permissions undefined when they were not requested", () => {
        expect(convertMeasureToCatalogItem(createMeasure()).permissions).toBeUndefined();
    });
});

function createAttribute(overrides: Partial<IAttributeMetadataObject> = {}): IAttributeMetadataObject {
    const base: IAttributeMetadataObject = {
        id: "attribute.id",
        uri: "/gdc/md/attribute.id",
        type: "attribute",
        unlisted: false,
        ref: { identifier: "attribute.id", type: "attribute" },
        title: "Region",
        description: "Sales region",
        tags: [],
        production: true,
        deprecated: false,
        isLocked: false,
        displayForms: [],
    };

    return {
        ...base,
        ...overrides,
    };
}

describe("convertAttributeToCatalogItem", () => {
    it("leaves labels for the detail loader, since list queries do not include them", () => {
        const label = createLabel("label.name", "Region Name");

        expect(
            convertAttributeToCatalogItem(createAttribute({ displayForms: [label] })).labels,
        ).toBeUndefined();
    });
});

describe("convertParameterToCatalogItem", () => {
    it("should convert parameter audit metadata and keep its definition for editing", () => {
        const parameter: IParameterMetadataObject = {
            id: "parameter.id",
            uri: "/gdc/md/parameter.id",
            ref: { identifier: "parameter.id", type: "parameter" },
            type: "parameter",
            title: "Threshold",
            description: "Alert threshold",
            tags: ["alerts"],
            production: true,
            deprecated: false,
            unlisted: false,
            created: "2024-01-01",
            updated: "2024-01-03",
            definition: {
                type: "NUMBER",
                defaultValue: 10,
                constraints: {
                    min: 0,
                    max: 100,
                },
            },
            createdBy: {
                ref: { identifier: "user1" },
                login: "user1",
                firstName: "Jane",
                lastName: "Doe",
            },
            updatedBy: {
                ref: { identifier: "user2" },
                login: "user2",
                fullName: "John Smith",
            },
        };

        const catalogItem = convertParameterToCatalogItem(parameter);

        expect(catalogItem.type).toBe("parameter");
        expect(catalogItem.createdBy).toBe("Jane Doe");
        expect(catalogItem.updatedBy).toBe("John Smith");
        expect(catalogItem.isEditable).toBe(true);
        expect(catalogItem.definition).toEqual(parameter.definition);
    });
});

describe("convertDocumentToCatalogItem", () => {
    const document: IPublisherDocumentSummaryV2 = {
        ref: idRef("doc.id", "document"),
        title: "Monthly report",
        description: "Sales by month",
        tags: ["sales"],
        version: "2",
        isLocked: true,
        created: "2024-01-01 10:00",
        updated: "2024-01-03 11:00",
        createdBy: {
            ref: { identifier: "user1" },
            login: "user1",
            firstName: "Jane",
            lastName: "Doe",
        },
        updatedBy: {
            ref: { identifier: "user2" },
            login: "user2",
            fullName: "John Smith",
        },
    };

    it("should convert document metadata with the creator's login", () => {
        const catalogItem = convertDocumentToCatalogItem(document);

        expect(catalogItem).toEqual({
            identifier: "doc.id",
            type: "document",
            title: "Monthly report",
            description: "Sales by month",
            tags: ["sales"],
            createdBy: "Jane Doe",
            creatorLogin: "user1",
            createdAt: expect.any(Date),
            updatedBy: "John Smith",
            updatedAt: expect.any(Date),
            isLocked: true,
            isEditable: true,
        });
    });

    it("should default missing description, tags and dates", () => {
        const catalogItem = convertDocumentToCatalogItem({
            ref: idRef("doc.id", "document"),
            title: "Untitled",
            version: "2",
        });

        expect(catalogItem).toMatchObject({
            description: "",
            tags: [],
            createdBy: "",
            creatorLogin: undefined,
            createdAt: null,
            updatedBy: "",
            updatedAt: null,
            isLocked: false,
        });
    });

    it("should be picked by the generic entity converter", () => {
        expect(convertEntityToCatalogItem(document).type).toBe("document");
    });
});

describe("convertComputedAttributeToCatalogItem", () => {
    const computedAttribute: IComputedAttributeMetadataObject = {
        id: "ca.id",
        uri: "/gdc/md/ca.id",
        ref: { identifier: "ca.id", type: "computedAttribute" },
        type: "computedAttribute",
        title: "Rep Performance",
        description: "Sales rep performance band",
        tags: ["sales"],
        production: true,
        deprecated: false,
        unlisted: false,
        expression: "SELECT 1",
        displayForms: [],
    };

    it("should carry over an undefined certification", () => {
        expect(convertComputedAttributeToCatalogItem(computedAttribute).certification).toBeUndefined();
    });

    it("should convert a certified computed attribute's certification metadata", () => {
        const catalogItem = convertComputedAttributeToCatalogItem({
            ...computedAttribute,
            certification: { status: "CERTIFIED", message: "Trusted attribute" },
        });

        expect(catalogItem.certification).toEqual(
            expect.objectContaining({ status: "CERTIFIED", message: "Trusted attribute" }),
        );
    });

    it("should carry the computed attribute object-level permissions", () => {
        expect(
            convertComputedAttributeToCatalogItem({ ...computedAttribute, permissions: ["EDIT", "VIEW"] })
                .permissions,
        ).toEqual(["EDIT", "VIEW"]);
        expect(convertComputedAttributeToCatalogItem(computedAttribute).permissions).toBeUndefined();
    });
});

function createInsight(overrides: Partial<IInsight["insight"]> = {}): IInsight {
    return {
        insight: {
            ...newInsightDefinition("local:bar").insight,
            identifier: "insight.id",
            uri: "/insight.id",
            ref: idRef("insight.id", "insight"),
            ...overrides,
        },
    };
}

describe("convertInsightToCatalogItem", () => {
    it("should carry the insight object-level permissions", () => {
        expect(
            convertInsightToCatalogItem(createInsight({ permissions: ["VIEW", "SHARE"] })).permissions,
        ).toEqual(["VIEW", "SHARE"]);
    });

    it("should leave the permissions undefined when they were not requested", () => {
        expect(convertInsightToCatalogItem(createInsight()).permissions).toBeUndefined();
    });
});
