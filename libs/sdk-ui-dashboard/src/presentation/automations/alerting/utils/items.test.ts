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
    type IInsight,
    type IMeasure,
    idRef,
    measureItem,
    measureLocalId,
    newAttribute,
    newInsightDefinition,
    newMeasure,
    newPreviousPeriodMeasure,
} from "@gooddata/sdk-model";
import { BucketNames } from "@gooddata/sdk-ui";

import { AlertMetricComparatorType } from "../types.js";

import { getSupportedInsightMeasuresByInsight } from "./items.js";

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

const supportedMeasures = (insight: IInsight, isFilteredByPeriod?: boolean) =>
    getSupportedInsightMeasuresByInsight(insight, [DATE_DATASET], undefined, isFilteredByPeriod);

const comparatorTypes = (insight: IInsight, isFilteredByPeriod?: boolean) =>
    supportedMeasures(insight, isFilteredByPeriod).flatMap((metric) =>
        metric.comparators.map((comparator) => comparator.comparator),
    );

describe("getSupportedInsightMeasuresByInsight comparisons for a widget filtered by a period", () => {
    it("offers both comparisons when the widget is not filtered by a period", () => {
        expect(comparatorTypes(columnByDay())).toEqual([
            AlertMetricComparatorType.PreviousPeriod,
            AlertMetricComparatorType.SamePeriodPreviousYear,
        ]);
        expect(supportedMeasures(columnByDay()).map((metric) => metric.comparisonsOffered)).toEqual([
            undefined,
        ]);
    });

    it("offers no comparison as a condition when the widget is filtered by a period", () => {
        expect(supportedMeasures(columnByDay(), true).map((metric) => metric.comparisonsOffered)).toEqual([
            false,
        ]);
    });

    it("keeps the comparisons, where anomaly detection takes its date data set", () => {
        expect(comparatorTypes(columnByDay(), true)).toEqual([
            AlertMetricComparatorType.PreviousPeriod,
            AlertMetricComparatorType.SamePeriodPreviousYear,
        ]);
    });

    it("offers the insight's own previous-period measure as no condition either", () => {
        const insightsOwnPreviousPeriod = newPreviousPeriodMeasure(
            "revenue",
            [{ dataSet: DATE_DATASET.dataSet.ref, periodsAgo: 1 }],
            (m) => m.localId("revenue_previous_period"),
        );
        const insight = columnByDay([REVENUE, insightsOwnPreviousPeriod]);

        expect(supportedMeasures(insight, true).every((metric) => metric.comparisonsOffered === false)).toBe(
            true,
        );
    });
});
