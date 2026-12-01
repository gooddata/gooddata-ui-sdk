// (C) 2026 GoodData Corporation

import { describe, expect, it } from "vitest";

import {
    type JsonApiPublisherDocumentOutAttributesContent,
    type JsonApiPublisherDocumentOutWithLinks,
} from "@gooddata/api-client-tiger";
import {
    type IPublisherContentNotSupportedDetails,
    PublisherContentNotSupportedError,
} from "@gooddata/sdk-backend-spi";
import { type IPublisherDocumentDefinitionV2, idRef } from "@gooddata/sdk-model";

import {
    convertPublisherDocumentTemplateToBackendV2,
    convertPublisherDocumentToBackendV2,
    convertPublisherPageTemplateToBackendV2,
} from "../toBackend/PublisherConverterV2.js";

import {
    convertPublisherDocumentListItemV2,
    convertPublisherDocumentTemplateV2,
    convertPublisherDocumentV2,
    convertPublisherPageTemplateV2,
} from "./PublisherConverterV2.js";
import {
    absolutePeriodDocumentV2,
    auditRelationshipsV2,
    auditUsersV2,
    documentOutV2,
    documentTemplateOutV2,
    documentTemplateV2,
    pageTemplateOutV2,
    pageTemplateV2,
    parentOriginMetaV2,
    relativePeriodDocumentV2,
    storedContentV2,
} from "./publisherV2.fixture.js";
import {
    salesContentV2,
    salesContentV3,
    salesDocumentV2,
    salesPageBodyV2,
    salesPageBodyV3,
    salesPageTemplateV2,
} from "./publisherV3.fixture.js";

const brokenContent = storedContentV2<JsonApiPublisherDocumentOutAttributesContent>({
    pages: [{ id: "page_a", layout: { type: "chart", id: "w" } }],
});

const versionIssue = { path: "version", message: 'Expected "2" or "3", got "4".' };

function notSupportedDetails(convert: () => unknown): IPublisherContentNotSupportedDetails {
    try {
        convert();
    } catch (error) {
        expect(error).toBeInstanceOf(PublisherContentNotSupportedError);
        return (error as PublisherContentNotSupportedError).details;
    }
    throw new Error("Expected PublisherContentNotSupportedError, nothing was thrown.");
}

describe("PublisherConverterV2 document period round-trip", () => {
    it.each<[string, IPublisherDocumentDefinitionV2]>([
        ["absolute", absolutePeriodDocumentV2],
        ["relative", relativePeriodDocumentV2],
    ])("round-trips a document with an %s period through the backend attributes", (_, definition) => {
        const attributes = convertPublisherDocumentToBackendV2(definition, "2");

        const loaded = convertPublisherDocumentV2({ id: "doc1", type: "document", attributes });

        expect(loaded.period).toEqual(definition.period);
        expect(loaded).toEqual({ ...definition, ref: idRef("doc1", "document"), isLocked: false });
    });
});

describe("PublisherConverterV2 metadata", () => {
    it.each<[string, () => { isLocked?: boolean }]>([
        [
            "document",
            () => convertPublisherDocumentV2({ ...documentOutV2("doc1"), meta: parentOriginMetaV2 }),
        ],
        [
            "document template",
            () =>
                convertPublisherDocumentTemplateV2({
                    ...documentTemplateOutV2("template1"),
                    meta: parentOriginMetaV2,
                }),
        ],
        [
            "page template",
            () =>
                convertPublisherPageTemplateV2({ ...pageTemplateOutV2("layout1"), meta: parentOriginMetaV2 }),
        ],
    ])("locks a %s inherited from the parent workspace", (_, convert) => {
        expect(convert().isLocked).toBe(true);
    });

    it("leaves a native document unlocked", () => {
        const loaded = convertPublisherDocumentV2({
            ...documentOutV2("doc1"),
            meta: { origin: { originType: "NATIVE", originId: "ws1" } },
        });

        expect(loaded.isLocked).toBe(false);
    });

    it("reads the creator and the last editor from the included users", () => {
        const loaded = convertPublisherDocumentV2(
            { ...documentOutV2("doc1"), relationships: auditRelationshipsV2 },
            auditUsersV2,
        );

        expect(loaded.createdBy).toEqual({
            ref: idRef("alice"),
            login: "alice",
            email: "alice@example.com",
            firstName: "Alice",
            lastName: "Novak",
        });
        expect(loaded.updatedBy).toEqual({
            ref: idRef("bob"),
            login: "bob",
            email: "bob@example.com",
            firstName: "Bob",
            lastName: "Svoboda",
        });
    });
});

