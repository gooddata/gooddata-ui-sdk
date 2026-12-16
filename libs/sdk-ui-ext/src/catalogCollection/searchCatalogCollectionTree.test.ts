// (C) 2026 GoodData Corporation

import { describe, expect, it } from "vitest";

import { type ObjRef, idRef } from "@gooddata/sdk-model";

import {
    type CatalogCollectionTreeNode,
    type ICatalogCollectionPlacedObject,
    type ICatalogCollectionTreeFolder,
    buildCatalogCollectionTree,
} from "./buildCatalogCollectionTree.js";
import { searchCatalogCollectionTree } from "./searchCatalogCollectionTree.js";

interface ITestItem {
    title: string;
}

function folder(
    title: string,
    items: CatalogCollectionTreeNode<ITestItem>[],
): ICatalogCollectionTreeFolder<ITestItem> {
    return { kind: "folder", key: title, ref: idRef(title, "catalogCollection"), title, items };
}

function placed(title: string): ICatalogCollectionPlacedObject<ITestItem> {
    return { kind: "item", key: title, ref: { identifier: title, type: "attribute" }, item: { title } };
}

function itemRef(title: string): ObjRef {
    return idRef(title, "attribute");
}

function tree(
    nodes: CatalogCollectionTreeNode<ITestItem>[],
    catchAllItems: ICatalogCollectionPlacedObject<ITestItem>[] = [],
): CatalogCollectionTreeNode<ITestItem>[] {
    return catchAllItems.length > 0
        ? [...nodes, { kind: "catchAll", key: "catchAll", items: catchAllItems }]
        : nodes;
}

function collectItemKeys(nodes: CatalogCollectionTreeNode<ITestItem>[]): string[] {
    const keys: string[] = [];
    for (const node of nodes) {
        if (node.kind === "item") {
            keys.push(node.key);
        } else {
            keys.push(...collectItemKeys(node.items));
        }
    }
    return keys;
}

function search(nodes: CatalogCollectionTreeNode<ITestItem>[], query: string) {
    return searchCatalogCollectionTree(nodes, (candidate) =>
        candidate.title.toLowerCase().includes(query.toLowerCase()),
    );
}

