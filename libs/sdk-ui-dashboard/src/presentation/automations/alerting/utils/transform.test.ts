// (C) 2019-2026 GoodData Corporation

// @vitest-environment node

import { describe, expect, it } from "vitest";

import {
    type IAutomationAlertCondition,
    type IAutomationAlertRelativeCondition,
    type IAutomationAlertTrigger,
    type IAutomationAnomalyDetectionCondition,
    type IAutomationMetadataObject,
    type IAutomationMetadataObjectDefinition,
    type ICatalogDateDataset,
    type IDataSetMetadataObject,
    type IInsight,
    idRef,
    newArbitraryAttributeFilter,
    newAttribute,
    newInsightDefinition,
    newMatchAttributeFilter,
    newMeasure,
    newMeasureValueFilter,
    newPopMeasure,
    newPreviousPeriodMeasure,
} from "@gooddata/sdk-model";
import { createIntlMock } from "@gooddata/sdk-ui-ext/internal";

import {
    type AlertAttribute,
    type AlertMetric,
    type AlertMetricComparator,
    AlertMetricComparatorType,
} from "../types.js";

import {
    getAlertAiOperator,
    getAlertAttribute,
    getAlertCompareOperator,
    getAlertComparison,
    getAlertFilters,
    getAlertGranularity,
    getAlertMeasure,
    getAlertRelativeOperator,
    getAlertSensitivity,
    getAlertThreshold,
    getDescription,
    getSelectedCatalogAttributeValue,
    getSubtitle,
    getValueSuffix,
} from "./getters.js";
import {
    isAlertValueDefined,
    isAnomalyDetection,
    isChangeOperator,
    isChangeOrDifferenceOperator,
    isDifferenceOperator,
} from "./guards.js";
import { getSupportedInsightMeasuresByInsight } from "./items.js";
import {
    ensureAlertTriggerInterval,
    transformAlertByAnomalyDetection,
    transformAlertByAttribute,
    transformAlertByComparisonOperator,
    transformAlertByDestination,
    transformAlertByGranularity,
    transformAlertByMetric,
    transformAlertByRelativeOperator,
    transformAlertBySensitivity,
    transformAlertByValue,
    transformAlertExecutionByMetric,
} from "./transformation.js";

