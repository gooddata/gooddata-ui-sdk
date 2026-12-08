// (C) 2024-2026 GoodData Corporation

import {
    type AFM,
    type AttributeItem,
    type ComparisonMeasureValueFilter,
    type CompoundMeasureValueFilter,
    type Dimension,
    type FilterDefinition,
    type MatchAttributeFilterMatchAttributeFilterMatchTypeEnum,
    type MeasureItem,
    type MeasureValueCondition,
    type RangeMeasureValueFilter,
    type RelativeDateFilterRelativeDateFilterGranularityEnum,
    type SortKey,
} from "@gooddata/api-client-tiger";
import type {
    ComparisonCondition,
    DateFilter,
    Query,
    QueryFilters,
    RangeCondition,
    Sorts,
} from "@gooddata/sdk-code-schemas/v1";
import type { MatchFilterOperator } from "@gooddata/sdk-model";

import { type ExportEntities, type ToExecutionResults } from "../types.js";
import {
    periodRange,
    readAbsoluteGranularityDateFilter,
    yamlPeriodGranularity,
} from "../utils/absoluteGranularityDateFilter.js";
import { convertBucketToTitle } from "../utils/convertBucketToTitle.js";
import { mapDateAttribute, mapDateDataset } from "../utils/dateUtils.js";
import { type IErrorContext } from "../utils/errors.js";
import {
    foldLegacyEmptyValuesWithFilter,
    parseDateValues,
    yamlConditionToMatch,
} from "../utils/filterUtils.js";
import {
    isPeriodDateFilter,
    periodReference,
    refusePeriodDateFilterOwnRange,
} from "../utils/periodDateFilter.js";
import { getFullField } from "../utils/sharedUtils.js";
import {
    isAbsoluteDateFilter,
    isAllTimeDateFilter,
    isArbitraryTextFilter,
    isArithmeticMetricField,
    isAttributeField,
    isAttributeSort,
    isCalculatedMetricField,
    isComputedAttributeReference,
    isDateFilter,
    isInlineMetricField,
    isMatchTextFilter,
    isMetricAllValueFilter,
    isMetricComparisonValueFilter,
    isMetricField,
    isMetricRangeValueFilter,
    isMetricValueFilterWithConditions,
    isNegativeAttributeFilter,
    isPoPMetricField,
    isPositiveAttributeFilter,
    isPreviousPeriodField,
    isRankingFilter,
    isRelativeDateFilter,
    isSimpleMetricSort,
} from "../utils/typeGuards.js";
import { createIdentifier, createLocalIdentifier } from "../utils/yamlUtils.js";

const MATCH_OPERATOR_TO_AFM: Record<
    MatchFilterOperator,
    MatchAttributeFilterMatchAttributeFilterMatchTypeEnum
> = {
    startsWith: "STARTS_WITH",
    endsWith: "ENDS_WITH",
    contains: "CONTAINS",
};

const ATTRIBUTES_DIMENSION = `dim_0`;
const MEASURES_DIMENSION = `dim_1`;

/** @public */
export function buildAfmExecution(entities: ExportEntities, query: Query): ToExecutionResults {
    const execution = buildExecution(entities, query);
    const { items: dimensions, sorting } = buildDimensions(query, execution);
    const fields = buildFields(entities, query);

    return {
        execution: {
            execution,
            resultSpec: {
                dimensions,
                //NOTE: For now we are not supporting totals, because there are no part of the query
                totals: [],
            },
            settings: {},
        },
        fields,
        sorting,
    };
}

/**
 * Converts an AaC query's `filter_by` into the AFM filters that {@link buildAfmExecution} puts
 * in its execution.
 *
 * @remarks
 * When a metric value or ranking filter's `using` names a query field, the filter refers to the
 * metric by that field key, which buildAfmExecution uses as the metric's local identifier: an
 * execution built elsewhere must use the same local identifiers.
 *
 * @alpha
 */
