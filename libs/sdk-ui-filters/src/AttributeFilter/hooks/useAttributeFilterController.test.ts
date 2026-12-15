// (C) 2026 GoodData Corporation

import { describe, expect, it, vi } from "vitest";

import { UnexpectedSdkError } from "@gooddata/sdk-ui";

import { getTextModeAutocompleteData } from "./useAttributeFilterController.js";

describe("getTextModeAutocompleteData", () => {
    it("forwards the total count and the search error that the autocomplete announcement uses", () => {
        const error = new UnexpectedSdkError("Search failed");
        const onSearch = vi.fn<(search: string) => void>();

        const data = getTextModeAutocompleteData({
            elements: [{ title: "a", uri: "/a" }],
            searchString: "a",
            onSearch,
            isLoadingInitialElementsPage: false,
            initialElementsPageError: error,
            totalElementsCountWithCurrentSettings: 3000,
        });

        expect(data).toEqual({
            elements: [{ title: "a", uri: "/a" }],
            searchString: "a",
            onSearch,
            isLoadingInitialElementsPage: false,
            initialElementsPageError: error,
            totalElementsCountWithCurrentSettings: 3000,
        });
    });
});
