// (C) 2007-2026 GoodData Corporation

import { type FocusEventHandler } from "react";

import { UiMultiValueInput } from "@gooddata/sdk-ui-kit";

/**
 * Props for ArbitraryValuesInput component.
 *
 * @alpha
 */
export interface IArbitraryValuesInputProps {
    /**
     * Current values
     */
    values: Array<string | null>;

    /**
     * Callback when values change
     */
    onValuesChange?: (values: Array<string | null>) => void;

    /**
     * Placeholder text
     */
    placeholder?: string;

    /**
     * Whether the input is disabled
     */
    disabled?: boolean;

    /**
     * Callback when input loses focus.
     */
    onBlur?: FocusEventHandler<HTMLInputElement>;

    /**
     * Whether empty-value validation should be shown.
     */
    hasEmptyError?: boolean;

    /**
     * True when at value limit (warning state) - yellow border on container.
     */
    hasValuesLimitReachedWarning?: boolean;

    /**
     * True when value limit exceeded (error state) - red border on container.
     */
    hasValuesLimitExceededError?: boolean;

    /**
     * Localized display string for empty value (e.g. "(empty value)").
     * Used for parsing input and displaying empty string values.
     */
    emptyValueDisplay: string;

    /**
     * Optional list of autocomplete suggestions. When provided, a dropdown of matching
     * options is shown while the user types. Selecting an option adds it as a chip.
     * Already-selected values are excluded from the suggestions.
     */
    autocompleteOptions?: string[];

    /**
     * Whether more suggestions match the typed text than autocompleteOptions holds.
     */
    hasMoreAutocompleteOptions?: boolean;

    /**
     * Optional callback to trigger a search for autocomplete suggestions.
     * When provided, this will be called as the user types to fetch matching elements
     * from the backend.
     */
    onAutocompleteSearch?: (searchString: string) => void;

    /**
     * Whether autocomplete is currently loading results from the backend.
     */
    isAutocompleteLoading?: boolean;

    /**
     * Optional id of the values input.
     */
    inputId?: string;

    /**
     * Optional id of an external label that describes this control.
     */
    ariaLabelledBy?: string;

    /**
     * Optional id(s) of elements that describe this control.
     */
    ariaDescribedBy?: string;
}

/**
 * Input component that creates values from comma-separated or newline-separated input.
 * Supports double quotes for values containing commas.
 * Used for arbitrary filtering operators.
 *
 * @alpha
 */
export function ArbitraryValuesInput(props: IArbitraryValuesInputProps) {
    const {
        values,
        onValuesChange,
        placeholder,
        disabled,
        onBlur,
        hasEmptyError,
        hasValuesLimitReachedWarning,
        hasValuesLimitExceededError,
        emptyValueDisplay,
        autocompleteOptions,
        hasMoreAutocompleteOptions,
        onAutocompleteSearch,
        isAutocompleteLoading,
        inputId,
        ariaLabelledBy,
        ariaDescribedBy,
    } = props;

    return (
        <UiMultiValueInput
            values={values}
            onValuesChange={onValuesChange}
            placeholder={placeholder}
            isDisabled={disabled}
            onBlur={onBlur}
            hasError={hasEmptyError || hasValuesLimitExceededError}
            hasWarning={hasValuesLimitReachedWarning}
            emptyValueLabel={emptyValueDisplay}
            autocompleteOptions={autocompleteOptions}
            hasMoreAutocompleteOptions={hasMoreAutocompleteOptions}
            onAutocompleteSearch={onAutocompleteSearch}
            isAutocompleteLoading={isAutocompleteLoading}
            inputId={inputId}
            accessibilityConfig={{ ariaLabelledBy, ariaDescribedBy }}
            dataTestId="text-filter-values-input"
        />
    );
}
