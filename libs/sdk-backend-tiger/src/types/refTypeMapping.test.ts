// (C) 2026 GoodData Corporation

import { describe, expectTypeOf, it } from "vitest";

import { type TigerIdType } from "@gooddata/sdk-code-convertors";

import { type TigerObjectType } from "./index.js";

describe("refTypeMapping", () => {
    it("names the same tiger types as the shared table", () => {
        expectTypeOf<TigerObjectType>().toEqualTypeOf<TigerIdType>();
    });
});