describe("convertPublisherDocumentV2", () => {
    it("rejects a stored version this frontend does not read", () => {
        const details = notSupportedDetails(() =>
            convertPublisherDocumentV2(documentOutV2("doc1", { version: "4" })),
        );

        expect(details.version).toBe("4");
        expect(details.ref).toEqual(idRef("doc1", "document"));
        expect(details.issues).toEqual([versionIssue]);
    });

    it("reports only the version of an unknown version, not its content", () => {
        const details = notSupportedDetails(() =>
            convertPublisherDocumentV2(documentOutV2("doc1", { version: "4", content: brokenContent })),
        );

        expect(details.issues).toEqual([versionIssue]);
    });

    it.each<[string, Partial<JsonApiPublisherDocumentOutWithLinks["attributes"]>]>([
        ["an empty description", { description: "" }],
        ["empty tags", { tags: [] }],
        ["tags of empty strings", { tags: ["", ""] }],
    ])("reads %s as absent", (_, attributes) => {
        const loaded = convertPublisherDocumentV2(documentOutV2("doc1", attributes));

        expect(loaded).not.toHaveProperty("description");
        expect(loaded).not.toHaveProperty("tags");
    });

    it("drops the empty strings from the tags", () => {
        const loaded = convertPublisherDocumentV2(documentOutV2("doc1", { tags: ["finance", ""] }));

        expect(loaded.tags).toEqual(["finance"]);
    });

    it("drops repeated tags, keeping the first of each", () => {
        const loaded = convertPublisherDocumentV2(
            documentOutV2("doc1", { tags: ["finance", "finance", "ops"] }),
        );

        expect(loaded.tags).toEqual(["finance", "ops"]);
    });

    it.each<[string, string, Partial<JsonApiPublisherDocumentOutWithLinks["attributes"]>]>([
        ["an empty title", "doc1", { title: "" }],
        ["a title of 200 emoji", "doc1", { title: "😀".repeat(200) }],
        ["a default. id", "default.x", {}],
    ])("loads and lists a stored document with %s", (_, id, attributes) => {
        const stored = documentOutV2(id, attributes);

        expect(convertPublisherDocumentV2(stored).ref).toEqual(idRef(id, "document"));
        expect(convertPublisherDocumentListItemV2(stored).supported).toBe(true);
    });

    it("rejects broken content with the paths of the issues", () => {
        const details = notSupportedDetails(() =>
            convertPublisherDocumentV2(documentOutV2("doc1", { content: brokenContent })),
        );

        expect(details.version).toBe("2");
        expect(details.issues.map((issue) => issue.path)).toEqual(["content.pages[0].layout.type"]);
    });

    it("ignores areRelationsValid in the stored attributes", () => {
        const loaded = convertPublisherDocumentV2(documentOutV2("doc1", { areRelationsValid: false }));

        expect(loaded).not.toHaveProperty("areRelationsValid");
        expect(loaded.title).toBe(absolutePeriodDocumentV2.title);
    });
});

describe("convertPublisherDocumentV2 unavailable references", () => {
    const usingVisualizations = {
        ...documentOutV2("doc1"),
        relationships: {
            visualizationObjects: {
                data: [
                    { id: "revenue", type: "visualizationObject" as const },
                    { id: "orders", type: "visualizationObject" as const },
                ],
            },
        },
    };

    it("marks a visualization the document uses and the user may not read as forbidden", () => {
        const loaded = convertPublisherDocumentV2(
            usingVisualizations,
            [],
            [{ id: "revenue", type: "visualizationObject" }],
        );

        expect(loaded.unavailable).toEqual([
            { ref: idRef("revenue", "insight"), type: "insight", reason: "forbidden" },
        ]);
    });

    it("ignores a restricted object the document does not use", () => {
        const loaded = convertPublisherDocumentV2(
            usingVisualizations,
            [],
            [
                { id: "margin", type: "visualizationObject" },
                { id: "revenue", type: "label" },
            ],
        );

        expect(loaded.unavailable).toEqual([]);
    });

    it("leaves the unavailable references out when the permissions were not checked", () => {
        const loaded = convertPublisherDocumentV2(usingVisualizations);

        expect(loaded).not.toHaveProperty("unavailable");
    });
});

describe("convertPublisherPageTemplateV2", () => {
    it("marks a page template whose id starts with default. as a default", () => {
        expect(convertPublisherPageTemplateV2(pageTemplateOutV2("default.cover")).isDefault).toBe(true);
    });

    it("does not mark other page templates as a default", () => {
        const loaded = convertPublisherPageTemplateV2(pageTemplateOutV2("mine.default"));

        expect(loaded).not.toHaveProperty("isDefault");
    });

    it("rejects an unknown version", () => {
        const details = notSupportedDetails(() =>
            convertPublisherPageTemplateV2(pageTemplateOutV2("layout1", { version: "1" })),
        );

        expect(details.version).toBe("1");
    });
});

