// (C) 2026 GoodData Corporation

import { describe, expect, it, vi } from "vitest";

import {
    type IInsight,
    idRef,
    newDefForItems,
    newInsightDefinition,
    newMeasure,
    newParameterizedDateFilter,
    newPositiveAttributeFilter,
} from "@gooddata/sdk-model";

import { BearToBackendConvertors } from "../../convertors/index.js";
import { type IAdHostAdapter, installHostAdapter } from "../../embedding/hostBridge.js";
import { convertAfm } from "../../utils/drilling/executeAfmToAfm.js";

import { insightSaved } from "./save_insight_events.js";

const dataSet = idRef("closed", "dataSet");
const fiscalYear = idRef("fiscalYear", "parameter");
const lastQuarter = idRef("lastQuarter", "parameter");
const periodOfInsight = newParameterizedDateFilter(dataSet, fiscalYear, { localIdentifier: "insightPeriod" });
const periodOfMetric = newParameterizedDateFilter(dataSet, lastQuarter, { emptyValueHandling: "only" });
const wonDeals = newPositiveAttributeFilter(idRef("label.status", "displayForm"), ["Won"]);
const amount = newMeasure(idRef("amount", "measure"), (m) =>
    m.localId("m1").filters(periodOfMetric, wonDeals),
);

const periodOfInsightInEvent = {
    parameterizedDateFilter: { dataSet, parameter: fiscalYear, localIdentifier: "insightPeriod" },
};
const periodOfMetricInEvent = {
    parameterizedDateFilter: { dataSet, parameter: lastQuarter, emptyValueHandling: "only" },
};

describe("events of an insight with a date filter with a period", () => {
    it("visualizationSaved carries the period of the insight and of the metric", () => {
        const definition = newInsightDefinition("local:column", (b) =>
            b
                .title("Fiscal year")
                .buckets([{ localIdentifier: "measures", items: [amount] }])
                .filters([periodOfInsight]),
        );
        const insight: IInsight = {
            insight: {
                ...definition.insight,
                identifier: "saved",
                uri: "/saved",
                ref: idRef("saved", "insight"),
            },
        };
        const onEvent = vi.fn<IAdHostAdapter["onEvent"]>();
        const uninstall = installHostAdapter({ onEvent });
        insightSaved([], insight, "context");
        uninstall();

        expect(onEvent.mock.calls[0][0]).toMatchObject({
            data: {
                visualizationObject: {
                    content: {
                        filters: [periodOfInsightInEvent],
                        buckets: [
                            {
                                items: [
                                    {
                                        measure: {
                                            definition: {
                                                measureDefinition: {
                                                    filters: [
                                                        periodOfMetricInEvent,
                                                        {
                                                            positiveAttributeFilter: expect.objectContaining({
                                                                in: ["Won"],
                                                            }),
                                                        },
                                                    ],
                                                },
                                            },
                                        },
                                    },
                                ],
                            },
                        ],
                    },
                },
            },
        });
    });

    it("drill carries the period of the insight and of the metric in its execution", () => {
        const definition = newDefForItems("workspace", [amount], [periodOfInsight]);

        const afm = convertAfm(BearToBackendConvertors.toAfmExecution(definition).execution.afm);

        expect(afm.filters).toEqual([periodOfInsightInEvent]);
        expect(afm.measures?.[0].definition).toMatchObject({
            measure: {
                filters: [
                    periodOfMetricInEvent,
                    { positiveAttributeFilter: expect.objectContaining({ in: ["Won"] }) },
                ],
            },
        });
    });
});
