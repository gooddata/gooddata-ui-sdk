// (C) 2026 GoodData Corporation

import { describe, expect, it } from "vitest";

import {
    type CatalogCollectionNode,
    type CatalogCollectionObjectType,
    type ICatalogCollectionFolder,
    type ICatalogCollectionObject,
    type ICatalogCollectionRoot,
    type ObjRef,
    type ObjectType,
    idRef,
    uriRef,
} from "@gooddata/sdk-model";

import {
    type CatalogCollectionTreeNode,
    type ICatalogCollectionPlacedObject,
    type ICatalogCollectionTreeCatchAll,
    type ICatalogCollectionTreeFolder,
    buildCatalogCollectionTree,
} from "./buildCatalogCollectionTree.js";
import { createCatalogCollectionMembership } from "./catalogCollectionMembership.js";

interface ITestItem {
    ref: ObjRef;
    title: string;
}

const types: CatalogCollectionObjectType[] = ["attribute"];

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

function typedItem(id: string, type: ObjectType): ITestItem {
    return { ref: idRef(id, type), title: id };
}

function folderNode(
    id: string,
    items: CatalogCollectionTreeNode<ITestItem>[],
): ICatalogCollectionTreeFolder<ITestItem> {
    return { kind: "folder", key: expect.any(String), ref: idRef(id, "catalogCollection"), title: id, items };
}

function itemNode(id: string, testItem: ITestItem): ICatalogCollectionPlacedObject<ITestItem> {
    return { kind: "item", key: expect.any(String), ...object(id), item: testItem };
}

function catchAllNode(
    items: ICatalogCollectionPlacedObject<ITestItem>[],
): ICatalogCollectionTreeCatchAll<ITestItem> {
    return { kind: "catchAll", key: expect.any(String), items };
}

function collectKeys(nodes: CatalogCollectionTreeNode<ITestItem>[]): string[] {
    const keys: string[] = [];
    for (const node of nodes) {
        keys.push(node.key);
        if (node.kind !== "item") {
            keys.push(...collectKeys(node.items));
        }
    }
    return keys;
}

function collectItems(nodes: CatalogCollectionTreeNode<ITestItem>[]): Set<ITestItem> {
    const items = new Set<ITestItem>();
    for (const node of nodes) {
        if (node.kind === "item") {
            items.add(node.item);
        } else {
            for (const childItem of collectItems(node.items)) {
                items.add(childItem);
            }
        }
    }
    return items;
}

describe("buildCatalogCollectionTree", () => {
    it("should nest folders and items as in the collection", () => {
        const itemA = item("a");
        const itemB = item("b");

        const tree = buildCatalogCollectionTree(
            root([folder("f1", [object("a"), folder("f2", [object("b")])])]),
            [itemA, itemB],
            types,
        );

        expect(tree).toEqual([
            folderNode("f1", [itemNode("a", itemA), folderNode("f2", [itemNode("b", itemB)])]),
        ]);
    });

    it("should keep server order of folders and items, not the order of loaded items", () => {
        const itemA = item("a");
        const itemB = item("b");
        const itemC = item("c");

        const tree = buildCatalogCollectionTree(
            root([object("c"), folder("f1", [object("b")]), object("a")]),
            [itemA, itemB, itemC],
            types,
        );

        expect(tree).toEqual([
            itemNode("c", itemC),
            folderNode("f1", [itemNode("b", itemB)]),
            itemNode("a", itemA),
        ]);
    });

    it("should drop a ref that has no loaded item", () => {
        const itemA = item("a");

        const tree = buildCatalogCollectionTree(
            root([folder("f1", [object("missing"), object("a")])]),
            [itemA],
            types,
        );

        expect(tree).toEqual([folderNode("f1", [itemNode("a", itemA)])]);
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
            types,
        );

        expect(tree).toEqual([folderNode("f1", [itemNode("a", itemA)])]);
    });

    it("should show an item in each folder that holds it", () => {
        const itemA = item("a");

        const tree = buildCatalogCollectionTree(
            root([folder("f1", [object("a")]), folder("f2", [object("a")])]),
            [itemA],
            types,
        );

        expect(tree).toEqual([
            folderNode("f1", [itemNode("a", itemA)]),
            folderNode("f2", [itemNode("a", itemA)]),
        ]);
    });

    it("should not place an item whose ref has no type or is a URI", () => {
        const tree = buildCatalogCollectionTree(
            root([object("a"), object("b")]),
            [
                { ref: idRef("a"), title: "a" },
                { ref: uriRef("b"), title: "b" },
            ],
            types,
        );

        expect(tree).toEqual([]);
    });

    it("should put unplaced items into a last catch-all node, in the order of the loaded items", () => {
        const itemA = item("a");
        const beta = item("beta", "Beta");
        const alpha = item("alpha", "alpha");

        const tree = buildCatalogCollectionTree(
            root([folder("f1", [object("a")])], true),
            [beta, itemA, alpha],
            types,
        );

        expect(tree).toEqual([
            folderNode("f1", [itemNode("a", itemA)]),
            catchAllNode([itemNode("beta", beta), itemNode("alpha", alpha)]),
        ]);
    });

    it.each([
        ["every item is placed", true, [item("a")]],
        ["catch-all is off", false, [item("a"), item("unplaced")]],
    ])("should have no catch-all node when %s", (_, catchAll, items) => {
        const tree = buildCatalogCollectionTree(root([object("a")], catchAll), items, types);

        expect(tree).toEqual([itemNode("a", items[0])]);
    });

    it("should put the items at root, in the order of the loaded items, when the collection places nothing", () => {
        const beta = item("beta", "Beta");
        const alpha = item("alpha", "alpha");

        const tree = buildCatalogCollectionTree(root([], true), [beta, alpha], types);

        expect(tree).toEqual([itemNode("beta", beta), itemNode("alpha", alpha)]);
    });

    it("should put the catch-all node after the items at root", () => {
        const itemA = item("a");
        const itemB = item("b");
        const unplaced = item("unplaced");

        const tree = buildCatalogCollectionTree(
            root([folder("f1", [object("a")]), object("b")], true),
            [unplaced, itemA, itemB],
            types,
        );

        expect(tree).toEqual([
            folderNode("f1", [itemNode("a", itemA)]),
            itemNode("b", itemB),
            catchAllNode([itemNode("unplaced", unplaced)]),
        ]);
    });

    it("should give every node a key that is unique in the tree, also to an item in two folders", () => {
        const tree = buildCatalogCollectionTree(
            root([folder("f1", [object("a"), folder("f2", [object("a")])]), object("a")], true),
            [item("a"), item("unplaced")],
            types,
        );

        const keys = collectKeys(tree);

        expect(keys).toHaveLength(7);
        expect(new Set(keys).size).toBe(keys.length);
    });

    it("should make one catch-all node, at the first position and with the last item, for two loaded items with the same ref", () => {
        const itemA = item("a");
        const first = item("duplicate", "First");
        const last = item("duplicate", "Last");
        const other = item("other");

        const tree = buildCatalogCollectionTree(
            root([folder("f1", [object("a")])], true),
            [first, other, itemA, last],
            types,
        );

        expect(tree).toEqual([
            folderNode("f1", [itemNode("a", itemA)]),
            catchAllNode([itemNode("duplicate", last), itemNode("other", other)]),
        ]);
        expect(new Set(collectKeys(tree)).size).toBe(5);
    });

    it("should make one root node for two loaded items with the same ref when the collection places nothing", () => {
        const first = item("duplicate", "First");
        const last = item("duplicate", "Last");
        const other = item("other");

        const tree = buildCatalogCollectionTree(root([], true), [first, other, last], types);

        expect(tree).toEqual([itemNode("duplicate", last), itemNode("other", other)]);
        expect(new Set(collectKeys(tree)).size).toBe(2);
    });

    it.each([true, false])(
        "should leave out an item whose ref has no type or is a URI from the tree and the membership when catch-all is %s",
        (catchAll) => {
            const collection = root([object("a"), object("b")], catchAll);
            const items = [
                { ref: idRef("a"), title: "a" },
                { ref: uriRef("b"), title: "b" },
            ];
            const isMember = createCatalogCollectionMembership(collection, types);

            expect(buildCatalogCollectionTree(collection, items, types)).toEqual([]);
            expect(items.filter((testItem) => isMember(testItem.ref))).toEqual([]);
        },
    );

    it("should leave out an item of a type that the caller did not ask for, also from the catch-all", () => {
        const itemA = item("a");

        const tree = buildCatalogCollectionTree(
            root([{ ref: { identifier: "placed", type: "fact" } }], true),
            [typedItem("placed", "fact"), typedItem("hierarchy", "attributeHierarchy"), itemA],
            types,
        );

        expect(tree).toEqual([catchAllNode([itemNode("a", itemA)])]);
    });
});

