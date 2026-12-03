// (C) 2026 GoodData Corporation

import { describe, expect, it } from "vitest";

import { type ObjectType } from "@gooddata/sdk-model";

import {
    type DeclarativePublisherDocumentTemplateV2,
    type DeclarativePublisherDocumentV2,
    type DeclarativePublisherPageTemplateV2,
} from "./declarativePublisherTypesV2.js";
import {
    declarativePublisherDocumentTemplateToYamlV2,
    declarativePublisherDocumentToYamlV2,
    declarativePublisherPageTemplateToYamlV2,
} from "./from/declarativePublisherEntityToYamlV2.js";
import {
    type PublisherStoredEntity,
    readPublisherStoredEntity,
    writePublisherStoredEntity,
} from "./publisherStoredContent.js";
import { yamlPublisherDocumentToDeclarativeV2 } from "./to/yamlPublisherEntityToDeclarativeV2.js";
import { CoreErrorCode, type ICoreError } from "./utils/errors.js";
import { validateDeclarativePublisherEntityV2 } from "./validateDeclarativePublisherEntityV2.js";

const document: DeclarativePublisherDocumentV2 = {
    id: "northwind_h1_2026",
    version: "2",
    title: "Northwind, H1 2026",
    tags: ["revenue"],
    period: { type: "relative", granularity: "GDC.time.month", from: -6, to: -1 },
    content: {
        defaults: { takeaway: { generation: { instructions: "Lead with the change." } } },
        filters: [
            {
                attributeFilter: {
                    displayForm: { identifier: "region.name", type: "displayForm" },
                    negativeSelection: false,
                    attributeElements: { values: ["EMEA", "APAC"] },
                    localIdentifier: "region",
                    title: "Region",
                },
            },
            {
                attributeFilter: {
                    displayForm: { identifier: "country.name", type: "displayForm" },
                    negativeSelection: true,
                    attributeElements: { values: [] },
                    localIdentifier: "country",
                    filterElementsBy: [
                        {
                            filterLocalIdentifier: "region",
                            over: { attributes: [{ identifier: "country", type: "attribute" }] },
                        },
                    ],
                    filterElementsByDate: [
                        {
                            filterLocalIdentifier: "ship_date",
                            isCommonDate: false,
                            dataSet: { identifier: "ship_date", type: "dataSet" },
                        },
                    ],
                    validateElementsBy: [{ identifier: "revenue", type: "measure" }],
                },
            },
            {
                dateFilter: {
                    type: "relative",
                    granularity: "GDC.time.month",
                    from: -6,
                    to: -1,
                    dataSet: { identifier: "ship_date", type: "dataSet" },
                    localIdentifier: "ship_date",
                },
            },
            {
                arbitraryAttributeFilter: {
                    displayForm: { identifier: "customer.email", type: "displayForm" },
                    values: ["ann@example.com"],
                    negativeSelection: false,
                    localIdentifier: "customer",
                },
            },
            {
                matchAttributeFilter: {
                    displayForm: { identifier: "product.name", type: "displayForm" },
                    operator: "contains",
                    literal: "Pro",
                    localIdentifier: "product",
                },
            },
            {
                dashboardMeasureValueFilter: {
                    measure: { identifier: "revenue", type: "measure" },
                    localIdentifier: "big_orders",
                    conditions: [{ comparison: { operator: "GREATER_THAN", value: 1000 } }],
                    dimensionality: [{ identifier: "region.name", type: "displayForm" }],
                },
            },
        ],
        attributeFilterConfigs: [
            {
                localIdentifier: "region",
                mode: "readonly",
                displayAsLabel: { identifier: "region.code", type: "displayForm" },
            },
        ],
        pages: [
            {
                id: "overview",
                kind: "content",
                filters: [
                    {
                        dateFilter: {
                            type: "relative",
                            granularity: "GDC.time.quarter",
                            from: -1,
                            to: -1,
                            dataSet: { identifier: "order_date", type: "dataSet" },
                            attribute: { identifier: "order_date.quarter", type: "attribute" },
                        },
                    },
                ],
                layout: {
                    type: "column",
                    children: [
                        { type: "title", id: "title", markdown: "{documentName}" },
                        {
                            type: "row",
                            children: [
                                {
                                    type: "visualization",
                                    id: "revenue",
                                    proportion: 2,
                                    visualization: { identifier: "revenue_by_month", type: "insight" },
                                    dateDataSet: { identifier: "order_date", type: "dataSet" },
                                    filters: [
                                        {
                                            attributeFilter: {
                                                displayForm: {
                                                    identifier: "product.name",
                                                    type: "displayForm",
                                                },
                                                negativeSelection: true,
                                                attributeElements: { uris: [] },
                                            },
                                        },
                                    ],
                                    ignoreDocumentFilters: [
                                        {
                                            type: "attributeFilterReference",
                                            displayForm: { identifier: "region.name", type: "displayForm" },
                                        },
                                        {
                                            type: "dateFilterReference",
                                            dataSet: { identifier: "ship_date", type: "dataSet" },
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
                                    generation: {
                                        instructions: "Compare the regions.",
                                        context: { widgets: ["revenue"], pageTitle: true, filters: false },
                                    },
                                },
                            ],
                        },
                    ],
                },
            },
        ],
    },
};

const documentV3 = {
    id: "northwind_h1_2026",
    version: "3",
    title: "Northwind, H1 2026",
    tags: ["revenue"],
    period: { type: "relative", granularity: "GDC.time.month", from: -6, to: -1 },
    content: {
        defaults: { takeaway: { generation: { instructions: "Lead with the change." } } },
        filters: [
            {
                attributeFilter: {
                    displayForm: { identifier: { id: "region.name", type: "label" } },
                    negativeSelection: false,
                    attributeElements: { values: ["EMEA", "APAC"] },
                    localIdentifier: "region",
                    title: "Region",
                },
            },
            {
                attributeFilter: {
                    displayForm: { identifier: { id: "country.name", type: "label" } },
                    negativeSelection: true,
                    attributeElements: { values: [] },
                    localIdentifier: "country",
                    filterElementsBy: [
                        {
                            filterLocalIdentifier: "region",
                            over: { attributes: [{ identifier: { id: "country", type: "attribute" } }] },
                        },
                    ],
                    filterElementsByDate: [
                        {
                            filterLocalIdentifier: "ship_date",
                            isCommonDate: false,
                            dataSet: { identifier: { id: "ship_date", type: "dataset" } },
                        },
                    ],
                    validateElementsBy: [{ identifier: { id: "revenue", type: "metric" } }],
                },
            },
            {
                dateFilter: {
                    type: "relative",
                    granularity: "GDC.time.month",
                    from: -6,
                    to: -1,
                    dataSet: { identifier: { id: "ship_date", type: "dataset" } },
                    localIdentifier: "ship_date",
                },
            },
            {
                arbitraryAttributeFilter: {
                    displayForm: { identifier: { id: "customer.email", type: "label" } },
                    values: ["ann@example.com"],
                    negativeSelection: false,
                    localIdentifier: "customer",
                },
            },
            {
                matchAttributeFilter: {
                    displayForm: { identifier: { id: "product.name", type: "label" } },
                    operator: "contains",
                    literal: "Pro",
                    localIdentifier: "product",
                },
            },
            {
                dashboardMeasureValueFilter: {
                    measure: { identifier: { id: "revenue", type: "metric" } },
                    localIdentifier: "big_orders",
                    conditions: [{ comparison: { operator: "GREATER_THAN", value: 1000 } }],
                    dimensionality: [{ identifier: { id: "region.name", type: "label" } }],
                },
            },
        ],
        attributeFilterConfigs: [
            {
                localIdentifier: "region",
                mode: "readonly",
                displayAsLabel: { identifier: { id: "region.code", type: "label" } },
            },
        ],
        pages: [
            {
                id: "overview",
                kind: "content",
                filters: [
                    {
                        dateFilter: {
                            type: "relative",
                            granularity: "GDC.time.quarter",
                            from: -1,
                            to: -1,
                            dataSet: { identifier: { id: "order_date", type: "dataset" } },
                            attribute: { identifier: { id: "order_date.quarter", type: "attribute" } },
                        },
                    },
                ],
                layout: {
                    type: "column",
                    children: [
                        { type: "title", id: "title", markdown: "{documentName}" },
                        {
                            type: "row",
                            children: [
                                {
                                    type: "visualization",
                                    id: "revenue",
                                    proportion: 2,
                                    visualization: {
                                        identifier: { id: "revenue_by_month", type: "visualizationObject" },
                                    },
                                    dateDataSet: { identifier: { id: "order_date", type: "dataset" } },
                                    filters: [
                                        {
                                            attributeFilter: {
                                                displayForm: {
                                                    identifier: { id: "product.name", type: "label" },
                                                },
                                                negativeSelection: true,
                                                attributeElements: { uris: [] },
                                            },
                                        },
                                    ],
                                    ignoreDocumentFilters: [
                                        {
                                            type: "attributeFilterReference",
                                            displayForm: { identifier: { id: "region.name", type: "label" } },
                                        },
                                        {
                                            type: "dateFilterReference",
                                            dataSet: { identifier: { id: "ship_date", type: "dataset" } },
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
                                    generation: {
                                        instructions: "Compare the regions.",
                                        context: { widgets: ["revenue"], pageTitle: true, filters: false },
                                    },
                                },
                            ],
                        },
                    ],
                },
            },
        ],
    },
} satisfies PublisherStoredEntity<DeclarativePublisherDocumentV2>;

const documentTemplate: DeclarativePublisherDocumentTemplateV2 = {
    id: "quarterly_review",
    version: "2",
    title: "Quarterly review",
    content: {
        defaults: { period: { type: "relative", granularity: "GDC.time.quarter", from: -1, to: -1 } },
        filters: [
            {
                dateFilter: {
                    type: "relative",
                    granularity: "GDC.time.quarter",
                    from: -1,
                    to: -1,
                    dataSet: { identifier: "order_date", type: "dataSet" },
                    localIdentifier: "order_date",
                },
            },
        ],
        sections: [
            {
                id: "intro",
                title: "Introduction",
                pages: [
                    {
                        id: "chart",
                        layout: {
                            type: "visualization",
                            id: "chart",
                            visualization: { identifier: "revenue_by_quarter", type: "insight" },
                        },
                    },
                ],
            },
        ],
    },
};

const documentTemplateV3 = {
    id: "quarterly_review",
    version: "3",
    title: "Quarterly review",
    content: {
        defaults: { period: { type: "relative", granularity: "GDC.time.quarter", from: -1, to: -1 } },
        filters: [
            {
                dateFilter: {
                    type: "relative",
                    granularity: "GDC.time.quarter",
                    from: -1,
                    to: -1,
                    dataSet: { identifier: { id: "order_date", type: "dataset" } },
                    localIdentifier: "order_date",
                },
            },
        ],
        sections: [
            {
                id: "intro",
                title: "Introduction",
                pages: [
                    {
                        id: "chart",
                        layout: {
                            type: "visualization",
                            id: "chart",
                            visualization: {
                                identifier: { id: "revenue_by_quarter", type: "visualizationObject" },
                            },
                        },
                    },
                ],
            },
        ],
    },
} satisfies PublisherStoredEntity<DeclarativePublisherDocumentTemplateV2>;

const pageTemplate: DeclarativePublisherPageTemplateV2 = {
    id: "chart_with_takeaway",
    version: "2",
    title: "Chart with a takeaway",
    content: {
        kind: "content",
        layout: {
            type: "row",
            children: [
                {
                    type: "visualization",
                    id: "chart",
                    visualization: { identifier: "revenue_by_month", type: "insight" },
                    ignoreDocumentFilters: [
                        {
                            type: "attributeFilterReference",
                            displayForm: { identifier: "region.name", type: "displayForm" },
                        },
                    ],
                },
                {
                    type: "takeaway",
                    id: "takeaway",
                    generation: { context: { widgets: ["chart"], otherPages: true } },
                },
            ],
        },
    },
};

const pageTemplateV3 = {
    id: "chart_with_takeaway",
    version: "3",
    title: "Chart with a takeaway",
    content: {
        kind: "content",
        layout: {
            type: "row",
            children: [
                {
                    type: "visualization",
                    id: "chart",
                    visualization: { identifier: { id: "revenue_by_month", type: "visualizationObject" } },
                    ignoreDocumentFilters: [
                        {
                            type: "attributeFilterReference",
                            displayForm: { identifier: { id: "region.name", type: "label" } },
                        },
                    ],
                },
                {
                    type: "takeaway",
                    id: "takeaway",
                    generation: { context: { widgets: ["chart"], otherPages: true } },
                },
            ],
        },
    },
} satisfies PublisherStoredEntity<DeclarativePublisherPageTemplateV2>;

const entities = [
    { kind: "document", model: document, storedV3: documentV3 },
    { kind: "documentTemplate", model: documentTemplate, storedV3: documentTemplateV3 },
    { kind: "pageTemplate", model: pageTemplate, storedV3: pageTemplateV3 },
] as const;

function valueOf<T>(result: { valid: true; value: T } | { valid: false; issues: unknown[] }): T {
    if (!result.valid) {
        throw new Error(`Unexpected issues: ${JSON.stringify(result.issues)}`);
    }
    return result.value;
}

function thrown(convert: () => unknown): ICoreError | undefined {
    try {
        convert();
    } catch (error) {
        return error as ICoreError;
    }
    return undefined;
}

describe("stored Publisher content", () => {
    it.each(entities)(
        "the $kind fixtures are valid stored content in both versions",
        ({ kind, model, storedV3 }) => {
            expect(validateDeclarativePublisherEntityV2(model, kind)).toEqual([]);
            expect(validateDeclarativePublisherEntityV2(storedV3, kind)).toEqual([]);
        },
    );

    it.each(entities)(
        "writes a $kind as version 3 with wrapped references and tiger types",
        ({ model, storedV3 }) => {
            expect(valueOf(writePublisherStoredEntity(model, "3"))).toEqual(storedV3);
        },
    );

    it.each(entities)("writes a $kind as version 2 unchanged", ({ model }) => {
        expect(valueOf(writePublisherStoredEntity(model, "2"))).toEqual(model);
    });

    it.each(entities)("reads a $kind stored as version 3 into the model", ({ model, storedV3 }) => {
        expect(valueOf(readPublisherStoredEntity(storedV3))).toEqual(model);
    });

    it.each(entities)("reads a $kind stored as version 2 unchanged", ({ model }) => {
        expect(valueOf(readPublisherStoredEntity(model))).toEqual(model);
    });

    it.each(["2", "3"] as const)("round-trips every fixture through version %s unchanged", (version) => {
        for (const { model } of entities) {
            expect(
                valueOf(readPublisherStoredEntity(valueOf(writePublisherStoredEntity(model, version)))),
            ).toEqual(model);
        }
    });

    it.each([
        ["insight", "visualizationObject"],
        ["displayForm", "label"],
        ["dataSet", "dataset"],
        ["measure", "metric"],
        ["attribute", "attribute"],
    ] as const)("stores a %s reference in version 3 as %s", (objectType: ObjectType, tigerType) => {
        const model = { version: "2" as const, content: { ref: { identifier: "x", type: objectType } } };

        const stored = valueOf(writePublisherStoredEntity(model, "3"));

        expect(stored.content).toEqual({ ref: { identifier: { id: "x", type: tigerType } } });
        expect(valueOf(readPublisherStoredEntity(stored))).toEqual(model);
    });

    it.each([
        ["an unknown version", "4", 'Expected "2" or "3", got "4".'],
        ["a number", 3, 'Expected "2" or "3", got 3.'],
        ["no version", undefined, 'Missing required key "version".'],
    ])("reports %s", (_, version, message) => {
        expect(readPublisherStoredEntity({ ...documentV3, version })).toEqual({
            valid: false,
            issues: [{ path: "version", message }],
        });
    });

    it("reports a version 3 reference of a type it does not know", () => {
        const [region, ...otherFilters] = documentV3.content.filters;
        const stored = {
            ...documentV3,
            content: {
                ...documentV3.content,
                filters: [
                    {
                        attributeFilter: {
                            ...region.attributeFilter,
                            displayForm: { identifier: { id: "region.name", type: "displayForm" } },
                        },
                    },
                    ...otherFilters,
                ],
            },
        };

        expect(readPublisherStoredEntity(stored)).toEqual({
            valid: false,
            issues: [
                {
                    path: "content.filters[0].attributeFilter.displayForm.identifier.type",
                    message: 'Unknown object type "displayForm".',
                },
            ],
        });
    });

    it("reports a reference that version 3 stores in the shape of version 2", () => {
        const stored = {
            ...pageTemplateV3,
            content: {
                ...pageTemplateV3.content,
                layout: {
                    type: "visualization",
                    id: "chart",
                    visualization: { identifier: "x", type: "insight" },
                },
            },
        };

        expect(readPublisherStoredEntity(stored)).toEqual({
            valid: false,
            issues: [
                {
                    path: "content.layout.visualization.identifier",
                    message: "Expected a reference as {id, type}.",
                },
            ],
        });
    });

    function withVisualizationV3(visualization: object) {
        return {
            ...pageTemplateV3,
            content: {
                layout: {
                    type: "row",
                    children: [{ type: "visualization", id: "chart", visualization }],
                },
            },
        };
    }

    it.each([
        [
            "a key beside the identifier",
            { identifier: { id: "a", type: "visualizationObject" }, title: "junk" },
            [{ path: "content.layout.children[0].visualization.title", message: 'Unknown key "title".' }],
        ],
        [
            "a key inside the identifier",
            { identifier: { id: "a", type: "visualizationObject", junk: 1 } },
            [
                {
                    path: "content.layout.children[0].visualization.identifier.junk",
                    message: 'Unknown key "junk".',
                },
            ],
        ],
        [
            "a model type beside the identifier",
            { identifier: { id: "a", type: "visualizationObject" }, type: "insight" },
            [{ path: "content.layout.children[0].visualization.type", message: 'Unknown key "type".' }],
        ],
        [
            "an unknown object type and an unknown key",
            { identifier: { id: "a", type: "insight" }, title: "junk" },
            [
                {
                    path: "content.layout.children[0].visualization.identifier.type",
                    message: 'Unknown object type "insight".',
                },
                { path: "content.layout.children[0].visualization.title", message: 'Unknown key "title".' },
            ],
        ],
        [
            "a numeric id",
            { identifier: { id: 42, type: "visualizationObject" } },
            [
                {
                    path: "content.layout.children[0].visualization.identifier.id",
                    message: "Expected a string id.",
                },
            ],
        ],
        [
            "a missing id",
            { identifier: { type: "visualizationObject" } },
            [
                {
                    path: "content.layout.children[0].visualization.identifier.id",
                    message: "Expected a string id.",
                },
            ],
        ],
        [
            "a missing id, a numeric type and an unknown key",
            { identifier: { type: 3 }, title: "junk" },
            [
                {
                    path: "content.layout.children[0].visualization.identifier.id",
                    message: "Expected a string id.",
                },
                {
                    path: "content.layout.children[0].visualization.identifier.type",
                    message: "Unknown object type 3.",
                },
                { path: "content.layout.children[0].visualization.title", message: 'Unknown key "title".' },
            ],
        ],
        [
            "a missing type",
            { identifier: { id: "a" } },
            [
                {
                    path: "content.layout.children[0].visualization.identifier.type",
                    message: 'Missing required key "type".',
                },
            ],
        ],
    ])("reports %s of a version 3 reference", (_, visualization, issues) => {
        expect(readPublisherStoredEntity(withVisualizationV3(visualization))).toEqual({
            valid: false,
            issues,
        });
    });

    it("refuses to write a reference with a key version 3 does not store", () => {
        const model = {
            version: "2" as const,
            content: { layout: { visualization: { identifier: "a", type: "insight", title: "junk" } } },
        };

        expect(writePublisherStoredEntity(model, "3")).toEqual({
            valid: false,
            issues: [{ path: "content.layout.visualization.title", message: 'Unknown key "title".' }],
        });
    });

    it("refuses to write a reference of a type version 3 cannot store", () => {
        const model = {
            version: "2" as const,
            content: { pages: [{ ref: { identifier: "x", type: "tag" } }] },
        };

        expect(writePublisherStoredEntity(model, "3")).toEqual({
            valid: false,
            issues: [
                {
                    path: "content.pages[0].ref.type",
                    message: 'Version 3 cannot store a reference of type "tag".',
                },
            ],
        });
    });
});

describe("stored Publisher content as code", () => {
    it("writes the same YAML from a document stored as version 2 or 3", () => {
        expect(declarativePublisherDocumentToYamlV2(documentV3).content).toBe(
            declarativePublisherDocumentToYamlV2(document).content,
        );
    });

    it("writes the same YAML from a document template stored as version 2 or 3", () => {
        expect(declarativePublisherDocumentTemplateToYamlV2(documentTemplateV3).content).toBe(
            declarativePublisherDocumentTemplateToYamlV2(documentTemplate).content,
        );
    });

    it("writes the same YAML from a page template stored as version 2 or 3", () => {
        expect(declarativePublisherPageTemplateToYamlV2(pageTemplateV3).content).toBe(
            declarativePublisherPageTemplateToYamlV2(pageTemplate).content,
        );
    });

    it("stores a document as code in version 3", () => {
        const { json } = declarativePublisherDocumentToYamlV2(documentV3);

        expect(yamlPublisherDocumentToDeclarativeV2(json).version).toBe("3");
    });

    it.each([
        ["a numeric id", { id: 42, type: "visualizationObject" }],
        ["a missing id", { type: "visualizationObject" }],
    ])("refuses to write as code a version 3 reference with %s", (_, identifier) => {
        const stored = {
            ...pageTemplateV3,
            content: { layout: { type: "visualization", id: "chart", visualization: { identifier } } },
        } as unknown as PublisherStoredEntity<DeclarativePublisherPageTemplateV2>;

        const error = thrown(() => declarativePublisherPageTemplateToYamlV2(stored));

        expect(error?.code).toBe(CoreErrorCode.InvalidStoredContent);
        expect(error?.message).toBe("content.layout.visualization.identifier.id: Expected a string id.");
    });

    it("names every version 3 reference it cannot read", () => {
        const stored = {
            ...pageTemplateV3,
            content: {
                ...pageTemplateV3.content,
                layout: {
                    type: "visualization",
                    id: "chart",
                    visualization: { identifier: { id: "x", type: "insight" } },
                    dateDataSet: { identifier: "order_date", type: "dataSet" },
                },
            },
        } as unknown as PublisherStoredEntity<DeclarativePublisherPageTemplateV2>;

        const error = thrown(() => declarativePublisherPageTemplateToYamlV2(stored));

        expect(error?.message).toBe(
            'content.layout.visualization.identifier.type: Unknown object type "insight". ' +
                "content.layout.dateDataSet.identifier: Expected a reference as {id, type}.",
        );
    });

    it("says where a version 3 reference of a type it does not know is", () => {
        const stored = {
            ...pageTemplateV3,
            content: {
                ...pageTemplateV3.content,
                layout: {
                    type: "visualization",
                    id: "chart",
                    visualization: { identifier: { id: "x", type: "insight" } },
                },
            },
        } as unknown as PublisherStoredEntity<DeclarativePublisherPageTemplateV2>;

        const error = thrown(() => declarativePublisherPageTemplateToYamlV2(stored));

        expect(error?.code).toBe(CoreErrorCode.InvalidStoredContent);
        expect(error?.message).toBe(
            'content.layout.visualization.identifier.type: Unknown object type "insight".',
        );
    });
});
