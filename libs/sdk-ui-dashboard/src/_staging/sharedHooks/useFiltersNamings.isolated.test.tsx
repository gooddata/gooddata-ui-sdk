// (C) 2026 GoodData Corporation

import { type ReactNode } from "react";

import { renderHook } from "@testing-library/react";
import { IntlProvider } from "react-intl";
import { describe, expect, it, vi } from "vitest";

import {
    type IDateRangeParameterMetadataObject,
    idRef,
    newDashboardParameterizedDateFilter,
} from "@gooddata/sdk-model";

vi.mock("../../model/react/DashboardStoreProvider.js", () => ({
    useDashboardSelector: (selector: unknown) => selectorValues().get(selector),
}));

const {
    selectAllCatalogAttributesMap,
    selectAllCatalogDisplayFormsMap,
    selectCatalogDateDatasets,
    selectCatalogDateRangeParameters,
    selectCatalogMeasures,
} = await import("../../model/store/catalog/catalogSelectors.js");
const { selectLocale, selectSeparators, selectSettings, selectWeekStart } =
    await import("../../model/store/config/configSelectors.js");
const { selectDateFilterConfigOverrides } =
    await import("../../model/store/tabs/dateFilterConfig/dateFilterConfigSelectors.js");
const { selectDateFilterConfigsOverrides } =
    await import("../../model/store/tabs/dateFilterConfigs/dateFilterConfigsSelectors.js");
const { selectAttributeFilterDisplayFormsMap } =
    await import("../../model/store/tabs/filterContext/filterContextSelectors.js");
const { useFiltersNamings } = await import("./useFiltersNamings.js");

const parameter = idRef("fy_2026", "parameter");
const dataSet = idRef("closed", "dataSet");

const fiscalYear: IDateRangeParameterMetadataObject = {
    type: "parameter",
    ref: parameter,
    id: "fy_2026",
    uri: "/parameters/fy_2026",
    title: "Fiscal year 2026",
    description: "",
    production: true,
    deprecated: false,
    unlisted: false,
    definition: { type: "DATE_RANGE", defaultValue: { granularity: "GDC.time.month" } },
};

function selectorValues(): Map<unknown, unknown> {
    return new Map<unknown, unknown>([
        [selectLocale, "en-US"],
        [selectSettings, {}],
        [selectSeparators, { decimal: ".", thousand: "," }],
        [selectWeekStart, "Sunday"],
        [selectAllCatalogAttributesMap, new Map()],
        [selectAllCatalogDisplayFormsMap, new Map()],
        [selectAttributeFilterDisplayFormsMap, new Map()],
        [selectCatalogMeasures, []],
        [selectDateFilterConfigOverrides, undefined],
        [selectDateFilterConfigsOverrides, []],
        [selectCatalogDateDatasets, [{ dataSet: { ref: dataSet, title: "Closed" } }]],
        [selectCatalogDateRangeParameters, [fiscalYear]],
    ]);
}

function wrapper({ children }: { children: ReactNode }) {
    return (
        <IntlProvider locale="en-US" messages={{}} onError={() => {}}>
            {children}
        </IntlProvider>
    );
}

describe("useFiltersNamings", () => {
    it("names the common period by its title", () => {
        const { result } = renderHook(
            () =>
                useFiltersNamings([
                    newDashboardParameterizedDateFilter(parameter, { localIdentifier: "date" }),
                ]),
            { wrapper },
        );

        expect(result.current).toEqual([
            expect.objectContaining({
                type: "dateFilter",
                common: true,
                id: "date",
                subtitle: "Fiscal year 2026",
            }),
        ]);
    });

    it("names the period of a date dataset by its title under the dataset", () => {
        const { result } = renderHook(
            () =>
                useFiltersNamings([
                    newDashboardParameterizedDateFilter(parameter, { localIdentifier: "date" }),
                    newDashboardParameterizedDateFilter(parameter, {
                        dataSet,
                        localIdentifier: "closed_date",
                    }),
                ]),
            { wrapper },
        );

        expect(result.current[1]).toEqual(
            expect.objectContaining({
                type: "dateFilter",
                id: "closed_date",
                title: "Closed",
                subtitle: "Fiscal year 2026",
                dataSet,
            }),
        );
    });
});
