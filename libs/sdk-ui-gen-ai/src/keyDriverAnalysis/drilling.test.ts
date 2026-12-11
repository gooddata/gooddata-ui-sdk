// (C) 2026 GoodData Corporation

import { describe, expect, it, vi } from "vitest";

import {
    type IAttributeDescriptor,
    type IInsight,
    type IResultAttributeHeader,
    newAbsoluteDateFilter,
    newMeasure,
    newNegativeAttributeFilter,
    newPositiveAttributeFilter,
} from "@gooddata/sdk-model";
import { DataViewFacade, type IDrillEvent } from "@gooddata/sdk-ui";

import { createKdaDefinitionFromDrill, getKdaDrillCombinations, getKdaDrillableItems } from "./drilling.js";
import {
    attributeDescriptor,
    createDrillEvent,
    insight,
    measureDescriptor,
} from "./drilling.test.fixtures.js";

function createDefinition(event = createDrillEvent()) {
    const [comparison] = getKdaDrillCombinations(event);
    return createKdaDefinitionFromDrill({ catalogItems: [], locale: "en-US", comparison, event });
}

function createDrillContext(granularity?: string, dateValues = ["2023-01-01", "2024-01-01"]) {
    const dataView = createDrillEvent().dataView;
    const dateDescriptor = attributeDescriptor(granularity ? "date" : "category", granularity);
    const dateHeaders = dateValues.map((value) => ({
        ...dateDescriptor,
        attributeHeaderItem: { uri: value, name: value, normalizedValue: value },
    }));
    const result = {
        ...dataView.result,
        dimensions: [dataView.result.dimensions[0], { headers: [dateDescriptor] }],
    };
    const resultView = {
        ...dataView,
        result,
        headerItems: [dataView.headerItems[0], [dateHeaders]],
    } as unknown as typeof dataView;

    return { dv: DataViewFacade.for(resultView) };
}

describe("getKdaDrillCombinations", () => {
    it("offers both neighboring comparisons and keeps the selected measure", () => {
        const comparisons = getKdaDrillCombinations(createDrillEvent());

        expect(comparisons.map((c) => c.where)).toEqual(["before", "after"]);
        expect(comparisons.map((c) => c.values)).toEqual([
            [10, 20],
            [20, 15],
        ]);
        expect(comparisons.every((c) => c.measure === measureDescriptor)).toBe(true);
    });

    it.each([
        [0, "after"],
        [2, "before"],
    ] as const)("offers only the available comparison at index %s", (index, where) => {
        expect(getKdaDrillCombinations(createDrillEvent(index)).map((c) => c.where)).toEqual([where]);
    });

    it("returns no comparisons without a date intersection", () => {
        const event = createDrillEvent();
        event.drillContext.intersection = [{ header: measureDescriptor }];
        expect(getKdaDrillCombinations(event)).toEqual([]);
    });

    it("returns no comparisons for unsupported granularities", () => {
        expect(getKdaDrillCombinations(createDrillEvent(1, "DAY_OF_WEEK"))).toEqual([]);
    });

    it("allows second granularities only when requested", () => {
        const event = createDrillEvent(1, "SECOND");
        expect(getKdaDrillCombinations(event)).toEqual([]);
        expect(getKdaDrillCombinations(event, true)).toHaveLength(2);
    });
});

describe("createKdaDefinitionFromDrill", () => {
    it("builds a definition with the selected dates and locale", () => {
        expect(createDefinition()).toMatchObject({
            metric: { measure: { localIdentifier: "revenue" } },
            dateAttribute: attributeDescriptor("date").attributeHeader.formOf,
            type: "previous_period",
            range: [
                { date: "2023-01-01", format: { locale: "en-US", pattern: "dd/MM/yyyy" } },
                { date: "2024-01-01", format: { locale: "en-US", pattern: "dd/MM/yyyy" } },
            ],
        });
    });

    it("uses the selected comparison rather than always using the first", () => {
        const event = createDrillEvent();
        const comparison = getKdaDrillCombinations(event)[1];
        const result = createKdaDefinitionFromDrill({ catalogItems: [], locale: "en-US", comparison, event });
        expect(result?.range.map((r) => r.date)).toEqual(["2024-01-01", "2025-01-01"]);
    });

    it("uses descriptor formatting and supports a year-to-year comparison", () => {
        const event = createDrillEvent();
        const comparison = getKdaDrillCombinations(event)[0];
        comparison.type = "year-to-year";
        comparison.range[0].descriptor.attributeHeader.format = { locale: "de-DE", pattern: "yyyy" };

        const result = createKdaDefinitionFromDrill({ catalogItems: [], locale: "en-US", comparison, event });
        expect(result?.type).toBe("same_period_previous_year");
        expect(result?.range[0].format).toEqual({ locale: "de-DE", pattern: "yyyy" });
    });

    it("returns undefined when the selected measure is not in the execution", () => {
        const event = createDrillEvent();
        const comparison = getKdaDrillCombinations(event)[0];
        const withoutMeasures = {
            ...event,
            dataView: { ...event.dataView, definition: { ...event.dataView.definition, measures: [] } },
        } as IDrillEvent;
        expect(
            createKdaDefinitionFromDrill({
                catalogItems: [],
                locale: "en-US",
                comparison,
                event: withoutMeasures,
            }),
        ).toBeUndefined();
    });

    it.each([
        [0, undefined],
        [1, undefined],
        [0, ""],
        [1, ""],
    ] as const)("returns undefined when normalized comparison date %s is '%s'", (index, normalizedValue) => {
        const event = createDrillEvent();
        const comparison = getKdaDrillCombinations(event)[0];
        comparison.range[index].header.attributeHeaderItem.normalizedValue = normalizedValue;
        expect(
            createKdaDefinitionFromDrill({ catalogItems: [], locale: "en-US", comparison, event }),
        ).toBeUndefined();
    });

    it("merges the clicked segment over matching filters and excludes date filters", () => {
        const event = createDrillEvent();
        const comparison = getKdaDrillCombinations(event)[0];
        const header = {
            ...attributeDescriptor("region"),
            attributeHeaderItem: { uri: "/East", name: "East" },
        };
        event.drillContext.intersection!.push({ header });
        const result = createKdaDefinitionFromDrill({
            catalogItems: [],
            locale: "en-US",
            comparison,
            event,
            filters: [
                newPositiveAttributeFilter(header.attributeHeader.ref, { uris: ["/West"] }),
                newNegativeAttributeFilter("product", { uris: ["/Excluded"] }),
                newAbsoluteDateFilter("date", "2022-01-01", "2026-01-01"),
            ],
        });

        expect(result?.filters).toHaveLength(2);
        expect(result?.filters?.[0]).toMatchObject({
            attributeFilter: {
                displayForm: header.attributeHeader.ref,
                attributeElements: { uris: ["/East"] },
                negativeSelection: false,
            },
        });
        expect(result?.filters?.[1]).toMatchObject({
            attributeFilter: {
                attributeElements: { uris: ["/Excluded"] },
                negativeSelection: true,
            },
        });
    });

    it("retains intersection-only filters, but not the date intersection", () => {
        const event = createDrillEvent();
        const regionHeader: IAttributeDescriptor & IResultAttributeHeader = {
            ...attributeDescriptor("region"),
            attributeHeaderItem: { uri: "/East", name: "East" },
        };
        event.drillContext.intersection!.push({ header: regionHeader });
        expect(createDefinition(event)?.filters).toHaveLength(1);
    });
});

