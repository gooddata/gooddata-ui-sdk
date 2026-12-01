// (C) 2007-2026 GoodData Corporation

import {
    type DateFilterGranularity,
    type DateFilterOptionAbsoluteGranularityFormType,
    type DateFilterOptionPeriodPresetType,
    type DatePeriodGranularity,
    type DatePeriodLiteral,
    type DateString,
    type EmptyValues,
    type IAbsoluteDateFilterForm,
    type IAbsoluteDateFilterPreset,
    type IAllTimeDateFilterOption,
    type IDateFilterOption,
    type IDateRangeParameterPeriod,
    type IEmptyValuesDateFilterOption,
    type ILowerBoundedFilter,
    type IRelativeDateFilterForm,
    type IRelativeDateFilterPreset,
    type IRelativeDateFilterPresetOfGranularity,
    type IUpperBoundedFilter,
    type ObjRef,
    type RelativeDateFilterGranularityOffset,
    isAbsoluteDateFilterForm,
    isAbsoluteDateFilterPreset,
    isRelativeDateFilterForm,
    isRelativeDateFilterPreset,
} from "@gooddata/sdk-model";
import { _isEmpty } from "@gooddata/util";

/**
 * Represents the global absolute date filter, which may contain selected values
 * @public
 */
export interface IUiAbsoluteDateFilterForm extends IAbsoluteDateFilterForm {
    /**
     * Selected global absolute date filter granularity. Absent means "Day", for backward compatibility.
     *
     * @deprecated This field will be removed in the next major version.
     */
    granularity?: DateFilterGranularity;
    /**
     * Selected global absolute date filter start date
     */
    from?: DateString;
    /**
     * Selected global absolute date filter end date
     */
    to?: DateString;
    /**
     * Optional configuration for how this option should treat empty date values.
     */
    emptyValueHandling?: EmptyValues;
}

/**
 * Represents the global absolute date filter with selected whole weeks, months, quarters or years.
 *
 * @remarks
 * It shares the local identifier with the absolute form option {@link IUiAbsoluteDateFilterForm} of the same
 * date filter.
 *
 * @public
 */
export interface IUiAbsoluteGranularityDateFilterForm extends IDateFilterOption {
    /**
     * Type to identify the global absolute date filter with granularity
     */
    type: DateFilterOptionAbsoluteGranularityFormType;
    /**
     * Granularity of the selected periods
     */
    granularity: DatePeriodGranularity;
    /**
     * First selected period
     */
    from?: DatePeriodLiteral;
    /**
     * Last selected period
     */
    to?: DatePeriodLiteral;
    /**
     * Optional configuration for how this option should treat empty date values.
     */
    emptyValueHandling?: EmptyValues;
}

/**
 * Type-guard testing whether the provided object is an instance of {@link IUiAbsoluteGranularityDateFilterForm}.
 * @alpha
 */
export const isUiAbsoluteGranularityDateFilterForm = (
    obj: unknown,
): obj is IUiAbsoluteGranularityDateFilterForm =>
    !_isEmpty(obj) && (obj as IUiAbsoluteGranularityDateFilterForm).type === "absoluteGranularityForm";

/**
 * Represents a named period of a date range parameter, listed after the presets of its granularity.
 *
 * @remarks
 * The selected option refers to the parameter, not to its current from and to, so the filter follows
 * changes of the period.
 *
 * @public
 */
export interface IUiPeriodPreset extends IDateFilterOption {
    /**
     * Type to identify a named period
     */
    type: DateFilterOptionPeriodPresetType;
    /**
     * Title of the period
     */
    name: string;
    /**
     * Date range parameter that holds the period
     */
    parameter: ObjRef;
    /**
     * Current period of the parameter, absent when the parameter is not available
     */
    period?: IDateRangeParameterPeriod;
    /**
     * Optional configuration for how this option should treat empty date values.
     */
    emptyValueHandling?: EmptyValues;
}

/**
 * Type-guard testing whether the provided object is an instance of {@link IUiPeriodPreset}.
 * @alpha
 */
export const isUiPeriodPreset = (obj: unknown): obj is IUiPeriodPreset =>
    typeof obj === "object" && obj !== null && "type" in obj && obj.type === "periodPreset";

/**
 * Type-guard testing whether the provided object is an instance of {@link IUiRelativeDateFilterForm}.
 * @public
 */
export const isUiRelativeDateFilterForm = (obj: unknown): obj is IUiRelativeDateFilterForm => {
    return !_isEmpty(obj) && (obj as IUiRelativeDateFilterForm).type === "relativeForm";
};

