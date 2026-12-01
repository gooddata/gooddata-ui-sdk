// (C) 2026 GoodData Corporation

import { describe, expect, it } from "vitest";

import { referencesAsStored, referencesAsWritten } from "./publisherFilterRefs.js";

const renamed = [
    ["displayForm", "label"],
    ["dataSet", "dataset"],
    ["measure", "metric"],
    ["insight", "visualizationObject"],
    ["variable", "prompt"],
] as const;

const kept = ["attribute", "computedAttribute", "fact"] as const;

describe("publisher filter references", () => {
    it.each(renamed)("writes a reference of type %s under the type %s", (modelType, writtenType) => {
        expect(referencesAsWritten({ ref: { identifier: "x", type: modelType } })).toEqual({
            ref: { identifier: "x", type: writtenType },
        });
    });

    it.each(renamed)("stores a reference of type %s read as %s", (modelType, writtenType) => {
        expect(referencesAsStored({ ref: { identifier: { id: "x", type: writtenType } } })).toEqual({
            ref: { identifier: "x", type: modelType },
        });
    });

    it.each(kept)("keeps the type %s both ways", (type) => {
        expect(referencesAsWritten({ ref: { identifier: "x", type } })).toEqual({
            ref: { identifier: "x", type },
        });
        expect(referencesAsStored({ ref: { identifier: { id: "x", type } } })).toEqual({
            ref: { identifier: "x", type },
        });
    });

    it("leaves a type the backend does not reference as it is, both ways", () => {
        expect(referencesAsWritten({ ref: { identifier: "x", type: "tag" } })).toEqual({
            ref: { identifier: "x", type: "tag" },
        });
        expect(referencesAsStored({ ref: { identifier: { id: "x", type: "date" } } })).toEqual({
            ref: { identifier: "x", type: "date" },
        });
    });

    it("leaves filter references and local identifiers alone", () => {
        const value = [
            { type: "attributeFilterReference", displayForm: { identifier: "region", type: "displayForm" } },
            { measure: { localIdentifier: "m1" } },
        ];

        expect(referencesAsWritten(value)).toEqual([
            { type: "attributeFilterReference", displayForm: { identifier: "region", type: "label" } },
            { measure: { localIdentifier: "m1" } },
        ]);
    });
});