describe("convertPublisherDocumentTemplateV2", () => {
    it("rejects content that holds both pages and sections", () => {
        const details = notSupportedDetails(() =>
            convertPublisherDocumentTemplateV2(
                documentTemplateOutV2("template1", { content: { pages: [], sections: [] } }),
            ),
        );

        expect(details.issues.map((issue) => issue.path)).toEqual(["content"]);
    });
});

describe("convertPublisherDocumentListItemV2", () => {
    it("lists a readable document as supported", () => {
        const item = convertPublisherDocumentListItemV2(documentOutV2("doc1"));

        expect(item).toEqual({
            supported: true,
            document: convertPublisherDocumentV2(documentOutV2("doc1")),
        });
    });

    it("lists an unreadable document as an unsupported summary without period or content", () => {
        const item = convertPublisherDocumentListItemV2(
            documentOutV2("doc1", { version: "4", description: "Old one" }),
        );

        if (item.supported) {
            throw new Error("Expected an unsupported item.");
        }
        expect(item.summary).toEqual({
            ref: idRef("doc1", "document"),
            title: absolutePeriodDocumentV2.title,
            description: "Old one",
            version: "4",
            isLocked: false,
        });
        expect(item.summary).not.toHaveProperty("period");
        expect(item.summary).not.toHaveProperty("content");
        expect(item.error).toBeInstanceOf(PublisherContentNotSupportedError);
        expect(item.error.details.version).toBe("4");
    });

    it("reports only the version of an unknown version, not its content", () => {
        const item = convertPublisherDocumentListItemV2(
            documentOutV2("doc1", { version: "4", content: brokenContent }),
        );

        expect(item.supported ? [] : item.error.details.issues).toEqual([versionIssue]);
    });

    it("lists a document with an empty description and empty tags as supported", () => {
        const item = convertPublisherDocumentListItemV2(
            documentOutV2("doc1", { description: "", tags: [""] }),
        );

        expect(item.supported).toBe(true);
    });

    it("lists a document with repeated tags as supported", () => {
        const item = convertPublisherDocumentListItemV2(
            documentOutV2("doc1", { tags: ["finance", "finance", "ops"] }),
        );

        expect(item.supported).toBe(true);
    });
});

describe("PublisherConverterV2 toBackend", () => {
    it("rejects an invalid document before it reaches the backend", () => {
        const details = notSupportedDetails(() =>
            convertPublisherDocumentToBackendV2({ ...absolutePeriodDocumentV2, title: "" }, "2"),
        );

        expect(details.title).toBe("");
        expect(details.issues.map((issue) => issue.path)).toEqual(["title"]);
    });

    it("leaves out empty tags", () => {
        const attributes = convertPublisherDocumentToBackendV2(
            { ...absolutePeriodDocumentV2, tags: [] },
            "2",
        );

        expect(attributes).not.toHaveProperty("tags");
    });

    it("leaves out the empty tags of a template", () => {
        expect(
            convertPublisherPageTemplateToBackendV2({ ...pageTemplateV2, tags: [] }, "2"),
        ).not.toHaveProperty("tags");
        expect(
            convertPublisherDocumentTemplateToBackendV2({ ...documentTemplateV2, tags: [] }, "2"),
        ).not.toHaveProperty("tags");
    });

    it.each([
        [
            "a document",
            () =>
                convertPublisherDocumentToBackendV2(
                    { ...absolutePeriodDocumentV2, ref: idRef("default.x") },
                    "2",
                ),
        ],
        [
            "a document template",
            () =>
                convertPublisherDocumentTemplateToBackendV2(
                    {
                        ...convertPublisherDocumentTemplateV2(documentTemplateOutV2("template1")),
                        ref: idRef("default.x"),
                    },
                    "2",
                ),
        ],
        [
            "a page template",
            () =>
                convertPublisherPageTemplateToBackendV2(
                    {
                        ...convertPublisherPageTemplateV2(pageTemplateOutV2("layout1")),
                        ref: idRef("default.x"),
                    },
                    "2",
                ),
        ],
    ])("rejects saving %s under a default. id", (_, save) => {
        expect(notSupportedDetails(save).issues.map((issue) => issue.path)).toEqual(["ref"]);
    });
});

