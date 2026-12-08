// (C) 2026 GoodData Corporation

import { renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { type FilterContextItem, type IInsightWidget, idRef } from "@gooddata/sdk-model";

const { mockUseAutomationsContext } = vi.hoisted(() => ({ mockUseAutomationsContext: vi.fn() }));

vi.mock("../../contexts/AutomationsContext.js", () => ({
    useAutomationsContext: mockUseAutomationsContext,
}));

// Filter naming needs intl and the catalog, which the filters under test do not depend on.
vi.mock("./hooks/useAutomationVisibleFilters.js", () => ({
    useAutomationVisibleFilters: () => [],
    useAutomationVisibleFiltersByTab: () => ({}),
}));

import { useAutomationFiltersSelect } from "./useAutomationFiltersSelect.js";

const attributeFilter = (displayForm: string): FilterContextItem => ({
    attributeFilter: {
        displayForm: idRef(displayForm),
        negativeSelection: true,
        attributeElements: { uris: ["excluded"] },
        localIdentifier: displayForm,
    },
});

const region = attributeFilter("label.region");
const product = attributeFilter("label.product");

const widget: IInsightWidget = {
    type: "insight",
    insight: idRef("insight-1", "insight"),
    ignoreDashboardFilters: [{ type: "attributeFilterReference", displayForm: idRef("label.product") }],
    drills: [],
    title: "Widget",
    description: "",
    ref: idRef("widget-1"),
    uri: "/widget-1",
    identifier: "widget-1",
};

beforeEach(() => {
    mockUseAutomationsContext.mockReturnValue({
        availableFilters: [region, product],
        defaultSelectedFilters: [region, product],
        automationAvailableFilters: [region, product],
        automationFiltersByTab: [],
        commonDateFilterId: undefined,
        isFilterRestricted: () => false,
        parameters: { enabled: false },
    });
});

describe("useAutomationFiltersSelect — filtersIgnoredByWidget", () => {
    it("returns the default selected filters the widget ignores", () => {
        const { result } = renderHook(() => useAutomationFiltersSelect({ widget }));

        expect(result.current.filtersForNewAutomation).toEqual([region]);
        expect(result.current.filtersIgnoredByWidget).toEqual([product]);
    });

    it("returns none without a widget", () => {
        const { result } = renderHook(() => useAutomationFiltersSelect({}));

        expect(result.current.filtersIgnoredByWidget).toEqual([]);
    });
});
