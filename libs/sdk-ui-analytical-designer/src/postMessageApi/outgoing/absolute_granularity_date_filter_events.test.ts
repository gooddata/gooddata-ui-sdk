// (C) 2026 GoodData Corporation

import { afterEach, describe, expect, it, vi } from "vitest";

import { GdcAdEventType } from "@gooddata/sdk-embedding";
import {
    type IInsight,
    type IMeasureDescriptor,
    idRef,
    newAbsoluteGranularityDateFilter,
    newDefForItems,
    newInsightDefinition,
    newMeasure,
    newPositiveAttributeFilter,
    newRelativeDateFilter,
} from "@gooddata/sdk-model";
import { type IDrillEvent } from "@gooddata/sdk-ui";

import { installHostAdapter } from "../../embedding/hostBridge.js";
import { transformDrillEventToLegacy } from "../../utils/drilling/index.js";

import { drillPerformed } from "./drill_events.js";
import { insightSaved } from "./save_insight_events.js";

// The events of embedded Analytical Designer carry the absolute date filter with granularity, of the insight
// and of a metric.
const dataSet = idRef("closed", "dataSet");
const wholeMonths = newAbsoluteGranularityDateFilter(dataSet, "GDC.time.month", "2026-01", "2026-03");
const wholeYears = newAbsoluteGranularityDateFilter(dataSet, "GDC.time.year", "2025", "2026", {
    localIdentifier: "years",
    emptyValueHandling: "only",
});
const lastYear = newRelativeDateFilter(dataSet, "GDC.time.year", -1, -1);
const wonDeals = newPositiveAttributeFilter(idRef("label.status", "displayForm"), ["Won"]);
const amount = newMeasure(idRef("amount", "measure"), (m) => m.localId("m1").filters(wholeYears, wonDeals));

describe("events of an insight with the absolute date filter with granularity", () => {
    afterEach(() => {
        vi.restoreAllMocks();
    });

    describe("visualizationSaved after a save in embedded Analytical Designer", () => {
        const definition = newInsightDefinition("local:column", (b) =>
            b
                .title("Whole months")
                .buckets([{ localIdentifier: "measures", items: [amount] }])
                .filters([wholeMonths, lastYear]),
        );
        const insight: IInsight = {
            insight: {
                ...definition.insight,
                identifier: "saved",
                uri: "/saved",
                ref: idRef("saved", "insight"),
            },
        };

        function savedEvent() {
            const onEvent = vi.fn();
            const uninstall = installHostAdapter({ onEvent });
            insightSaved([], insight, "context");
            uninstall();
            return onEvent;
        }

        it("is sent, so the save completes and the editor in the dashboard closes", () => {
            const onEvent = savedEvent();

            expect(onEvent).toHaveBeenCalledTimes(1);
            expect(onEvent.mock.calls[0][0]).toMatchObject({
                type: GdcAdEventType.InsightSaved,
                contextId: "context",
                data: { insight: { identifier: "saved", uri: "/saved", title: "Whole months" } },
            });
        });

        it("carries the filter of the visualization and of the metric, next to the other filters", () => {
            const { visualizationObject } = savedEvent().mock.calls[0][0].data;

            expect(visualizationObject.content.filters).toEqual([
                {
                    absoluteGranularityDateFilter: {
                        dataSet,
                        granularity: "GDC.time.month",
                        from: "2026-01",
                        to: "2026-03",
                    },
                },
                { relativeDateFilter: { dataSet, granularity: "GDC.time.year", from: -1, to: -1 } },
            ]);
            expect(
                visualizationObject.content.buckets[0].items[0].measure.definition.measureDefinition.filters,
            ).toEqual([
                {
                    absoluteGranularityDateFilter: {
                        dataSet,
                        granularity: "GDC.time.year",
                        from: "2025",
                        to: "2026",
                        emptyValueHandling: "only",
                        localIdentifier: "years",
                    },
                },
                { positiveAttributeFilter: expect.objectContaining({ in: ["Won"] }) },
            ]);
        });
    });

    describe("drill", () => {
        const measureHeader: IMeasureDescriptor = {
            measureHeaderItem: {
                localIdentifier: "m1",
                name: "Amount",
                format: "#,##0",
                identifier: "amount",
                ref: idRef("amount", "measure"),
            },
        };
        const drillEvent = {
            dataView: {
                definition: newDefForItems("workspace", [amount], [wholeMonths, lastYear]),
            },
            drillContext: {
                type: "column",
                element: "bar",
                intersection: [{ header: measureHeader }],
            },
        } as unknown as IDrillEvent;

        const wholeMonthsOfInsight = {
            absoluteGranularityDateFilter: {
                dataSet,
                granularity: "GDC.time.month",
                from: "2026-01",
                to: "2026-03",
            },
        };
        const wholeYearsOfMetric = {
            absoluteGranularityDateFilter: {
                dataSet,
                granularity: "GDC.time.year",
                from: "2025",
                to: "2026",
                emptyValueHandling: "only",
                localIdentifier: "years",
            },
        };

        it("is converted with the intersection and the filter of the insight and of the metric", () => {
            const { drillContext, executionContext } = transformDrillEventToLegacy(drillEvent);

            expect(drillContext.intersection).toEqual([
                { id: "m1", title: "Amount", header: { uri: "", identifier: "amount", type: "measure" } },
            ]);
            expect(executionContext.filters).toEqual([
                wholeMonthsOfInsight,
                { relativeDateFilter: { dataSet, granularity: "GDC.time.year", from: -1, to: -1 } },
            ]);
            expect(executionContext.measures).toHaveLength(1);
            expect(executionContext.measures?.[0].definition).toMatchObject({
                measure: {
                    filters: [
                        wholeYearsOfMetric,
                        { positiveAttributeFilter: expect.objectContaining({ in: ["Won"] }) },
                    ],
                },
            });
        });

        it("is posted to the embedding application with the filter", () => {
            const postMessage = vi.spyOn(window.parent, "postMessage").mockImplementation(() => {});

            drillPerformed(drillEvent);

            expect(postMessage).toHaveBeenCalledTimes(1);
            expect(postMessage.mock.calls[0][0]).toMatchObject({
                gdc: {
                    event: {
                        name: GdcAdEventType.Drill,
                        data: { executionContext: { filters: [wholeMonthsOfInsight, expect.anything()] } },
                    },
                },
            });
        });

        it("reaches a host component as it is, with the filter", () => {
            const onEvent = vi.fn();
            const uninstall = installHostAdapter({ onEvent });
            drillPerformed(drillEvent);
            uninstall();

            expect(onEvent).toHaveBeenCalledWith(
                expect.objectContaining({ type: GdcAdEventType.Drill, data: drillEvent }),
            );
        });
    });
});
