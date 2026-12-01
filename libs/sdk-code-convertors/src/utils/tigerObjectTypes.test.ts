// (C) 2026 GoodData Corporation

import { describe, expect, it } from "vitest";

import { objectTypeToTigerIdType, tigerIdTypeToObjectType } from "./tigerObjectTypes.js";

describe("tiger object types", () => {
    it("inverts every entry of the table", () => {
        expect(Object.keys(objectTypeToTigerIdType)).toHaveLength(
            Object.keys(tigerIdTypeToObjectType).length,
        );
    });

    it.each(Object.entries(tigerIdTypeToObjectType))("maps %s back from %s", (tigerType, objectType) => {
        expect(objectTypeToTigerIdType[objectType]).toBe(tigerType);
    });
});
