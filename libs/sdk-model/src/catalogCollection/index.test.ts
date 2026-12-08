// (C) 2026 GoodData Corporation

import { describe, expectTypeOf, it } from "vitest";

import { type ObjectType } from "../objRef/index.js";

import { type ICatalogCollectionObject } from "./index.js";

describe("ICatalogCollectionObject", () => {
    it("has a ref with a required type that can be any object type", () => {
        expectTypeOf<ICatalogCollectionObject["ref"]["type"]>().toEqualTypeOf<ObjectType>();
    });
});
