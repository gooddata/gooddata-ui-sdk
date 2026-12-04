// (C) 2026 GoodData Corporation

import { type ReactNode } from "react";

import { render, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { dummyBackend } from "@gooddata/sdk-backend-mockingbird";
import {
    type FilterContextItem,
    type IDateRangeParameterMetadataObject,
    type IDateRangeParameterPeriod,
    idRef,
    newDashboardParameterizedDateFilter,
    newRelativeDashboardDateFilter,
} from "@gooddata/sdk-model";
import { BackendProvider, WorkspaceProvider } from "@gooddata/sdk-ui";

import {
    selectAllCatalogAttributesMap,
    selectAllCatalogDisplayFormsMap,
    selectCatalogDateDatasets,
    selectCatalogDateRangeParameters,
    selectCatalogMeasures,
} from "../../model/store/catalog/catalogSelectors.js";
import {
    selectConfig,
    selectLocale,
    selectSeparators,
    selectSettings,
    selectWeekStart,
} from "../../model/store/config/configSelectors.js";
import { selectExecutableDashboardFilters } from "../../model/store/filtering/dashboardFilterSelectors.js";
import { selectDashboardDescriptor, selectDashboardId } from "../../model/store/meta/metaSelectors.js";
import { selectIsInExportMode } from "../../model/store/renderMode/renderModeSelectors.js";
import { selectAttributeFilterConfigsOverrides } from "../../model/store/tabs/attributeFilterConfigs/attributeFilterConfigsSelectors.js";
import { selectDateFilterConfigOverrides } from "../../model/store/tabs/dateFilterConfig/dateFilterConfigSelectors.js";
import { selectDateFilterConfigsOverrides } from "../../model/store/tabs/dateFilterConfigs/dateFilterConfigsSelectors.js";
import { selectAttributeFilterDisplayFormsMap } from "../../model/store/tabs/filterContext/filterContextSelectors.js";
import { selectMeasureValueFilterConfigsOverrides } from "../../model/store/tabs/measureValueFilterConfigs/measureValueFilterConfigsSelectors.js";
import { selectActiveTabExportParameters } from "../../model/store/tabs/parameters/parametersSelectors.js";
import { selectCurrentUser } from "../../model/store/user/userSelectors.js";
import { IntlWrapper } from "../localization/IntlWrapper.js";

import { DefaultDashboardExportVariables } from "./DefaultDashboardExportVariables.js";

vi.mock("../../model/react/DashboardStoreProvider.js", () => ({
    useDashboardSelector: (selector: unknown) => selectorValues.get(selector),
}));

const parameter = idRef("fy_2026", "parameter");
const closed = idRef("closed", "dataSet");

const thirteenMonths: IDateRangeParameterPeriod = {
    granularity: "GDC.time.month",
    from: "2025-08",
    to: "2026-08",
};

function fiscalYear(
    period: IDateRangeParameterPeriod = thirteenMonths,
    title = "Fiscal year 2026",
): IDateRangeParameterMetadataObject {
    return {
        type: "parameter",
        ref: parameter,
        id: "fy_2026",
        uri: "/parameters/fy_2026",
        title,
        description: "",
        production: true,
        deprecated: false,
        unlisted: false,
        definition: { type: "DATE_RANGE", defaultValue: period },
    };
}

let selectorValues = new Map<unknown, unknown>();

function wrapper({ children }: { children: ReactNode }) {
    return (
        <BackendProvider backend={dummyBackend()}>
            <WorkspaceProvider workspace="ws">
                <IntlWrapper>{children}</IntlWrapper>
            </WorkspaceProvider>
        </BackendProvider>
    );
}

/**
 * Renders the export's filter list of a dashboard with the filters and the periods of the catalog, and reads it
 * as the exporter does: the name and the value of each date filter once the list has loaded.
 */
async function exportedDateFilters(
    filters: FilterContextItem[],
    periods: IDateRangeParameterMetadataObject[],
) {
    selectorValues = new Map<unknown, unknown>([
        [selectIsInExportMode, true],
        [selectConfig, {}],
        [selectDashboardId, "dashboard"],
        [selectDashboardDescriptor, {}],
        [selectCurrentUser, undefined],
        [selectActiveTabExportParameters, []],
        [selectExecutableDashboardFilters, filters],
        [selectDateFilterConfigOverrides, undefined],
        [selectDateFilterConfigsOverrides, []],
        [selectAttributeFilterConfigsOverrides, []],
        [selectMeasureValueFilterConfigsOverrides, []],
        [selectLocale, "en-US"],
        [selectSettings, {}],
        [selectSeparators, { decimal: ".", thousand: "," }],
        [selectWeekStart, "Sunday"],
        [selectAllCatalogAttributesMap, new Map()],
        [selectAllCatalogDisplayFormsMap, new Map()],
        [selectAttributeFilterDisplayFormsMap, new Map()],
        [selectCatalogMeasures, []],
        [selectCatalogDateDatasets, [{ dataSet: { ref: closed, title: "Closed" } }]],
        [selectCatalogDateRangeParameters, periods],
    ]);

    const { container } = render(<DefaultDashboardExportVariables renderMode="export" />, { wrapper });
    const list = container.querySelector('[data-export-meta-type="dashboard-filters"]');
    await waitFor(() => expect(list?.getAttribute("data-export-meta-filters-status")).toBe("loaded"));

    return Array.from(container.querySelectorAll('[data-export-meta-filter-type="date"]')).map((node) => ({
        name: node.querySelector('[data-export-meta-type="dashboard-filter-name"]')?.textContent,
        value: node.querySelector('[data-export-meta-type="dashboard-filter-value"]')?.textContent,
    }));
}

const commonPeriod = newDashboardParameterizedDateFilter(parameter, { localIdentifier: "date" });

describe("DefaultDashboardExportVariables of a period", () => {
    it("lists the common period by its title and range", async () => {
        expect(await exportedDateFilters([commonPeriod], [fiscalYear()])).toEqual([
            { name: "Date range", value: "Fiscal year 2026 (August 2025 – August 2026)" },
        ]);
    });

    it("lists the period of a date data set by its title and range", async () => {
        const periodOfClosed = newDashboardParameterizedDateFilter(parameter, {
            dataSet: closed,
            localIdentifier: "closed_date",
        });

        expect(await exportedDateFilters([commonPeriod, periodOfClosed], [fiscalYear()])).toEqual([
            { name: "Date range", value: "Fiscal year 2026 (August 2025 – August 2026)" },
            { name: "Closed", value: "Fiscal year 2026 (August 2025 – August 2026)" },
        ]);
    });

    it.each([
        [
            "only a start",
            { granularity: "GDC.time.month", from: "2025-08" },
            "Fiscal year 2026 (From August 2025)",
        ],
        [
            "only an end",
            { granularity: "GDC.time.month", to: "2026-08" },
            "Fiscal year 2026 (To August 2026)",
        ],
    ] satisfies [string, IDateRangeParameterPeriod, string][])(
        "lists a period with %s by its open range",
        async (_, period, value) => {
            expect(await exportedDateFilters([commonPeriod], [fiscalYear(period)])).toEqual([
                { name: "Date range", value },
            ]);
        },
    );

    it("lists a period without a title by its id and range", async () => {
        expect(await exportedDateFilters([commonPeriod], [fiscalYear(thirteenMonths, "")])).toEqual([
            { name: "Date range", value: "fy_2026 (August 2025 – August 2026)" },
        ]);
    });

    // With the enableDateRangeParameters setting off the catalog holds no periods either.
    it("lists a period missing from the catalog by its id with no range", async () => {
        expect(await exportedDateFilters([commonPeriod], [])).toEqual([
            { name: "Date range", value: "fy_2026" },
        ]);
    });

    it("keeps the range next to the title of a period with empty values", async () => {
        const withEmptyValues = newDashboardParameterizedDateFilter(parameter, {
            localIdentifier: "date",
            emptyValueHandling: "include",
        });

        expect(await exportedDateFilters([withEmptyValues], [fiscalYear()])).toEqual([
            { name: "Date range", value: "Fiscal year 2026 (August 2025 – August 2026), empty values" },
        ]);
    });

    it("lists a relative date filter as before", async () => {
        const lastTwelveMonths = newRelativeDashboardDateFilter("GDC.time.month", -11, 0, undefined, "date");

        expect(await exportedDateFilters([lastTwelveMonths], [fiscalYear()])).toEqual([
            { name: "Date range", value: "Last 12 months" },
        ]);
    });
});
