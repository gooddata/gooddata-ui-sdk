// (C) 2026 GoodData Corporation

import { describe, expect, it } from "vitest";

import { idRef } from "@gooddata/sdk-model";

import { LOCAL_TABLE } from "../constants/visualization_types.js";
import { prepareForComparison } from "../selectors/save_report_selector.js";
import { type IDateFilter } from "../store/filter_bar/filter_bar_types.js";
import { dateCreated } from "../tests/constants.test.helpers.js";
import {
    type IVisualizationObjectAbsoluteGranularityDateFilter,
    type IVisualizationObjectContent,
    type VisualizationObjectExtendedFilter,
} from "../typings/bear/bearTypes.js";
import { type IBucketItemMetricFilter } from "../typings/bucket_item_filter.js";
import { type IDecoratedBuckets } from "../typings/buckets.js";
import { type IReportContent } from "../typings/report.js";

import { type IDecoratedDateDatasetMeta } from "./date_dataset.js";
import { createDecoratedDateFilter } from "./date_filter.js";
import { DATE_DATASET_ATTRIBUTE } from "./date_item.js";
import {
    type IAdditionalData,
    bucketsToMetadata,
    filtersToMetadata,
    metadataToBuckets,
    normalizeEmptyDateValuesFilters,
} from "./metadata.js";
import { itemCache } from "./metadata.test.helpers.js";

const dateDatasets = { available: [dateCreated], unavailable: 0 };
const dataSet = { identifier: dateCreated.identifier };
const amountRef = idRef("amount", "measure");

const additionalData = {
    itemCache,
    dateDatasets,
    filterItems: {},
    properties: { controls: {} },
} as unknown as IAdditionalData;

const stored = (
    body: Partial<IVisualizationObjectAbsoluteGranularityDateFilter["absoluteGranularityDateFilter"]> = {},
): IVisualizationObjectAbsoluteGranularityDateFilter => ({
    absoluteGranularityDateFilter: {
        localIdentifier: "months-filter",
        dataSet,
        granularity: "GDC.time.month",
        from: "2026-01",
        to: "2026-03",
        ...body,
    },
});

const derivedMeasureBucket = {
    localIdentifier: "measures",
    items: [
        {
            measure: {
                localIdentifier: "m1",
                definition: { measureDefinition: { item: amountRef } },
            },
        },
        {
            measure: {
                localIdentifier: "m1_previous_period",
                definition: {
                    previousPeriodMeasure: {
                        measureIdentifier: "m1",
                        dateDataSets: [{ dataSet: dateCreated.ref, periodsAgo: 1 }],
                    },
                },
            },
        },
    ],
};

function readFilters(filters: VisualizationObjectExtendedFilter[], buckets: unknown[] = []) {
    return metadataToBuckets({
        metadataObject: { buckets, filters } as unknown as IVisualizationObjectContent,
        additionalData,
    }).filters;
}

function readMeasureFilters(filters: VisualizationObjectExtendedFilter[]) {
    const { buckets } = metadataToBuckets({
        metadataObject: {
            buckets: [
                {
                    localIdentifier: "measures",
                    items: [
                        {
                            measure: {
                                localIdentifier: "m1",
                                definition: { measureDefinition: { item: amountRef, filters } },
                            },
                        },
                    ],
                },
            ],
        } as unknown as IVisualizationObjectContent,
        additionalData,
    });
    return buckets[0].items[0].filters as IBucketItemMetricFilter[];
}

function writeMeasureFilters(filters: IBucketItemMetricFilter[]) {
    const decoratedBuckets = [
        {
            localIdentifier: "measures",
            items: [
                {
                    localIdentifier: "m1",
                    isMeasure: true,
                    attribute: { ref: amountRef, type: "metric", identifier: "amount" },
                    filters: filters.map((filter) =>
                        createDecoratedDateFilter(filter, {
                            ref: dateCreated.ref,
                        } as IDecoratedDateDatasetMeta),
                    ),
                },
            ],
        },
    ] as unknown as IDecoratedBuckets;
    const [bucket] = bucketsToMetadata(decoratedBuckets);
    return (bucket.items[0] as { measure: { definition: { measureDefinition: { filters?: unknown[] } } } })
        .measure.definition.measureDefinition.filters;
}

function reportContent(
    filters: VisualizationObjectExtendedFilter[],
    metricFilters?: unknown[],
): IReportContent {
    return {
        visualizationClass: { uri: LOCAL_TABLE },
        buckets: [
            {
                localIdentifier: "measures",
                items: [
                    {
                        measure: {
                            localIdentifier: "m1",
                            definition: {
                                measureDefinition: {
                                    item: amountRef,
                                    ...(metricFilters ? { filters: metricFilters } : {}),
                                },
                            },
                        },
                    },
                ],
            },
        ],
        filters,
    } as unknown as IReportContent;
}

