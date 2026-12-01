// (C) 2026 GoodData Corporation

// @vitest-environment node

import { describe, expect, it } from "vitest";

import {
    type IAutomationMetadataObject,
    type IInsight,
    type IWidget,
    idRef,
    newInsightDefinition,
    newMeasure,
    newPreviousPeriodMeasure,
} from "@gooddata/sdk-model";
import { BucketNames } from "@gooddata/sdk-ui";

import { useAlertValidation } from "./useAlertValidation.js";

const DATE_DATASET = idRef("date.dataset", "dataSet");
const REVENUE = newMeasure(idRef("revenue", "measure"), (m) => m.localId("revenue"));
const REVENUE_PREVIOUS_PERIOD = newPreviousPeriodMeasure(
    "revenue",
    [{ dataSet: DATE_DATASET, periodsAgo: 1 }],
    (m) => m.localId("revenue_previous_period"),
);

const WIDGET: IWidget = {
    type: "insight",
    insight: idRef("revenue", "insight"),
    ref: idRef("widget-1"),
    uri: "/widget-1",
    identifier: "widget-1",
    title: "Revenue",
    description: "",
    drills: [],
    dateDataSet: DATE_DATASET,
    ignoreDashboardFilters: [],
};

function insightFilteredByPeriod(): IInsight {
    const definition = newInsightDefinition("local:column", (b) =>
        b
            .title("Revenue")
            .buckets([{ localIdentifier: BucketNames.MEASURES, items: [REVENUE] }])
            .filters([
                {
                    parameterizedDateFilter: {
                        dataSet: DATE_DATASET,
                        parameter: idRef("last_quarter", "parameter"),
                    },
                },
            ]),
    );

    return {
        insight: {
            ...definition.insight,
            identifier: "revenue",
            uri: "/revenue",
            ref: idRef("revenue", "insight"),
        },
    };
}

const alertComparingWithPreviousPeriod: IAutomationMetadataObject = {
    type: "automation",
    id: "alert-1",
    ref: idRef("alert-1", "automation"),
    uri: "/alert-1",
    title: "Revenue drop",
    description: "",
    production: true,
    deprecated: false,
    unlisted: false,
    alert: {
        condition: {
            type: "relative",
            operator: "DECREASES_BY",
            measure: {
                operator: "CHANGE",
                left: { id: "revenue" },
                right: { id: "revenue_previous_period" },
            },
            threshold: 10,
        },
        execution: {
            measures: [REVENUE, REVENUE_PREVIOUS_PERIOD],
            attributes: [],
            filters: [],
        },
        trigger: { state: "ACTIVE" },
    },
};

describe("useAlertValidation", () => {
    it("keeps an existing previous-period alert valid on a widget that is now filtered by a period", () => {
        const { isValid, invalidityReason } = useAlertValidation(
            alertComparingWithPreviousPeriod,
            WIDGET,
            insightFilteredByPeriod(),
            [],
        );

        expect(isValid).toBe(true);
        expect(invalidityReason).toBeUndefined();
    });
});
