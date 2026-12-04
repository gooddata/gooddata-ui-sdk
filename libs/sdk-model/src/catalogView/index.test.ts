// (C) 2026 GoodData Corporation

import { describe, expectTypeOf, it } from "vitest";

import { type ObjectType } from "../objRef/index.js";

import { type ICatalogViewObject } from "./index.js";

describe("ICatalogViewObject", () => {
    it("has a ref with a required type that can be any object type", () => {
        expectTypeOf<ICatalogViewObject["ref"]["type"]>().toEqualTypeOf<ObjectType>();
    });
});
