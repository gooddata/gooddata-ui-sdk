// (C) 2020-2026 GoodData Corporation

import { describe, expect, it } from "vitest";

import { idRef } from "@gooddata/sdk-model";

import {
    type FilterItem,
    type IAbsoluteDateFilter,
    type IAbsoluteGranularityDateFilter,
    type IArbitraryAttributeFilterItem,
    type IMatchAttributeFilterItem,
    type IMeasureValueFilter,
    type INegativeAttributeFilter,
    type IParameterizedDateFilter,
    type IPositiveAttributeFilter,
    type IRankingFilter,
    type IRelativeDateFilter,
    isAbsoluteGranularityDateFilter,
    isDateFilter,
    isDateFilterOfAnyType,
} from "../iframe/EmbeddedGdc.js";

import {
    ALL_TIME_GRANULARITY,
    type IExternalFiltersObject,
    isAllTimeDateFilterItem,
    isAllValueAttributeFilterItem,
    isTransformedAbsoluteGranularityDateFilterItem,
    isValidFiltersFormat,
    isValidRemoveFiltersFormat,
    toDisplayFormRefType,
    transformFilterContext,
} from "./filterConverters.js";

describe("filter convertors", () => {
    const absoluteDateFilter: IAbsoluteDateFilter = {
        absoluteDateFilter: {
            from: "2020-01-01",
            to: "2020-02-01",
            dataSet: {
                uri: "uri",
            },
        },
    };
    const absoluteDateFilterWithTime: IAbsoluteDateFilter = {
        absoluteDateFilter: {
            from: "2020-01-01 00:01",
            to: "2020-02-01 22:50",
            dataSet: {
                uri: "uri",
            },
        },
    };
    const absoluteDateFilterWithSeconds: IAbsoluteDateFilter = {
        absoluteDateFilter: {
            from: "2020-01-01 00:01:30",
            to: "2020-02-01 22:50:59",
            dataSet: {
                uri: "uri",
            },
        },
    };
    const relativeDateFilter: IRelativeDateFilter = {
        relativeDateFilter: {
            granularity: "gdc.time.month",
            from: -1,
            to: 1,
            dataSet: {
                uri: "uri",
            },
        },
    };
    const absoluteDateFilterWithoutDataSet = {
        absoluteDateFilter: {
            from: "2020-01-01",
            to: "2020-02-01",
        },
    };
    const absoluteDateFilterWithoutUriAndIdentifier = {
        absoluteDateFilter: {
            from: "2020-01-01",
            to: "2020-02-01",
            dataSet: {},
        },
    };
    const negativeAttributeFilter: INegativeAttributeFilter = {
        negativeAttributeFilter: {
            notIn: ["uri1"],
            displayForm: {
                uri: "dfuri",
            },
        },
    };
    const positiveAttributeFilter: IPositiveAttributeFilter = {
        positiveAttributeFilter: {
            in: ["uri1"],
            displayForm: {
                uri: "dfuri",
            },
        },
    };
    const rankingFilter: IRankingFilter = {
        rankingFilter: {
            measure: { localIdentifier: "m1" },
            attributes: [{ localIdentifier: "a1" }, { localIdentifier: "a2" }],
            operator: "TOP",
            value: 3,
        },
    };
    const positiveAttributeFilterWithoutDisplayForm = {
        positiveAttributeFilter: {
            in: ["uri1"],
            displayForm: {},
        },
    };
    const positiveAttributeFilterWithoutValue: IPositiveAttributeFilter = {
        positiveAttributeFilter: {
            in: [],
            displayForm: {
                uri: "dfUri",
            },
        },
    };
    const positiveAttributeMultiSelectionFilter: IPositiveAttributeFilter = {
        positiveAttributeFilter: {
            in: ["uri1", "uri2"],
            displayForm: {
                uri: "dfuri",
            },
            selectionMode: "multi",
        },
    };
    const positiveAttributeSelectionFilter: IPositiveAttributeFilter = {
        positiveAttributeFilter: {
            in: ["uri1", "uri2"],
            displayForm: {
                uri: "dfuri",
            },
        },
    };

    const positiveAttributeSingleSelectionFilterWithoutValue: IPositiveAttributeFilter = {
        positiveAttributeFilter: {
            in: [],
            displayForm: {
                uri: "dfuri",
            },
            selectionMode: "single",
        },
    };
    const positiveAttributeSingleSelectionFilter: IPositiveAttributeFilter = {
        positiveAttributeFilter: {
            in: ["uri1"],
            displayForm: {
                uri: "dfuri",
            },
            selectionMode: "single",
        },
    };
    const positiveAttributeSingleSelectionFilterWithMultipleValues: IPositiveAttributeFilter = {
        positiveAttributeFilter: {
            in: ["uri1", "uri2"],
            displayForm: {
                uri: "dfuri",
            },
            selectionMode: "single",
        },
    };
    const invalidSelectionMode: any = {
        positiveAttributeFilter: {
            in: ["uri1", "uri2"],
            displayForm: {
                uri: "dfuri",
            },
            selectionMode: "xxx",
        },
    };
    const negativeAttributeMultiSelectionFilter: INegativeAttributeFilter = {
        negativeAttributeFilter: {
            notIn: ["uri1"],
            displayForm: {
                uri: "dfuri",
            },
        },
    };

    it("should return false if have any item is not the filter item", () => {
        expect(isValidFiltersFormat([absoluteDateFilter, {}])).toBe(false);
        expect(isValidFiltersFormat([])).toBe(false);
        expect(isValidFiltersFormat([null])).toBe(false);
        expect(isValidFiltersFormat([undefined])).toBe(false);
        expect(
            isValidFiltersFormat([
                {
                    absoluteDateFilter: {
                        from: -1,
                        to: 1,
                        dataSet: {
                            uri: "uri",
                        },
                    },
                },
            ]),
        ).toBe(false);
        expect(
            isValidFiltersFormat([
                {
                    relativeDateFilter: {
                        from: "2020-01-01",
                        to: "2020-02-01",
                        dataSet: {
                            uri: "uri",
                        },
                    },
                },
            ]),
        ).toBe(false);
    });

    it("should check the date filter item format", () => {
        expect(isValidFiltersFormat([absoluteDateFilter, relativeDateFilter])).toBe(true);
    });

    it("should return true when date filter has time and the time is supported", () => {
        expect(isValidFiltersFormat([absoluteDateFilterWithTime], true, true)).toBe(true);
    });

    it("should return false when date filter has time but time is not supported", () => {
        expect(isValidFiltersFormat([absoluteDateFilterWithTime], true, false)).toBe(false);
    });

    it("should return true when date filter has seconds and seconds are supported", () => {
        expect(isValidFiltersFormat([absoluteDateFilterWithSeconds], true, true, true)).toBe(true);
    });

    it("should return false when date filter has seconds but seconds are not supported", () => {
        expect(isValidFiltersFormat([absoluteDateFilterWithSeconds], true, true, false)).toBe(false);
    });

    describe("absolute granularity date filter", () => {
        const granularityFilter = (
            granularity: string,
            from: string | undefined,
            to: string | undefined,
            withDataSet = true,
        ): IAbsoluteGranularityDateFilter =>
            // Filters come from untyped messages, so the helper builds invalid ones too.
            ({
                absoluteGranularityDateFilter: {
                    granularity,
                    ...(from === undefined ? {} : { from }),
                    ...(to === undefined ? {} : { to }),
                    ...(withDataSet ? { dataSet: { uri: "uri" } } : {}),
                },
            }) as IAbsoluteGranularityDateFilter;

        it.each([null, {}])("should reject a filter with the body %j", (body) => {
            const filter = { absoluteGranularityDateFilter: body };

            expect(isAbsoluteGranularityDateFilter(filter)).toBe(false);
            expect(isValidFiltersFormat([filter])).toBe(false);
        });

        it.each([
            ["GDC.time.week", "2026-01", "2026-53"],
            ["GDC.time.month", "2026-01", "2026-12"],
            ["GDC.time.quarter", "2025-4", "2026-1"],
            ["GDC.time.year", "2025", "2026"],
        ])("should accept a valid %s range", (granularity, from, to) => {
            expect(isValidFiltersFormat([granularityFilter(granularity, from, to)])).toBe(true);
        });

        it.each([
            ["an invalid literal", "GDC.time.month", "2026-1", "2026-02"],
            ["month 13", "GDC.time.month", "2026-01", "2026-13"],
            ["week 54", "GDC.time.week", "2026-01", "2026-54"],
            ["the US week granularity", "GDC.time.week_us", "2026-01", "2026-02"],
            ["a day with day granularity", "GDC.time.date", "2026-01-01", "2026-01-31"],
            ["a day with month granularity", "GDC.time.month", "2026-01-01", "2026-01-31"],
            ["no edge", "GDC.time.month", undefined, undefined],
            ["'from' after 'to'", "GDC.time.month", "2026-03", "2026-01"],
        ])("should reject %s", (_desc, granularity, from, to) => {
            expect(isValidFiltersFormat([granularityFilter(granularity, from, to)])).toBe(false);
        });

        it.each([
            ["'from'", "2026-01", undefined],
            ["'to'", undefined, "2026-03"],
        ])("should reject a range with only %s, open on one side", (_desc, from, to) => {
            expect(isValidFiltersFormat([granularityFilter("GDC.time.month", from, to)])).toBe(false);
            expect(isValidFiltersFormat([granularityFilter("GDC.time.month", from, to, false)], false)).toBe(
                false,
            );
        });

        it.each(["include", "exclude", "only"])("should accept the empty values handling '%s'", (mode) => {
            const filter = granularityFilter("GDC.time.month", "2026-01", "2026-03");
            Object.assign(filter.absoluteGranularityDateFilter, { emptyValueHandling: mode });

            expect(isValidFiltersFormat([filter])).toBe(true);
        });

        it.each(["none", "", null, true])("should reject the empty values handling %j", (mode) => {
            const filter = granularityFilter("GDC.time.month", "2026-01", "2026-03");
            Object.assign(filter.absoluteGranularityDateFilter, { emptyValueHandling: mode });

            expect(isValidFiltersFormat([filter])).toBe(false);
        });

        it.each([
            [
                "absolute",
                {
                    absoluteDateFilter: {
                        dataSet: { identifier: "closed" },
                        from: "2026-01-01",
                        to: "2026-01-31",
                    },
                },
            ],
            [
                "relative",
                {
                    relativeDateFilter: {
                        dataSet: { identifier: "closed" },
                        granularity: "GDC.time.month",
                        from: 0,
                        to: 0,
                    },
                },
            ],
        ])("should validate and transform the empty values handling of a %s date filter", (_kind, filter) => {
            const body = Object.values(filter)[0] as Record<string, unknown>;
            body["emptyValueHandling"] = "exclude";
            expect(isValidFiltersFormat([filter as never])).toBe(true);
            expect(transformFilterContext([filter as never]).dateFilters[0]).toMatchObject({
                emptyValueHandling: "exclude",
            });

            body["emptyValueHandling"] = "none";
            expect(isValidFiltersFormat([filter as never])).toBe(false);

            delete body["emptyValueHandling"];
            expect("emptyValueHandling" in transformFilterContext([filter as never]).dateFilters[0]).toBe(
                false,
            );
        });

        it("should be covered by isDateFilterOfAnyType but not by isDateFilter", () => {
            const filter = granularityFilter("GDC.time.month", "2026-01", "2026-03");

            expect(isDateFilterOfAnyType(filter)).toBe(true);
            expect(isDateFilter(filter)).toBe(false);
            expect(isDateFilterOfAnyType(absoluteDateFilter)).toBe(true);
            expect(isAbsoluteGranularityDateFilter(filter)).toBe(true);
            expect(isAbsoluteGranularityDateFilter(absoluteDateFilter)).toBe(false);
        });

        it("should be transformed to the filter context with its granularity and range", () => {
            const filter: IAbsoluteGranularityDateFilter = {
                absoluteGranularityDateFilter: {
                    dataSet: { identifier: "closed" },
                    granularity: "GDC.time.month",
                    from: "2026-01",
                    to: "2026-03",
                    emptyValueHandling: "exclude",
                },
                localIdentifier: "months",
            };

            const { dateFilters } = transformFilterContext([filter]);

            expect(dateFilters).toEqual([
                {
                    type: "absoluteGranularity",
                    granularity: "GDC.time.month",
                    from: "2026-01",
                    to: "2026-03",
                    emptyValueHandling: "exclude",
                    datasetUri: undefined,
                    datasetIdentifier: "closed",
                    localIdentifier: "months",
                },
            ]);
            expect(isTransformedAbsoluteGranularityDateFilterItem(dateFilters[0])).toBe(true);
        });

        it("should keep a range open on one side open when transformed", () => {
            const { dateFilters } = transformFilterContext([
                granularityFilter("GDC.time.year", undefined, "2026"),
                absoluteDateFilter,
            ]);

            expect(dateFilters[0]).toEqual({
                type: "absoluteGranularity",
                granularity: "GDC.time.year",
                to: "2026",
                datasetUri: "uri",
                datasetIdentifier: undefined,
            });
            expect(isTransformedAbsoluteGranularityDateFilterItem(dateFilters[1])).toBe(false);
        });

        it("should validate the data set only when asked to", () => {
            const filter = granularityFilter("GDC.time.month", "2026-01", "2026-03", false);

            expect(isValidFiltersFormat([filter], true)).toBe(false);
            expect(isValidFiltersFormat([filter], false)).toBe(true);
        });
    });

    describe("parameterized date filter", () => {
        const periodFilter: IParameterizedDateFilter = {
            parameterizedDateFilter: {
                dataSet: { identifier: "date.closed" },
                parameter: { identifier: "lastQuarter" },
            },
        };

        it("should accept a period on a data set", () => {
            expect(isValidFiltersFormat([periodFilter])).toBe(true);
        });

        it("should reject a filter without the period", () => {
            const withoutPeriod = { parameterizedDateFilter: { dataSet: { identifier: "date.closed" } } };

            expect(isValidFiltersFormat([withoutPeriod])).toBe(false);
        });

        it("should reject a period that is not referenced by its identifier", () => {
            const periodByUri = {
                parameterizedDateFilter: {
                    dataSet: { identifier: "date.closed" },
                    parameter: { uri: "/parameters/lastYear" },
                },
            };
            const periodByNumber = {
                parameterizedDateFilter: {
                    dataSet: { identifier: "date.closed" },
                    parameter: { identifier: 1 },
                },
            };

            expect(isValidFiltersFormat([periodByUri])).toBe(false);
            expect(isValidFiltersFormat([periodByNumber])).toBe(false);
        });

        it("should reject a period whose body is not an object", () => {
            expect(isValidFiltersFormat([{ parameterizedDateFilter: null }])).toBe(false);
            expect(isValidFiltersFormat([{ parameterizedDateFilter: "lastYear" }])).toBe(false);
        });

        it("should accept the empty values modes and reject an unknown one", () => {
            const withMode = (emptyValueHandling: unknown) => ({
                parameterizedDateFilter: { ...periodFilter.parameterizedDateFilter, emptyValueHandling },
            });

            expect(isValidFiltersFormat([withMode("include"), withMode("exclude"), withMode("only")])).toBe(
                true,
            );
            expect(isValidFiltersFormat([withMode("all")])).toBe(false);
        });

        it("should validate the data set only when asked to", () => {
            const withoutDataSet = { parameterizedDateFilter: { parameter: { identifier: "lastQuarter" } } };

            expect(isValidFiltersFormat([withoutDataSet], true)).toBe(false);
            expect(isValidFiltersFormat([withoutDataSet], false)).toBe(true);
        });

        it("should be covered by isDateFilterOfAnyType but not by isDateFilter", () => {
            expect(isDateFilterOfAnyType(periodFilter)).toBe(true);
            expect(isDateFilter(periodFilter)).toBe(false);
        });

        it("should transform to a date filter that references the period", () => {
            const periodOnDataSetUri: IParameterizedDateFilter = {
                parameterizedDateFilter: {
                    dataSet: { uri: "/dataSets/created" },
                    parameter: { identifier: "lastYear" },
                    emptyValueHandling: "include",
                },
                localIdentifier: "createdPeriod",
            };

            expect(transformFilterContext([periodFilter, periodOnDataSetUri]).dateFilters).toEqual([
                {
                    parameterRef: idRef("lastQuarter", "parameter"),
                    datasetIdentifier: "date.closed",
                    datasetUri: undefined,
                },
                {
                    parameterRef: idRef("lastYear", "parameter"),
                    datasetIdentifier: undefined,
                    datasetUri: "/dataSets/created",
                    emptyValueHandling: "include",
                    localIdentifier: "createdPeriod",
                },
            ]);
        });
    });

    it("should return false when date filter is missing dataSet", () => {
        expect(isValidFiltersFormat([absoluteDateFilterWithoutDataSet])).toBe(false);
    });

    it("should return false when date filter is missing uri and identifier", () => {
        expect(isValidFiltersFormat([absoluteDateFilterWithoutUriAndIdentifier])).toBe(false);
    });

    it("should return true when date filter is missing uri and identifier and shouldValidateDataSet is false", () => {
        expect(isValidFiltersFormat([absoluteDateFilterWithoutUriAndIdentifier], false)).toBe(true);
    });

    it("should check the attribute filter item format", () => {
        expect(isValidFiltersFormat([negativeAttributeFilter, positiveAttributeFilter])).toBe(true);
        expect(
            isValidFiltersFormat([
                positiveAttributeSingleSelectionFilter,
                positiveAttributeMultiSelectionFilter,
                negativeAttributeMultiSelectionFilter,
                positiveAttributeSelectionFilter,
            ]),
        ).toBe(true);
    });

    it("should return false when attribute filter item is missing uri and identifier", () => {
        expect(isValidFiltersFormat([positiveAttributeFilterWithoutDisplayForm])).toBe(false);
    });

    it("should return false when positive multi select attribute filter item without filter values", () => {
        expect(isValidFiltersFormat([positiveAttributeFilterWithoutValue])).toBe(false);
    });

    it("should return false when positive attribute single select filter item has multiple values", () => {
        expect(isValidFiltersFormat([positiveAttributeSingleSelectionFilterWithMultipleValues])).toBe(false);
    });

    it("should return false when invalid selectionMode provided", () => {
        expect(isValidFiltersFormat([invalidSelectionMode])).toBe(false);
    });

    it("should return true when positive attribute single select filter item without value", () => {
        expect(isValidFiltersFormat([positiveAttributeSingleSelectionFilterWithoutValue])).toBe(true);
    });

    describe("measure value filter", () => {
        function newMvf(
            measure?: any,
            conditions?: any,
            localIdentifier?: any,
            treatNullValuesAs?: any,
            dimensionality?: any,
        ): any {
            return {
                measureValueFilter: {
                    ...(measure === undefined ? {} : { measure }),
                    ...(localIdentifier === undefined ? {} : { localIdentifier }),
                    ...(conditions === undefined ? {} : { conditions }),
                    ...(treatNullValuesAs === undefined ? {} : { treatNullValuesAs }),
                    ...(dimensionality === undefined ? {} : { dimensionality }),
                },
            };
        }
        const validComparison = { comparison: { operator: "GREATER_THAN", value: 10 } };
        const validRange = { range: { operator: "BETWEEN", from: 0, to: 5 } };
        const validDimensionality = [{ identifier: "label.product" }];
        const Scenarios: Array<[boolean, string, any]> = [
            [false, "without measure", newMvf(undefined, [validComparison])],
            [true, "with identifier measure and comparison", newMvf({ identifier: "m" }, [validComparison])],
            [true, "with identifier measure and range conditions", newMvf({ identifier: "m" }, [validRange])],
            [
                false,
                "with uri measure (Tiger does not support uri refs for MVF)",
                newMvf({ uri: "/m" }, [validComparison]),
            ],
            [
                false,
                "with local-id measure (not supported for dashboard MVF)",
                newMvf({ localIdentifier: "m1" }, [validComparison]),
            ],
            [true, "with no conditions (clear)", newMvf({ identifier: "m" })],
            [true, "with empty conditions array (clear)", newMvf({ identifier: "m" }, [])],
            [
                true,
                "with localIdentifier disambiguator",
                newMvf({ identifier: "m" }, [validComparison], "mvf-1"),
            ],
            [
                true,
                "with dimensionality",
                newMvf({ identifier: "m" }, [validComparison], undefined, undefined, validDimensionality),
            ],
            [
                false,
                "with non-array dimensionality",
                newMvf({ identifier: "m" }, [validComparison], undefined, undefined, "not-an-array"),
            ],
            [
                false,
                "with invalid dimensionality item",
                newMvf({ identifier: "m" }, [validComparison], undefined, undefined, [
                    { localIdentifier: "a1" },
                ]),
            ],
            [false, "with non-string localIdentifier", newMvf({ identifier: "m" }, [validComparison], 42)],
            [
                false,
                "with invalid comparison operator",
                newMvf({ identifier: "m" }, [{ comparison: { operator: "AROUND", value: 1 } }]),
            ],
            [
                false,
                "with non-numeric comparison value",
                newMvf({ identifier: "m" }, [{ comparison: { operator: "GREATER_THAN", value: "1" } }]),
            ],
            [false, "with non-array conditions", newMvf({ identifier: "m" }, "not-an-array")],
            [
                false,
                "with malformed condition in conditions array",
                newMvf({ identifier: "m" }, [{ comparison: { operator: "X", value: 1 } }]),
            ],
            [
                true,
                "with filter-level treatNullValuesAs",
                newMvf({ identifier: "m" }, [validComparison], undefined, 0),
            ],
            [
                false,
                "with non-numeric filter-level treatNullValuesAs",
                newMvf({ identifier: "m" }, [validComparison], undefined, "0"),
            ],
        ];
        it.each(Scenarios)("should return %s when filter is %s", (expectedResult, _desc, input) => {
            expect(isValidFiltersFormat([input])).toBe(expectedResult);
        });
    });

    describe("ranking filter", () => {
        function localId(id: any): any {
            return { localIdentifier: id };
        }
        function newRankingFilter(measure?: any, attributes?: any, operator?: any, value?: any): any {
            return {
                rankingFilter: {
                    measure,
                    ...(attributes ? { attributes } : {}),
                    operator,
                    value,
                },
            };
        }
        const Scenarios: Array<[boolean, string, any]> = [
            [false, "without invalid ranking filter", { someOtherFilter: {} }],
            [true, "without attributes", newRankingFilter(localId("id"), undefined, "TOP", 3)],
            [false, "with empty array attributes", newRankingFilter(localId("id"), [], "TOP", 3)],
            [false, "without array of attributes", newRankingFilter(localId("id"), "someString", "TOP", 3)],
            [
                false,
                "with array of invalid values in attributes",
                newRankingFilter(localId("id"), [4, 23], "TOP", 3),
            ],
            [
                false,
                "with array of invalid values in attributes localId",
                newRankingFilter(localId("id"), [localId("id1"), localId(4)], "TOP", 3),
            ],
            [
                true,
                "with array of localIdentifiers in attributes",
                newRankingFilter(localId("id"), [localId("id1"), localId("id2")], "TOP", 3),
            ],
            [false, "without measure localIdentifier", newRankingFilter(undefined, undefined, "TOP", 3)],
            [false, "with invalid measure", newRankingFilter(400, undefined, "TOP", 3)],
            [true, "with measure local identifier", newRankingFilter(localId("id"), undefined, "TOP", 3)],
            [false, "without operator", newRankingFilter(localId("id"), undefined, undefined, 3)],
            [false, "with invalid operator", newRankingFilter(localId("id"), undefined, "MIDDLE", 3)],
            [true, "with BOTTOM operator", newRankingFilter(localId("id"), undefined, "BOTTOM", 3)],
            [true, "with TOP operator", newRankingFilter(localId("id"), undefined, "TOP", 3)],
            [false, "without value", newRankingFilter(localId("id"), undefined, "TOP", undefined)],
            [false, "with invald value", newRankingFilter(localId("id"), undefined, "TOP", "3")],
            [false, "with negative value", newRankingFilter(localId("id"), undefined, "TOP", -5)],
            [false, "with zero value", newRankingFilter(localId("id"), undefined, "TOP", 0)],
            [true, "with positive value", newRankingFilter(localId("id"), undefined, "TOP", 10)],
            [
                false,
                "with value larger than 99_999",
                newRankingFilter(localId("id"), undefined, "TOP", 100_000),
            ],
            [true, "with value 99_999", newRankingFilter(localId("id"), undefined, "TOP", 99_999)],
            [
                false,
                "with number with decimal point",
                newRankingFilter(localId("id"), undefined, "TOP", 44.24),
            ],
        ];

        it.each(Scenarios)("should return %s when filter is %s", (expectedResult, _desc, input) => {
            expect(isValidFiltersFormat([input])).toBe(expectedResult);
        });
    });

    it("should transform filter context", () => {
        const mvfByIdentifier: IMeasureValueFilter = {
            measureValueFilter: {
                measure: { identifier: "mid" },
                conditions: [{ comparison: { operator: "GREATER_THAN", value: 5 } }],
            },
        };
        const mvfWithLocalId: IMeasureValueFilter = {
            measureValueFilter: {
                measure: { identifier: "mid2" },
                localIdentifier: "mvf-2",
                conditions: [{ range: { operator: "BETWEEN", from: 0, to: 9 } }],
                dimensionality: [{ identifier: "label.product" }],
            },
        };
        const filters: FilterItem[] = [
            absoluteDateFilter,
            relativeDateFilter,
            negativeAttributeFilter,
            positiveAttributeFilter,
            rankingFilter,
            mvfByIdentifier,
            mvfWithLocalId,
        ];
        const expected: IExternalFiltersObject = {
            attributeFilters: [
                {
                    attributeElements: ["uri1"],
                    dfIdentifier: undefined,
                    dfUri: "dfuri",
                    negativeSelection: true,
                },
                {
                    attributeElements: ["uri1"],
                    dfIdentifier: undefined,
                    dfUri: "dfuri",
                    negativeSelection: false,
                },
            ],
            dateFilters: [
                {
                    datasetIdentifier: undefined,
                    datasetUri: "uri",
                    from: "2020-01-01",
                    to: "2020-02-01",
                },
                {
                    datasetIdentifier: undefined,
                    datasetUri: "uri",
                    from: -1,
                    granularity: "gdc.time.month",
                    to: 1,
                },
            ],
            rankingFilter: {
                measureLocalIdentifier: "m1",
                operator: "TOP",
                value: 3,
                attributeLocalIdentifiers: ["a1", "a2"],
            },
            measureValueFilters: [
                {
                    measureIdentifier: "mid",
                    conditions: [{ comparison: { operator: "GREATER_THAN", value: 5 } }],
                },
                {
                    measureIdentifier: "mid2",
                    localIdentifier: "mvf-2",
                    conditions: [{ range: { operator: "BETWEEN", from: 0, to: 9 } }],
                    dimensionality: [{ identifier: "label.product" }],
                },
            ],
        };
        expect(transformFilterContext(filters)).toEqual(expected);
    });

    describe("display form reference type", () => {
        it("should treat a missing or non computed attribute type as a label", () => {
            expect(toDisplayFormRefType(undefined)).toBe("displayForm");
            expect(toDisplayFormRefType("displayForm")).toBe("displayForm");
            expect(toDisplayFormRefType("attribute")).toBe("displayForm");
        });

        it("should keep a computed attribute type", () => {
            expect(toDisplayFormRefType("computedAttribute")).toBe("computedAttribute");
        });

        it("should transform identifier based attribute filters with the display form type", () => {
            const labelFilter: IPositiveAttributeFilter = {
                positiveAttributeFilter: {
                    displayForm: { identifier: "label.id" },
                    in: ["a"],
                },
            };
            const computedAttributeFilter: INegativeAttributeFilter = {
                negativeAttributeFilter: {
                    displayForm: { identifier: "ca.id", type: "computedAttribute" },
                    notIn: ["a"],
                },
            };

            expect(transformFilterContext([labelFilter, computedAttributeFilter]).attributeFilters).toEqual([
                {
                    attributeElements: ["a"],
                    dfIdentifier: "label.id",
                    dfType: "displayForm",
                    dfUri: undefined,
                    negativeSelection: false,
                },
                {
                    attributeElements: ["a"],
                    dfIdentifier: "ca.id",
                    dfType: "computedAttribute",
                    dfUri: undefined,
                    negativeSelection: true,
                },
            ]);
        });

        it("should not assign a display form type to uri based attribute filters", () => {
            expect(
                transformFilterContext([positiveAttributeFilter]).attributeFilters[0].dfType,
            ).toBeUndefined();
        });

        it("should transform text attribute filters with the display form type", () => {
            const arbitraryFilter: IArbitraryAttributeFilterItem = {
                arbitraryAttributeFilter: {
                    displayForm: { identifier: "ca.id", type: "computedAttribute" },
                    values: ["a"],
                },
            };
            const matchFilter: IMatchAttributeFilterItem = {
                matchAttributeFilter: {
                    displayForm: { identifier: "label.id" },
                    operator: "contains",
                    literal: "a",
                },
            };

            const transformed = transformFilterContext([arbitraryFilter, matchFilter]);

            expect(transformed.arbitraryAttributeFilters).toEqual([
                { dfIdentifier: "ca.id", dfType: "computedAttribute", values: ["a"] },
            ]);
            expect(transformed.matchAttributeFilters).toEqual([
                { dfIdentifier: "label.id", dfType: "displayForm", operator: "contains", literal: "a" },
            ]);
        });
    });

    it("should check all time date filter item", () => {
        expect(isAllTimeDateFilterItem({ from: 0, to: 0, granularity: ALL_TIME_GRANULARITY })).toBe(true);
        expect(isAllTimeDateFilterItem({ from: 0, to: 0, granularity: "gdc.time.month" })).toBe(false);
        expect(isAllTimeDateFilterItem({ from: "2020-01-01", to: "2020-01-01" })).toBe(false);
    });

    it("should check all value attribute filter item", () => {
        expect(isAllValueAttributeFilterItem({ negativeSelection: true, attributeElements: [] })).toBe(true);
        expect(isAllValueAttributeFilterItem({ negativeSelection: true, attributeElements: ["uri1"] })).toBe(
            false,
        );
    });

    describe("isValidRemoveFiltersFormat", () => {
        it("should return true if all are valid", () => {
            const removeFilters = [
                { dataSet: { uri: "/gdc/md/424" } },
                { displayForm: { uri: "/gdc/md/424" } },
                { removeRankingFilter: {} },
                { removeMeasureValueFilter: { measure: { identifier: "m1" } } },
                {
                    removeMeasureValueFilter: {
                        measure: { identifier: "m1" },
                        localIdentifier: "mvf-1",
                    },
                },
            ];
            expect(isValidRemoveFiltersFormat(removeFilters)).toEqual(true);
        });

        it("should return false if some are invalid", () => {
            const removeFilters = [
                { dataSet: { uri: "/gdc/md/424" } },
                { displayForm: { uri: "/gdc/md/424" } },
                { removeRankingFilter: {} },
                { someOtherThing: false },
            ];
            expect(isValidRemoveFiltersFormat(removeFilters)).toEqual(false);
        });

        it("should reject remove MVF without identifier ref", () => {
            const cases = [
                { removeMeasureValueFilter: { measure: {} } },
                { removeMeasureValueFilter: { measure: { uri: "/gdc/md/m1" } } },
            ];
            cases.forEach((c) => expect(isValidRemoveFiltersFormat([c])).toEqual(false));
        });
    });
});
