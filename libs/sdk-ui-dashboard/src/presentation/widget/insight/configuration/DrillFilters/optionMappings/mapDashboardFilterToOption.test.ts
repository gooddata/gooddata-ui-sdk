// (C) 2026 GoodData Corporation

import { describe, expect, it } from "vitest";

import {
    type FilterContextItem,
    type IDashboardAbsoluteGranularityDateFilter,
    type IDashboardDateFilter,
    idRef,
    newDashboardParameterizedDateFilter,
} from "@gooddata/sdk-model";

import { newDisplayFormMap } from "../../../../../../_staging/metadata/objRefMap.js";
import { createInternalIntl } from "../../../../../localization/createInternalIntl.js";

import { mapDashboardFilterToOption } from "./mapDashboardFilterToOption.js";

const parameter = idRef("period", "parameter");
const closed = idRef("closed", "dataSet");
const closedPeriod = newDashboardParameterizedDateFilter(parameter, {
    dataSet: closed,
    localIdentifier: "closed_date",
});
const closedPreset: IDashboardDateFilter = {
    dateFilter: {
        type: "relative",
        granularity: "GDC.time.year",
        from: -1,
        to: -1,
        dataSet: closed,
        localIdentifier: "closed_date",
    },
};
const closedWholeMonths: IDashboardAbsoluteGranularityDateFilter = {
    dashboardAbsoluteGranularityDateFilter: {
        granularity: "GDC.time.month",
        from: "2026-01",
        to: "2026-03",
        dataSet: closed,
        localIdentifier: "closed_date",
    },
};

const mapToDashboardOption = (
    dashboardFilter: FilterContextItem,
    targetDashboardFilters: readonly FilterContextItem[] = [],
) =>
    mapDashboardFilterToOption({
        dashboardFilter,
        allCatalogDisplayFormsMap: newDisplayFormMap([]),
        allCatalogMeasures: [],
        allCatalogDateDatasets: [{ dataSet: { ref: closed, title: "Closed" } }],
        dateFilterConfigOverride: undefined,
        allDateFilterConfigsOverrides: [],
        sourceDashboardAttributeFilterConfigs: [],
        targetDashboardFilters: [...targetDashboardFilters],
        targetDashboardAttributeFilters: [],
        targetDashboardTextAttributeFilters: [],
        targetDashboardMeasureValueFilters: [],
        targetInsightCompatibleMeasureValueFilters: [],
        targetDashboardAttributeFilterConfigs: [],
        isDrillDown: false,
        isDrillToInsight: false,
        isDrillToDashboard: true,
        intl: createInternalIntl(),
    });

describe("mapDashboardFilterToOption", () => {
    it("offers the common date filter set to a period", () => {
        expect(
            mapToDashboardOption(newDashboardParameterizedDateFilter(parameter, { localIdentifier: "date" })),
        ).toEqual({ id: "date", title: "Date range" });
    });

    it("offers the date filter of a date dataset set to a period the target dashboard has", () => {
        expect(mapToDashboardOption(closedPeriod, [closedPreset])).toEqual({
            id: "closed_date",
            title: "Closed",
        });
    });

    it("disables the period of a date dataset the target dashboard does not filter by", () => {
        expect(mapToDashboardOption(closedPeriod)).toEqual({
            id: "closed_date",
            title: "Closed",
            disabled: {
                message: "Cannot be enabled. Add this filter to the target dashboard first.",
                selected: false,
            },
        });
    });

    it("matches the date filter of a date dataset the target dashboard has set to a period", () => {
        expect(mapToDashboardOption(closedPreset, [closedPeriod])).toEqual({
            id: "closed_date",
            title: "Closed",
        });
    });

    it("offers the common date filter set to whole periods", () => {
        expect(
            mapToDashboardOption({
                dashboardAbsoluteGranularityDateFilter: {
                    granularity: "GDC.time.month",
                    from: "2026-01",
                    to: "2026-03",
                    localIdentifier: "date",
                },
            }),
        ).toEqual({ id: "date", title: "Date range" });
    });

    it("offers the date filter of a date dataset set to whole periods the target dashboard has", () => {
        expect(mapToDashboardOption(closedWholeMonths, [closedPreset])).toEqual({
            id: "closed_date",
            title: "Closed",
        });
    });

    it("disables the whole periods of a date dataset the target dashboard does not filter by", () => {
        expect(mapToDashboardOption(closedWholeMonths)).toEqual({
            id: "closed_date",
            title: "Closed",
            disabled: {
                message: "Cannot be enabled. Add this filter to the target dashboard first.",
                selected: false,
            },
        });
    });
});
