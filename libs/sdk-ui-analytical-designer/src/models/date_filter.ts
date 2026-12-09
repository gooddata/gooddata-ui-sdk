// (C) 2007-2026 GoodData Corporation

import { type IntlShape } from "react-intl";

import {
    type IDateRangeParameterMetadataObject,
    type IDateRangeParameterPeriod,
    type WeekStart,
} from "@gooddata/sdk-model";
import { DateFilterHelpers, getLocalizedIcuDateFormatPattern } from "@gooddata/sdk-ui-filters";

import { ALL_TIME } from "../constants/presets.js";
import { type IBucketsMetaState } from "../store/buckets/buckets_meta_state.js";
import {
    isAbsoluteGranularityDateFilterConfig,
    isParameterizedDateFilterConfig,
} from "../store/filter_bar/filter_bar_types.js";
import { type IBucketItemMetricFilter } from "../typings/bucket_item_filter.js";

import { type IDecoratedDateDatasetMeta } from "./date_dataset.js";
import { getPeriodTitleWithEmptyValues } from "./empty_date_values_title.js";
import { getPeriodRange, getPeriodTitle } from "./period.js";
import {
    DecoratedPresetItem,
    type IDecoratedPresetItem,
    LOCAL_TIMEZONE_OFFSET,
    PRESETS,
    createDecoratedPresetItem,
} from "./preset_item.js";

export interface IDecoratedDateFilter {
    interval: IDecoratedPresetItem;
    /** the title of the period the filter references, or its id when the catalog does not have it */
    periodTitle?: string;
    /** the range of the period the filter references, none when the catalog does not have it */
    periodRange?: IDateRangeParameterPeriod;
    /**
     * The raw bucket filter, as stored in `data.buckets[i].items[j].filters[k]`. Write-back paths
     * dispatch it verbatim.
     */
    original: IBucketItemMetricFilter | null;
    dateDataset: IDecoratedDateDatasetMeta | null;
    isModified: boolean;
    isDate: true;
}

function getAttributeTitle(filter: IDecoratedDateFilter) {
    return filter.dateDataset?.attributeTitle;
}

/**
 * The title of whole weeks, months, quarters or years, worded as the date filter words them: weeks by their
 * days, which depend on the week start, the others by their names.
 */
function getWholePeriodsTitle(
    filter: IDecoratedDateFilter,
    intl: IntlShape,
    formatLocale?: string,
    weekStart?: WeekStart,
): string | undefined {
    const wholePeriods = filter.interval?.original;
    if (!isAbsoluteGranularityDateFilterConfig(wholePeriods)) {
        return undefined;
    }
    return DateFilterHelpers.formatDateRangeParameterPeriod(
        wholePeriods,
        intl,
        formatLocale ? getLocalizedIcuDateFormatPattern(formatLocale) : undefined,
        weekStart,
    );
}

function getIntervalTitle(
    filter: IDecoratedDateFilter,
    intl: IntlShape,
    formatLocale?: string,
    weekStart?: WeekStart,
) {
    // a period (DATE_RANGE parameter) is titled by the catalog, then worded like any other period
    const periodTitle =
        filter.periodTitle ??
        getWholePeriodsTitle(filter, intl, formatLocale, weekStart) ??
        DecoratedPresetItem.getTitle(filter.interval, intl, 0, LOCAL_TIMEZONE_OFFSET, formatLocale);
    return getPeriodTitleWithEmptyValues(
        periodTitle,
        isAllTime(filter),
        filter.original?.emptyDateValuesFilter,
        intl,
    );
}

function getTitle(
    filter: IDecoratedDateFilter,
    intl: IntlShape,
    formatLocale?: string,
    weekStart?: WeekStart,
) {
    return `${getAttributeTitle(filter)}: ${getIntervalTitle(filter, intl, formatLocale, weekStart)}`;
}

function isAllTime(filter: IDecoratedDateFilter) {
    return filter.interval?.name === ALL_TIME;
}

export const DecoratedDateFilter = {
    getTitle,
    getAttributeTitle,
    getIntervalTitle,
    isAllTime,
};

export function createDecoratedDateFilter(
    filter: IBucketItemMetricFilter | null,
    dateDataset: IDecoratedDateDatasetMeta | null,
    bucketsMeta: Partial<IBucketsMetaState> | undefined = undefined,
    isMeasure = false,
    dateRangeParameters: ReadonlyArray<IDateRangeParameterMetadataObject> | undefined = undefined,
): IDecoratedDateFilter {
    const period = filter?.interval;
    return {
        original: filter,
        interval: createDecoratedPresetItem(filter?.interval || PRESETS[0]),
        ...(isParameterizedDateFilterConfig(period)
            ? {
                  periodTitle: getPeriodTitle(period.parameterRef, dateRangeParameters),
                  periodRange: getPeriodRange(period.parameterRef, dateRangeParameters),
              }
            : {}),
        isModified: isMeasure ? true : bucketsMeta?.modified?.[filter?.attribute],
        dateDataset,
        isDate: true,
    };
}
