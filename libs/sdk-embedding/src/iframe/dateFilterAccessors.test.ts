// (C) 2026 GoodData Corporation

import { describe, expect, it } from "vitest";

import {
    dateFilterDataSet,
    dateFilterEmptyValueHandling,
    dateFilterFrom,
    dateFilterGranularity,
    dateFilterLocalIdentifier,
    dateFilterTo,
} from "./dateFilterAccessors.js";
import {
    type DateFilterItem,
    type IAbsoluteGranularityDateFilter,
    type IParameterizedDateFilter,
} from "./EmbeddedGdc.js";
import { type VisualizationObjectDateFilter } from "./legacyTypes.js";

const dataSet = { identifier: "closed" };

// the filter items of the setFilterContext command and the filterContextChanged event
const absoluteItem: DateFilterItem = {
    absoluteDateFilter: { dataSet, from: "2026-01-01", to: "2026-03-31" },
    localIdentifier: "days",
};
const relativeItem: DateFilterItem = {
    relativeDateFilter: { dataSet, granularity: "GDC.time.month", from: -2, to: 0 },
    localIdentifier: "last-months",
};
const granularityItem: IAbsoluteGranularityDateFilter = {
    absoluteGranularityDateFilter: { dataSet, granularity: "GDC.time.quarter", from: "2025-4", to: "2026-1" },
    localIdentifier: "quarters",
};
const commonItem: IAbsoluteGranularityDateFilter = {
    absoluteGranularityDateFilter: {
        granularity: "GDC.time.year",
        from: "2025",
        to: "2026",
        emptyValueHandling: "only",
    },
};

// the date filters of a visualization in the visualizationSaved and drill events
const absoluteOfVisualization: VisualizationObjectDateFilter = {
    absoluteDateFilter: { dataSet, from: "2026-01-01", to: "2026-03-31" },
};
const relativeOfVisualization: VisualizationObjectDateFilter = {
    relativeDateFilter: { dataSet, granularity: "GDC.time.month", from: -2, to: 0 },
};
const allTimeOfVisualization: VisualizationObjectDateFilter = {
    relativeDateFilter: { dataSet, granularity: "GDC.time.year" },
};
const granularityOfVisualization: VisualizationObjectDateFilter = {
    absoluteGranularityDateFilter: {
        dataSet,
        granularity: "GDC.time.quarter",
        from: "2025-4",
        to: "2026-1",
        emptyValueHandling: "exclude",
        localIdentifier: "quarters",
    },
};
const openOfVisualization: VisualizationObjectDateFilter = {
    absoluteGranularityDateFilter: { dataSet, granularity: "GDC.time.year", to: "2026" },
};