export function buildAfmFilters(
    entities: ExportEntities,
    filterBy: QueryFilters | undefined,
    // AFM["filters"], not FilterDefinition[]: the generated FilterDefinition alias carries a
    // `@type` TSDoc tag that fails this package's API Extractor run.
): AFM["filters"] {
    return buildFilters(entities, filterBy, { path: ["filter_by"] });
}

function buildFields(entities: ExportEntities, query: Query) {
    return Object.keys(query.fields || {}).reduce(
        (acc, field) => {
            const fieldDef = getFullField(query.fields[field]);
            acc[field] = {
                title: convertBucketToTitle(entities, query, fieldDef) || undefined,
            };
            return acc;
        },
        {} as ToExecutionResults["fields"],
    );
}

function buildExecution(entities: ExportEntities, query: Query): AFM {
    const fields = query.fields || {};

    return {
        attributes: Object.keys(fields)
            .map((field) => {
                const fieldDef = getFullField(fields[field]);
                if (isAttributeField(fieldDef)) {
                    return {
                        localIdentifier: field,
                        // a computed attribute keeps its own type, everything else is asked for as a label
                        label: isComputedAttributeReference(fieldDef.using)
                            ? createIdentifier(fieldDef.using)
                            : createIdentifier(fieldDef.using, { forceType: "label" }),
                        showAllValues: fieldDef.show_all_values,
                    };
                }
                return null;
            })
            .filter((a) => a !== null) as AttributeItem[],
        measures: Object.keys(fields)
            .map((field) => {
                const fieldDef = getFullField(fields[field]);
                if (isInlineMetricField(fieldDef)) {
                    return {
                        localIdentifier: field,
                        definition: {
                            inline: {
                                maql: fieldDef.maql,
                            },
                        },
                    };
                }
                if (isCalculatedMetricField(fieldDef)) {
                    const item = createIdentifier(fieldDef.using, { forceMetric: true }) as any;
                    if (item) {
                        return {
                            localIdentifier: field,
                            definition: {
                                measure: {
                                    item,
                                    aggregation: fieldDef.aggregation,
                                    computeRatio: fieldDef.compute_ratio,
                                    filters: buildFilters(entities, fieldDef.filter_by, {
                                        path: ["fields", field, "filter_by"],
                                    }),
                                },
                            },
                        };
                    }
                    return null;
                }
                if (isMetricField(fieldDef)) {
                    const item = createIdentifier(fieldDef.using, { forceMetric: true }) as any;
                    if (item) {
                        return {
                            localIdentifier: field,
                            definition: {
                                measure: {
                                    item,
                                    computeRatio: fieldDef.compute_ratio,
                                    filters: buildFilters(entities, fieldDef.filter_by, {
                                        path: ["fields", field, "filter_by"],
                                    }),
                                },
                            },
                        };
                    }
                    return null;
                }
                if (isArithmeticMetricField(fieldDef)) {
                    const measureIdentifiers = fieldDef.using;
                    if (measureIdentifiers.length >= 2) {
                        return {
                            localIdentifier: field,
                            definition: {
                                arithmeticMeasure: {
                                    measureIdentifiers: measureIdentifiers.map((id) =>
                                        createLocalIdentifier(id),
                                    ),
                                    operator: fieldDef.operator,
                                },
                            },
                        };
                    }
                    return null;
                }
                if (isPoPMetricField(fieldDef)) {
                    const popAttribute = mapDateAttribute(query, fieldDef);
                    if (popAttribute) {
                        return {
                            localIdentifier: field,
                            definition: {
                                overPeriodMeasure: {
                                    measureIdentifier: createLocalIdentifier(fieldDef.using),
                                    dateAttributes: [
                                        {
                                            attribute: popAttribute,
                                            periodsAgo: 1,
                                        },
                                    ],
                                },
                            },
                        };
                    }
                    return null;
                }
                if (isPreviousPeriodField(fieldDef)) {
                    const dataset = mapDateDataset(query, fieldDef);
                    if (dataset) {
                        return {
                            localIdentifier: field,
                            definition: {
                                previousPeriodMeasure: {
                                    measureIdentifier: createLocalIdentifier(fieldDef.using),
                                    dateDatasets: [
                                        {
                                            dataset: dataset,
                                            periodsAgo: fieldDef.period ?? 1,
                                        },
                                    ],
                                },
                            },
                        };
                    }
                    return null;
                }
                return null;
            })
            .filter((a) => a !== null) as MeasureItem[],
        filters: buildAfmFilters(entities, query.filter_by),
        auxMeasures: [],
    };
}

