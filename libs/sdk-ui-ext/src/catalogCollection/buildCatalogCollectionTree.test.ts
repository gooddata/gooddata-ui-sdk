// (C) 2026 GoodData Corporation

import { describe, expect, it } from "vitest";

import {
    type CatalogCollectionNode,
    type ICatalogCollectionFolder,
    type ICatalogCollectionObject,
    type ICatalogCollectionRoot,
    type ObjRef,
    idRef,
    uriRef,
} from "@gooddata/sdk-model";

import { buildCatalogCollectionTree } from "./buildCatalogCollectionTree.js";
import { createCatalogCollectionMembership } from "./catalogCollectionMembership.js";

interface ITestItem {
    ref: ObjRef;
    title: string;
}

function root(items: CatalogCollectionNode[], catchAll = false): ICatalogCollectionRoot {
    return { ref: idRef("root", "catalogCollection"), title: "Root", catchAll, items };
}

function folder(id: string, items: CatalogCollectionNode[]): ICatalogCollectionFolder {
    return { ref: idRef(id, "catalogCollection"), title: id, items };
}

function object(id: string): ICatalogCollectionObject {
    return { ref: { identifier: id, type: "attribute" } };
}

function item(id: string, title = id): ITestItem {
    return { ref: idRef(id, "attribute"), title };
}

describe("buildCatalogCollectionTree", () => {
    it("should nest folders and items as in the collection", () => {
        const itemA = item("a");
        const itemB = item("b");

        const tree = buildCatalogCollectionTree(
            root([folder("f1", [object("a"), folder("f2", [object("b")])])]),
            [itemA, itemB],
        );

        expect(tree).toEqual({
            nodes: [
                {
                    ref: idRef("f1", "catalogCollection"),
                    title: "f1",
                    items: [
                        { ...object("a"), item: itemA },
                        {
                            ref: idRef("f2", "catalogCollection"),
                            title: "f2",
                            items: [{ ...object("b"), item: itemB }],
                        },
                    ],
                },
            ],
            catchAll: [],
        });
    });

    it("should keep server order of folders and items, not the order of loaded items", () => {
        const itemA = item("a");
        const itemB = item("b");
        const itemC = item("c");

        const tree = buildCatalogCollectionTree(
            root([object("c"), folder("f1", [object("b")]), object("a")]),
            [itemA, itemB, itemC],
        );

        expect(tree.nodes).toEqual([
            { ...object("c"), item: itemC },
            {
                ref: idRef("f1", "catalogCollection"),
                title: "f1",
                items: [{ ...object("b"), item: itemB }],
            },
            { ...object("a"), item: itemA },
        ]);
    });

    it("should drop a ref that has no loaded item", () => {
        const itemA = item("a");

        const tree = buildCatalogCollectionTree(root([folder("f1", [object("missing"), object("a")])]), [
            itemA,
        ]);

        expect(tree.nodes).toEqual([
            {
                ref: idRef("f1", "catalogCollection"),
                title: "f1",
                items: [{ ...object("a"), item: itemA }],
            },
        ]);
    });

    it("should hide folders with no item, also nested and also a parent emptied by its children", () => {
        const itemA = item("a");

        const tree = buildCatalogCollectionTree(
            root([
                folder("empty", []),
                folder("emptiedParent", [folder("emptiedChild", [object("missing")])]),
                folder("f1", [object("a"), folder("nestedEmpty", [])]),
            ]),
            [itemA],
        );

        expect(tree.nodes).toEqual([
            {
                ref: idRef("f1", "catalogCollection"),
                title: "f1",
                items: [{ ...object("a"), item: itemA }],
            },
        ]);
    });

    it("should show an item in each folder that holds it", () => {
        const itemA = item("a");

        const tree = buildCatalogCollectionTree(
            root([folder("f1", [object("a")]), folder("f2", [object("a")])]),
            [itemA],
        );

        expect(tree.nodes).toEqual([
            {
                ref: idRef("f1", "catalogCollection"),
                title: "f1",
                items: [{ ...object("a"), item: itemA }],
            },
            {
                ref: idRef("f2", "catalogCollection"),
                title: "f2",
                items: [{ ...object("a"), item: itemA }],
            },
        ]);
    });

    it("should not place an item whose ref has no type or is a URI", () => {
        const tree = buildCatalogCollectionTree(root([object("a"), object("b")]), [
            { ref: idRef("a"), title: "a" },
            { ref: uriRef("b"), title: "b" },
        ]);

        expect(tree).toEqual({ nodes: [], catchAll: [] });
    });

    it("should put unplaced items into the catch-all, sorted by title ignoring case", () => {
        const itemA = item("a");
        const beta = item("beta", "Beta");
        const alpha = item("alpha", "alpha");

        const tree = buildCatalogCollectionTree(root([folder("f1", [object("a")])], true), [
            beta,
            itemA,
            alpha,
        ]);

        expect(tree).toEqual({
            nodes: [
                {
                    ref: idRef("f1", "catalogCollection"),
                    title: "f1",
                    items: [{ ...object("a"), item: itemA }],
                },
            ],
            catchAll: [
                { ref: idRef("alpha", "attribute"), item: alpha },
                { ref: idRef("beta", "attribute"), item: beta },
            ],
        });
    });

    it.each([
        ["every item is placed", true, [item("a")]],
        ["catch-all is off", false, [item("a"), item("unplaced")]],
    ])("should have an empty catch-all when %s", (_, catchAll, items) => {
        const tree = buildCatalogCollectionTree(root([object("a")], catchAll), items);

        expect(tree).toEqual({ nodes: [{ ...object("a"), item: items[0] }], catchAll: [] });
    });

    it("should put the items at root, sorted by title, when the collection places nothing", () => {
        const beta = item("beta", "Beta");
        const alpha = item("alpha", "alpha");

        const tree = buildCatalogCollectionTree(root([], true), [beta, alpha]);

        expect(tree).toEqual({
            nodes: [
                { ref: idRef("alpha", "attribute"), item: alpha },
                { ref: idRef("beta", "attribute"), item: beta },
            ],
            catchAll: [],
        });
    });

    it.each([true, false])(
        "should leave out an item whose ref has no type or is a URI from the tree and the membership when catch-all is %s",
        (catchAll) => {
            const collection = root([object("a"), object("b")], catchAll);
            const items = [
                { ref: idRef("a"), title: "a" },
                { ref: uriRef("b"), title: "b" },
            ];
            const isMember = createCatalogCollectionMembership(collection);

            expect(buildCatalogCollectionTree(collection, items)).toEqual({ nodes: [], catchAll: [] });
            expect(items.filter((testItem) => isMember(testItem.ref))).toEqual([]);
        },
    );
});