/**
 * Represents the global relative date filter, which may contain selected granularity and values
 * @public
 */
export interface IUiRelativeDateFilterForm extends Omit<IRelativeDateFilterForm, "availableGranularities"> {
    /**
     * Selected global relative date filter granularity
     */
    granularity?: DateFilterGranularity;
    /**
     * Selected global relative date filter granularity start offset
     */
    from?: RelativeDateFilterGranularityOffset;
    /**
     * Selected global relative date filter granularity end offset
     */
    to?: RelativeDateFilterGranularityOffset;
    /**
     * Additional bound for the relative date filter
     */
    boundedFilter?: IUpperBoundedFilter | ILowerBoundedFilter;
    /**
     * Optional configuration for how this option should treat empty date values.
     */
    emptyValueHandling?: EmptyValues;
}

/**
 * Represents a absolute date filter option in the date filter dropdown
 * @public
 */
export type AbsoluteDateFilterOption = IUiAbsoluteDateFilterForm | IAbsoluteDateFilterPreset;

/**
 * Type-guard testing whether the provided object is an instance of {@link AbsoluteDateFilterOption}.
 * @public
 */
export const isAbsoluteDateFilterOption = (obj: unknown): obj is AbsoluteDateFilterOption =>
    isAbsoluteDateFilterForm(obj) || isAbsoluteDateFilterPreset(obj);

/**
 * Represents a relative date filter option in the date filter dropdown
 * @public
 */
export type RelativeDateFilterOption = IUiRelativeDateFilterForm | IRelativeDateFilterPreset;

/**
 * Type-guard testing whether the provided object is an instance of {@link RelativeDateFilterOption}.
 * @public
 */
export const isRelativeDateFilterOption = (obj: unknown): obj is RelativeDateFilterOption =>
    isRelativeDateFilterForm(obj) || isRelativeDateFilterPreset(obj);

/**
 * Type-guard testing whether the provided object is an instance of {@link RelativeDateFilterOption} with boundedFilter.
 * @public
 */
export const isRelativeDateFilterWithBoundOption = (obj: unknown): obj is RelativeDateFilterOption =>
    isRelativeDateFilterOption(obj) && !_isEmpty(obj.boundedFilter);

/**
 * Represents any option in the date filter dropdown
 * @public
 */
export type DateFilterOption =
    | IAllTimeDateFilterOption
    | IEmptyValuesDateFilterOption
    | AbsoluteDateFilterOption
    | IUiAbsoluteGranularityDateFilterForm
    | RelativeDateFilterOption
    | IUiPeriodPreset;

/**
 * @internal
 */
export type DateRangePosition = "from" | "to";

/**
 * Relative date filter options grouped by their granularity
 * @public
 */
export type DateFilterRelativeOptionGroup = {
    [key in DateFilterGranularity]?: Array<IRelativeDateFilterPresetOfGranularity<key>>;
};

/**
 * All date filter options grouped by their type
 * @public
 */
export interface IDateFilterOptionsByType {
    /**
     * Global all time date filter options
     */
    allTime?: IAllTimeDateFilterOption;
    /**
     * Preset for filtering only empty date values (records with no date)
     */
    emptyValues?: IEmptyValuesDateFilterOption;
    /**
     * Global absolute date filter options
     */
    absoluteForm?: IUiAbsoluteDateFilterForm;
    /**
     * Global relative date filter options
     */
    relativeForm?: IUiRelativeDateFilterForm;
    /**
     * Custom absolute date filter presets
     */
    absolutePreset?: IAbsoluteDateFilterPreset[];
    /**
     * Custom relative date filter presets
     */
    relativePreset?: DateFilterRelativeOptionGroup;
    /**
     * Named periods of date range parameters
     */
    periodPreset?: IUiPeriodPreset[];
}

/**
 * Absolute form date filter errors.
 *
 * @public
 */
export interface IDateFilterAbsoluteDateTimeFormErrors {
    invalidStartDate?: boolean;
    invalidEndDate?: boolean;
    startDateAfterEndDate?: boolean;
}

/**
 * Relative form date filter errors.
 *
 * @public
 */
export interface IDateFilterRelativeFormErrors {
    from?: string;
    to?: string;
}

/**
 * Extended date filter errors
 * @public
 */
export interface IExtendedDateFilterErrors {
    /**
     * Global absolute date filter errors
     */
    absoluteForm?: IDateFilterAbsoluteDateTimeFormErrors;
    /**
     * Global relative date filter errors
     */
    relativeForm?: IDateFilterRelativeFormErrors;
}