describe("a filter bar date filter on whole periods of a granularity", () => {
    describe("metadataToBuckets", () => {
        it("reads the granularity, the range and the stored local identifier", () => {
            const [filter] = readFilters([stored({ emptyValueHandling: "exclude" })]);

            expect(filter).toMatchObject({
                type: "date",
                cacheItemIdentifier: DATE_DATASET_ATTRIBUTE,
                dateDatasetRef: { identifier: dateCreated.identifier, type: "dataSet" },
                emptyDateValuesFilter: "exclude",
                filterConfig: {
                    type: "absoluteGranularity",
                    granularity: "GDC.time.month",
                    from: "2026-01",
                    to: "2026-03",
                    localIdentifier: "months-filter",
                },
            });
        });

        it.each([
            ["the start", { from: undefined }, { to: "2026-03" }],
            ["the end", { to: undefined }, { from: "2026-01" }],
        ])("reads a range open at %s without that end", (_, body, range) => {
            const [filter] = readFilters([stored({ localIdentifier: undefined, ...body })]);

            expect((filter as IDateFilter).filterConfig).toEqual({
                type: "absoluteGranularity",
                granularity: "GDC.time.month",
                ...range,
            });
        });

        it("keeps the comparison of a saved derived metric", () => {
            const [filter] = readFilters([stored()], [derivedMeasureBucket]);

            expect(filter).toMatchObject({ overTimeComparisonType: "previous_period" });
        });

        it("takes the mode of a legacy empty values attribute filter on the same date data set", () => {
            const filters = readFilters([
                stored({ dataSet: dateCreated.ref }),
                { negativeAttributeFilter: { displayForm: dateCreated.attributes[0].dfRef, notIn: [""] } },
            ]);

            expect(filters).toHaveLength(1);
            expect(filters[0]).toMatchObject({ emptyDateValuesFilter: "exclude" });
        });
    });

    describe("filtersToMetadata", () => {
        it.each([
            ["with the empty values handling setting", true],
            ["with the legacy empty values filter", false],
        ])("writes the stored filter back unchanged %s", (_, useEmptyValueHandling) => {
            const filters = readFilters([stored({ emptyValueHandling: "include" })]);

            expect(filtersToMetadata(filters, {}, dateDatasets, useEmptyValueHandling)).toEqual([
                {
                    absoluteGranularityDateFilter: {
                        localIdentifier: "months-filter",
                        dataSet: idRef(dateCreated.identifier, "dataSet"),
                        granularity: "GDC.time.month",
                        from: "2026-01",
                        to: "2026-03",
                        emptyValueHandling: "include",
                    },
                },
            ]);
        });

        it("writes the mode on the filter, not as the legacy empty values attribute filter", () => {
            const filters = readFilters([stored({ emptyValueHandling: "exclude" })]);

            expect(filtersToMetadata(filters, {}, dateDatasets, false)).toEqual([
                {
                    absoluteGranularityDateFilter: expect.objectContaining({ emptyValueHandling: "exclude" }),
                },
            ]);
        });

        it("writes no local identifier and no missing end when the stored filter has none", () => {
            const filters = readFilters([
                stored({ localIdentifier: undefined, granularity: "GDC.time.week", to: undefined }),
            ]);

            expect(filtersToMetadata(filters, {}, dateDatasets, true)).toEqual([
                {
                    absoluteGranularityDateFilter: {
                        dataSet: idRef(dateCreated.identifier, "dataSet"),
                        granularity: "GDC.time.week",
                        from: "2026-01",
                    },
                },
            ]);
        });
    });

    it("compares equal to the stored visualization after it is opened", () => {
        const storedFilters = [stored({ emptyValueHandling: "exclude" })];
        const written = filtersToMetadata(readFilters(storedFilters), {}, dateDatasets, false);

        expect(prepareForComparison(reportContent(written), { dateDatasets })).toEqual(
            prepareForComparison(reportContent(storedFilters), { dateDatasets }),
        );
    });
});

describe("a metric date filter on whole periods of a granularity", () => {
    // the metric's date filter writes the ref of the date data set its dimension resolves to
    const storedOnMetric = (body: Parameters<typeof stored>[0] = {}) =>
        stored({ dataSet: dateCreated.ref, ...body });

    it("reads the range as the metric filter's interval", () => {
        const [filter] = readMeasureFilters([storedOnMetric({ emptyValueHandling: "only" })]);

        expect(filter).toMatchObject({
            attribute: DATE_DATASET_ATTRIBUTE,
            dimension: dateCreated.identifier,
            emptyDateValuesFilter: "only",
            interval: {
                type: "absoluteGranularity",
                granularity: "GDC.time.month",
                from: "2026-01",
                to: "2026-03",
                localIdentifier: "months-filter",
            },
        });
    });

    it.each(["GDC.time.week", "GDC.time.month", "GDC.time.quarter", "GDC.time.year"] as const)(
        "writes the stored filter of %s back unchanged",
        (granularity) => {
            const storedFilter = storedOnMetric({ granularity, emptyValueHandling: "exclude" });

            expect(writeMeasureFilters(readMeasureFilters([storedFilter]))).toEqual([storedFilter]);
        },
    );

    it("compares equal to the stored visualization after it is opened", () => {
        const storedFilters = [storedOnMetric({ emptyValueHandling: "exclude" })];
        const written = writeMeasureFilters(readMeasureFilters(storedFilters));

        expect(prepareForComparison(reportContent([], written))).toEqual(
            prepareForComparison(reportContent([], storedFilters)),
        );
    });
});

describe("normalizeEmptyDateValuesFilters with a filter on whole periods of a granularity", () => {
    // its writer keeps include whether the filter bar's writer keeps it with a range of days or not
    it.each([true, false])("keeps the stored mode, include too (include kept with a period: %s)", (kept) => {
        expect(
            normalizeEmptyDateValuesFilters([stored({ emptyValueHandling: "include" })], dateDatasets, kept),
        ).toEqual([stored({ emptyValueHandling: "include" })]);
    });

    it("folds a legacy empty values attribute filter into the filter", () => {
        expect(
            normalizeEmptyDateValuesFilters(
                [
                    stored({ dataSet: dateCreated.ref }),
                    { positiveAttributeFilter: { displayForm: dateCreated.attributes[0].dfRef, in: [""] } },
                ],
                dateDatasets,
                true,
            ),
        ).toEqual([stored({ dataSet: dateCreated.ref, emptyValueHandling: "only" })]);
    });
});