describe("searchCatalogCollectionTree", () => {
    it("should keep the folders above a matching item and drop the items that do not match", () => {
        const result = search(
            tree([
                folder("Sales", [folder("Region", [placed("Country"), placed("City")]), placed("Amount")]),
            ]),
            "city",
        );

        expect(result.tree).toEqual(tree([folder("Sales", [folder("Region", [placed("City")])])]));
    });

    it("should keep the whole subtree of a folder whose title matches", () => {
        const region = folder("Region", [placed("Country"), folder("Geo", [placed("Latitude")])]);

        const result = search(tree([region, folder("Prices", [placed("List price")])]), "region");

        expect(result.tree).toEqual(tree([region]));
    });

    it("should hide nested folders that are empty after filtering", () => {
        const result = search(
            tree([
                folder("Sales", [folder("Region", [folder("Geo", [placed("Latitude")])])]),
                placed("Amount"),
            ]),
            "amount",
        );

        expect(result.tree).toEqual(tree([placed("Amount")]));
    });

    it("should keep an item that is in several folders in each folder", () => {
        const result = search(
            tree([
                folder("Sales", [placed("City"), placed("Amount")]),
                folder("Region", [placed("Country"), placed("City")]),
            ]),
            "city",
        );

        expect(result.tree).toEqual(
            tree([folder("Sales", [placed("City")]), folder("Region", [placed("City")])]),
        );
    });

    it("should count once an item that the built tree has in two folders under two keys", () => {
        const city = { ref: idRef("city", "attribute"), title: "City" };
        const nodes = buildCatalogCollectionTree(
            {
                ref: idRef("root", "catalogCollection"),
                title: "Root",
                catchAll: false,
                items: [
                    {
                        ref: idRef("sales", "catalogCollection"),
                        title: "Sales",
                        items: [{ ref: { identifier: "city", type: "attribute" } }],
                    },
                    {
                        ref: idRef("region", "catalogCollection"),
                        title: "Region",
                        items: [{ ref: { identifier: "city", type: "attribute" } }],
                    },
                ],
            },
            [city],
            ["attribute"],
        );

        const result = search(nodes, "city");

        expect(new Set(collectItemKeys(result.tree)).size).toBe(2);
        expect(result.itemCount).toBe(1);
    });

    it("should match the catch-all items one by one", () => {
        const source = tree(
            [folder("Sales", [placed("Amount")])],
            [placed("Customers category"), placed("Margin")],
        );

        expect(search(source, "cust").tree).toEqual(tree([], [placed("Customers category")]));
        expect(search(source, "ungrouped").tree).toEqual(tree([]));
    });

    it("should open the catch-all only when one of its items matches", () => {
        const source = tree([folder("Sales", [placed("Amount")])], [placed("Margin")]);

        expect(search(source, "margin").openFolderKeys).toEqual(new Set(["catchAll"]));
        expect(search(source, "amount").openFolderKeys).toEqual(new Set(["Sales"]));
    });

    it("should filter the root items of a flat collection", () => {
        const result = search(tree([placed("Country"), placed("City"), placed("Amount")]), "c");

        expect(result.tree).toEqual(tree([placed("Country"), placed("City")]));
    });

    it("should open the folders on the path to a match", () => {
        const result = search(
            tree([folder("Sales", [folder("Region", [placed("City")])]), folder("Prices", [placed("Cost")])]),
            "city",
        );

        expect(result.openFolderKeys).toEqual(new Set(["Sales", "Region"]));
    });

    it("should open the sub-folders of a matching folder only when they match or hold a match", () => {
        const customers = folder("Customers", [
            folder("Location", [placed("Customer location"), folder("Geo", [placed("Latitude")])]),
            folder("Accounts", [placed("Customer name")]),
        ]);

        const result = search(
            tree(
                [customers, folder("Prices", [placed("List price")])],
                [placed("Customers category"), placed("Margin")],
            ),
            "cust",
        );

        expect(result.tree).toEqual(tree([customers], [placed("Customers category")]));
        expect(result.openFolderKeys).toEqual(new Set(["Customers", "Location", "Accounts", "catchAll"]));
    });

    it("should count and find the matching items in folders, at root and in the catch-all", () => {
        const result = search(
            tree(
                [folder("Sales", [folder("Region", [placed("City"), placed("Amount")])]), placed("Capital")],
                [placed("Customers category"), placed("Margin")],
            ),
            "c",
        );

        expect(result.itemCount).toBe(3);
        expect(result.hasItem(itemRef("City"))).toBe(true);
        expect(result.hasItem(itemRef("Capital"))).toBe(true);
        expect(result.hasItem(itemRef("Customers category"))).toBe(true);
        expect(result.hasItem(itemRef("Amount"))).toBe(false);
        expect(result.hasItem(itemRef("Margin"))).toBe(false);
    });

    it("should count and find all items under a matching folder, once per item", () => {
        const result = search(
            tree([
                folder("Region", [placed("City"), folder("Geo", [placed("Latitude"), placed("City")])]),
                folder("Sales", [placed("Amount")]),
            ]),
            "region",
        );

        expect(result.openFolderKeys).not.toContain("Geo");
        expect(result.itemCount).toBe(2);
        expect(result.hasItem(itemRef("City"))).toBe(true);
        expect(result.hasItem(itemRef("Latitude"))).toBe(true);
        expect(result.hasItem(itemRef("Amount"))).toBe(false);
    });

    it("should keep and open a matching folder nested under a folder that does not match", () => {
        const region = folder("Region", [placed("City"), placed("Country")]);

        const result = search(tree([folder("Sales", [region, placed("Amount")])]), "region");

        expect(result.tree).toEqual(tree([folder("Sales", [region])]));
        expect(result.openFolderKeys).toEqual(new Set(["Sales", "Region"]));
    });
});
