// (C) 2021-2026 GoodData Corporation

import {
    type DashboardDateFilterOfAnyType,
    type DateFilterOptionType,
    type IAbsoluteDateFilterPreset,
    type IAllTimeDateFilterOption,
    type IDashboardAbsoluteGranularityDateFilter,
    type IDashboardDateFilter,
    type IDashboardParameterizedDateFilter,
    type IRelativeDateFilterPreset,
    type ObjRef,
    areObjRefsEqual,
    getParameterTitle,
    isAllTimeDashboardDateFilter,
    isDashboardAbsoluteGranularityDateFilter,
    isDashboardParameterizedDateFilter,
    isLowerBound,
    isUpperBound,
} from "@gooddata/sdk-model";
import { _compact } from "@gooddata/util";

import {
    type DateFilterOption,
    type IDateFilterOptionsByType,
    type IUiAbsoluteDateFilterForm,
    type IUiAbsoluteGranularityDateFilterForm,
    type IUiPeriodPreset,
    type IUiRelativeDateFilterForm,
    isAbsoluteDateFilterOption,
    isRelativeDateFilterOption,
} from "../interfaces/index.js";

import { revertExcludedCurrentPeriodRange } from "./PeriodExclusion.js";

const VIRTUAL_PRESET_IDENTIFIER = "GDC__VIRTUAL_PRESET";

const virtualPresetBase = {
    localIdentifier: VIRTUAL_PRESET_IDENTIFIER,
    name: "",
    visible: false,
};

/**
 * A matched date filter option together with the reconstructed exclude-current-period state.
 *
 * @alpha
 */
export interface IDateFilterOptionInfo {
    dateFilterOption: DateFilterOption;
    excludeCurrentPeriod: boolean;
}

const isAllTimeDateFilter = (dateFilter: DashboardDateFilterOfAnyType | undefined) =>
    !!dateFilter &&
    !isDashboardAbsoluteGranularityDateFilter(dateFilter) &&
    !isDashboardParameterizedDateFilter(dateFilter) &&
    isAllTimeDashboardDateFilter(dateFilter);

const getEmptyValueHandling = (dateFilter: DashboardDateFilterOfAnyType | undefined) => {
    if (isDashboardAbsoluteGranularityDateFilter(dateFilter)) {
        return dateFilter.dashboardAbsoluteGranularityDateFilter.emptyValueHandling;
    }
    if (isDashboardParameterizedDateFilter(dateFilter)) {
        return dateFilter.dashboardParameterizedDateFilter.emptyValueHandling;
    }
    return dateFilter?.dateFilter.emptyValueHandling;
};

function applyEmptyValueHandling(
    dateFilterOption: DateFilterOption,
    dateFilter: DashboardDateFilterOfAnyType | undefined,
): DateFilterOption {
    const emptyValueHandling = getEmptyValueHandling(dateFilter);
    return emptyValueHandling ? { ...dateFilterOption, emptyValueHandling } : dateFilterOption;
}

/**
 * The option of whole periods of the stored filter: the absolute form when it is visible, a hidden option
 * otherwise.
 */
function reconstructAbsoluteGranularityForm(
    options: IDateFilterOptionsByType,
    dateFilter: IDashboardAbsoluteGranularityDateFilter,
): IDateFilterOptionInfo {
    const { granularity, from, to, emptyValueHandling } = dateFilter.dashboardAbsoluteGranularityDateFilter;
    const { absoluteForm } = options;
    const base = isDateFilterOptionVisible(absoluteForm)
        ? { localIdentifier: absoluteForm!.localIdentifier, name: absoluteForm!.name, visible: true }
        : virtualPresetBase;
    const dateFilterOption: IUiAbsoluteGranularityDateFilterForm = {
        ...base,
        type: "absoluteGranularityForm",
        granularity,
        from,
        to,
        ...(emptyValueHandling ? { emptyValueHandling } : {}),
    };
    return { dateFilterOption, excludeCurrentPeriod: false };
}

function findPeriodPresetByParameter(options: IDateFilterOptionsByType, parameter: ObjRef) {
    return options.periodPreset?.find((option) => areObjRefsEqual(option.parameter, parameter));
}

/**
 * The period option of the parameter of the stored filter, a hidden option named by the parameter id when
 * the period is not offered.
 */