function buildDimensions(
    query: Query,
    execution: AFM,
): {
    items: Dimension[];
    sorting: Record<string, "ASC" | "DESC">;
} {
    const { items, sorting } = buildSorting(query.sort_by);
    return {
        items: [
            {
                localIdentifier: ATTRIBUTES_DIMENSION,
                itemIdentifiers: execution.attributes.map((a) => a.localIdentifier),
                sorting: items,
            },
            {
                localIdentifier: MEASURES_DIMENSION,
                itemIdentifiers: execution.measures.length > 0 ? ["measureGroup"] : [],
            },
        ],
        sorting,
    };
}

/**
 * `empty_values` is the date filter's own mode; the AFM spells it in upper case.
 */
function dateFilterEmptyValueHandling(filter: DateFilter): {
    emptyValueHandling?: "INCLUDE" | "EXCLUDE" | "ONLY";
} {
    const { empty_values } = filter;
    return empty_values === "include" || empty_values === "exclude" || empty_values === "only"
        ? { emptyValueHandling: empty_values.toUpperCase() as "INCLUDE" | "EXCLUDE" | "ONLY" }
        : {};
}

/**
 * Converts AaC `filter_by` into AFM filters for the query preview.
 *
 * sdk-backend-tiger's `convertFilter` converts the equivalent model filters for a stored insight. When
 * you add or change a date filter property here, change it there too, and extend
 * `AacFilterParity.test.ts` in sdk-backend-tiger, which fails if the two diverge.
 */
