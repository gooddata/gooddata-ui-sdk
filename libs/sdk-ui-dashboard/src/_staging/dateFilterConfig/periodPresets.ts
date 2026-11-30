// (C) 2026 GoodData Corporation

import { type IDateRangeParameterMetadataObject } from "@gooddata/sdk-model";
import { type IUiPeriodPreset, convertDateRangeParametersToPeriodPresets } from "@gooddata/sdk-ui-filters";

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
