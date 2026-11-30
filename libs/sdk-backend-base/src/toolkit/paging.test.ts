// (C) 2019-2026 GoodData Corporation

import { describe, expect, it } from "vitest";

import { _range } from "@gooddata/util";

import { InMemoryPaging } from "./paging.js";

describe("InMemoryPaging", () => {
    const Items = _range(125);

    it("should return all items in single huge page", () => {
        const pager = new InMemoryPaging<number>(Items, 200, 0);

        expect(pager.items).toEqual(Items);
    });

    it("should return empty page once end of items is reached", async () => {
        const pager = new InMemoryPaging<number>(Items, 200, 0);
        const nextPage = await pager.next();

        // offset is _after_ the last item index (last item index is 124)
        expect(nextPage.offset).toBe(125);

        // limit is kept as-was-specified
        expect(nextPage.limit).toBe(200);

        // there are no items on the page
        expect(nextPage.items).toBeDefined();
        expect(nextPage.items.length).toBe(0);

        // total count stays the same
        expect(nextPage.totalCount).toBe(125);
    });

    it("should set limit, offset and total count per page", () => {
        const pager = new InMemoryPaging<number>(Items, 10, 10);

        expect(pager.offset).toEqual(10);
        expect(pager.limit).toEqual(10);
        expect(pager.totalCount).toEqual(125);
    });

    it("should provide correct window of items", () => {
        const pager = new InMemoryPaging<number>(Items, 99, 11);

        expect(pager.items).toEqual(_range(11, 11 + 99));
    });

    it("should return empty page if offset is too far", () => {
        const pager = new InMemoryPaging<number>(Items, 10, 500);

        // offset falls back to _after_ the last item index
        expect(pager.offset).toEqual(125);
        // and there is no items
        expect(pager.items.length).toBe(0);
    });

    it("should return specific page", async () => {
        const pager = new InMemoryPaging<number>(Items, 10, 0);

        const changed = await pager.goTo(5);
        expect(changed.offset).toEqual(50);
        expect(changed.items.length).toBe(10);
    });

    it("should return empty page if page out of range", async () => {
        const pager = new InMemoryPaging<number>(Items, 10, 0);

        const changed = await pager.goTo(500);
        expect(changed.offset).toEqual(125);
        expect(changed.items.length).toBe(0);
    });

    it("should go to a page by the page size from a partial last page", async () => {
        const lastPage = new InMemoryPaging(["A", "B", "C"], 2, 2);

        const changed = await lastPage.goTo(1);

        expect(changed.items).toEqual(["C"]);
    });

    it("should go to a page from an empty page", async () => {
        const emptyPage = new InMemoryPaging(["A", "B", "C"], 2, 4);

        const changed = await emptyPage.goTo(0);

        expect(changed.items).toEqual(["A", "B"]);
    });
});