describe("buildCatalogCollectionTree and createCatalogCollectionMembership", () => {
    const itemA = item("a");
    const itemB = item("b");
    const untyped = { ref: idRef("untyped"), title: "untyped" };
    const uri = { ref: uriRef("uri"), title: "uri" };
    const hierarchy = typedItem("hierarchy", "attributeHierarchy");
    const placedComputed = typedItem("placedComputed", "computedAttribute");
    const unplacedComputed = typedItem("unplacedComputed", "computedAttribute");
    const computedCollection = root(
        [object("a"), { ref: { identifier: "placedComputed", type: "computedAttribute" } }],
        true,
    );
    const computedItems = [itemA, placedComputed, unplacedComputed];

    it.each<[string, ICatalogCollectionRoot, ITestItem[], CatalogCollectionObjectType[], ITestItem[]]>([
        ["catch-all is on", root([folder("f1", [object("a")])], true), [itemA, itemB], types, [itemA, itemB]],
        ["catch-all is off", root([folder("f1", [object("a")])]), [itemA, itemB], types, [itemA]],
        ["an item ref has no type", root([object("untyped")], true), [untyped, itemA], types, [itemA]],
        ["an item ref is a URI", root([object("uri")], true), [uri, itemA], types, [itemA]],
        [
            "an item of a wrong type is loaded and catch-all is on",
            root([object("a")], true),
            [hierarchy, itemA],
            types,
            [itemA],
        ],
        [
            "an item is in two folders",
            root([folder("f1", [object("a")]), folder("f2", [object("a")])]),
            [itemA],
            types,
            [itemA],
        ],
        ["the collection places nothing", root([], true), [itemA, itemB], types, [itemA, itemB]],
        ["computedAttribute is not asked for", computedCollection, computedItems, ["attribute"], [itemA]],
        [
            "computedAttribute is asked for",
            computedCollection,
            computedItems,
            ["attribute", "computedAttribute"],
            [itemA, placedComputed, unplacedComputed],
        ],
    ])(
        "should show in the tree the same items that the membership accepts when %s",
        (_, collection, items, collectionTypes, expected) => {
            const isMember = createCatalogCollectionMembership(collection, collectionTypes);

            const memberItems = new Set(items.filter((testItem) => isMember(testItem.ref)));
            const treeItems = collectItems(buildCatalogCollectionTree(collection, items, collectionTypes));

            expect(memberItems).toEqual(new Set(expected));
            expect(treeItems).toEqual(new Set(expected));
        },
    );
});
