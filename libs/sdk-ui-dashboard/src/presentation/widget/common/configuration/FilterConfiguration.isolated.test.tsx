// (C) 2026 GoodData Corporation

import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import {
    type FilterContextItem,
    type IRichTextWidget,
    type ObjRef,
    idRef,
    newDashboardParameterizedDateFilter,
    newRelativeDashboardDateFilter,
    objRefToString,
} from "@gooddata/sdk-model";

vi.mock("../../../../model/react/DashboardStoreProvider.js", () => ({
    useDashboardSelector: (selector: unknown) => selectorValues().get(selector),
}));

vi.mock("../../../../_staging/sharedHooks/useAttributes.js", () => ({
    useAttributes: () => ({ attributes: [], attributesLoading: false }),
}));

vi.mock("../../../../_staging/sharedHooks/useAttributeFilterDisplayFormFromMap.js", () => ({
    useAttributeFilterDisplayFormFromMap: () => () => undefined,
}));

vi.mock("./useMeasureValueFilterCompatibility.js", () => ({
    useMeasureValueFilterCompatibility: () => ({ isCompatible: () => true }),
}));

vi.mock("./DateFilterConfigurationItem.js", () => ({
    DateFilterConfigurationItem: ({ dataSetRef }: { dataSetRef: ObjRef }) => (
        <div data-testid="date-filter-configuration-item">{objRefToString(dataSetRef)}</div>
    ),
}));

const {
    selectAllCatalogAttributesMap,
    selectAllCatalogDateDatasetsMap,
    selectAllCatalogMeasuresMap,
    selectCatalogIsLoaded,
} = await import("../../../../model/store/catalog/catalogSelectors.js");
const { selectExecutableDashboardFilters } =
    await import("../../../../model/store/filtering/dashboardFilterSelectors.js");
const { selectAttributeFilterConfigsDisplayAsLabelMap } =
    await import("../../../../model/store/tabs/attributeFilterConfigs/attributeFilterConfigsSelectors.js");
const { FilterConfiguration } = await import("./FilterConfiguration.js");

const parameter = idRef("fy_2026", "parameter");
const closed = idRef("closed", "dataSet");
const created = idRef("created", "dataSet");

const filters: FilterContextItem[] = [
    newDashboardParameterizedDateFilter(parameter, { localIdentifier: "common_date" }),
    newRelativeDashboardDateFilter("GDC.time.year", -1, -1, created, "created_date"),
    newDashboardParameterizedDateFilter(parameter, { dataSet: closed, localIdentifier: "closed_date" }),
];

function selectorValues(): Map<unknown, unknown> {
    return new Map<unknown, unknown>([
        [selectExecutableDashboardFilters, filters],
        [selectAllCatalogAttributesMap, new Map()],
        [selectAllCatalogDateDatasetsMap, new Map()],
        [selectAllCatalogMeasuresMap, new Map()],
        [selectCatalogIsLoaded, true],
        [selectAttributeFilterConfigsDisplayAsLabelMap, new Map()],
    ]);
}

const widget: IRichTextWidget = {
    type: "richText",
    ref: idRef("rich-text"),
    identifier: "rich-text",
    uri: "/rich-text",
    title: "",
    description: "",
    drills: [],
    ignoreDashboardFilters: [],
    content: "",
};

describe("FilterConfiguration", () => {
    it("lists the date filters of date datasets, a period included, and not the common date filter", () => {
        render(<FilterConfiguration widget={widget} />);

        expect(
            screen.getAllByTestId("date-filter-configuration-item").map((item) => item.textContent),
        ).toEqual([objRefToString(created), objRefToString(closed)]);
    });
});