describe("alert transforms", () => {
    const mockIntl = createIntlMock();

    const base: IAutomationMetadataObject = {
        id: "alertId",
        title: "alertTitle",
        description: "alertDescription",
        exportDefinitions: [],
        notificationChannel: "notificationChannelId",
        metadata: {},
        type: "automation",
        production: true,
        deprecated: false,
        unlisted: false,
        ref: {
            uri: "alertUri",
            type: "automation",
            identifier: "alertId",
        },
        uri: "alertUri",
    };

    const baseComparison: IAutomationMetadataObject = {
        ...base,
        alert: {
            condition: {
                type: "comparison",
                left: {
                    id: "",
                },
                right: 0,
                operator: "GREATER_THAN_OR_EQUAL_TO",
            },
            execution: {
                filters: [],
                measures: [],
                auxMeasures: [],
                attributes: [],
            },
            trigger: {
                state: "ACTIVE",
                mode: "ALWAYS",
            },
        },
    };
    const baseRelative: IAutomationMetadataObject = {
        ...base,
        alert: {
            condition: {
                type: "relative",
                operator: "INCREASES_BY",
                measure: {
                    operator: "CHANGE",
                    left: {
                        id: "",
                    },
                    right: {
                        id: "",
                    },
                },
                threshold: 0,
            },
            execution: {
                filters: [],
                measures: [],
                auxMeasures: [],
                attributes: [],
            },
            trigger: {
                state: "ACTIVE",
                mode: "ALWAYS",
            },
        },
    };
    const baseRelativeWithFilter: IAutomationMetadataObject = {
        ...base,
        alert: {
            condition: {
                type: "relative",
                operator: "INCREASES_BY",
                measure: {
                    operator: "CHANGE",
                    left: {
                        id: "",
                    },
                    right: {
                        id: "",
                    },
                },
                threshold: 0,
            },
            execution: {
                filters: [
                    {
                        relativeDateFilter: {
                            dataSet: {
                                identifier: "date",
                                type: "dataSet",
                            },
                            from: 0,
                            granularity: "GDC.time.quarter",
                            localIdentifier: "relativeDateFilter_date_GDC.time.quarter",
                            to: 0,
                        },
                    },
                ],
                measures: [],
                auxMeasures: [],
                attributes: [],
            },
            trigger: {
                state: "ACTIVE",
                mode: "ALWAYS",
            },
        },
        metadata: {
            filters: ["relativeDateFilter_date_GDC.time.quarter"],
        },
    };
    const baseRelativeWithUserFilter: IAutomationMetadataObject = {
        ...base,
        alert: {
            condition: {
                type: "relative",
                operator: "INCREASES_BY",
                measure: {
                    operator: "CHANGE",
                    left: {
                        id: "",
                    },
                    right: {
                        id: "",
                    },
                },
                threshold: 0,
            },
            execution: {
                filters: [
                    {
                        relativeDateFilter: {
                            dataSet: {
                                identifier: "date",
                                type: "dataSet",
                            },
                            from: -2,
                            granularity: "GDC.time.year",
                            to: 2,
                        },
                    },
                ],
                measures: [],
                auxMeasures: [],
                attributes: [],
            },
            trigger: {
                state: "ACTIVE",
                mode: "ALWAYS",
            },
        },
        metadata: {
            filters: ["relativeDateFilter_date_GDC.time.quarter"],
        },
    };

    const baseAllAttribute: IAutomationMetadataObject = {
        ...base,
        alert: {
            condition: {
                type: "comparison",
                left: {
                    id: "",
                },
                right: 0,
                operator: "GREATER_THAN_OR_EQUAL_TO",
            },
            execution: {
                filters: [
                    {
                        negativeAttributeFilter: {
                            displayForm: {
                                localIdentifier: "attr-region",
                            },
                            notIn: {
                                values: [],
                            },
                        },
                    },
                    {
                        absoluteDateFilter: {
                            dataSet: {
                                type: "dataSet",
                                identifier: "dateDataSet",
                            },
                            from: "2019-01-01",
                            to: "2019-12-31",
                        },
                    },
                ],
                measures: [],
                auxMeasures: [],
                attributes: [
                    {
                        attribute: {
                            localIdentifier: "attr-region",
                            displayForm: {
                                type: "displayForm",
                                identifier: "region",
                            },
                        },
                    },
                ],
            },
            trigger: {
                state: "ACTIVE",
                mode: "ALWAYS",
            },
        },
    };
    const baseValueAttribute: IAutomationMetadataObject = {
        ...base,
        alert: {
            condition: {
                type: "comparison",
                left: {
                    id: "",
                },
                right: 0,
                operator: "GREATER_THAN_OR_EQUAL_TO",
            },
            execution: {
                filters: [
                    {
                        positiveAttributeFilter: {
                            displayForm: {
                                localIdentifier: "attr-type",
                            },
                            in: {
                                values: ["Social"],
                            },
                        },
                    },
                    {
                        absoluteDateFilter: {
                            dataSet: {
                                type: "dataSet",
                                identifier: "dateDataSet",
                            },
                            from: "2019-01-01",
                            to: "2019-12-31",
                        },
                    },
                ],
                measures: [],
                auxMeasures: [],
                attributes: [
                    {
                        attribute: {
                            localIdentifier: "attr-type",
                            displayForm: {
                                type: "displayForm",
                                identifier: "type",
                            },
                        },
                    },
                ],
            },
            trigger: {
                state: "ACTIVE",
                mode: "ALWAYS",
            },
        },
    };

    const baseAnomalyDetection: IAutomationMetadataObject = {
        ...base,
        alert: {
            condition: {
                type: "anomalyDetection",
                measure: {
                    id: "",
                },
                sensitivity: "MEDIUM",
                granularity: "WEEK",
                dataset: {
                    type: "dataSet",
                    identifier: "date",
                },
            },
            execution: {
                filters: [],
                measures: [],
                auxMeasures: [],
                attributes: [],
            },
            trigger: {
                state: "ACTIVE",
                mode: "ALWAYS",
            },
        },
    };

    const simpleMetric1: AlertMetric = {
        measure: {
            measure: {
                localIdentifier: "localMetric1",
                title: "metric1",
                definition: {
                    measureDefinition: {
                        filters: [],
                        item: {
                            type: "measure",
                            identifier: "simple_metric_1",
                        },
                    },
                },
            },
        },
        isPrimary: true,
        comparators: [],
    };
    const simpleMetric2: AlertMetric = {
        measure: {
            measure: {
                localIdentifier: "localMetric2",
                title: "metric1",
                definition: {
                    measureDefinition: {
                        filters: [],
                        item: {
                            type: "measure",
                            identifier: "simple_metric_1",
                        },
                    },
                },
            },
        },
        isPrimary: true,
        comparators: [],
    };
    const arithmeticMetric1: AlertMetric = {
        measure: {
            measure: {
                localIdentifier: "localArtMetric1",
                title: "metricArt",
                definition: {
                    arithmeticMeasure: {
                        measureIdentifiers: ["localMetric1", "localMetric2"],
                        operator: "sum",
                    },
                },
            },
        },
        isPrimary: true,
        comparators: [],
    };
    const previousPeriodMetric: AlertMetric = {
        measure: {
            measure: {
                localIdentifier: "localPPMetric1",
                title: "metric2",
                format: "#,##0.00",
                definition: {
                    measureDefinition: {
                        filters: [],
                        item: {
                            type: "measure",
                            identifier: "simple_metric_2",
                        },
                    },
                },
            },
        },
        isPrimary: true,
        comparators: [
            {
                comparator: AlertMetricComparatorType.PreviousPeriod,
                isPrimary: false,
                measure: {
                    measure: {
                        localIdentifier: "localMetric_pp_1",
                        title: "metric_pp_1",
                        definition: {
                            previousPeriodMeasure: {
                                measureIdentifier: "localMetric2",
                                dateDataSets: [{ dataSet: { uri: "dateDataSetUri" }, periodsAgo: 1 }],
                            },
                        },
                    },
                },
                dataset: {
                    type: "dataSet",
                    id: "date",
                    title: "date",
                    uri: "date",
                    description: "",
                    production: true,
                    deprecated: false,
                    unlisted: false,
                    ref: {
                        identifier: "date",
                        type: "dataSet",
                    },
                },
            },
        ],
    };
    const previousPeriodMetric1: AlertMetric = {
        measure: {
            measure: {
                localIdentifier: "localPPMetric2",
                title: "metric2",
                format: "#,##0.00",
                definition: {
                    measureDefinition: {
                        filters: [],
                        item: {
                            type: "measure",
                            identifier: "simple_metric_2",
                        },
                    },
                },
            },
        },
        isPrimary: false,
        comparators: [
            {
                comparator: AlertMetricComparatorType.PreviousPeriod,
                isPrimary: true,
                measure: {
                    measure: {
                        localIdentifier: "localMetric_pp_1",
                        title: "metric_pp_1",
                        definition: {
                            previousPeriodMeasure: {
                                measureIdentifier: "localPPMetric2",
                                dateDataSets: [{ dataSet: { uri: "dateDataSetUri" }, periodsAgo: 1 }],
                            },
                        },
                    },
                },
            },
        ],
    };
    const previousPeriodMetric2: AlertMetric = {
        measure: {
            measure: {
                localIdentifier: "localPPMetric2",
                title: "metric2",
                format: "#,##0.00",
                definition: {
                    measureDefinition: {
                        filters: [],
                        item: {
                            type: "measure",
                            identifier: "simple_metric_2",
                        },
                    },
                },
            },
        },
        isPrimary: true,
        comparators: [
            {
                comparator: AlertMetricComparatorType.PreviousPeriod,
                isPrimary: true,
                measure: {
                    measure: {
                        localIdentifier: "localMetric_pp_1",
                        title: "metric_pp_1",
                        definition: {
                            previousPeriodMeasure: {
                                measureIdentifier: "localPPMetric2",
                                dateDataSets: [{ dataSet: { uri: "dateDataSetUri" }, periodsAgo: 1 }],
                            },
                        },
                    },
                },
            },
        ],
    };

    const previousPeriodMetric3: AlertMetric = {
        measure: {
            measure: {
                localIdentifier: "localPPMetric1",
                title: "metric2",
                format: "#,##0.00",
                definition: {
                    measureDefinition: {
                        filters: [],
                        item: {
                            type: "measure",
                            identifier: "simple_metric_2",
                        },
                    },
                },
            },
        },
        isPrimary: true,
        comparators: [
            {
                comparator: AlertMetricComparatorType.PreviousPeriod,
                isPrimary: false,
                measure: {
                    measure: {
                        localIdentifier: "localMetric_pp_1",
                        title: "metric_pp_1",
                        definition: {
                            previousPeriodMeasure: {
                                measureIdentifier: "localPPMetric1",
                                dateDataSets: [{ dataSet: { uri: "dateDataSetUri" }, periodsAgo: 1 }],
                            },
                        },
                    },
                },
                dataset: {
                    type: "dataSet",
                    id: "date",
                    title: "date",
                    uri: "date",
                    description: "",
                    production: true,
                    deprecated: false,
                    unlisted: false,
                    ref: {
                        identifier: "date",
                        type: "dataSet",
                    },
                },
                granularity: "GDC.time.date",
            },
        ],
    };

    const allMetrics = [
        simpleMetric1,
        previousPeriodMetric,
        previousPeriodMetric1,
        simpleMetric2,
        arithmeticMetric1,
    ];

    const attrRegion: AlertAttribute = {
        attribute: {
            attribute: {
                localIdentifier: "attr-region",
                displayForm: {
                    type: "displayForm",
                    identifier: "region",
                },
                showAllValues: false,
            },
        },
        type: "attribute",
    };

    const attrType: AlertAttribute = {
        attribute: {
            attribute: {
                localIdentifier: "attr-type",
                displayForm: {
                    type: "displayForm",
                    identifier: "type",
                },
            },
        },
        type: "attribute",
    };

    const allAttributes = [attrRegion, attrType];

    describe("transformAlertByMetric", () => {
        it("transformAlertByMetric, comparison and provide simple metric", () => {
            const res = transformAlertByMetric(allMetrics, baseComparison, simpleMetric1);
            expect(res).toEqual({
                ...baseComparison,
                title: "alertTitle",
                alert: {
                    ...baseComparison.alert,
                    condition: {
                        ...baseComparison.alert?.condition,
                        left: {
                            format: "#,##0.00",
                            id: "localMetric1",
                            title: "metric1",
                        },
                    },
                    execution: {
                        ...baseComparison.alert?.execution,
                        measures: [simpleMetric1.measure],
                    },
                },
            });
        });

        it("transformAlertByMetric, comparison and provide previous period metric", () => {
            const res = transformAlertByMetric(allMetrics, baseComparison, previousPeriodMetric);
            expect(res).toEqual({
                ...baseComparison,
                title: "alertTitle",
                alert: {
                    ...baseComparison.alert,
                    condition: {
                        ...baseComparison.alert?.condition,
                        left: {
                            format: "#,##0.00",
                            id: "localPPMetric1",
                            title: "metric2",
                        },
                    },
                    execution: {
                        ...baseComparison.alert?.execution,
                        measures: [previousPeriodMetric.measure],
                    },
                },
            });
        });

        it("transformAlertByMetric, relative and provide simple metric, reset operator dut to condition type change", () => {
            const res = transformAlertByMetric(allMetrics, baseRelative, simpleMetric1);
            expect(res).toEqual({
                ...baseComparison,
                title: "alertTitle",
                alert: {
                    ...baseComparison.alert,
                    condition: {
                        ...baseComparison.alert?.condition,
                        operator: "GREATER_THAN",
                        left: {
                            format: "#,##0.00",
                            id: "localMetric1",
                            title: "metric1",
                        },
                    },
                    execution: {
                        ...baseComparison.alert?.execution,
                        measures: [simpleMetric1.measure],
                    },
                },
            });
        });

        it("transformAlertByMetric, relative and provide comparison metric, relative isSecondary", () => {
            const res = transformAlertByMetric(allMetrics, baseRelative, previousPeriodMetric);
            expect(res).toEqual({
                ...baseRelative,
                title: "alertTitle",
                alert: {
                    ...baseRelative.alert,
                    condition: {
                        ...baseRelative.alert?.condition,
                        measure: {
                            operator: "CHANGE",
                            left: {
                                format: "#,##0.00",
                                id: "localPPMetric1",
                                title: "metric2",
                            },
                            right: {
                                format: "#,##0.00",
                                id: "localMetric_pp_1",
                                title: "metric_pp_1",
                            },
                        },
                    },
                    execution: {
                        ...baseRelative.alert?.execution,
                        measures: [previousPeriodMetric.measure, previousPeriodMetric.comparators[0].measure],
                    },
                },
            });
        });

        it("transformAlertByMetric, relative and a comparison metric whose comparisons are not offered, falls back to a plain condition", () => {
            const res = transformAlertByMetric(allMetrics, baseRelative, {
                ...previousPeriodMetric,
                comparisonsOffered: false,
            });
            expect(res.alert?.condition.type).toBe("comparison");
            expect(res.alert?.execution.measures).toEqual([previousPeriodMetric.measure]);
        });

        it("transformAlertByMetric, relative and provide comparison metric, relative isPrimary", () => {
            const res = transformAlertByMetric(allMetrics, baseRelative, previousPeriodMetric1);
            expect(res).toEqual({
                ...baseRelative,
                title: "alertTitle",
                alert: {
                    ...baseRelative.alert,
                    condition: {
                        ...baseRelative.alert?.condition,
                        measure: {
                            operator: "CHANGE",
                            left: {
                                format: "#,##0.00",
                                id: "localMetric_pp_1",
                                title: "metric_pp_1",
                            },
                            right: {
                                format: "#,##0.00",
                                id: "localPPMetric2",
                                title: "metric2",
                            },
                        },
                    },
                    execution: {
                        ...baseRelative.alert?.execution,
                        measures: [
                            previousPeriodMetric1.measure,
                            previousPeriodMetric1.comparators[0].measure,
                        ],
                    },
                },
            });
        });

        it("transformAlertByMetric, relative and provide comparison metric, normal and relative are isPrimary", () => {
            const res = transformAlertByMetric(allMetrics, baseRelative, previousPeriodMetric2);
            expect(res).toEqual({
                ...baseRelative,
                title: "alertTitle",
                alert: {
                    ...baseRelative.alert,
                    condition: {
                        ...baseRelative.alert?.condition,
                        measure: {
                            operator: "CHANGE",
                            left: {
                                format: "#,##0.00",
                                id: "localPPMetric2",
                                title: "metric2",
                            },
                            right: {
                                format: "#,##0.00",
                                id: "localMetric_pp_1",
                                title: "metric_pp_1",
                            },
                        },
                    },
                    execution: {
                        ...baseRelative.alert?.execution,
                        measures: [
                            previousPeriodMetric2.measure,
                            previousPeriodMetric2.comparators[0].measure,
                        ],
                    },
                },
            });
        });

        it("transformAlertByMetric, comparison with arithmetic metric", () => {
            const res = transformAlertByMetric(allMetrics, baseComparison, arithmeticMetric1);
            expect(res).toEqual({
                ...baseComparison,
                title: "alertTitle",
                alert: {
                    ...baseComparison.alert,
                    condition: {
                        ...baseComparison.alert?.condition,
                        left: {
                            format: "#,##0.00",
                            id: "localArtMetric1",
                            title: "metricArt",
                        },
                    },
                    execution: {
                        ...baseComparison.alert?.execution,
                        measures: [arithmeticMetric1.measure],
                        auxMeasures: [simpleMetric1.measure, simpleMetric2.measure],
                    },
                },
            });
        });

        function metricWithPeriodComparators(localIdentifier: string): AlertMetric {
            const dataset = previousPeriodMetric.comparators[0].dataset;
            return {
                measure: newMeasure("simple_metric_1", (m) => m.localId(localIdentifier)),
                isPrimary: true,
                comparators: [
                    {
                        comparator: AlertMetricComparatorType.PreviousPeriod,
                        isPrimary: false,
                        measure: newPreviousPeriodMeasure(
                            localIdentifier,
                            [{ dataSet: idRef("date", "dataSet"), periodsAgo: 1 }],
                            (m) => m.localId(`${localIdentifier}_previous_period_GDC.time.month`),
                        ),
                        dataset,
                        granularity: "GDC.time.month",
                    },
                    {
                        comparator: AlertMetricComparatorType.SamePeriodPreviousYear,
                        isPrimary: false,
                        measure: newPopMeasure(localIdentifier, idRef("date.year", "attribute"), (m) =>
                            m.localId(`${localIdentifier}_pop_GDC.time.month`),
                        ),
                        dataset,
                        granularity: "GDC.time.month",
                    },
                ],
            };
        }

        it("transformAlertByMetric, relative with the same metric keeps the alert's comparator", () => {
            const metric = metricWithPeriodComparators("localMetric1");
            const alert = transformAlertByRelativeOperator(
                [metric],
                baseRelative,
                metric,
                "INCREASES_BY",
                "CHANGE",
                undefined,
                AlertMetricComparatorType.SamePeriodPreviousYear,
                "GDC.time.month",
            );

            const res = transformAlertByMetric([metric], alert, metric);

            expect(getAlertComparison(metric, res.alert)).toBe(metric.comparators[1]);
            expect(res).toEqual(alert);
        });

        it("transformAlertByMetric, relative with another metric uses that metric's first comparator", () => {
            const metric = metricWithPeriodComparators("localMetric1");
            const otherMetric = metricWithPeriodComparators("localMetric2");
            const alert = transformAlertByRelativeOperator(
                [metric, otherMetric],
                baseRelative,
                metric,
                "INCREASES_BY",
                "CHANGE",
                undefined,
                AlertMetricComparatorType.SamePeriodPreviousYear,
                "GDC.time.month",
            );

            const res = transformAlertByMetric([metric, otherMetric], alert, otherMetric);

            expect(getAlertComparison(otherMetric, res.alert)).toBe(otherMetric.comparators[0]);
        });
    });

    describe("transformAlertByValue", () => {
        it("transformAlertByValue, comparison value", () => {
            const res = transformAlertByValue(baseComparison, 25);
            expect(res).toEqual({
                ...baseComparison,
                alert: {
                    ...baseComparison.alert,
                    condition: {
                        ...baseComparison.alert?.condition,
                        right: 25,
                    },
                },
            });
        });

        it("transformAlertByValue, relative value", () => {
            const res = transformAlertByValue(baseRelative, 25);
            expect(res).toEqual({
                ...baseRelative,
                alert: {
                    ...baseRelative.alert,
                    condition: {
                        ...baseRelative.alert?.condition,
                        threshold: 25,
                    },
                },
            });
        });

        it("transformAlertByValue, anomaly detection value", () => {
            const res = transformAlertByValue(baseAnomalyDetection, 25);
            expect(res).toEqual({
                ...baseAnomalyDetection,
            });
        });
    });

    describe("transformAlertByDestination", () => {
        it("transformAlertByDestination, comparison value", () => {
            const res = transformAlertByDestination(baseComparison, "channel_1");
            expect(res).toEqual({
                ...baseComparison,
                notificationChannel: "channel_1",
            });
        });

        it("transformAlertByDestination, relative value", () => {
            const res = transformAlertByDestination(baseRelative, "channel_1");
            expect(res).toEqual({
                ...baseRelative,
                notificationChannel: "channel_1",
            });
        });
    });

    describe("transformAlertByComparisonOperator", () => {
        it("transformAlertByComparisonOperator, comparison value", () => {
            const res = transformAlertByComparisonOperator(
                allMetrics,
                baseComparison,
                simpleMetric1,
                "LESS_THAN",
            );
            expect(res).toEqual({
                ...baseComparison,
                alert: {
                    ...baseComparison.alert,
                    condition: {
                        ...baseComparison.alert?.condition,
                        operator: "LESS_THAN",
                    },
                    execution: {
                        ...baseComparison.alert?.execution,
                        measures: [simpleMetric1.measure],
                    },
                },
            });
        });

        it("transformAlertByComparisonOperator, relative value", () => {
            const res = transformAlertByComparisonOperator(
                allMetrics,
                baseRelative,
                simpleMetric1,
                "LESS_THAN",
            );
            expect(res).toEqual({
                ...baseComparison,
                alert: {
                    ...baseComparison.alert,
                    condition: {
                        ...baseComparison.alert?.condition,
                        operator: "LESS_THAN",
                    },
                    execution: {
                        ...baseComparison.alert?.execution,
                        measures: [simpleMetric1.measure],
                    },
                },
            });
        });
    });

    describe("transformAlertByRelativeOperator", () => {
        it("transformAlertByRelativeOperator, comparison value", () => {
            const res = transformAlertByRelativeOperator(
                allMetrics,
                baseComparison,
                previousPeriodMetric,
                "CHANGES_BY",
                "DIFFERENCE",
            );
            const cond = baseRelative.alert?.condition as IAutomationAlertRelativeCondition;
            expect(res).toEqual({
                ...baseRelative,
                alert: {
                    ...baseRelative.alert,
                    condition: {
                        ...cond,
                        operator: "CHANGES_BY",
                        measure: {
                            ...cond.measure,
                            operator: "DIFFERENCE",
                            left: {
                                format: "#,##0.00",
                                id: "localPPMetric1",
                                title: "metric2",
                            },
                            right: {
                                format: "#,##0.00",
                                id: "localMetric_pp_1",
                                title: "metric_pp_1",
                            },
                        },
                    },
                    execution: {
                        ...baseRelative.alert?.execution,
                        measures: [previousPeriodMetric.measure, previousPeriodMetric.comparators[0].measure],
                    },
                },
            });
        });

        it("transformAlertByRelativeOperator, relative value", () => {
            const res = transformAlertByRelativeOperator(
                allMetrics,
                baseRelative,
                previousPeriodMetric,
                "CHANGES_BY",
                "DIFFERENCE",
            );
            const cond = baseRelative.alert?.condition as IAutomationAlertRelativeCondition;
            expect(res).toEqual({
                ...baseRelative,
                alert: {
                    ...baseRelative.alert,
                    condition: {
                        ...cond,
                        operator: "CHANGES_BY",
                        measure: {
                            ...cond.measure,
                            operator: "DIFFERENCE",
                            left: {
                                format: "#,##0.00",
                                id: "localPPMetric1",
                                title: "metric2",
                            },
                            right: {
                                format: "#,##0.00",
                                id: "localMetric_pp_1",
                                title: "metric_pp_1",
                            },
                        },
                    },
                    execution: {
                        ...baseRelative.alert?.execution,
                        measures: [previousPeriodMetric.measure, previousPeriodMetric.comparators[0].measure],
                    },
                },
            });
        });

        it("transformAlertByRelativeOperator, uses comparator matching selected granularity", () => {
            const metricWithMultipleGranularities: AlertMetric = {
                ...previousPeriodMetric,
                comparators: [
                    {
                        ...previousPeriodMetric.comparators[0],
                        measure: {
                            ...previousPeriodMetric.comparators[0].measure,
                            measure: {
                                ...previousPeriodMetric.comparators[0].measure.measure,
                                localIdentifier: "localMetric_pp_week",
                            },
                        },
                        granularity: "GDC.time.week",
                    },
                    {
                        ...previousPeriodMetric.comparators[0],
                        measure: {
                            ...previousPeriodMetric.comparators[0].measure,
                            measure: {
                                ...previousPeriodMetric.comparators[0].measure.measure,
                                localIdentifier: "localMetric_pp_year",
                            },
                        },
                        granularity: "GDC.time.year",
                    },
                ],
            };

            const res = transformAlertByRelativeOperator(
                [metricWithMultipleGranularities],
                baseRelative,
                metricWithMultipleGranularities,
                "CHANGES_BY",
                "DIFFERENCE",
                undefined,
                AlertMetricComparatorType.PreviousPeriod,
                "GDC.time.year",
            );

            expect((res.alert?.condition as IAutomationAlertRelativeCondition)?.measure.right.id).toBe(
                "localMetric_pp_year",
            );
            expect(res.alert?.execution.measures.map((m) => m.measure.localIdentifier)).toEqual([
                "localPPMetric1",
                "localMetric_pp_year",
            ]);
        });

        it("transformAlertByRelativeOperator, anomaly detection value", () => {
            const res = transformAlertByRelativeOperator(
                allMetrics,
                baseAnomalyDetection,
                previousPeriodMetric,
                "CHANGES_BY",
                "DIFFERENCE",
            );
            const cond = baseRelative.alert?.condition as IAutomationAlertRelativeCondition;
            expect(res).toEqual({
                ...baseRelative,
                alert: {
                    ...baseRelative.alert,
                    condition: {
                        ...cond,
                        operator: "CHANGES_BY",
                        measure: {
                            ...cond.measure,
                            operator: "DIFFERENCE",
                            left: {
                                format: "#,##0.00",
                                id: "localPPMetric1",
                                title: "metric2",
                            },
                            right: {
                                format: "#,##0.00",
                                id: "localMetric_pp_1",
                                title: "metric_pp_1",
                            },
                        },
                        threshold: undefined,
                    },
                    execution: {
                        ...baseRelative.alert?.execution,
                        measures: [previousPeriodMetric.measure, previousPeriodMetric.comparators[0].measure],
                    },
                },
            });
        });
    });

    describe("transformAlertByAnomalyDetection", () => {
        it("transformAlertByAnomalyDetection, comparison value", () => {
            const res = transformAlertByAnomalyDetection(allMetrics, baseComparison, previousPeriodMetric);
            const cond = baseAnomalyDetection.alert?.condition as IAutomationAnomalyDetectionCondition;
            expect(res).toEqual({
                ...baseAnomalyDetection,
                alert: {
                    ...baseAnomalyDetection.alert,
                    condition: {
                        ...cond,
                    },
                    execution: {
                        ...baseRelative.alert?.execution,
                        measures: [previousPeriodMetric.measure],
                    },
                },
                metadata: {
                    filters: undefined,
                    originalSchedule: undefined,
                },
                schedule: {
                    cron: "0 0 0 * * 1",
                    timezone: undefined,
                },
            });
        });

        it("transformAlertByAnomalyDetection, relative value", () => {
            const res = transformAlertByAnomalyDetection(allMetrics, baseRelative, previousPeriodMetric);
            const cond = baseAnomalyDetection.alert?.condition as IAutomationAnomalyDetectionCondition;
            expect(res).toEqual({
                ...baseAnomalyDetection,
                alert: {
                    ...baseAnomalyDetection.alert,
                    condition: {
                        ...cond,
                    },
                    execution: {
                        ...baseRelative.alert?.execution,
                        measures: [previousPeriodMetric.measure],
                    },
                },
                metadata: {
                    filters: undefined,
                    originalSchedule: undefined,
                },
                schedule: {
                    cron: "0 0 0 * * 1",
                    timezone: undefined,
                },
            });
        });

        it("transformAlertByAnomalyDetection, anomaly detection value", () => {
            const res = transformAlertByAnomalyDetection(
                allMetrics,
                baseAnomalyDetection,
                previousPeriodMetric,
            );
            expect(res).toEqual({
                ...baseAnomalyDetection,
                alert: {
                    ...baseAnomalyDetection.alert,
                    execution: {
                        ...baseAnomalyDetection.alert?.execution,
                        measures: [previousPeriodMetric.measure],
                    },
                },
                metadata: {
                    filters: undefined,
                    originalSchedule: undefined,
                },
                schedule: {
                    cron: "0 0 0 * * 1",
                    timezone: undefined,
                },
            });
        });

        it("transformAlertByAnomalyDetection, anomaly detection value, updated cron, save original, return back", () => {
            const res = transformAlertByAnomalyDetection(
                allMetrics,
                {
                    ...baseAnomalyDetection,
                    schedule: {
                        cron: "6 * * */3 1",
                        cronDescription: "This is description",
                        timezone: "UTC",
                    },
                },
                previousPeriodMetric,
            );
            expect(res).toEqual({
                ...baseAnomalyDetection,
                alert: {
                    ...baseAnomalyDetection.alert,
                    execution: {
                        ...baseAnomalyDetection.alert?.execution,
                        measures: [previousPeriodMetric.measure],
                    },
                },
                metadata: {
                    filters: undefined,
                    originalSchedule: {
                        cron: "6 * * */3 1",
                        cronDescription: "This is description",
                        timezone: "UTC",
                    },
                },
                schedule: {
                    cron: "0 0 0 * * 1",
                    timezone: undefined,
                },
            });

            const res1 = transformAlertByRelativeOperator(
                allMetrics,
                res,
                previousPeriodMetric,
                "INCREASES_BY",
                "CHANGE",
            );
            expect(res1).toEqual({
                ...baseRelative,
                alert: {
                    ...baseRelative.alert,
                    condition: {
                        ...baseRelative.alert?.condition,
                        operator: "INCREASES_BY",
                        measure: {
                            // oxlint-disable-next-line no-unsafe-optional-chaining
                            ...(baseRelative.alert?.condition as IAutomationAlertRelativeCondition).measure,
                            left: {
                                format: "#,##0.00",
                                id: "localPPMetric1",
                                title: "metric2",
                            },
                            right: {
                                format: "#,##0.00",
                                id: "localMetric_pp_1",
                                title: "metric_pp_1",
                            },
                        },
                        threshold: undefined,
                    },
                    execution: {
                        ...baseRelative.alert?.execution,
                        measures: [previousPeriodMetric.measure, previousPeriodMetric.comparators[0].measure],
                    },
                },
                metadata: {
                    filters: undefined,
                    originalSchedule: undefined,
                },
                schedule: {
                    cron: "6 * * */3 1",
                    cronDescription: "This is description",
                    timezone: "UTC",
                },
            });
        });

        it("transformAlertByAnomalyDetection, anomaly detection value, change trigger type", () => {
            const res = transformAlertByAnomalyDetection(
                allMetrics,
                baseAnomalyDetection,
                previousPeriodMetric,
                undefined,
                undefined,
                true,
            );
            expect(res).toEqual({
                ...baseAnomalyDetection,
                alert: {
                    ...baseAnomalyDetection.alert,
                    execution: {
                        ...baseAnomalyDetection.alert?.execution,
                        measures: [previousPeriodMetric.measure],
                    },
                    trigger: {
                        interval: "WEEK",
                        mode: "ONCE_PER_INTERVAL",
                        state: "ACTIVE",
                    },
                },
                metadata: {
                    filters: undefined,
                    originalSchedule: undefined,
                },
                schedule: {
                    cron: "0 0 0 * * 1",
                    timezone: undefined,
                },
            });
        });

        it("transformAlertByAnomalyDetection, comparison value, different granularity", () => {
            const res = transformAlertByAnomalyDetection(allMetrics, baseComparison, previousPeriodMetric3);
            const cond = baseAnomalyDetection.alert?.condition as IAutomationAnomalyDetectionCondition;
            expect(res).toEqual({
                ...baseAnomalyDetection,
                alert: {
                    ...baseAnomalyDetection.alert,
                    condition: {
                        ...cond,
                        granularity: "DAY",
                    },
                    execution: {
                        ...baseRelative.alert?.execution,
                        measures: [previousPeriodMetric.measure],
                    },
                },
                metadata: {
                    filters: undefined,
                    originalSchedule: undefined,
                },
                schedule: {
                    cron: "0 0 0 * * *",
                    timezone: undefined,
                },
            });
        });
    });

    describe("transformAlertBySensitivity", () => {
        it("anomaly detection change sensitivity", () => {
            const res = transformAlertBySensitivity(baseAnomalyDetection, "LOW");
            expect(res).toEqual({
                ...baseAnomalyDetection,
                alert: {
                    ...baseAnomalyDetection.alert,
                    condition: {
                        ...baseAnomalyDetection.alert?.condition,
                        sensitivity: "LOW",
                    },
                },
            });
        });

        it("relative change sensitivity", () => {
            const res = transformAlertBySensitivity(baseRelative, "LOW");
            expect(res).toEqual({
                ...baseRelative,
            });
        });
    });

    describe("transformAlertByGranularity", () => {
        it("anomaly detection change granularity", () => {
            const res = transformAlertByGranularity(
                allMetrics,
                baseAnomalyDetection,
                previousPeriodMetric,
                "QUARTER",
            );
            expect(res).toEqual({
                ...baseAnomalyDetection,
                alert: {
                    ...baseAnomalyDetection.alert,
                    condition: {
                        ...baseAnomalyDetection.alert?.condition,
                        granularity: "QUARTER",
                    },
                    execution: {
                        ...baseAnomalyDetection.alert?.execution,
                        measures: [previousPeriodMetric.measure],
                    },
                },
                schedule: {
                    cron: "0 0 0 1 */3 *",
                },
            });
        });

        it("relative change granularity", () => {
            const res = transformAlertByGranularity(
                allMetrics,
                baseAnomalyDetection,
                previousPeriodMetric,
                "QUARTER",
            );
            expect(res).toEqual({
                ...baseAnomalyDetection,
                alert: {
                    ...baseAnomalyDetection.alert,
                    condition: {
                        ...baseAnomalyDetection.alert?.condition,
                        granularity: "QUARTER",
                    },
                    execution: {
                        ...baseAnomalyDetection.alert?.execution,
                        measures: [previousPeriodMetric.measure],
                    },
                },
                schedule: {
                    cron: "0 0 0 1 */3 *",
                },
            });
        });
    });

    describe("transformAlertByAttribute", () => {
        it("empty attribute", () => {
            const res = transformAlertByAttribute(allAttributes, baseComparison, undefined, undefined);
            expect(res).toEqual(baseComparison);
        });

        it("attribute with all values", () => {
            const res = transformAlertByAttribute(allAttributes, baseComparison, attrRegion, undefined);
            expect(res).toEqual({
                ...baseComparison,
                alert: {
                    ...baseComparison.alert,
                    execution: {
                        ...baseComparison.alert?.execution,
                        attributes: [attrRegion.attribute],
                        filters: [
                            {
                                negativeAttributeFilter: {
                                    displayForm: {
                                        localIdentifier: "attr-region",
                                    },
                                    notIn: {
                                        values: [],
                                    },
                                },
                            },
                        ],
                    },
                },
            });
        });

        it("attribute with defined value", () => {
            const res = transformAlertByAttribute(allAttributes, baseComparison, attrRegion, {
                name: "America",
                value: "America",
                title: "America",
            });
            expect(res).toEqual({
                ...baseComparison,
                alert: {
                    ...baseComparison.alert,
                    execution: {
                        ...baseComparison.alert?.execution,
                        attributes: [attrRegion.attribute],
                        filters: [
                            {
                                positiveAttributeFilter: {
                                    displayForm: {
                                        localIdentifier: "attr-region",
                                    },
                                    in: {
                                        values: ["America"],
                                    },
                                },
                            },
                        ],
                    },
                },
            });
        });

        it("attribute with defined value, switch to empty", () => {
            let res = transformAlertByAttribute(allAttributes, baseComparison, attrRegion, {
                name: "America",
                value: "America",
                title: "America",
            });
            expect(res).toEqual({
                ...baseComparison,
                alert: {
                    ...baseComparison.alert,
                    execution: {
                        ...baseComparison.alert?.execution,
                        attributes: [attrRegion.attribute],
                        filters: [
                            {
                                positiveAttributeFilter: {
                                    displayForm: {
                                        localIdentifier: "attr-region",
                                    },
                                    in: {
                                        values: ["America"],
                                    },
                                    localIdentifier: undefined,
                                },
                            },
                        ],
                    },
                },
            });

            res = transformAlertByAttribute(allAttributes, res, undefined, undefined);
            expect(res).toEqual(baseComparison);
        });
    });

    describe("transformAlertExecutionByMetric", () => {
        const dataset: IDataSetMetadataObject = {
            ref: {
                identifier: "date",
                type: "dataSet",
            },
            title: "Date",
            description: "",
            tags: [],
            id: "date",
            type: "dataSet",
            unlisted: false,
            deprecated: false,
            production: false,
            uri: "date",
        };

        it("no dataset and granularity provided", () => {
            const comp = previousPeriodMetric.comparators[0];
            const cond = baseRelative.alert?.condition;
            const { execution, metadata } = transformAlertExecutionByMetric(
                allMetrics,
                baseRelative,
                cond as unknown as IAutomationAlertCondition,
                previousPeriodMetric,
                comp,
            );

            expect(execution).toEqual({
                filters: [],
                measures: [previousPeriodMetric.measure, previousPeriodMetric.comparators[0].measure],
                auxMeasures: [],
                attributes: [],
            });
            expect(metadata?.filters).toEqual(undefined);
        });

        it("dataset and granularity provided", () => {
            const comp1: AlertMetricComparator = {
                ...previousPeriodMetric.comparators[0],
                dataset,
                granularity: "GDC.time.quarter",
            };
            const cond = baseRelative.alert?.condition;

            const res1 = transformAlertExecutionByMetric(
                allMetrics,
                baseRelative,
                cond as unknown as IAutomationAlertCondition,
                previousPeriodMetric,
                comp1,
            );

            expect(res1.execution).toEqual({
                filters: [
                    {
                        relativeDateFilter: {
                            dataSet: {
                                identifier: "date",
                                type: "dataSet",
                            },
                            from: 0,
                            granularity: "GDC.time.quarter",
                            localIdentifier: "relativeDateFilter_date_GDC.time.quarter",
                            to: 0,
                        },
                    },
                ],
                measures: [previousPeriodMetric.measure, previousPeriodMetric.comparators[0].measure],
                auxMeasures: [],
                attributes: [],
            });
            expect(res1.metadata?.filters).toEqual(["relativeDateFilter_date_GDC.time.quarter"]);
        });

        it("dataset and granularity provided with replacing old filter", () => {
            const comp1: AlertMetricComparator = {
                ...previousPeriodMetric.comparators[0],
                dataset,
                granularity: "GDC.time.quarter",
            };
            const cond = baseRelativeWithFilter.alert?.condition;

            const res1 = transformAlertExecutionByMetric(
                allMetrics,
                baseRelativeWithFilter,
                cond as unknown as IAutomationAlertCondition,
                previousPeriodMetric,
                comp1,
            );

            expect(res1.execution).toEqual({
                filters: [
                    {
                        relativeDateFilter: {
                            dataSet: {
                                identifier: "date",
                                type: "dataSet",
                            },
                            from: 0,
                            granularity: "GDC.time.quarter",
                            localIdentifier: "relativeDateFilter_date_GDC.time.quarter",
                            to: 0,
                        },
                    },
                ],
                measures: [previousPeriodMetric.measure, previousPeriodMetric.comparators[0].measure],
                auxMeasures: [],
                attributes: [],
            });
            expect(res1.metadata?.filters).toEqual(["relativeDateFilter_date_GDC.time.quarter"]);
        });

        it("dataset and granularity provided with existing filter, add on start", () => {
            const comp1: AlertMetricComparator = {
                ...previousPeriodMetric.comparators[0],
                dataset,
                granularity: "GDC.time.quarter",
            };
            const cond = baseRelativeWithUserFilter.alert?.condition;

            const res1 = transformAlertExecutionByMetric(
                allMetrics,
                baseRelativeWithUserFilter,
                cond as unknown as IAutomationAlertCondition,
                previousPeriodMetric,
                comp1,
            );

            expect(res1.execution).toEqual({
                filters: [
                    {
                        relativeDateFilter: {
                            dataSet: {
                                identifier: "date",
                                type: "dataSet",
                            },
                            from: 0,
                            granularity: "GDC.time.quarter",
                            localIdentifier: "relativeDateFilter_date_GDC.time.quarter",
                            to: 0,
                        },
                    },
                    ...(baseRelativeWithUserFilter.alert?.execution?.filters ?? []),
                ],
                measures: [previousPeriodMetric.measure, previousPeriodMetric.comparators[0].measure],
                auxMeasures: [],
                attributes: [],
            });
            expect(res1.metadata?.filters).toEqual(["relativeDateFilter_date_GDC.time.quarter"]);
        });

        it("includes comparator measure referenced by measure value filter in auxMeasures", () => {
            const mvf = newMeasureValueFilter("localMetric_pp_1", "GREATER_THAN", 0);
            const alertWithMvf: IAutomationMetadataObject = {
                ...baseComparison,
                alert: {
                    ...baseComparison.alert!,
                    execution: {
                        ...baseComparison.alert!.execution,
                        filters: [mvf],
                        measures: [],
                        auxMeasures: [],
                        attributes: [],
                    },
                },
            };

            const res = transformAlertExecutionByMetric(
                allMetrics,
                alertWithMvf,
                alertWithMvf.alert!.condition as unknown as IAutomationAlertCondition,
                previousPeriodMetric,
                undefined,
            );

            expect(res.execution.auxMeasures).toContain(previousPeriodMetric.comparators[0].measure);
        });
    });

    describe("getter utils", () => {
        it("getAlertThreshold - comparison", () => {
            const threshold = getAlertThreshold(baseComparison.alert);
            expect(threshold).toEqual(0);
        });

        it("getAlertThreshold - relative", () => {
            const threshold = getAlertThreshold(baseRelative.alert);
            expect(threshold).toEqual(0);
        });

        it("getAlertThreshold - anomaly detection", () => {
            const threshold = getAlertThreshold(baseAnomalyDetection.alert);
            expect(threshold).toEqual(undefined);
        });

        it("getAlertMeasure - comparison", () => {
            const update = transformAlertByMetric(allMetrics, baseComparison, simpleMetric1);
            const data = getAlertMeasure([simpleMetric1], update.alert);
            expect(data?.measure?.measure?.localIdentifier).toEqual("localMetric1");
        });

        it("getAlertMeasure - anomaly detection", () => {
            const update = transformAlertByMetric(allMetrics, baseAnomalyDetection, simpleMetric1);
            const data = getAlertMeasure([simpleMetric1], update.alert);
            expect(data?.measure?.measure?.localIdentifier).toEqual("localMetric1");
        });

        it("getAlertMeasure - relative, primary", () => {
            const update = transformAlertByMetric(allMetrics, baseRelative, previousPeriodMetric);
            const data = getAlertMeasure([previousPeriodMetric], update.alert);
            expect(data?.measure?.measure?.localIdentifier).toEqual("localPPMetric1");
        });

        it("getAlertMeasure - relative, not primary", () => {
            const update = transformAlertByMetric(allMetrics, baseRelative, previousPeriodMetric1);
            const data = getAlertMeasure([previousPeriodMetric1], update.alert);
            expect(data?.measure?.measure?.localIdentifier).toEqual("localPPMetric2");
        });

        it("getAlertCompareOperator - comparison", () => {
            const update = transformAlertByMetric(allMetrics, baseComparison, simpleMetric1);
            const data = getAlertCompareOperator(update.alert);
            expect(data).toEqual("GREATER_THAN_OR_EQUAL_TO");
        });

        it("getAlertCompareOperator - relative", () => {
            const update = transformAlertByMetric(allMetrics, baseRelative, previousPeriodMetric);
            const data = getAlertCompareOperator(update.alert);
            expect(data).toEqual(undefined);
        });

        it("getAlertRelativeOperator - comparison", () => {
            const update = transformAlertByMetric(allMetrics, baseComparison, simpleMetric1);
            const data = getAlertRelativeOperator(update.alert);
            expect(data).toEqual(undefined);
        });

        it("getAlertRelativeOperator - relative", () => {
            const update = transformAlertByMetric(allMetrics, baseRelative, previousPeriodMetric);
            const data = getAlertRelativeOperator(update.alert);
            expect(data).toEqual(["INCREASES_BY", "CHANGE"]);
        });

        it("getAlertRelativeOperator - anomaly detection", () => {
            const update = transformAlertByMetric(allMetrics, baseAnomalyDetection, previousPeriodMetric);
            const data = getAlertRelativeOperator(update.alert);
            expect(data).toEqual(undefined);
        });

        it("getAlertRelativeOperator - comparison", () => {
            const update = transformAlertByMetric(allMetrics, baseComparison, simpleMetric1);
            const data = getValueSuffix(update.alert);
            expect(data).toEqual(undefined);
        });

        it("getAlertRelativeOperator - relative, change", () => {
            let update = transformAlertByMetric(allMetrics, baseRelative, previousPeriodMetric);
            update = transformAlertByRelativeOperator(
                allMetrics,
                update,
                previousPeriodMetric,
                "CHANGES_BY",
                "CHANGE",
            );
            const data = getValueSuffix(update.alert);
            expect(data).toEqual("%");
        });

        it("getAlertRelativeOperator - relative, difference", () => {
            let update = transformAlertByMetric(allMetrics, baseRelative, previousPeriodMetric);
            update = transformAlertByRelativeOperator(
                allMetrics,
                update,
                previousPeriodMetric,
                "CHANGES_BY",
                "DIFFERENCE",
            );
            const data = getValueSuffix(update.alert);
            expect(data).toEqual(undefined);
        });

        it("getAlertAttribute - no attribute", () => {
            const [attr, value] = getAlertAttribute(allAttributes, baseComparison);
            expect(attr).toEqual(undefined);
            expect(value).toEqual(undefined);
        });

        it("getAlertAttribute - region attribute", () => {
            const [attr, value] = getAlertAttribute(allAttributes, baseAllAttribute);
            expect(attr).toEqual(attrRegion);
            expect(value).toEqual(undefined);
        });

        it("getAlertAttribute - type attribute", () => {
            const [attr, value] = getAlertAttribute(allAttributes, baseValueAttribute);
            expect(attr).toEqual(attrType);
            expect(value).toEqual("Social");
        });

        it("getAlertFilters - no filters", () => {
            const filters = getAlertFilters(baseComparison);
            expect(filters.length).toEqual(0);
        });

        it("getAlertFilters - one filter, other ignored", () => {
            const filters = getAlertFilters(baseAllAttribute);
            expect(filters.length).toEqual(1);
            expect(filters[0]).toEqual(baseAllAttribute.alert?.execution.filters[1]);
        });

        it("getAlertFilters - keeps arbitrary and match filters, strips only slice filter", () => {
            const arbitrary = newArbitraryAttributeFilter(
                idRef("textAttribute", "displayForm"),
                ["foo"],
                false,
                "textAttribute",
            );
            const match = newMatchAttributeFilter(
                idRef("textAttribute", "displayForm"),
                "contains",
                "foo",
                { negativeSelection: false },
                "textMatch",
            );

            const alertWithTextFilters: IAutomationMetadataObject = {
                ...baseAllAttribute,
                alert: {
                    ...baseAllAttribute.alert!,
                    execution: {
                        ...baseAllAttribute.alert!.execution,
                        filters: [...baseAllAttribute.alert!.execution.filters, arbitrary, match],
                    },
                },
            };

            const filters = getAlertFilters(alertWithTextFilters);
            expect(filters).toHaveLength(3);
            expect(filters).toEqual([baseAllAttribute.alert?.execution.filters[1], arbitrary, match]);
        });

        it("getAlertAiOperator - relative", () => {
            const update = transformAlertByMetric(allMetrics, baseRelative, previousPeriodMetric);
            const res = getAlertAiOperator(update.alert);
            expect(res).toEqual(undefined);
        });

        it("getAlertAiOperator - anomaly detection", () => {
            const update = transformAlertByMetric(allMetrics, baseAnomalyDetection, previousPeriodMetric);
            const res = getAlertAiOperator(update.alert);
            expect(res).toEqual("AI.ANOMALY_DETECTION");
        });

        it("getAlertSensitivity - relative", () => {
            const update = transformAlertByMetric(allMetrics, baseRelative, previousPeriodMetric);
            const res = getAlertSensitivity(update.alert);
            expect(res).toEqual(undefined);
        });

        it("getAlertSensitivity - anomaly detection", () => {
            const update = transformAlertByMetric(allMetrics, baseAnomalyDetection, previousPeriodMetric);
            const res = getAlertSensitivity(update.alert);
            expect(res).toEqual("MEDIUM");
        });

        it("getAlertGranularity - relative", () => {
            const update = transformAlertByMetric(allMetrics, baseRelative, previousPeriodMetric);
            const res = getAlertGranularity(update.alert);
            expect(res).toEqual(undefined);
        });

        it("getAlertGranularity - anomaly detection", () => {
            const update = transformAlertByMetric(allMetrics, baseAnomalyDetection, previousPeriodMetric);
            const res = getAlertGranularity(update.alert);
            expect(res).toEqual("WEEK");
        });

        it("getAlertComparison - previous period metric", () => {
            const res = transformAlertByMetric(allMetrics, baseRelative, previousPeriodMetric);
            const comp = getAlertComparison(previousPeriodMetric, res.alert);
            expect(comp).toEqual(previousPeriodMetric.comparators[0]);
        });

        it("getAlertComparison - simple metric", () => {
            const res = transformAlertByMetric(allMetrics, baseComparison, simpleMetric1);
            const comp = getAlertComparison(simpleMetric1, res.alert);
            expect(comp).toEqual(undefined);
        });

        it("getDescription - basic", () => {
            const res = getDescription(mockIntl, [], baseComparison, {
                decimal: ",",
                thousand: ".",
            });
            expect(res).toBe("Is greater than or equal to 0,00");
        });

        it("getDescription - relative", () => {
            const res = getDescription(mockIntl, [], baseRelative, {
                decimal: ",",
                thousand: ".",
            });
            expect(res).toBe("Increases by 0,00%");
        });

        it("getDescription - relative with filter", () => {
            const res = getDescription(mockIntl, [], baseRelativeWithFilter, {
                decimal: ",",
                thousand: ".",
            });
            expect(res).toBe("Increases by 0,00%");
        });

        it("getSubtitle - basic", () => {
            const res = getSubtitle(mockIntl, "Name", baseComparison, {
                decimal: ",",
                thousand: ".",
            });
            expect(res).toBe("Is greater than or equal to 0,00 • Name");
        });

        it("getSubtitle - relative with filter", () => {
            const res = getSubtitle(mockIntl, "Name", baseRelativeWithFilter, {
                decimal: ",",
                thousand: ".",
            });
            expect(res).toBe("Increases by 0,00% • Name");
        });
    });

    describe("is utils", () => {
        it("isChangeOperator, baseRelative, change", () => {
            let update = transformAlertByMetric(allMetrics, baseRelative, previousPeriodMetric);
            update = transformAlertByRelativeOperator(
                allMetrics,
                update,
                previousPeriodMetric,
                "CHANGES_BY",
                "CHANGE",
            );
            const res = isChangeOperator(update.alert);
            expect(res).toEqual(true);
        });

        it("isChangeOperator, baseRelative, change", () => {
            let update = transformAlertByMetric(allMetrics, baseRelative, previousPeriodMetric);
            update = transformAlertByRelativeOperator(
                allMetrics,
                update,
                previousPeriodMetric,
                "CHANGES_BY",
                "DIFFERENCE",
            );
            const res = isChangeOperator(update.alert);
            expect(res).toEqual(false);
        });

        it("isChangeOperator, baseComparison, change", () => {
            const update = transformAlertByMetric(allMetrics, baseComparison, simpleMetric1);
            const res = isChangeOperator(update.alert);
            expect(res).toEqual(false);
        });

        it("isDifferenceOperator, baseRelative, change", () => {
            let update = transformAlertByMetric(allMetrics, baseRelative, previousPeriodMetric);
            update = transformAlertByRelativeOperator(
                allMetrics,
                update,
                previousPeriodMetric,
                "CHANGES_BY",
                "CHANGE",
            );
            const res = isDifferenceOperator(update.alert);
            expect(res).toEqual(false);
        });

        it("isDifferenceOperator, baseRelative, change", () => {
            let update = transformAlertByMetric(allMetrics, baseRelative, previousPeriodMetric);
            update = transformAlertByRelativeOperator(
                allMetrics,
                update,
                previousPeriodMetric,
                "CHANGES_BY",
                "DIFFERENCE",
            );
            const res = isDifferenceOperator(update.alert);
            expect(res).toEqual(true);
        });

        it("isAnomalyDetection", () => {
            const res = isAnomalyDetection(baseAnomalyDetection?.alert);
            expect(res).toEqual(true);
        });

        it("isDifferenceOperator, baseComparison, change", () => {
            const update = transformAlertByMetric(allMetrics, baseComparison, simpleMetric1);
            const res = isDifferenceOperator(update.alert);
            expect(res).toEqual(false);
        });

        it("isChangeOrDifferenceOperator, baseRelative, change", () => {
            let update = transformAlertByMetric(allMetrics, baseRelative, previousPeriodMetric);
            update = transformAlertByRelativeOperator(
                allMetrics,
                update,
                previousPeriodMetric,
                "CHANGES_BY",
                "CHANGE",
            );
            const res = isChangeOrDifferenceOperator(update.alert);
            expect(res).toEqual(true);
        });

        it("isChangeOrDifferenceOperator, baseRelative, change", () => {
            let update = transformAlertByMetric(allMetrics, baseRelative, previousPeriodMetric);
            update = transformAlertByRelativeOperator(
                allMetrics,
                update,
                previousPeriodMetric,
                "CHANGES_BY",
                "DIFFERENCE",
            );
            const res = isChangeOrDifferenceOperator(update.alert);
            expect(res).toEqual(true);
        });

        it("isChangeOrDifferenceOperator, baseComparison, change", () => {
            const update = transformAlertByMetric(allMetrics, baseComparison, simpleMetric1);
            const res = isChangeOrDifferenceOperator(update.alert);
            expect(res).toEqual(false);
        });

        it("isAlertValueDefined, baseRelative", () => {
            const update = transformAlertByMetric(allMetrics, baseRelative, previousPeriodMetric);
            const res = isAlertValueDefined(update.alert);
            expect(res).toEqual(true);
        });

        it("isAlertValueDefined, baseRelative, undefined", () => {
            let update = transformAlertByMetric(allMetrics, baseRelative, previousPeriodMetric);
            update = transformAlertByValue(update, undefined as unknown as number);
            const res = isAlertValueDefined(update.alert);
            expect(res).toEqual(false);
        });

        it("isAlertValueDefined, baseComparison", () => {
            const update = transformAlertByMetric(allMetrics, baseComparison, simpleMetric1);
            const res = isAlertValueDefined(update.alert);
            expect(res).toEqual(true);
        });

        it("isAlertValueDefined, baseComparison, undefined", () => {
            let update = transformAlertByMetric(allMetrics, baseComparison, simpleMetric1);
            update = transformAlertByValue(update, undefined as unknown as number);
            const res = isAlertValueDefined(update.alert);
            expect(res).toEqual(false);
        });

        it("isAlertValueDefined, baseAnomalyDetection", () => {
            const res = isAlertValueDefined(baseAnomalyDetection.alert);
            expect(res).toEqual(true);
        });
    });

    describe("getSupportedInsightMeasuresByInsight", () => {
        const dateDatasets: ICatalogDateDataset[] = [
            {
                type: "dateDataset",
                relevance: 0,
                dataSet: {
                    type: "dataSet",
                    ref: {
                        identifier: "dateDataSetUri",
                        type: "dataSet",
                    },
                    id: "dateDataSetUri",
                    title: "Date",
                    description: "",
                    uri: "dateDataSetUri",
                    production: true,
                    unlisted: false,
                    deprecated: false,
                },
                dateAttributes: [
                    {
                        granularity: "GDC.time.year",
                        attribute: {
                            type: "attribute",
                            ref: {
                                identifier: "date.year",
                                type: "attribute",
                            },
                            id: "date.year",
                            uri: "date.year",
                            title: "Date - Year",
                            description: "Year",
                            tags: ["Date"],
                            production: true,
                            unlisted: false,
                            deprecated: false,
                            displayForms: [
                                {
                                    type: "displayForm",
                                    ref: {
                                        identifier: "date.year",
                                        type: "displayForm",
                                    },
                                    id: "date.year",
                                    uri: "date.year",
                                    title: "Date - Year",
                                    description: "Year",
                                    tags: ["Date"],
                                    attribute: {
                                        identifier: "date.year",
                                        type: "attribute",
                                    },
                                    isPrimary: true,
                                    isDefault: false,
                                    production: true,
                                    unlisted: false,
                                    deprecated: false,
                                },
                            ],
                        },
                        defaultDisplayForm: {
                            type: "displayForm",
                            ref: {
                                identifier: "date.year",
                                type: "displayForm",
                            },
                            id: "date.year",
                            uri: "date.year",
                            title: "Date - Year",
                            description: "Year",
                            tags: ["Date"],
                            attribute: {
                                identifier: "date.year",
                                type: "attribute",
                            },
                            isPrimary: true,
                            isDefault: false,
                            production: true,
                            unlisted: false,
                            deprecated: false,
                        },
                    },
                ],
            },
        ];

        it("should return measures for headline insight with comparison enabled", () => {
            const insight = newInsightDefinition("local:headline", (b) =>
                b
                    .title("Headline")
                    .buckets([
                        {
                            localIdentifier: "measures",
                            items: [
                                previousPeriodMetric1.measure,
                                previousPeriodMetric1.comparators[0].measure,
                            ],
                        },
                    ])
                    .filters([
                        {
                            relativeDateFilter: {
                                dataSet: {
                                    identifier: "dateDataSetUri",
                                    type: "dataSet",
                                },
                                granularity: "GDC.time.year",
                                from: 0,
                                to: 0,
                            },
                        },
                    ]),
            );
            const measures = getSupportedInsightMeasuresByInsight(insight as IInsight, dateDatasets);
            expect(measures).toHaveLength(1);
            expect(measures[0].measure.measure.localIdentifier).toBe(
                previousPeriodMetric1.measure.measure.localIdentifier,
            );
            // It should have 2 generated comparators (PP and PoP) because headline always supports comparison
            expect(measures[0].comparators).toHaveLength(2);
            expect(measures[0].comparators[0].dataset?.id).toBe(undefined);
            expect(measures[0].comparators[0].granularity).toBe(undefined);
            expect(measures[0].comparators[1].dataset?.id).toBe("dateDataSetUri");
            expect(measures[0].comparators[1].granularity).toBe("GDC.time.year");
        });

        it("should return measures with comparators for bar insight when valid buckets exist", () => {
            const insight = newInsightDefinition("local:bar", (b) =>
                b
                    .title("Bar")
                    .buckets([
                        {
                            localIdentifier: "measures",
                            items: [
                                previousPeriodMetric1.measure,
                                previousPeriodMetric1.comparators[0].measure,
                            ],
                        },
                    ])
                    .filters([
                        {
                            relativeDateFilter: {
                                dataSet: {
                                    identifier: "dateDataSetUri",
                                    type: "dataSet",
                                },
                                granularity: "GDC.time.year",
                                from: 0,
                                to: 0,
                            },
                        },
                    ]),
            );
            // Bar chart has VIEW bucket as supported for comparison
            const measures = getSupportedInsightMeasuresByInsight(insight as IInsight, dateDatasets);
            expect(measures).toHaveLength(1);
            expect(measures[0].comparators).toHaveLength(2);
            expect(measures[0].comparators[0].dataset?.id).toBe(undefined);
            expect(measures[0].comparators[0].granularity).toBe(undefined);
            expect(measures[0].comparators[1].dataset?.id).toBe("dateDataSetUri");
            expect(measures[0].comparators[1].granularity).toBe("GDC.time.year");
        });

        it("should not add comparators for insight type not supporting comparison", () => {
            const insight = newInsightDefinition("local:unknown" as any, (b) =>
                b.title("Unknown").buckets([{ localIdentifier: "measures", items: [simpleMetric1.measure] }]),
            );
            const measures = getSupportedInsightMeasuresByInsight(insight as IInsight, dateDatasets);
            expect(measures).toHaveLength(0);
        });

        it("should handle null insight", () => {
            const measures = getSupportedInsightMeasuresByInsight(null, dateDatasets);
            expect(measures).toEqual([]);
        });

        it("should collect measures from relative alert without insight and generate granular comparators", () => {
            const alert = {
                ...baseRelative,
                alert: {
                    ...baseRelative.alert,
                    condition: {
                        type: "relative",
                        operator: "INCREASES_BY",
                        threshold: 10,
                        measure: {
                            operator: "CHANGE",
                            left: {
                                id: "leftMetric",
                                format: "#,##0.00",
                                title: "Left Metric",
                            },
                            right: {
                                id: "rightMetric",
                                format: "#,##0.00",
                                title: "Right Metric",
                            },
                        },
                    },
                },
            } as IAutomationMetadataObject;

            const measures = getSupportedInsightMeasuresByInsight(null, dateDatasets, alert);
            expect(measures).toHaveLength(2);
            expect(measures.map((m) => m.measure.measure.localIdentifier)).toEqual([
                "leftMetric",
                "rightMetric",
            ]);
            measures.forEach((measure) => {
                expect(measure.comparators).toHaveLength(2);
                expect(measure.comparators[0].granularity).toBe("GDC.time.year");
                expect(measure.comparators[1].granularity).toBe("GDC.time.year");
            });
        });
    });

    describe("getSelectedCatalogAttributeValue", () => {
        it("should fallback to synthetic value object when selected value is missing", () => {
            const values = [
                { title: "Value A", value: "a", name: "A" },
                { title: "Value B", value: "b", name: "B" },
            ];

            const selected = getSelectedCatalogAttributeValue(
                newAttribute("df1", (a) => a.localId("a1")),
                () => values,
                "custom-input",
            );

            expect(selected).toEqual({
                title: "custom-input",
                value: "custom-input",
                name: "custom-input",
            });
        });
    });
});

