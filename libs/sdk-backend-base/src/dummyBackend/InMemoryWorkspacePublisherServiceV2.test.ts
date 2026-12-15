// (C) 2026 GoodData Corporation

import { describe, expect, it } from "vitest";

import { type IPublisherDocumentMetaV2, PublisherContentNotSupportedError } from "@gooddata/sdk-backend-spi";
import {
    type IPublisherDocumentDefinitionV2,
    type IPublisherPageBodyV2,
    type IPublisherPageTemplateDefinitionV2,
    idRef,
} from "@gooddata/sdk-model";

import { InMemoryWorkspacePublisherServiceV2 } from "./InMemoryWorkspacePublisherServiceV2.js";

const pageBody: IPublisherPageBodyV2 = {
    layout: { type: "column", children: [{ type: "title", id: "pageTitle", markdown: "Revenue" }] },
};

const publisherDocument: IPublisherDocumentDefinitionV2 = {
    type: "document",
    title: "Northwind",
    version: "2",
    period: { type: "relative", granularity: "GDC.time.month", from: -6, to: -1 },
    content: { pages: [{ ...pageBody, id: "page_a" }] },
};

const pageTemplate: IPublisherPageTemplateDefinitionV2 = {
    type: "pageTemplate",
    title: "Content",
    version: "2",
    content: pageBody,
};

describe("InMemoryWorkspacePublisherServiceV2", () => {
    it("serves no default page templates", async () => {
        await expect(new InMemoryWorkspacePublisherServiceV2().getPageTemplates()).resolves.toEqual([]);
    });

    it("round-trips a valid document and lists it as supported", async () => {
        const service = new InMemoryWorkspacePublisherServiceV2();

        const created = await service.createDocument(publisherDocument);

        expect(created).toEqual({ ...publisherDocument, ref: created.ref });
        await expect(service.getDocument(created.ref)).resolves.toEqual(created);
        await expect(service.getDocuments()).resolves.toEqual([{ supported: true, document: created }]);

        await service.deleteDocument(created.ref);
        await expect(service.getDocuments()).resolves.toEqual([]);
    });

    it("changes only the document metadata it is given and keeps the content", async () => {
        const service = new InMemoryWorkspacePublisherServiceV2();
        const created = await service.createDocument({ ...publisherDocument, tags: ["sales"] });

        const summary = await service.updateDocumentMeta({ ref: created.ref, title: "Renamed" });

        expect(summary).toMatchObject({ ref: created.ref, title: "Renamed", tags: ["sales"] });
        await expect(service.getDocument(created.ref)).resolves.toEqual({
            ...created,
            title: "Renamed",
        });
    });

    it("changes no document field besides the metadata", async () => {
        const service = new InMemoryWorkspacePublisherServiceV2();
        const created = await service.createDocument(publisherDocument);
        const withContent = { ref: created.ref, content: { pages: [] } } as IPublisherDocumentMetaV2;

        await service.updateDocumentMeta(withContent);

        await expect(service.getDocument(created.ref)).resolves.toEqual(created);
    });

    it("round-trips a valid page template", async () => {
        const service = new InMemoryWorkspacePublisherServiceV2();

        const created = await service.createPageTemplate(pageTemplate);
        const updated = await service.updatePageTemplate({ ...created, title: "Renamed" });

        await expect(service.getPageTemplates()).resolves.toEqual([updated]);
    });

    it("rejects invalid content on create and update and stores nothing", async () => {
        const service = new InMemoryWorkspacePublisherServiceV2();
        const created = await service.createDocument(publisherDocument);

        await expect(service.createDocument({ ...publisherDocument, title: "" })).rejects.toBeInstanceOf(
            PublisherContentNotSupportedError,
        );
        await expect(
            service.updateDocument({
                ...created,
                period: { type: "relative", granularity: "GDC.time.month", from: 1.5, to: 2 },
            }),
        ).rejects.toMatchObject({ details: { issues: [expect.objectContaining({ path: "period.from" })] } });
        await expect(service.getDocuments()).resolves.toEqual([{ supported: true, document: created }]);
    });

    it("stores a copy of a default page template as an ordinary one", async () => {
        const service = new InMemoryWorkspacePublisherServiceV2();
        const copyOfDefault: IPublisherPageTemplateDefinitionV2 & { isDefault: boolean } = {
            ...pageTemplate,
            isDefault: true,
        };

        const created = await service.createPageTemplate(copyOfDefault);

        expect(created).not.toHaveProperty("isDefault");
    });

    it("rejects saving a default page template", async () => {
        const service = new InMemoryWorkspacePublisherServiceV2();
        const created = await service.createPageTemplate(pageTemplate);

        await expect(
            service.updatePageTemplate({
                ...created,
                ref: idRef("default.cover", "pageTemplate"),
                isDefault: true,
            }),
        ).rejects.toBeInstanceOf(PublisherContentNotSupportedError);
    });

    it("rejects a page template id reserved for the defaults", async () => {
        await expect(
            new InMemoryWorkspacePublisherServiceV2().createPageTemplate({
                ...pageTemplate,
                ref: idRef("default.cover", "pageTemplate"),
            }),
        ).rejects.toBeInstanceOf(PublisherContentNotSupportedError);
    });
});

