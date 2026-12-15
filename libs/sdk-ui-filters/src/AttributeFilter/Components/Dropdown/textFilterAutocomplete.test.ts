// (C) 2026 GoodData Corporation

import { describe, expect, it } from "vitest";

import { type IAttributeElement } from "@gooddata/sdk-model";

import { getTextFilterAutocomplete } from "./textFilterAutocomplete.js";

const element = (title: string): IAttributeElement => ({ title, uri: `/elements/${title}` });

describe("getTextFilterAutocomplete", () => {
    it("returns the titles of the loaded elements", () => {
        const result = getTextFilterAutocomplete({
            elements: [element("a"), element("b"), element("a")],
            totalElementsCountWithCurrentSettings: 3,
            hasError: false,
        });

        expect(result).toEqual({ autocompleteOptions: ["a", "b"], hasMoreAutocompleteOptions: false });
    });

    it("reports more options when the loaded page is smaller than the total", () => {
        const result = getTextFilterAutocomplete({
            elements: [element("a"), element("b")],
            totalElementsCountWithCurrentSettings: 3000,
            hasError: false,
        });

        expect(result.hasMoreAutocompleteOptions).toBe(true);
    });

    it("reports no more options when the total is unknown", () => {
        const result = getTextFilterAutocomplete({
            elements: [element("a")],
            totalElementsCountWithCurrentSettings: undefined,
            hasError: false,
        });

        expect(result.hasMoreAutocompleteOptions).toBe(false);
    });

    it("returns no options when the elements failed to load", () => {
        const result = getTextFilterAutocomplete({
            elements: [element("a")],
            totalElementsCountWithCurrentSettings: 3000,
            hasError: true,
        });

        expect(result).toEqual({ autocompleteOptions: undefined, hasMoreAutocompleteOptions: false });
    });
});
