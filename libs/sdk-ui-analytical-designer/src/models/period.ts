// (C) 2026 GoodData Corporation

import {
    type IDateRangeParameterMetadataObject,
    type ObjRef,
    areObjRefsEqual,
    getParameterTitle,
} from "@gooddata/sdk-model";

import { type IParameterizedDateFilterConfig } from "../store/filter_bar/filter_bar_types.js";

import { periodGranularityToGranularity } from "./granularity.js";

/**
 * The catalog's period (a DATE_RANGE parameter) that a date filter references. The catalog does not have it
 * when the `enableDateRangeParameters` setting is off or the period was deleted.
 */
export function findPeriod(
    ref: ObjRef,
    dateRangeParameters: ReadonlyArray<IDateRangeParameterMetadataObject> | undefined,
): IDateRangeParameterMetadataObject | undefined {
    return dateRangeParameters?.find((dateRangeParameter) => areObjRefsEqual(dateRangeParameter.ref, ref));
}

/** The title of the period a date filter references, or its id when the catalog does not have the period. */
export function getPeriodTitle(
    ref: ObjRef,
    dateRangeParameters: ReadonlyArray<IDateRangeParameterMetadataObject> | undefined,
): string {
    return getParameterTitle(ref, findPeriod(ref, dateRangeParameters));
}

/**
 * The config of a date filter with the period, with the granularity the catalog knows for the period and the
 * local identifier the filter is stored with.
 */
export function toPeriodDateFilterConfig(
    parameterRef: ObjRef,
    dateRangeParameters: ReadonlyArray<IDateRangeParameterMetadataObject> | undefined,
    localIdentifier?: string,
): IParameterizedDateFilterConfig {
    const granularity = findPeriod(parameterRef, dateRangeParameters)?.definition.defaultValue.granularity;

    return {
        type: "parameterized",
        parameterRef,
        ...(granularity ? { granularity: periodGranularityToGranularity(granularity) } : {}),
        ...(localIdentifier ? { localIdentifier } : {}),
    };
}
