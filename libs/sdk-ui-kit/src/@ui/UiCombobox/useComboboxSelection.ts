// (C) 2026 GoodData Corporation

import { useCallback, useMemo, useState } from "react";

import type { IUiComboboxOption, UiComboboxInputChangeReason } from "./types.js";
import { normalizeValue } from "./utils.js";

/** @internal */
export interface IUseComboboxSelectionParams {
    options: IUiComboboxOption[];
    value?: string;
    defaultValue?: string;
    onValueChange?: (value: string, reason: UiComboboxInputChangeReason) => void;
    creatable?: boolean;
    selectedOptionId?: string | null;
    onSelectedOptionChange?: (option: IUiComboboxOption | undefined) => void;
    setIsOpen: (open: boolean) => void;
}

/**
 * @internal
 */
export function useComboboxSelection({
    options,
    value,
    defaultValue = "",
    onValueChange,
    creatable = false,
    selectedOptionId,
    onSelectedOptionChange,
    setIsOpen,
}: IUseComboboxSelectionParams) {
    const [inputValue, setInputValue] = useControlledValue({ value, defaultValue, onValueChange });

    const [pickedOption, setPickedOption] = useState<IUiComboboxOption | undefined>(undefined);
    const selectedOption =
        selectedOptionId === undefined
            ? pickedOption
            : options.find((option) => option.id === selectedOptionId);

    const resetState = useCallback(() => {
        setInputValue(defaultValue, "reset");
        setPickedOption(undefined);
        onSelectedOptionChange?.(undefined);
    }, [defaultValue, setInputValue, onSelectedOptionChange]);

    const clear = useCallback(() => {
        setInputValue("", "clear");
        setPickedOption(undefined);
        onSelectedOptionChange?.(undefined);
        setIsOpen(false);
    }, [setInputValue, onSelectedOptionChange, setIsOpen]);

    const availableOptions = useMemo(() => {
        const value = normalizeValue(inputValue);
        const selectedValue = selectedOption ? normalizeValue(selectedOption.label) : undefined;

        // Show all options when there is no value or the value is the same as the selected value
        if (!value || value === selectedValue) {
            return options;
        }

        const matchedOptions = options.filter((option) =>
            searchableTexts(option).some((text) => normalizeValue(text).includes(value)),
        );
        const hasExactMatch = matchedOptions.some((option) =>
            searchableTexts(option).some((text) => normalizeValue(text) === value),
        );

        // Add a creatable option if there are multiple matches and none matches the input exactly
        if (creatable && !hasExactMatch) {
            matchedOptions.push({
                id: `creatable/${inputValue}`,
                label: inputValue,
                creatable: true,
            });
        }

        return matchedOptions;
    }, [options, inputValue, selectedOption, creatable]);

    const selectOption = useCallback(
        (option: IUiComboboxOption) => {
            // Hover sets the highlight without checking `disabled`, so without
            // this guard a disabled row could be Enter-confirmed even though
            // clicking it is blocked in the list item.
            if (option.disabled) {
                return;
            }
            setPickedOption(option);
            setIsOpen(false);
            setInputValue(option.label, "selectOption");
            onSelectedOptionChange?.(option);
        },
        [setIsOpen, setInputValue, onSelectedOptionChange],
    );

    const onInputChange = useCallback(
        (next: string) => {
            setInputValue(next, "input");
            setIsOpen(true);
        },
        [setInputValue, setIsOpen],
    );

    const onInputBlur = useCallback(() => {
        if (inputValue && selectedOption && inputValue !== selectedOption.label && !creatable) {
            setInputValue(selectedOption.label, "blur");
        }
        setIsOpen(false);
    }, [inputValue, selectedOption, setInputValue, creatable, setIsOpen]);

    return useMemo(
        () => ({
            availableOptions,
            inputValue,
            onInputChange,
            onInputBlur,
            selectedOption,
            selectOption,
            resetState,
            clear,
        }),
        [
            availableOptions,
            inputValue,
            onInputChange,
            onInputBlur,
            selectedOption,
            selectOption,
            resetState,
            clear,
        ],
    );
}

function searchableTexts(option: IUiComboboxOption): string[] {
    return option.secondaryText === undefined ? [option.label] : [option.label, option.secondaryText];
}

function useControlledValue(params: {
    value: string | undefined;
    defaultValue: string;
    onValueChange?: (value: string, reason: UiComboboxInputChangeReason) => void;
}) {
    const { value, defaultValue, onValueChange } = params;
    const [uncontrolledValue, setUncontrolledValue] = useState(defaultValue);
    const isControlled = value !== undefined;
    const controlledValue = isControlled ? value : uncontrolledValue;

    const setControlledValue = useCallback(
        (newValue: string, reason: UiComboboxInputChangeReason) => {
            if (isControlled) {
                onValueChange?.(newValue, reason);
            } else {
                setUncontrolledValue(newValue);
            }
        },
        [isControlled, onValueChange],
    );

    return [controlledValue, setControlledValue] as const;
}
