// (C) 2026 GoodData Corporation

import {
    type IDateRangeParameterMetadataObject,
    type IDateRangeParameterPeriod,
    type ObjRef,
    areObjRefsEqual,
    getParameterTitle,
} from "@gooddata/sdk-model";
import { type OverTimeComparisonType, OverTimeComparisonTypes } from "@gooddata/sdk-ui";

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

/** The range the catalog holds for the period a date filter references, none when it does not have the period. */
export function getPeriodRange(
    ref: ObjRef,
    dateRangeParameters: ReadonlyArray<IDateRangeParameterMetadataObject> | undefined,
): IDateRangeParameterPeriod | undefined {
    return findPeriod(ref, dateRangeParameters)?.definition.defaultValue;
}

/** Why a comparison over time does not work with a date filter on a period. */
export type UncomparablePeriod = "unavailablePeriod" | "openEndedPeriod";

/**
 * Why the comparison does not work with a date filter on the period with the given range, or undefined when it
 * works. The previous period is as long as the period's range, so it needs both ends; the same period of the
 * previous year needs neither. A period the catalog does not have works with neither.
 *
 * @param range - the range the catalog holds for the period, see {@link getPeriodRange}
 * @param comparisonType - the comparison over time
 */
export function getUncomparablePeriod(
    range: IDateRangeParameterPeriod | undefined,
    comparisonType: Exclude<OverTimeComparisonType, typeof OverTimeComparisonTypes.NOTHING>,
): UncomparablePeriod | undefined {
    if (!range) {
        return "unavailablePeriod";
    }
    if (comparisonType === OverTimeComparisonTypes.PREVIOUS_PERIOD && (!range.from || !range.to)) {
        return "openEndedPeriod";
    }
    return undefined;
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
