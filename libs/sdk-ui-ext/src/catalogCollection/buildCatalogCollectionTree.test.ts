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

interface ITestItem {
    ref: ObjRef;
}

function root(items: CatalogCollectionNode[]): ICatalogCollectionRoot {
    return { ref: idRef("root", "catalogCollection"), title: "Root", catchAll: false, items };
}

function folder(id: string, items: CatalogCollectionNode[]): ICatalogCollectionFolder {
    return { ref: idRef(id, "catalogCollection"), title: id, items };
}

function object(id: string): ICatalogCollectionObject {
    return { ref: { identifier: id, type: "attribute" } };
}

function item(id: string): ITestItem {
    return { ref: idRef(id, "attribute") };
}

describe("buildCatalogCollectionTree", () => {
    it("should nest folders and items as in the collection", () => {
        const itemA = item("a");
        const itemB = item("b");

        const tree = buildCatalogCollectionTree(
            root([folder("f1", [object("a"), folder("f2", [object("b")])])]),
            [itemA, itemB],
        );

        expect(tree).toEqual([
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
        ]);
    });

    it("should keep server order of folders and items, not the order of loaded items", () => {
        const itemA = item("a");
        const itemB = item("b");
        const itemC = item("c");

        const tree = buildCatalogCollectionTree(
            root([object("c"), folder("f1", [object("b")]), object("a")]),
            [itemA, itemB, itemC],
        );

        expect(tree).toEqual([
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

        expect(tree).toEqual([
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

        expect(tree).toEqual([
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

        expect(tree).toEqual([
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
            { ref: idRef("a") },
            { ref: uriRef("b") },
        ]);

        expect(tree).toEqual([]);
    });
});
