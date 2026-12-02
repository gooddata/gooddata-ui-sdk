// (C) 2026 GoodData Corporation

import { DEFAULT_ABSOLUTE_DATE_FILTER_GRANULARITIES, type DateFilterGranularity } from "@gooddata/sdk-model";

const NO_GRANULARITIES: DateFilterGranularity[] = [];

/**
 * The granularity tabs of the static period: the day, and the whole weeks, months, quarters and years the
 * date dataset has a granularity for.
 *
 * @param isAbsoluteGranularityEnabled - whether whole periods are offered (the
 *  `enableAbsoluteDateFilterGranularity` setting)
 * @param datasetGranularities - the granularities of the selected date dataset
 * @returns the tabs, none without the setting or when the day would be the only one
 */
export function getAbsoluteGranularities(
    isAbsoluteGranularityEnabled: boolean,
    datasetGranularities: DateFilterGranularity[],
): DateFilterGranularity[] {
    if (!isAbsoluteGranularityEnabled) {
        return NO_GRANULARITIES;
    }
    const granularities = DEFAULT_ABSOLUTE_DATE_FILTER_GRANULARITIES.filter(
        (granularity) => granularity === "GDC.time.date" || datasetGranularities.includes(granularity),
    );
    return granularities.length > 1 ? granularities : NO_GRANULARITIES;
}