function matchPeriodPreset(
    options: IDateFilterOptionsByType,
    dateFilter: IDashboardParameterizedDateFilter,
): IDateFilterOptionInfo {
    const { parameter } = dateFilter.dashboardParameterizedDateFilter;
    const periodPreset: IUiPeriodPreset = findPeriodPresetByParameter(options, parameter) ?? {
        ...virtualPresetBase,
        type: "periodPreset",
        name: getParameterTitle(parameter, undefined),
        parameter,
    };
    return {
        dateFilterOption: applyEmptyValueHandling(periodPreset, dateFilter),
        excludeCurrentPeriod: false,
    };
}

/**
 * Tries to match a preset or a form with the provided value. Prioritizes the provided option if possible.
 *
 * @remarks
 * This is to handle cases when user picked a form and filled values that match an existing preset.
 * In those cases we want to show the form as picked even though a preset would otherwise be preferred.
 *
 * @param dateFilter - value to match against
 * @param availableOptions - date options available
 * @param preferredOptionId - id of the option that should be matched first if possible
 * @alpha
 */
export function matchDateFilterToDateFilterOptionWithPreference(
    dateFilter: DashboardDateFilterOfAnyType | undefined,
    availableOptions: IDateFilterOptionsByType,
    preferredOptionId: string | undefined,
): IDateFilterOptionInfo {
    const preferredOption = preferredOptionId
        ? findDateFilterOptionById(preferredOptionId, availableOptions)
        : undefined;

    const isAllTime = isAllTimeDateFilter(dateFilter);

    // we only really need to handle the cases when the selected option is a form
    // other cases are correctly handled by the unbiased matching function
    if (
        dateFilter &&
        !isDashboardAbsoluteGranularityDateFilter(dateFilter) &&
        !isDashboardParameterizedDateFilter(dateFilter) &&
        !isAllTime &&
        (preferredOption?.type === "absoluteForm" || preferredOption?.type === "relativeForm") &&
        canReconstructFormForStoredFilter(availableOptions, dateFilter)
    ) {
        return reconstructFormForStoredFilter(availableOptions, dateFilter);
    }

    return matchDateFilterToDateFilterOption(dateFilter, availableOptions);
}

/**
 * Tries to match a preset or a form with the provided value. Prioritizes presets over forms.
 *
 * @remarks
 * Whole periods are matched to the absolute form, days of the deprecated absolute filter with granularity
 * to days of the absolute form, a parameterized date filter to the period of its parameter.
 *
 * @param dateFilter - value to match against
 * @param availableOptions - date options available
 * @alpha
 */
export function matchDateFilterToDateFilterOption(
    dateFilter: DashboardDateFilterOfAnyType | undefined,
    availableOptions: IDateFilterOptionsByType,
): IDateFilterOptionInfo {
    if (isDashboardAbsoluteGranularityDateFilter(dateFilter)) {
        return reconstructAbsoluteGranularityForm(availableOptions, dateFilter);
    }
    if (isDashboardParameterizedDateFilter(dateFilter)) {
        return matchPeriodPreset(availableOptions, dateFilter);
    }

    // no value means common All Time, try matching against All time (if it is available) or create virtual preset for it
    const isAllTime = isAllTimeDateFilter(dateFilter);

    if (!dateFilter || isAllTime) {
        const emptyValueHandling = getEmptyValueHandling(dateFilter);

        if (emptyValueHandling === "only") {
            const { emptyValues: emptyValuesOption } = availableOptions;
            if (emptyValuesOption?.visible) {
                return {
                    dateFilterOption: { ...emptyValuesOption, emptyValueHandling: "only" },
                    excludeCurrentPeriod: false,
                };
            }
        }

        const { allTime } = availableOptions;
        if (allTime) {
            return {
                dateFilterOption: applyEmptyValueHandling(allTime, dateFilter),
                excludeCurrentPeriod: false,
            };
        }

        const virtual = createVirtualPresetForStoredFilter(undefined);
        return {
            ...virtual,
            dateFilterOption: applyEmptyValueHandling(virtual.dateFilterOption, dateFilter),
        };
    }
    // try matching the filter as is
    const matchingFilter = findDateFilterOptionByValue(dateFilter, availableOptions);
    if (matchingFilter) {
        return {
            dateFilterOption: applyEmptyValueHandling(matchingFilter, dateFilter),
            excludeCurrentPeriod: false,
        };
    }
    // try matching the filter with excludeCurrentPeriod === true, but only for relativeFormPresets.
    // Entry is gated on `revertExcludedCurrentPeriodRange` being the EXACT inverse of the filter bar's
    // forward exclusion — so a genuine exclusion output (to === -1, from < -1) reconstructs its preset,
    // but a plain "previous period" range (e.g. from === to === -1) is no longer force-matched as
    // current+exclude the way the earlier `to === -1`-only check did.
    if (dateFilter.dateFilter.type === "relative") {
        const storedFrom = Number.parseInt(dateFilter.dateFilter.from?.toString() ?? "", 10);
        const storedTo = Number.parseInt(dateFilter.dateFilter.to?.toString() ?? "", 10);
        const unshifted =
            Number.isNaN(storedFrom) || Number.isNaN(storedTo)
                ? undefined
                : revertExcludedCurrentPeriodRange({ from: storedFrom, to: storedTo });
        if (unshifted) {
            const filterToMatch: IDashboardDateFilter = {
                dateFilter: { ...dateFilter.dateFilter, ...unshifted },
            };
            const matchingFilter = findDateFilterOptionByValueAndType(
                filterToMatch,
                availableOptions,
                "relativePreset",
            );
            if (matchingFilter) {
                return {
                    dateFilterOption: applyEmptyValueHandling(matchingFilter, dateFilter),
                    excludeCurrentPeriod: true,
                };
            }
        }
    }
    // the stored filter must be a form with custom values
    if (canReconstructFormForStoredFilter(availableOptions, dateFilter)) {
        return reconstructFormForStoredFilter(availableOptions, dateFilter);
    }

    // we cannot use the form because it is disabled or otherwise incompatible
    // -> we must create a virtual hidden preset
    const virtual = createVirtualPresetForStoredFilter(dateFilter);
    return { ...virtual, dateFilterOption: applyEmptyValueHandling(virtual.dateFilterOption, dateFilter) };
}

