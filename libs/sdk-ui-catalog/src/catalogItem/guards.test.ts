// (C) 2026 GoodData Corporation

import { describe, expect, it } from "vitest";

import { getCatalogItemTitle, isCatalogItemTextGenerable } from "./guards.js";
import type { ICatalogItem } from "./types.js";

function buildItem(type: ICatalogItem["type"]): ICatalogItem {
    return {
        identifier: "obj.id",
        type,
        title: "Title",
        description: "Desc",
        tags: [],
        createdBy: "user",
        updatedBy: "user",
        createdAt: null,
        updatedAt: null,
        isLocked: false,
        isEditable: true,
    } as ICatalogItem;
}

describe("isCatalogItemTextGenerable", () => {
    it.each<ICatalogItem["type"]>([
        "insight",
        "analyticalDashboard",
        "measure",
        "fact",
        "attribute",
        "document",
    ])("returns true for %s", (type) => {
        expect(isCatalogItemTextGenerable(buildItem(type))).toBe(true);
    });

    it.each<ICatalogItem["type"]>(["dataSet", "parameter", "computedAttribute"])(
        "returns false for %s",
        (type) => {
            expect(isCatalogItemTextGenerable(buildItem(type))).toBe(false);
        },
    );

    it.each([undefined, null])("returns false for %s", (item) => {
        expect(isCatalogItemTextGenerable(item)).toBe(false);
    });
});

describe("getCatalogItemTitle", () => {
    it("returns the title", () => {
        expect(getCatalogItemTitle({ identifier: "obj.id", title: "Title" })).toBe("Title");
    });

    it("returns the id when there is no title", () => {
        expect(getCatalogItemTitle({ identifier: "obj.id", title: "" })).toBe("obj.id");
    });
});