describe("getKdaDrillableItems", () => {
    it("only matches measures when the execution has a supported date with at least two usable values", () => {
        const [predicate] = getKdaDrillableItems(insight);
        expect(predicate(measureDescriptor, createDrillContext("YEAR"))).toBe(true);
        expect(predicate(measureDescriptor, createDrillContext())).toBe(false);
        expect(predicate(measureDescriptor, createDrillContext("DAY_OF_WEEK"))).toBe(false);
        expect(predicate(measureDescriptor, createDrillContext("YEAR", ["2023-01-01"]))).toBe(false);
        expect(predicate(measureDescriptor, createDrillContext("YEAR", ["2023-01-01", "2023-01-01"]))).toBe(
            false,
        );
        expect(predicate(attributeDescriptor("region"), createDrillContext("YEAR"))).toBe(false);
    });

    it("enables second-level date granularities only when requested", () => {
        const [predicate] = getKdaDrillableItems(insight);
        const [secondGranularityPredicate] = getKdaDrillableItems(insight, true, true);

        expect(predicate(measureDescriptor, createDrillContext("SECOND"))).toBe(false);
        expect(secondGranularityPredicate(measureDescriptor, createDrillContext("SECOND"))).toBe(true);
    });

    it("computes date eligibility once per data view across measure predicates", () => {
        const secondMeasure = newMeasure("orders", (measure) => measure.localId("orders"));
        const multiMeasureInsight: IInsight = {
            insight: {
                ...insight.insight,
                buckets: insight.insight.buckets.map((bucket, index) =>
                    index === 0 ? { ...bucket, items: [...bucket.items, secondMeasure] } : bucket,
                ),
            },
        };
        const [revenuePredicate, ordersPredicate] = getKdaDrillableItems(multiMeasureInsight);
        const ordersDescriptor = {
            ...measureDescriptor,
            measureHeaderItem: { ...measureDescriptor.measureHeaderItem, localIdentifier: "orders" },
        };
        const eligibleContext = createDrillContext("YEAR");
        const eligibleMeta = vi.spyOn(eligibleContext.dv, "meta");

        expect(revenuePredicate(measureDescriptor, eligibleContext)).toBe(true);
        expect(ordersPredicate(ordersDescriptor, eligibleContext)).toBe(true);
        expect(revenuePredicate(measureDescriptor, eligibleContext)).toBe(true);
        expect(eligibleMeta).toHaveBeenCalledTimes(1);

        const ineligibleContext = createDrillContext();
        const ineligibleMeta = vi.spyOn(ineligibleContext.dv, "meta");

        expect(revenuePredicate(measureDescriptor, ineligibleContext)).toBe(false);
        expect(ordersPredicate(ordersDescriptor, ineligibleContext)).toBe(false);
        expect(revenuePredicate(measureDescriptor, ineligibleContext)).toBe(false);
        expect(ineligibleMeta).toHaveBeenCalledTimes(1);
    });

    it("keeps date eligibility caches independent for each granularity setting", () => {
        const secondGranularityContext = createDrillContext("SECOND");
        const [defaultPredicate] = getKdaDrillableItems(insight);
        const [secondGranularityPredicate] = getKdaDrillableItems(insight, true, true);
        const metaSpy = vi.spyOn(secondGranularityContext.dv, "meta");

        expect(defaultPredicate(measureDescriptor, secondGranularityContext)).toBe(false);
        expect(secondGranularityPredicate(measureDescriptor, secondGranularityContext)).toBe(true);
        expect(metaSpy).toHaveBeenCalledTimes(2);
    });

    it("respects disabled measures and the enabled switch", () => {
        expect(getKdaDrillableItems(insight, false)).toEqual([]);
        expect(
            getKdaDrillableItems({
                insight: {
                    ...insight.insight,
                    properties: { controls: { disableKeyDriveAnalysisOn: { revenue: true } } },
                },
            }),
        ).toEqual([]);
    });
});