function buildFilters(
    entities: ExportEntities,
    filters_by: QueryFilters | undefined,
    errorContext?: IErrorContext,
): FilterDefinition[] {
    if (!filters_by) {
        return [];
    }

    const filters: FilterDefinition[] = [];

    Object.keys(filters_by ?? {}).forEach((key) => {
        const queryFilter = filters_by[key];
        // The same for the insight-level and the metric-level date filter, as in deploy
        const filter = isDateFilter(queryFilter) ? foldLegacyEmptyValuesWithFilter(queryFilter) : queryFilter;
        if (isDateFilter(filter) && isPeriodDateFilter(filter)) {
            refusePeriodDateFilterOwnRange(filter, key, errorContext);
            // Deploy stores the key as the filter's local identifier, so the preview sends it too
            filters.push({
                parameterizedDateFilter: {
                    dataset: periodReference(filter.using, "dataset"),
                    parameter: periodReference(filter.parameter, "parameter"),
                    localIdentifier: key,
                    ...dateFilterEmptyValueHandling(filter),
                },
            });
        } else if (isDateFilter(filter)) {
            const period = readAbsoluteGranularityDateFilter(filter);
            if (period) {
                filters.push({
                    absoluteGranularityDateFilter: {
                        dataset: createIdentifier<any>(filter.using, { forceType: "dataset" }),
                        granularity: yamlPeriodGranularity(period.granularity),
                        localIdentifier: key,
                        ...periodRange(period),
                        ...dateFilterEmptyValueHandling(filter),
                    },
                });
            }
        }
        if (isAbsoluteDateFilter(filter)) {
            filters.push({
                absoluteDateFilter: {
                    dataset: createIdentifier<any>(filter.using, { forceType: "dataset" }),
                    from: filter.from as string,
                    to: filter.to as string,
                    ...dateFilterEmptyValueHandling(filter),
                },
            });
        }
        if (isAllTimeDateFilter(filter)) {
            // Mirrors convertFilter in sdk-backend-tiger: All time only has an effect with an empty
            // values mode that filters, anything else is a no-op and is not sent. The relative filter
            // is not an option, it requires from/to/granularity.
            if (filter.empty_values === "exclude" || filter.empty_values === "only") {
                filters.push({
                    allTimeDateFilter: {
                        dataset: createIdentifier<any>(filter.using, { forceType: "dataset" }),
                        ...dateFilterEmptyValueHandling(filter),
                    },
                });
            }
        } else if (isRelativeDateFilter(filter)) {
            filters.push({
                relativeDateFilter: {
                    dataset: createIdentifier<any>(filter.using, { forceType: "dataset" }),
                    granularity: (filter.granularity ??
                        undefined) as RelativeDateFilterRelativeDateFilterGranularityEnum,
                    from: filter.from as number,
                    to: filter.to as number,
                    ...dateFilterEmptyValueHandling(filter),
                },
            });
        }
        if (isDateFilter(filter) && filter.with) {
            // Mirrors yamlVisualisationToDeclarative: the attribute filters under `with:` are applied
            // together with the date filter, right after it.
            filters.push(...buildFilters(entities, filter.with));
        }
        if (isPositiveAttributeFilter(filter)) {
            filters.push({
                positiveAttributeFilter: {
                    label: createIdentifier<any>(filter.using),
                    in: {
                        values: parseDateValues(entities, filter.using, filter.state?.include ?? []),
                    },
                },
            });
        }
        if (isNegativeAttributeFilter(filter)) {
            filters.push({
                negativeAttributeFilter: {
                    label: createIdentifier<any>(filter.using),
                    notIn: {
                        values: parseDateValues(entities, filter.using, filter.state?.exclude ?? []),
                    },
                },
            });
        }
        if (isArbitraryTextFilter(filter)) {
            const values = filter.values ?? [];
            if (filter.condition === "isNot") {
                filters.push({
                    negativeAttributeFilter: {
                        label: createIdentifier<any>(filter.using),
                        notIn: { values },
                        usesArbitraryValues: true,
                    },
                });
            } else {
                filters.push({
                    positiveAttributeFilter: {
                        label: createIdentifier<any>(filter.using),
                        in: { values },
                        usesArbitraryValues: true,
                    },
                });
            }
        }
        if (isMatchTextFilter(filter)) {
            const { operator, negativeSelection } = yamlConditionToMatch(filter.condition);
            filters.push({
                matchAttributeFilter: {
                    label: createIdentifier<any>(filter.using),
                    literal: filter.value,
                    matchType: MATCH_OPERATOR_TO_AFM[operator],
                    ...(filter.case_sensitive ? { caseSensitive: filter.case_sensitive } : {}),
                    ...(negativeSelection ? { negate: true } : {}),
                },
            });
        }
        if (isMetricValueFilterWithConditions(filter)) {
            // TypeScript narrows to MultipleConditions via type guard
            const conditions = filter.conditions ?? [];

            // Any ALL condition makes this filter a no-op at execution time.
            const hasAllCondition = conditions.some(
                (c) => !c || typeof c !== "object" || !("condition" in c) || c.condition == null,
            );
            if (hasAllCondition) {
                return;
            }

            // Build AFM conditions array
            const afmConditions: MeasureValueCondition[] = [];

            conditions.forEach((c) => {
                if ("condition" in c && c.condition) {
                    if (c.condition === "BETWEEN" || c.condition === "NOT_BETWEEN") {
                        const rangeCondition = c as RangeCondition;
                        afmConditions.push({
                            range: {
                                operator: rangeCondition.condition,
                                from: rangeCondition.from,
                                to: rangeCondition.to,
                            },
                        });
                    } else {
                        const comparisonCondition = c as ComparisonCondition;
                        afmConditions.push({
                            comparison: {
                                operator: comparisonCondition.condition,
                                value: comparisonCondition.value,
                            },
                        });
                    }
                }
            });

            if (afmConditions.length > 0) {
                const compoundMeasureValueFilter: CompoundMeasureValueFilter = {
                    compoundMeasureValueFilter: {
                        measure: createIdentifier(filter.using) || createLocalIdentifier(filter.using),
                        conditions: afmConditions,
                        treatNullValuesAs: filter.null_values_as_zero ? 0 : undefined,
                    },
                };

                if (
                    filter.dimensionality &&
                    Array.isArray(filter.dimensionality) &&
                    filter.dimensionality.length > 0
                ) {
                    compoundMeasureValueFilter.compoundMeasureValueFilter.dimensionality =
                        filter.dimensionality.map(
                            (item: string) => createIdentifier(item) || createLocalIdentifier(item),
                        );
                }

                filters.push(compoundMeasureValueFilter);
            }
        }
        // MVF with operator "All" (no condition) - no-op at execution time.
        if (isMetricAllValueFilter(filter)) {
            return;
        }
        if (isMetricRangeValueFilter(filter)) {
            const rangeMeasureValueFilter: RangeMeasureValueFilter = {
                rangeMeasureValueFilter: {
                    measure: createIdentifier(filter.using) || createLocalIdentifier(filter.using),
                    operator: filter.condition,
                    from: filter.from,
                    to: filter.to,
                    treatNullValuesAs: filter.null_values_as_zero ? 0 : undefined,
                },
            };

            if (
                filter.dimensionality &&
                Array.isArray(filter.dimensionality) &&
                filter.dimensionality.length > 0
            ) {
                rangeMeasureValueFilter.rangeMeasureValueFilter.dimensionality = filter.dimensionality.map(
                    (item: string) => createIdentifier(item) || createLocalIdentifier(item),
                );
            }

            filters.push(rangeMeasureValueFilter);
        }
        if (isMetricComparisonValueFilter(filter)) {
            const comparisonMeasureValueFilter: ComparisonMeasureValueFilter = {
                comparisonMeasureValueFilter: {
                    measure: createIdentifier(filter.using) || createLocalIdentifier(filter.using),
                    operator: filter.condition,
                    value: filter.value,
                    treatNullValuesAs: filter.null_values_as_zero ? 0 : undefined,
                },
            };

            if (
                filter.dimensionality &&
                Array.isArray(filter.dimensionality) &&
                filter.dimensionality.length > 0
            ) {
                comparisonMeasureValueFilter.comparisonMeasureValueFilter.dimensionality =
                    filter.dimensionality.map(
                        (item: string) => createIdentifier(item) || createLocalIdentifier(item),
                    );
            }

            filters.push(comparisonMeasureValueFilter);
        }
        if (isRankingFilter(filter)) {
            filters.push({
                rankingFilter: {
                    measures: [createIdentifier(filter.using) || createLocalIdentifier(filter.using)],
                    ...(filter.attribute
                        ? {
                              dimensionality: [
                                  createIdentifier(filter.attribute) ||
                                      createLocalIdentifier(filter.attribute),
                              ],
                          }
                        : {}),
                    operator: filter.top === undefined ? "BOTTOM" : "TOP",
                    value: filter.top === undefined ? filter.bottom! : filter.top,
                    ...(filter.strict_limit_of_rows === undefined
                        ? {}
                        : { strictLimitOfRows: filter.strict_limit_of_rows }),
                },
            });
        }
    });

    return filters;
}

function buildSorting(sort_by: Sorts | undefined): {
    items: SortKey[];
    sorting: Record<string, "ASC" | "DESC">;
} {
    if (!sort_by) {
        return {
            items: [],
            sorting: {},
        };
    }

    const sorting: Record<string, "ASC" | "DESC"> = {};
    const items = sort_by
        .map((sort) => {
            if (isAttributeSort(sort)) {
                sorting[sort.by] = sort.direction;
                return {
                    attribute: {
                        attributeIdentifier: sort.by,
                        direction: sort.direction,
                        sortType: sort.aggregation === "SUM" ? "AREA" : "DEFAULT",
                    },
                };
            }
            if (isSimpleMetricSort(sort)) {
                const metric = sort.metrics[0] as string;
                sorting[metric] = sort.direction;
                return {
                    value: {
                        dataColumnLocators: {
                            [MEASURES_DIMENSION]: {
                                measureGroup: metric,
                            },
                        },
                        direction: sort.direction,
                    },
                };
            }
            return null;
        })
        .filter(Boolean) as SortKey[];

    return {
        items,
        sorting,
    };
}
