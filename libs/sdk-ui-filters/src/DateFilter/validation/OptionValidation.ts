// (C) 2007-2026 GoodData Corporation

import {
    compareDatePeriodLiterals,
    isAbsoluteDateFilterForm,
    isRelativeDateFilterForm,
    isValidDatePeriodLiteral,
} from "@gooddata/sdk-model";

import {
    type DateFilterOption,
    type IDateFilterAbsoluteDateTimeFormErrors,
    type IDateFilterOptionsByType,
    type IDateFilterRelativeFormErrors,
    type IExtendedDateFilterErrors,
    type IUiAbsoluteDateFilterForm,
    type IUiAbsoluteGranularityDateFilterForm,
    type IUiRelativeDateFilterForm,
    isUiAbsoluteGranularityDateFilterForm,
} from "../interfaces/index.js";
import {
    convertPlatformDateStringToDate,
    normalizePlatformTime,
    splitPlatformDateTime,
} from "../utils/DateConversions.js";

const validateVisibility = (filterOption: DateFilterOption): IExtendedDateFilterErrors => {
    const errors: { [key in keyof IDateFilterOptionsByType]?: object } = {};
    if (!filterOption.visible) {
        // indicate that the Apply button should be disabled, it makes no sense for hidden forms
        errors[isUiAbsoluteGranularityDateFilterForm(filterOption) ? "absoluteForm" : filterOption.type] = {};
    }
    return errors;
};

const setError = (
    errors: IExtendedDateFilterErrors,
    field: keyof IDateFilterAbsoluteDateTimeFormErrors,
): IExtendedDateFilterErrors => {
    return {
        ...errors,
        absoluteForm: {
            ...errors.absoluteForm,
            [field]: true,
        },
    };
};

// Times of one day compare as text, like the static period form: as dates, a DST-skipped time would shift.
const isStartAfterEnd = (from: string | undefined, to: string | undefined): boolean => {
    // Other values (from untyped callers) compare as browser dates.
    if (typeof from === "string" && typeof to === "string") {
        const start = splitPlatformDateTime(from);
        const end = splitPlatformDateTime(to);
        const startTime = normalizePlatformTime(start.time, true);
        const endTime = normalizePlatformTime(end.time, true);
        if (start.date === end.date && startTime && endTime) {
            return startTime > endTime;
        }
    }
    return (convertPlatformDateStringToDate(from) ?? 0) > (convertPlatformDateStringToDate(to) ?? 0);
};

// The responsibility to show specific errors and warnings is absolute date filter form component
// responsibility as the error states are hyper specific to the user input. Here we only check for issues that
// prevents form submitting.
const validateAbsoluteForm = (filterOption: IUiAbsoluteDateFilterForm): IExtendedDateFilterErrors => {
    let errors = validateVisibility(filterOption);

    // Untyped callers can pass null.
    if (filterOption.from === undefined || filterOption.from === null) {
        errors = setError(errors, "invalidStartDate");
    }

    if (filterOption.to === undefined || filterOption.to === null) {
        errors = setError(errors, "invalidEndDate");
    }

    // both dates are correct, lets proceed to checks that requires both dates
    if (errors.absoluteForm === undefined && isStartAfterEnd(filterOption.from, filterOption.to)) {
        errors = setError(errors, "startDateAfterEndDate");
    }

    return errors.absoluteForm === undefined ? {} : errors;
};

const validateAbsoluteGranularityForm = (
    filterOption: IUiAbsoluteGranularityDateFilterForm,
): IExtendedDateFilterErrors => {
    const { granularity, from, to } = filterOption;
    let errors = validateVisibility(filterOption);

    if (!isValidDatePeriodLiteral(granularity, from)) {
        errors = setError(errors, "invalidStartDate");
    }

    if (!isValidDatePeriodLiteral(granularity, to)) {
        errors = setError(errors, "invalidEndDate");
    }

    if (errors.absoluteForm === undefined && compareDatePeriodLiterals(granularity, from!, to!) > 0) {
        errors = setError(errors, "startDateAfterEndDate");
    }

    return errors.absoluteForm === undefined ? {} : errors;
};

const validateRelativeForm = (filterOption: IUiRelativeDateFilterForm): IExtendedDateFilterErrors => {
    const errors = validateVisibility(filterOption);
    const relativeFormKeys: Array<keyof IDateFilterRelativeFormErrors> = ["from", "to"];
    relativeFormKeys.forEach((field) => {
        if (filterOption[field] === undefined) {
            errors.relativeForm = errors.relativeForm || {};
            // There is no validation message as we have no place to show it
        }
    });
    return errors.relativeForm ? errors : {};
};

/**
 * @beta
 */
export const validateFilterOption = (filterOption: DateFilterOption): IExtendedDateFilterErrors => {
    if (isAbsoluteDateFilterForm(filterOption)) {
        return validateAbsoluteForm(filterOption);
    } else if (isUiAbsoluteGranularityDateFilterForm(filterOption)) {
        return validateAbsoluteGranularityForm(filterOption);
    } else if (isRelativeDateFilterForm(filterOption)) {
        return validateRelativeForm(filterOption);
    } else {
        return validateVisibility(filterOption);
    }
};
