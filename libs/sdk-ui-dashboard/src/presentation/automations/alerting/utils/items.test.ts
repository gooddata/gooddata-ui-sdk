// (C) 2026 GoodData Corporation

// @vitest-environment node

import { describe, expect, it } from "vitest";

import {
    type DateAttributeGranularity,
    type IAttributeDisplayFormMetadataObject,
    type IAutomationAlertCondition,
    type IAutomationMetadataObject,
    type ICatalogDateAttribute,
    type ICatalogDateDataset,
    type IDateRangeParameterMetadataObject,
    type IDateRangeParameterPeriod,
    type IFilter,
    type IInsight,
    type IMeasure,
    idRef,
    measureItem,
    measureLocalId,
    newAttribute,
    newInsightDefinition,
    newMeasure,
    newParameterizedDateFilter,
    newPopMeasure,
    newPreviousPeriodMeasure,
    newRelativeDateFilter,
} from "@gooddata/sdk-model";
import { BucketNames } from "@gooddata/sdk-ui";

import { AlertMetricComparatorType } from "../types.js";

import {
    type AlertPeriodFilterLimit,
    getAlertPeriodFilterLimit,
    getSupportedInsightMeasuresByInsight,
    limitAlertMetricComparisons,
} from "./items.js";

const METRIC_REF = idRef("fld_fraud_type_56_record_count", "measure");
const OPERAND = { id: "fraudType56RecordCount", title: "FLD Fraud Type 56 Record Count", format: "#,##0" };

const alertWith = (condition: IAutomationAlertCondition) =>
    ({
        alert: {
            condition,
            execution: {
                measures: [newMeasure(METRIC_REF, (m) => m.localId(OPERAND.id))],
                attributes: [],
                filters: [],
            },
        },
    }) as unknown as IAutomationMetadataObject;

describe("getSupportedInsightMeasuresByInsight without an insight", () => {
    it.each<[string, IAutomationAlertCondition]>([
        ["comparison", { type: "comparison", operator: "GREATER_THAN", left: OPERAND, right: 1 }],
        [
            "relative",
            {
                type: "relative",
                operator: "INCREASES_BY",
                measure: { operator: "CHANGE", left: OPERAND, right: { id: "previousPeriod" } },
                threshold: 10,
            },
        ],
        [
            "anomaly detection",
            {
                type: "anomalyDetection",
                measure: OPERAND,
                sensitivity: "MEDIUM",
                granularity: "DAY",
                dataset: idRef("date", "dataSet"),
            },
        ],
    ])("offers the alert's stored metric for the %s condition", (_type, condition) => {
        const [metric] = getSupportedInsightMeasuresByInsight(undefined, [], alertWith(condition));

        expect(measureLocalId(metric.measure)).toBe(OPERAND.id);
        expect(measureItem(metric.measure)).toEqual(METRIC_REF);
    });
});

const dateAttribute = (id: string, granularity: DateAttributeGranularity): ICatalogDateAttribute => {
    const displayForm: IAttributeDisplayFormMetadataObject = {
        type: "displayForm",
        ref: idRef(id, "displayForm"),
        id,
        uri: `/${id}`,
        title: id,
        description: "",
        attribute: idRef(id, "attribute"),
        production: true,
        deprecated: false,
        unlisted: false,
    };

    return {
        granularity,
        attribute: {
            type: "attribute",
            ref: idRef(id, "attribute"),
            id,
            uri: `/${id}`,
            title: id,
            description: "",
            displayForms: [displayForm],
            production: true,
            deprecated: false,
            unlisted: false,
        },
        defaultDisplayForm: displayForm,
    };
};

const DATE_DATASET: ICatalogDateDataset = {
    type: "dateDataset",
    relevance: 0,
    dataSet: {
        type: "dataSet",
        ref: idRef("date.dataset", "dataSet"),
        id: "date.dataset",
        uri: "/date.dataset",
        title: "Date",
        description: "",
        production: true,
        deprecated: false,
        unlisted: false,
    },
    dateAttributes: [dateAttribute("date.day", "GDC.time.date"), dateAttribute("date.year", "GDC.time.year")],
};

