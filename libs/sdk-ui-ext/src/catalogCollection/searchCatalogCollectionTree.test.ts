// (C) 2026 GoodData Corporation

import { describe, expect, it } from "vitest";

import { idRef, serializeObjRef } from "@gooddata/sdk-model";

import {
    type CatalogCollectionTreeNode,
    type ICatalogCollectionPlacedObject,
    type ICatalogCollectionTree,
    type ICatalogCollectionTreeFolder,
} from "./buildCatalogCollectionTree.js";
import { searchCatalogCollectionTree } from "./searchCatalogCollectionTree.js";

interface ITestItem {
    title: string;
}

function folder(
    title: string,
    items: CatalogCollectionTreeNode<ITestItem>[],
): ICatalogCollectionTreeFolder<ITestItem> {
    return { ref: idRef(title, "catalogCollection"), title, items };
}

function key(folderTitle: string): string {
    return serializeObjRef(idRef(folderTitle, "catalogCollection"));
}

function placed(title: string): ICatalogCollectionPlacedObject<ITestItem> {
    return { ref: { identifier: title, type: "attribute" }, item: { title } };
}

function itemKey(title: string): string {
    return serializeObjRef(placed(title).ref);
}

function tree(
    nodes: CatalogCollectionTreeNode<ITestItem>[],
    catchAll: ICatalogCollectionPlacedObject<ITestItem>[] = [],
): ICatalogCollectionTree<ITestItem> {
    return { nodes, catchAll };
}

function search(source: ICatalogCollectionTree<ITestItem>, query: string) {
    return searchCatalogCollectionTree(source, (candidate) =>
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

    it("should match the catch-all items one by one", () => {
        const source = tree(
            [folder("Sales", [placed("Amount")])],
            [placed("Customers category"), placed("Margin")],
        );

        expect(search(source, "cust").tree).toEqual(tree([], [placed("Customers category")]));
        expect(search(source, "ungrouped").tree).toEqual(tree([]));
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

        expect(result.openFolderKeys).toEqual(new Set([key("Sales"), key("Region")]));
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
        expect(result.openFolderKeys).toEqual(new Set([key("Customers"), key("Location"), key("Accounts")]));
    });

    it("should collect the keys of the matching items in folders, at root and in the catch-all", () => {
        const result = search(
            tree(
                [folder("Sales", [folder("Region", [placed("City"), placed("Amount")])]), placed("Capital")],
                [placed("Customers category"), placed("Margin")],
            ),
            "c",
        );

        expect(result.itemKeys).toEqual(
            new Set([itemKey("City"), itemKey("Capital"), itemKey("Customers category")]),
        );
    });

    it("should collect the keys of all items under a matching folder, once per item", () => {
        const result = search(
            tree([
                folder("Region", [placed("City"), folder("Geo", [placed("Latitude"), placed("City")])]),
                folder("Sales", [placed("Amount")]),
            ]),
            "region",
        );

        expect(result.openFolderKeys).not.toContain(key("Geo"));
        expect(result.itemKeys).toEqual(new Set([itemKey("City"), itemKey("Latitude")]));
    });

    it("should keep and open a matching folder nested under a folder that does not match", () => {
        const region = folder("Region", [placed("City"), placed("Country")]);

        const result = search(tree([folder("Sales", [region, placed("Amount")])]), "region");

        expect(result.tree).toEqual(tree([folder("Sales", [region])]));
        expect(result.openFolderKeys).toEqual(new Set([key("Sales"), key("Region")]));
    });
});