/**
 * Flattens the provided date filter options. The flattening maintains a stable, predefined order in which
 * the options should be rendered by the date filter component.
 *
 * @param dateFilterOptions - available options to flatten
 * @alpha
 */
export function flattenDateFilterOptions(dateFilterOptions: IDateFilterOptionsByType): DateFilterOption[] {
    // relativePreset is optional — guard it, or option sets without it (e.g. a static-only picker)
    // crash the whole matching path on Object.values(undefined).
    const relativePresets = _compact(Object.values(dateFilterOptions.relativePreset ?? {})).flat();
    // the order is significant here
    // the first visible filter is selected for new dashboards if none is specified in config
    return _compact([
        dateFilterOptions.allTime,
        dateFilterOptions.emptyValues,
        ...(dateFilterOptions.absolutePreset || []),
        ...relativePresets,
        ...(dateFilterOptions.periodPreset || []),
        dateFilterOptions.absoluteForm,
        dateFilterOptions.relativeForm,
    ]);
}

function canReconstructFormForStoredFilter(
    options: IDateFilterOptionsByType,
    dateFilter: IDashboardDateFilter,
): boolean {
    switch (dateFilter.dateFilter.type) {
        case "absolute":
            return isDateFilterOptionVisible(options.absoluteForm);
        case "relative":
            return isDateFilterOptionVisible(options.relativeForm);
        default:
            throw new Error("Unknown dateFilterValue type");
    }
}

function reconstructFormForStoredFilter(
    options: IDateFilterOptionsByType,
    dateFilter: IDashboardDateFilter,
): IDateFilterOptionInfo {
    if (dateFilter.dateFilter.type === "absolute") {
        const dateFilterOption: IUiAbsoluteDateFilterForm = {
            ...options.absoluteForm!,
            from: dateFilter.dateFilter.from!.toString(),
            to: dateFilter.dateFilter.to!.toString(),
            type: "absoluteForm",
            ...(dateFilter.dateFilter.emptyValueHandling
                ? { emptyValueHandling: dateFilter.dateFilter.emptyValueHandling }
                : {}),
        };
        return { dateFilterOption, excludeCurrentPeriod: false };
    } else {
        const dateFilterOption: IUiRelativeDateFilterForm = {
            ...options.relativeForm!,
            from: Number.parseInt(dateFilter.dateFilter.from!.toString(), 10),
            to: Number.parseInt(dateFilter.dateFilter.to!.toString(), 10),
            granularity: dateFilter.dateFilter.granularity,
            type: "relativeForm",
            ...(dateFilter.dateFilter.emptyValueHandling
                ? { emptyValueHandling: dateFilter.dateFilter.emptyValueHandling }
                : {}),
        };
        return { dateFilterOption, excludeCurrentPeriod: false };
    }
}

function isDateFilterOptionVisible(option: DateFilterOption | undefined) {
    return !!option?.visible;
}