describe("PublisherConverterV2 stored version 3", () => {
    const documentTemplate = { ...documentTemplateV2, title: "Sales", content: salesContentV2 };

    it("reads a document stored as version 3 as the same document stored as version 2", () => {
        const storedV3 = documentOutV2("doc1", { version: "3", content: storedContentV2(salesContentV3) });
        const storedV2 = documentOutV2("doc1", { content: storedContentV2(salesContentV2) });

        expect(convertPublisherDocumentV2(storedV3)).toEqual(convertPublisherDocumentV2(storedV2));
    });

    it("reads a document template stored as version 3 as the same template stored as version 2", () => {
        const storedV3 = documentTemplateOutV2("t1", {
            version: "3",
            content: storedContentV2(salesContentV3),
        });
        const storedV2 = documentTemplateOutV2("t1", { content: storedContentV2(salesContentV2) });

        expect(convertPublisherDocumentTemplateV2(storedV3)).toEqual(
            convertPublisherDocumentTemplateV2(storedV2),
        );
    });

    it("reads a page template stored as version 3 as the same template stored as version 2", () => {
        const storedV3 = pageTemplateOutV2("p1", { version: "3", content: storedContentV2(salesPageBodyV3) });
        const storedV2 = pageTemplateOutV2("p1", { content: storedContentV2(salesPageBodyV2) });

        expect(convertPublisherPageTemplateV2(storedV3)).toEqual(convertPublisherPageTemplateV2(storedV2));
    });

    it("lists a document stored as version 3 as supported", () => {
        const item = convertPublisherDocumentListItemV2(
            documentOutV2("doc1", { version: "3", content: storedContentV2(salesContentV3) }),
        );

        expect(item.supported).toBe(true);
    });

    it("rejects a version 3 reference of a type it does not know, with its path", () => {
        const details = notSupportedDetails(() =>
            convertPublisherPageTemplateV2(
                pageTemplateOutV2("p1", {
                    version: "3",
                    content: storedContentV2({
                        layout: {
                            type: "visualization",
                            id: "revenue",
                            visualization: { identifier: { id: "revenue_by_month", type: "insight" } },
                        },
                    }),
                }),
            ),
        );

        expect(details.version).toBe("3");
        expect(details.issues).toEqual([
            {
                path: "content.layout.visualization.identifier.type",
                message: 'Unknown object type "insight".',
            },
        ]);
    });

    it("stores a document as version 3 with wrapped references and tiger types", () => {
        expect(convertPublisherDocumentToBackendV2(salesDocumentV2, "3")).toEqual({
            title: "Sales review",
            version: "3",
            period: salesDocumentV2.period,
            content: salesContentV3,
        });
    });

    it("stores a document template as version 3", () => {
        expect(convertPublisherDocumentTemplateToBackendV2(documentTemplate, "3")).toEqual({
            title: "Sales",
            version: "3",
            content: salesContentV3,
        });
    });

    it("stores a page template as version 3", () => {
        expect(convertPublisherPageTemplateToBackendV2(salesPageTemplateV2, "3")).toEqual({
            title: "Sales page",
            version: "3",
            content: salesPageBodyV3,
        });
    });

    it("stores a document as version 2 unchanged", () => {
        expect(convertPublisherDocumentToBackendV2(salesDocumentV2, "2")).toEqual({
            title: "Sales review",
            version: "2",
            period: salesDocumentV2.period,
            content: salesContentV2,
        });
    });

    it.each(["2", "3"] as const)("round-trips a document through version %s unchanged", (version) => {
        const attributes = convertPublisherDocumentToBackendV2(salesDocumentV2, version);

        expect(convertPublisherDocumentV2({ id: "doc1", type: "document", attributes })).toEqual({
            ...salesDocumentV2,
            ref: idRef("doc1", "document"),
            isLocked: false,
        });
    });

    it("refuses to store a reference version 3 cannot name, with its path", () => {
        const withTagRef: IPublisherDocumentDefinitionV2 = {
            ...salesDocumentV2,
            content: {
                ...salesContentV2,
                filters: [
                    {
                        dateFilter: {
                            type: "relative",
                            granularity: "GDC.time.month",
                            from: -3,
                            to: -1,
                            dataSet: { identifier: "ship_date", type: "tag" },
                            localIdentifier: "ship_date",
                        },
                    },
                ],
            },
        };

        const details = notSupportedDetails(() => convertPublisherDocumentToBackendV2(withTagRef, "3"));

        expect(details.version).toBe("3");
        expect(details.issues).toEqual([
            {
                path: "content.filters[0].dateFilter.dataSet.type",
                message: 'Version 3 cannot store a reference of type "tag".',
            },
        ]);
    });
});