describe("InMemoryWorkspacePublisherServiceV2 documents query", () => {
    async function serviceWithDocuments() {
        const service = new InMemoryWorkspacePublisherServiceV2();
        await service.createDocument({
            ...publisherDocument,
            ref: idRef("north", "document"),
            tags: ["sales"],
        });
        await service.createDocument({
            ...publisherDocument,
            ref: idRef("south", "document"),
            title: "Southwind",
        });
        return service;
    }

    it.each<
        [string, NonNullable<Parameters<InMemoryWorkspacePublisherServiceV2["getDocuments"]>[0]>, string[]]
    >([
        ["every document without a filter", {}, ["Northwind", "Southwind"]],
        ["the documents with one of the tags", { filter: { tags: ["sales", "finance"] } }, ["Northwind"]],
        ["the documents without the excluded tags", { filter: { excludeTags: ["sales"] } }, ["Southwind"]],
    ])("loads %s, with their content", async (_, options, titles) => {
        const service = await serviceWithDocuments();

        const items = await service.getDocuments(options);

        expect(items.map((item) => (item.supported ? item.document.title : undefined))).toEqual(titles);
        expect(items.every((item) => item.supported && item.document.content !== undefined)).toBe(true);
    });

    it("lists document summaries without content", async () => {
        const service = await serviceWithDocuments();

        const page = await service.getDocumentsQuery().query();

        expect(page.totalCount).toBe(2);
        expect(page.items.map((item) => item.ref)).toEqual([
            idRef("north", "document"),
            idRef("south", "document"),
        ]);
        expect(page.items[0]).not.toHaveProperty("content");
    });

    it.each<
        [
            string,
            Parameters<ReturnType<InMemoryWorkspacePublisherServiceV2["getDocumentsQuery"]>["withFilter"]>[0],
            string[],
        ]
    >([
        ["id", { id: ["south"] }, ["Southwind"]],
        ["excluded id", { excludeId: ["south"] }, ["Northwind"]],
        ["tag", { tags: ["sales"] }, ["Northwind"]],
        ["title search", { search: "SOUTH" }, ["Southwind"]],
        ["hidden", { isHidden: true }, []],
        ["certified", { certification: true }, []],
    ])("filters by %s", async (_, filter, titles) => {
        const service = await serviceWithDocuments();

        const page = await service.getDocumentsQuery().withFilter(filter).query();

        expect(page.items.map((item) => item.title)).toEqual(titles);
    });

    it("pages through the documents", async () => {
        const service = await serviceWithDocuments();

        const page = await service.getDocumentsQuery().withSize(1).withPage(1).query();

        expect(page.items.map((item) => item.title)).toEqual(["Southwind"]);
        expect(page.totalCount).toBe(2);
    });
});