function findDateFilterOptionById(id: string, dateFilterOptions: IDateFilterOptionsByType) {
    return flattenDateFilterOptions(dateFilterOptions).find((option) => option.localIdentifier === id);
}

/**
 * Finds the date filter option whose stored value equals the provided filter's value.
 *
 * @alpha
 */
export function findDateFilterOptionByValue(
    dateFilter: DashboardDateFilterOfAnyType,
    dateFilterOptions: IDateFilterOptionsByType,
) {
    if (isDashboardParameterizedDateFilter(dateFilter)) {
        return findPeriodPresetByParameter(
            dateFilterOptions,
            dateFilter.dashboardParameterizedDateFilter.parameter,
        );
    }
    return isDashboardAbsoluteGranularityDateFilter(dateFilter)
        ? undefined
        : flattenDateFilterOptions(dateFilterOptions).find(filterMatchesData(dateFilter));
}

function findDateFilterOptionByValueAndType(
    dateFilter: IDashboardDateFilter,
    dateFilterOptions: IDateFilterOptionsByType,
    type: DateFilterOptionType,
) {
    return flattenDateFilterOptions(dateFilterOptions)
        .filter((option) => option.type === type)
        .find(filterMatchesData(dateFilter));
}

const filterMatchesData = (dateFilter: IDashboardDateFilter) => (filter: DateFilterOption) => {
    if (!filter) {
        return false;
    }

    const data = dateFilter.dateFilter;

    if (isAbsoluteDateFilterOption(filter)) {
        return data.type === "absolute" && filter.from === data.from && filter.to === data.to;
    }

    if (isRelativeDateFilterOption(filter)) {
        // Check if boundedFilter properties match exactly
        const boundedFiltersMatch = (() => {
            // If both don't have boundedFilter, they match
            if (!filter.boundedFilter && !data.boundedFilter) {
                return true;
            }

            // If only one has boundedFilter, they don't match
            if (!filter.boundedFilter || !data.boundedFilter) {
                return false;
            }

            // Both have boundedFilter - check granularity first
            if (filter.boundedFilter.granularity !== data.boundedFilter.granularity) {
                return false;
            }

            // Both must be the same type (both lower or both upper)
            if (isLowerBound(filter.boundedFilter) && isLowerBound(data.boundedFilter)) {
                return filter.boundedFilter.from === data.boundedFilter.from;
            } else if (isUpperBound(filter.boundedFilter) && isUpperBound(data.boundedFilter)) {
                return filter.boundedFilter.to === data.boundedFilter.to;
            }

            // Different bound types don't match
            return false;
        })();

        return (
            data.type === "relative" &&
            filter.from?.toString() === data.from?.toString() &&
            filter.to?.toString() === data.to?.toString() &&
            filter.granularity === data.granularity &&
            boundedFiltersMatch
        );
    }
    return false;
};

/**
 * Creates a virtual preset with values corresponding to a provided server-side value.
 * This is used in situations when a dashboard was saved with setting
 * that can no longer be reproduced by the available options (e.g. relativeForm was used and later, was disabled)
 */
function createVirtualPresetForStoredFilter(
    dateFilter: IDashboardDateFilter | undefined,
): IDateFilterOptionInfo {
    if (!dateFilter) {
        const dateFilterOption: IAllTimeDateFilterOption = {
            ...virtualPresetBase,
            type: "allTime",
        };
        return { dateFilterOption, excludeCurrentPeriod: false };
    }

    const { type, from, to, granularity } = dateFilter.dateFilter;

    if (type === "absolute") {
        const dateFilterOption: IAbsoluteDateFilterPreset = {
            ...virtualPresetBase,
            from: from!.toString(),
            to: to!.toString(),
            type: "absolutePreset",
            ...(dateFilter.dateFilter.emptyValueHandling
                ? { emptyValueHandling: dateFilter.dateFilter.emptyValueHandling }
                : {}),
        };
        return { dateFilterOption, excludeCurrentPeriod: false };
    } else {
        const dateFilterOption: IRelativeDateFilterPreset = {
            ...virtualPresetBase,
            from: Number.parseInt(from!.toString(), 10),
            to: Number.parseInt(to!.toString(), 10),
            granularity,
            type: "relativePreset",
            ...(dateFilter.dateFilter.boundedFilter
                ? { boundedFilter: dateFilter.dateFilter.boundedFilter }
                : {}),
            ...(dateFilter.dateFilter.emptyValueHandling
                ? { emptyValueHandling: dateFilter.dateFilter.emptyValueHandling }
                : {}),
        };
        return { dateFilterOption, excludeCurrentPeriod: false };
    }
}
