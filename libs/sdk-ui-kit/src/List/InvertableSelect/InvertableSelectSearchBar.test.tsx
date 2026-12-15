// (C) 2026 GoodData Corporation

import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { withIntl } from "@gooddata/sdk-ui";

import { InvertableSelectSearchBar } from "./InvertableSelectSearchBar.js";

const SearchBar = withIntl(InvertableSelectSearchBar);

describe("InvertableSelectSearchBar", () => {
    it("labels the search input with the default label", () => {
        render(<SearchBar onSearch={vi.fn()} />);

        expect(screen.getByRole("searchbox", { name: "Search attribute values" })).toBeInTheDocument();
    });

    it("labels the search input with ariaLabel", () => {
        render(<SearchBar onSearch={vi.fn()} ariaLabel="Search user groups" />);

        expect(screen.getByRole("searchbox", { name: "Search user groups" })).toBeInTheDocument();
    });
});
