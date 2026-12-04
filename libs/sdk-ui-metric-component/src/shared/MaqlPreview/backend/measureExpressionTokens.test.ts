// (C) 2026 GoodData Corporation

import { describe, expect, it } from "vitest";

import { idRef } from "@gooddata/sdk-model";

import { transformTokensForMaqlRenderer } from "./measureExpressionTokens.js";

describe("transformTokensForMaqlRenderer", () => {
    it("maps an object token to an object with id and ref", () => {
        const ref = idRef("fact.amount", "fact");

        expect(
            transformTokensForMaqlRenderer([{ type: "fact", value: "Amount", id: "fact.amount", ref }]),
        ).toEqual([{ title: "Amount", category: "fact", id: "fact.amount", ref }]);
    });

    it("maps a measure token to the metric category", () => {
        const ref = idRef("revenue", "measure");

        expect(
            transformTokensForMaqlRenderer([{ type: "measure", value: "Revenue", id: "revenue", ref }]),
        ).toEqual([{ title: "Revenue", category: "metric", id: "revenue", ref }]);
    });

    it.each(["text", "number", "quoted_text", "bracket", "comment"] as const)(
        "maps a %s token to plain text",
        (type) => {
            expect(transformTokensForMaqlRenderer([{ type, value: "value" }])).toEqual([
                { title: "value", category: type },
            ]);
        },
    );

    it("maps an attribute element token to its value and deleted state", () => {
        expect(
            transformTokensForMaqlRenderer([{ type: "attributeElement", value: "Europe", deleted: true }]),
        ).toMatchObject([{ title: "Europe", category: "attributeElement", deleted: true }]);
    });
});