const REVENUE = newMeasure(idRef("revenue", "measure"), (m) => m.localId("revenue"));

/**
 * A column chart sliced by day: the date attribute in its view bucket is what lets the alerting
 * dialog offer period comparisons at all.
 */
function columnByDay(measures: IMeasure[] = [REVENUE]): IInsight {
    const definition = newInsightDefinition("local:column", (b) =>
        b.title("Revenue by day").buckets([
            { localIdentifier: BucketNames.MEASURES, items: measures },
            {
                localIdentifier: BucketNames.VIEW,
                items: [newAttribute("date.day", (a) => a.localId("date_day"))],
            },
        ]),
    );

    return {
        insight: {
            ...definition.insight,
            identifier: "revenue-by-day",
            uri: "/revenue-by-day",
            ref: idRef("revenue-by-day", "insight"),
        },
    };
}

const supportedMeasures = (insight: IInsight, periodFilterLimit?: AlertPeriodFilterLimit) =>
    getSupportedInsightMeasuresByInsight(insight, [DATE_DATASET], undefined, periodFilterLimit);

const comparatorTypes = (insight: IInsight, periodFilterLimit?: AlertPeriodFilterLimit) =>
    supportedMeasures(insight, periodFilterLimit).flatMap((metric) =>
        metric.comparators.map((comparator) => comparator.comparator),
    );

const REVENUE_PREVIOUS_PERIOD = newPreviousPeriodMeasure(
    "revenue",
    [{ dataSet: DATE_DATASET.dataSet.ref, periodsAgo: 1 }],
    (m) => m.localId("revenue_previous_period"),
);
const REVENUE_PREVIOUS_YEAR = newPopMeasure("revenue", idRef("date.year", "attribute"), (m) =>
    m.localId("revenue_previous_year"),
);

/** A headline comparing with its own measures; with no date filter of its own it has no granularity. */
function headline(compareWith: IMeasure[], filters: IFilter[] = []): IInsight {
    const definition = newInsightDefinition("local:headline", (b) =>
        b
            .title("Revenue")
            .buckets([
                { localIdentifier: BucketNames.MEASURES, items: [REVENUE] },
                { localIdentifier: BucketNames.SECONDARY_MEASURES, items: compareWith },
            ])
            .filters(filters),
    );
    return {
        insight: {
            ...definition.insight,
            identifier: "revenue-headline",
            uri: "/revenue-headline",
            ref: idRef("revenue-headline", "insight"),
        },
    };
}

describe("getSupportedInsightMeasuresByInsight comparisons for a widget filtered by an unavailable date range parameter", () => {
    it("offers both comparisons when the widget is not filtered by one", () => {
        expect(comparatorTypes(columnByDay())).toEqual([
            AlertMetricComparatorType.PreviousPeriod,
            AlertMetricComparatorType.SamePeriodPreviousYear,
        ]);
        expect(supportedMeasures(columnByDay()).map((metric) => metric.comparisonsOffered)).toEqual([
            undefined,
        ]);
    });

    it("offers no comparison as a condition when the widget is filtered by one", () => {
        expect(
            supportedMeasures(columnByDay(), "unavailablePeriod").map((metric) => metric.comparisonsOffered),
        ).toEqual([false]);
    });

    it("keeps the comparisons, where anomaly detection takes its date data set", () => {
        expect(comparatorTypes(columnByDay(), "unavailablePeriod")).toEqual([
            AlertMetricComparatorType.PreviousPeriod,
            AlertMetricComparatorType.SamePeriodPreviousYear,
        ]);
    });

    it("offers the insight's own previous-period measure as no condition either", () => {
        const insight = columnByDay([REVENUE, REVENUE_PREVIOUS_PERIOD]);

        expect(
            supportedMeasures(insight, "unavailablePeriod").every(
                (metric) => metric.comparisonsOffered === false,
            ),
        ).toBe(true);
    });
});

