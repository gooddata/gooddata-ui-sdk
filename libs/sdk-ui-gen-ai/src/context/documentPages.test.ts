// (C) 2026 GoodData Corporation

import { describe, expect, it } from "vitest";

import { type IGenAIPublisherDocumentPage, type IGenAIUIContext, idRef } from "@gooddata/sdk-model";

import type { StoreContext } from "../types.js";

import { documentPageReferences, focusedPageAfterChange } from "./documentPages.js";
import { selectContextReferences, updateAmbientContext } from "./selectContextReferences.js";

function view(pages: IGenAIPublisherDocumentPage[], ref = idRef("doc")): IGenAIUIContext {
    return { publisherDocumentV2: { ref, title: "Status H1 2026", pages } };
}

const P1 = { id: "p1", number: 1, title: "Women" };
const P2 = { id: "p2", number: 2, title: "Men" };
const P3 = { id: "p3", number: 3 };

function focus(viewWithPages: IGenAIUIContext, id: string) {
    return documentPageReferences(viewWithPages).find((page) => page.id === id);
}

describe("documentPageReferences", () => {
    it("references each page by its id, with its number and title", () => {
        expect(documentPageReferences(view([P1, { id: "h1", title: "Hidden" }, P3]))).toEqual([
            {
                id: "p1",
                ref: idRef("p1"),
                type: "page",
                where: "referencedObjects",
                nesting: 1,
                title: "Women",
                pageNumber: 1,
            },
            {
                id: "h1",
                ref: idRef("h1"),
                type: "page",
                where: "referencedObjects",
                nesting: 1,
                title: "Hidden",
            },
            {
                id: "p3",
                ref: idRef("p3"),
                type: "page",
                where: "referencedObjects",
                nesting: 1,
                title: "",
                pageNumber: 3,
            },
        ]);
    });
});

describe("focusedPageAfterChange", () => {
    it("keeps the focus on a page that moved, with its new number", () => {
        const before = view([P1, P2]);
        const after = view([
            { ...P2, number: 1 },
            { ...P1, number: 2 },
        ]);

        expect(focusedPageAfterChange(focus(before, "p1"), before, after)).toMatchObject({
            id: "p1",
            pageNumber: 2,
        });
    });

    it("moves the focus to the page the change brought in at the focused page's place", () => {
        const before = view([P1, P2, P3]);
        const after = view([
            { id: "p1-rebuilt", number: 1, title: "Women" },
            P2,
            { id: "p3-rebuilt", number: 3 },
        ]);

        expect(focusedPageAfterChange(focus(before, "p3"), before, after)?.id).toBe("p3-rebuilt");
    });

    it("moves the focus to the whole document when a page it had moved to the focused page's place", () => {
        const before = view([P1, P2, P3]);
        const after = view([
            { id: "p1-rebuilt", number: 1, title: "Women" },
            { ...P3, number: 2 },
        ]);

        expect(focusedPageAfterChange(focus(before, "p2"), before, after)).toBeUndefined();
    });

    it("moves the focus to the whole document when the focused page is gone and nothing came in", () => {
        const before = view([P1, P2]);
        const after = view([P1]);

        expect(focusedPageAfterChange(focus(before, "p2"), before, after)).toBeUndefined();
    });

    it("moves the focus to the whole document when the focused page is hidden", () => {
        const before = view([P1, P2]);
        const after = view([P1, { id: "p2", title: "Men" }]);

        expect(focusedPageAfterChange(focus(before, "p2"), before, after)).toBeUndefined();
    });

    it("moves the focus to the whole document when the page brought in at its place is hidden", () => {
        const before = view([P1, P2]);
        const after = view([P1, { id: "p2-rebuilt", title: "Men" }, { id: "p4", number: 2 }]);

        expect(focusedPageAfterChange(focus(before, "p2"), before, after)).toBeUndefined();
    });

    it("drops the focus when another document opens", () => {
        const before = view([P1, P2]);
        const after = view([{ id: "q1", number: 1 }], idRef("other"));

        expect(focusedPageAfterChange(focus(before, "p1"), before, after)).toBeUndefined();
    });

    it("keeps the focus when an unsaved document is saved", () => {
        const before: IGenAIUIContext = { publisherDocumentV2: { title: "New", pages: [P1] } };
        const after = view([P1]);

        expect(focusedPageAfterChange(focus(before, "p1"), before, after)?.id).toBe("p1");
    });
});

describe("page focus in the assistant context", () => {
    it("sends the focused page as a page reference and keeps it on the next update", () => {
        const ambient = { view: view([P1, P2]) };
        const loaded = updateAmbientContext({ loaded: false }, ambient);
        const focused = selectContextReferences(loaded, { page: focus(ambient.view, "p2") });

        expect(focused.active?.referencedObjects).toEqual([
            { objects: [{ ref: idRef("p2"), title: "Men", type: "PAGE", visualizationUrl: undefined }] },
        ]);

        const updated = updateAmbientContext(focused, { view: view([P2, P1]) });

        expect(updated.ambientSelected?.page?.id).toBe("p2");
        expect(updated.active?.referencedObjects).toHaveLength(1);
        expect(updated.active?.referencedObjects?.[0].objects.map((object) => object.ref)).toEqual([
            idRef("p2"),
        ]);
    });

    it("sends no page reference once the focus is back on the whole document", () => {
        const ambient = { view: view([P1, P2]) };
        const loaded = updateAmbientContext({ loaded: false }, ambient);
        const focused = selectContextReferences(loaded, { page: focus(ambient.view, "p2") });

        const whole: StoreContext = selectContextReferences(focused, { page: undefined });

        expect(whole.active?.referencedObjects).toBeUndefined();
        expect(whole.active?.view?.publisherDocumentV2?.title).toBe("Status H1 2026");
    });
});