describe("date filter accessors", () => {
    it.each([
        ["absolute filter item", absoluteItem, dataSet],
        ["relative filter item", relativeItem, dataSet],
        ["filter item with granularity", granularityItem, dataSet],
        ["common filter item of a dashboard", commonItem, undefined],
        ["absolute filter of a visualization", absoluteOfVisualization, dataSet],
        ["relative filter of a visualization", relativeOfVisualization, dataSet],
        ["filter with granularity of a visualization", granularityOfVisualization, dataSet],
    ])("dateFilterDataSet reads the date data set of the %s", (_desc, filter, expected) => {
        expect(dateFilterDataSet(filter)).toEqual(expected);
    });

    it.each([
        ["absolute filter item", absoluteItem, "2026-01-01", "2026-03-31"],
        ["relative filter item", relativeItem, -2, 0],
        ["filter item with granularity", granularityItem, "2025-4", "2026-1"],
        ["absolute filter of a visualization", absoluteOfVisualization, "2026-01-01", "2026-03-31"],
        ["relative filter of a visualization", relativeOfVisualization, -2, 0],
        ["all time filter of a visualization", allTimeOfVisualization, undefined, undefined],
        ["filter with granularity of a visualization", granularityOfVisualization, "2025-4", "2026-1"],
        ["filter with granularity open at the start", openOfVisualization, undefined, "2026"],
    ])("dateFilterFrom and dateFilterTo read the range of the %s", (_desc, filter, from, to) => {
        expect(dateFilterFrom(filter)).toBe(from);
        expect(dateFilterTo(filter)).toBe(to);
    });

    it.each([
        ["absolute filter item", absoluteItem, undefined],
        ["relative filter item", relativeItem, "GDC.time.month"],
        ["filter item with granularity", granularityItem, "GDC.time.quarter"],
        ["absolute filter of a visualization", absoluteOfVisualization, undefined],
        ["relative filter of a visualization", relativeOfVisualization, "GDC.time.month"],
        ["filter with granularity of a visualization", granularityOfVisualization, "GDC.time.quarter"],
    ])("dateFilterGranularity reads the granularity of the %s", (_desc, filter, expected) => {
        expect(dateFilterGranularity(filter)).toBe(expected);
    });

    it.each([
        ["absolute filter item, next to its body", absoluteItem, "days"],
        ["relative filter item, next to its body", relativeItem, "last-months"],
        ["filter item with granularity, next to its body", granularityItem, "quarters"],
        ["filter item without one", commonItem, undefined],
        ["absolute filter of a visualization, which has none", absoluteOfVisualization, undefined],
        ["relative filter of a visualization, which has none", relativeOfVisualization, undefined],
        ["filter with granularity of a visualization, in its body", granularityOfVisualization, "quarters"],
        ["filter with granularity of a visualization without one", openOfVisualization, undefined],
    ])("dateFilterLocalIdentifier reads the local identifier of the %s", (_desc, filter, expected) => {
        expect(dateFilterLocalIdentifier(filter)).toBe(expected);
    });

    it.each([
        ["absolute filter item", absoluteItem, undefined],
        ["relative filter item", relativeItem, undefined],
        ["filter item with granularity that does not say", granularityItem, undefined],
        ["filter item with granularity", commonItem, "only"],
        ["absolute filter of a visualization", absoluteOfVisualization, undefined],
        ["filter with granularity of a visualization", granularityOfVisualization, "exclude"],
        ["filter with granularity of a visualization that does not say", openOfVisualization, undefined],
    ])("dateFilterEmptyValueHandling reads the empty values of the %s", (_desc, filter, expected) => {
        expect(dateFilterEmptyValueHandling(filter)).toBe(expected);
    });
});

describe("date filter accessors of a date filter with a period", () => {
    const parameter = { identifier: "fiscalYear", type: "parameter" } as const;
    const periodItem: IParameterizedDateFilter = {
        parameterizedDateFilter: { dataSet, parameter, emptyValueHandling: "include" },
        localIdentifier: "period",
    };
    const commonPeriodItem: IParameterizedDateFilter = {
        parameterizedDateFilter: { parameter },
    };
    const periodOfVisualization: VisualizationObjectDateFilter = {
        parameterizedDateFilter: {
            dataSet,
            parameter,
            emptyValueHandling: "exclude",
            localIdentifier: "period",
        },
    };

    it.each([
        ["filter item", periodItem, dataSet],
        ["common filter item of a dashboard", commonPeriodItem, undefined],
        ["filter of a visualization", periodOfVisualization, dataSet],
    ])("dateFilterDataSet reads the date data set of the %s", (_desc, filter, expected) => {
        expect(dateFilterDataSet(filter)).toEqual(expected);
    });

    it.each([
        ["filter item", periodItem],
        ["filter of a visualization", periodOfVisualization],
    ])("has no range or granularity of its own in the %s", (_desc, filter) => {
        expect(dateFilterFrom(filter)).toBeUndefined();
        expect(dateFilterTo(filter)).toBeUndefined();
        expect(dateFilterGranularity(filter)).toBeUndefined();
    });

    it.each([
        ["filter item, next to its body", periodItem, "period"],
        ["filter item without one", commonPeriodItem, undefined],
        ["filter of a visualization, in its body", periodOfVisualization, "period"],
    ])("dateFilterLocalIdentifier reads the local identifier of the %s", (_desc, filter, expected) => {
        expect(dateFilterLocalIdentifier(filter)).toBe(expected);
    });

    it.each([
        ["filter item", periodItem, "include"],
        ["filter item that does not say", commonPeriodItem, undefined],
        ["filter of a visualization", periodOfVisualization, "exclude"],
    ])("dateFilterEmptyValueHandling reads the empty values of the %s", (_desc, filter, expected) => {
        expect(dateFilterEmptyValueHandling(filter)).toBe(expected);
    });
});
