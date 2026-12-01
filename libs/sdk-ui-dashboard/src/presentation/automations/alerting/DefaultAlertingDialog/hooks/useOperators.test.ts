// (C) 2026 GoodData Corporation

import { renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { idRef, newMeasure, newPreviousPeriodMeasure } from "@gooddata/sdk-model";

import { type AlertMetric, AlertMetricComparatorType } from "../../types.js";
import {
    ANOMALY_DETECTION_OPERATOR_OPTIONS,
    COMPARISON_OPERATOR_OPTIONS,
    RELATIVE_CHANGE_OPERATOR_OPTIONS,
    RELATIVE_DIFFERENCE_OPERATOR_OPTIONS,
} from "../constants.js";

import { useOperators } from "./useOperators.js";

const REVENUE = newMeasure(idRef("revenue", "measure"), (m) => m.localId("revenue"));

const revenueComparedWithPreviousPeriod = (comparisonsOffered?: boolean): AlertMetric => ({
    measure: REVENUE,
    isPrimary: true,
    comparators: [
        {
            measure: newPreviousPeriodMeasure("revenue", [
                { dataSet: idRef("date", "dataSet"), periodsAgo: 1 },
            ]),
            isPrimary: false,
            comparator: AlertMetricComparatorType.PreviousPeriod,
        },
    ],
    comparisonsOffered,
});

const operatorIds = (measure: AlertMetric, enableAnomalyDetection: boolean) =>
    renderHook(() => useOperators(measure, enableAnomalyDetection))
        .result.current.map((operator) => operator.id)
        .filter(Boolean);

const ids = (options: { id: string }[]) => options.map((option) => option.id);

describe("useOperators", () => {
    it("offers anomaly detection and the comparisons for a measure with a previous period", () => {
        expect(operatorIds(revenueComparedWithPreviousPeriod(), true)).toEqual([
            ...ids(COMPARISON_OPERATOR_OPTIONS),
            ...ids(ANOMALY_DETECTION_OPERATOR_OPTIONS),
            ...ids(RELATIVE_CHANGE_OPERATOR_OPTIONS),
            ...ids(RELATIVE_DIFFERENCE_OPERATOR_OPTIONS),
        ]);
    });

    it("keeps anomaly detection but offers no comparison when the comparisons are not offered", () => {
        expect(operatorIds(revenueComparedWithPreviousPeriod(false), true)).toEqual([
            ...ids(COMPARISON_OPERATOR_OPTIONS),
            ...ids(ANOMALY_DETECTION_OPERATOR_OPTIONS),
        ]);
    });

    it("offers only the plain conditions when anomaly detection is off and the comparisons are not offered", () => {
        expect(operatorIds(revenueComparedWithPreviousPeriod(false), false)).toEqual(
            ids(COMPARISON_OPERATOR_OPTIONS),
        );
    });
});