describe("getSupportedInsightMeasuresByInsight comparisons for a widget filtered by a date range parameter without an end", () => {
    const offered = (insight: IInsight) =>
        supportedMeasures(insight, "openEndedPeriod").map((metric) => metric.comparisonsOffered);

    it("offers both comparisons that filter the current period of their granularity", () => {
        expect(comparatorTypes(columnByDay(), "openEndedPeriod")).toEqual([
            AlertMetricComparatorType.PreviousPeriod,
            AlertMetricComparatorType.SamePeriodPreviousYear,
        ]);
        expect(offered(columnByDay())).toEqual([true]);
    });

    it("offers no comparison with the insight's own previous period without a granularity, which reads the open range", () => {
        expect(offered(headline([REVENUE_PREVIOUS_PERIOD]))).toEqual([false]);
        expect(offered(headline([REVENUE_PREVIOUS_PERIOD, REVENUE_PREVIOUS_YEAR]))).toEqual([false]);
        // kept, where anomaly detection takes its date data set
        expect(comparatorTypes(headline([REVENUE_PREVIOUS_PERIOD]), "openEndedPeriod")).toEqual([
            AlertMetricComparatorType.PreviousPeriod,
        ]);
    });

    it("offers the insight's own same period previous year, which reads no range", () => {
        expect(offered(headline([REVENUE_PREVIOUS_YEAR]))).toEqual([true]);
    });

    it("offers the insight's own previous period that its relative date filter gives a granularity", () => {
        const lastYear = newRelativeDateFilter(DATE_DATASET.dataSet.ref, "GDC.time.year", -1, -1);

        expect(offered(headline([REVENUE_PREVIOUS_PERIOD], [lastYear]))).toEqual([true]);
    });
});

describe("getAlertPeriodFilterLimit", () => {
    const DATA_SET = idRef("date", "dataSet");
    const parameter = (id: string, range: IDateRangeParameterPeriod): IDateRangeParameterMetadataObject => ({
        type: "parameter",
        id,
        uri: `/${id}`,
        ref: idRef(id, "parameter"),
        title: id,
        description: "",
        production: true,
        deprecated: false,
        unlisted: false,
        definition: { type: "DATE_RANGE", defaultValue: range },
    });
    const lastQuarter = parameter("last_quarter", {
        granularity: "GDC.time.quarter",
        from: "2026-3",
        to: "2026-3",
    });
    const sinceQuarter = parameter("since_quarter", { granularity: "GDC.time.quarter", from: "2026-3" });
    const untilQuarter = parameter("until_quarter", { granularity: "GDC.time.quarter", to: "2026-3" });
    const periodFilter = (id: string) => newParameterizedDateFilter(DATA_SET, idRef(id, "parameter"));
    const catalog = [lastQuarter, sinceQuarter, untilQuarter];

    it("finds no limit for a parameter with both ends, also by an untyped ref", () => {
        expect(getAlertPeriodFilterLimit([periodFilter("last_quarter")], catalog)).toBeUndefined();
        expect(
            getAlertPeriodFilterLimit([newParameterizedDateFilter(DATA_SET, idRef("last_quarter"))], catalog),
        ).toBeUndefined();
    });

    it.each(["since_quarter", "until_quarter"])("limits a parameter without a start or an end: %s", (id) => {
        expect(getAlertPeriodFilterLimit([periodFilter(id)], catalog)).toBe("openEndedPeriod");
    });

    it("limits a parameter the catalog does not have the most", () => {
        expect(
            getAlertPeriodFilterLimit([periodFilter("since_quarter"), periodFilter("deleted")], catalog),
        ).toBe("unavailablePeriod");
    });

    it("finds no limit among other filters", () => {
        expect(
            getAlertPeriodFilterLimit([newRelativeDateFilter(DATA_SET, "GDC.time.month", -1, -1)], []),
        ).toBeUndefined();
    });
});

describe("limitAlertMetricComparisons", () => {
    it("offers the comparisons of a metric the previous filters did not offer them for", () => {
        const [unavailable] = supportedMeasures(columnByDay(), "unavailablePeriod");
        const [openEnded] = supportedMeasures(headline([REVENUE_PREVIOUS_PERIOD]), "openEndedPeriod");

        expect(limitAlertMetricComparisons(unavailable, undefined).comparisonsOffered).toBe(true);
        expect(limitAlertMetricComparisons(openEnded, undefined).comparisonsOffered).toBe(true);
    });
});
