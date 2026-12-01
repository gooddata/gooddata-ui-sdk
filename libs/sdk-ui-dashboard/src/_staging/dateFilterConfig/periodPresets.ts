// (C) 2026 GoodData Corporation

import { type DateFilterGranularity, type IDateRangeParameterMetadataObject } from "@gooddata/sdk-model";
import { type IUiPeriodPreset, convertDateRangeParametersToPeriodPresets } from "@gooddata/sdk-ui-filters";
import { getPeriodPresetGroup } from "@gooddata/sdk-ui-filters/internal";

/**
 * Options that name the periods of the catalog on the date filter button.
 *
 * @remarks
 * The options are hidden: the dropdown does not list them, so a selected period can only be replaced by
 * another option. A period missing from the catalog is named by its id.
 */
export function periodPresetsForButton(
    parameters: readonly IDateRangeParameterMetadataObject[],
): IUiPeriodPreset[] {
    return convertDateRangeParametersToPeriodPresets(parameters).map((preset) => ({
        ...preset,
        visible: false,
    }));
}

/**
 * Options that list the periods of the catalog in the date filter.
 *
 * @remarks
 * A period shorter than a day and a period of a hidden granularity are not listed. They still name a selected
 * period on the button.
 */
export function periodPresetsForDateFilter(
    parameters: readonly IDateRangeParameterMetadataObject[],
    hiddenGranularities: readonly DateFilterGranularity[],
): IUiPeriodPreset[] {
    return convertDateRangeParametersToPeriodPresets(parameters).map((preset) => {
        const group = getPeriodPresetGroup(preset);
        return { ...preset, visible: !!group && !hiddenGranularities.includes(group) };
    });
}
