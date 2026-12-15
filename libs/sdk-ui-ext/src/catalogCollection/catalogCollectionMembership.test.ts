// (C) 2026 GoodData Corporation

import { describe, expect, it } from "vitest";

import {
    type CatalogCollectionNode,
    type ICatalogCollectionFolder,
    type ICatalogCollectionObject,
    type ICatalogCollectionRoot,
    idRef,
    uriRef,
} from "@gooddata/sdk-model";

import { createCatalogCollectionMembership } from "./catalogCollectionMembership.js";

function root(items: CatalogCollectionNode[], catchAll = false): ICatalogCollectionRoot {
    return { ref: idRef("root", "catalogCollection"), title: "Root", catchAll, items };
}

function folder(id: string, items: CatalogCollectionNode[]): ICatalogCollectionFolder {
    return { ref: idRef(id, "catalogCollection"), title: id, items };
}

function object(id: string): ICatalogCollectionObject {
    return { ref: { identifier: id, type: "attribute" } };
}

describe("createCatalogCollectionMembership", () => {
    it("should include placed and unplaced refs when catch-all is on", () => {
        const isMember = createCatalogCollectionMembership(
            root([object("b"), folder("f1", [object("a")])], true),
        );

        expect(isMember(idRef("a", "attribute"))).toBe(true);
        expect(isMember(idRef("b", "attribute"))).toBe(true);
        expect(isMember(idRef("unplaced", "attribute"))).toBe(true);
    });

    it("should include only placed refs when catch-all is off", () => {
        const isMember = createCatalogCollectionMembership(root([object("b"), folder("f1", [object("a")])]));

        expect(isMember(idRef("a", "attribute"))).toBe(true);
        expect(isMember(idRef("b", "attribute"))).toBe(true);
        expect(isMember(idRef("unplaced", "attribute"))).toBe(false);
    });

    it("should include a ref placed in two folders", () => {
        const isMember = createCatalogCollectionMembership(
            root([folder("f1", [object("a")]), folder("f2", [object("a")])]),
        );

        expect(isMember(idRef("a", "attribute"))).toBe(true);
    });

    it.each([true, false])(
        "should exclude a ref with no type and a URI ref when catch-all is %s",
        (catchAll) => {
            const isMember = createCatalogCollectionMembership(root([object("a")], catchAll));

            expect(isMember(idRef("a"))).toBe(false);
            expect(isMember(uriRef("a"))).toBe(false);
        },
    );
});