describe("ensureAlertTriggerInterval", () => {
    const withTrigger = (trigger: IAutomationAlertTrigger): IAutomationMetadataObjectDefinition =>
        ({ type: "automation", alert: { trigger } }) as IAutomationMetadataObjectDefinition;

    it("adds the day interval to a once-per-interval trigger without an interval", () => {
        const result = ensureAlertTriggerInterval(
            withTrigger({ state: "ACTIVE", mode: "ONCE_PER_INTERVAL" }),
        );

        expect(result.alert?.trigger).toEqual({
            state: "ACTIVE",
            mode: "ONCE_PER_INTERVAL",
            interval: "DAY",
        });
    });

    it("returns the same automation when the once-per-interval trigger has an interval", () => {
        const automation = withTrigger({ state: "ACTIVE", mode: "ONCE_PER_INTERVAL", interval: "WEEK" });

        expect(ensureAlertTriggerInterval(automation)).toBe(automation);
    });

    it.each(["ALWAYS", "ONCE", undefined] as const)(
        "returns the same automation when the trigger mode is %s",
        (mode) => {
            const automation = withTrigger({ state: "ACTIVE", mode });

            expect(ensureAlertTriggerInterval(automation)).toBe(automation);
        },
    );

    it("returns the same automation when it has no alert", () => {
        const automation = { type: "automation" } as IAutomationMetadataObjectDefinition;

        expect(ensureAlertTriggerInterval(automation)).toBe(automation);
    });
});
