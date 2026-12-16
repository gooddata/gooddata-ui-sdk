// (C) 2007-2026 GoodData Corporation

import {
    type ClipboardEvent,
    type FocusEvent,
    type FocusEventHandler,
    type KeyboardEvent,
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";

import { useIntl } from "react-intl";

import { isArrowDownKey, isEnterKey, isEscapeKey } from "../../utils/events.js";

import { parseMultiValueInput } from "./parseMultiValueInput.js";

interface IUseMultiValueInputParams {
    values: Array<string | null>;
    onValuesChange?: (values: Array<string | null>) => void;
    onBlur?: FocusEventHandler<HTMLInputElement>;
    emptyValueLabel?: string;
    autocompleteOptions?: string[];
    hasMoreAutocompleteOptions?: boolean;
    onAutocompleteSearch?: (searchString: string) => void;
    isAutocompleteLoading?: boolean;
}

export function useMultiValueInput({
    values,
    onValuesChange,
    onBlur,
    emptyValueLabel,
    autocompleteOptions,
    hasMoreAutocompleteOptions,
    onAutocompleteSearch,
    isAutocompleteLoading,
}: IUseMultiValueInputParams) {
    const intl = useIntl();
    const [inputValue, setInputValue] = useState("");
    const [activeAutocompleteIndex, setActiveAutocompleteIndex] = useState<number | null>(null);
    const [autocompletesDismissed, setAutocompleteDismissed] = useState(false);
    const [valuesAnnouncement, setValuesAnnouncement] = useState<string>("");

    const chipsContainerRef = useRef<HTMLDivElement>(null);
    const valuesGroupRef = useRef<HTMLDivElement>(null);
    const prevValuesLengthRef = useRef<number>(values.length);

    const filteredSuggestions = useMemo(() => {
        if (!autocompleteOptions?.length || !inputValue.trim() || autocompletesDismissed) {
            return [];
        }
        const q = inputValue.toLowerCase();
        const stringValues = values.filter((v): v is string => v !== null);
        return autocompleteOptions.filter(
            (opt) => opt.toLowerCase().includes(q) && !stringValues.includes(opt),
        );
    }, [autocompleteOptions, inputValue, values, autocompletesDismissed]);

    const shouldShowAutocompleteDropdown =
        Boolean(inputValue.trim()) &&
        !autocompletesDismissed &&
        (filteredSuggestions.length > 0 || isAutocompleteLoading);
    // while loading only the spinner is rendered, so the suggestions must not be reachable by keyboard
    const isAutocompleteOpen = filteredSuggestions.length > 0 && !isAutocompleteLoading;
    const suggestionsCount =
        autocompleteOptions !== undefined &&
        inputValue.trim() &&
        !autocompletesDismissed &&
        !isAutocompleteLoading
            ? filteredSuggestions.length
            : undefined;
    // Options can come from a page for an earlier query.
    // Only a page for the typed text tells that more suggestions exist.
    const hasMoreSuggestions =
        Boolean(hasMoreAutocompleteOptions) &&
        suggestionsCount !== undefined &&
        (autocompleteOptions?.every((opt) => opt.toLowerCase().includes(inputValue.toLowerCase())) ?? false);

    useEffect(() => {
        setActiveAutocompleteIndex(null);
        setAutocompleteDismissed(false);
    }, [inputValue]);

    useEffect(() => {
        // the highlighted suggestion is not rendered while loading, so it must not stay active
        if (isAutocompleteLoading) {
            setActiveAutocompleteIndex(null);
        }
    }, [isAutocompleteLoading]);

    useEffect(() => {
        if (inputValue.trim() && onAutocompleteSearch) {
            onAutocompleteSearch(inputValue);
        }
    }, [inputValue, onAutocompleteSearch]);

    useEffect(() => {
        if (chipsContainerRef.current && values.length > prevValuesLengthRef.current) {
            const container = chipsContainerRef.current;
            container.scrollTop = container.scrollHeight;
        }
        prevValuesLengthRef.current = values.length;
    }, [values]);

    const focusValuesGroup = useCallback(() => {
        requestAnimationFrame(() => {
            if (valuesGroupRef.current) {
                // set tabindex to 0 to make the filter group focusable and preserve the tab order
                valuesGroupRef.current.tabIndex = 0;
                valuesGroupRef.current.focus();
            }
        });
    }, []);

    const getDisplayLabel = useCallback(
        (value: string | null) => {
            if (value === null) {
                return emptyValueLabel ?? "";
            }
            if (value === "") {
                return '""';
            }
            return value;
        },
        [emptyValueLabel],
    );

    const announceValuesChanged = useCallback((message: string) => {
        setTimeout(() => {
            // Defer announcement to next render so screen reader doesn't skip it
            setValuesAnnouncement(message);
        });
    }, []);

    const mergeParsedValues = useCallback(
        (parsed: Array<string | null>) => {
            const combined: Array<string | null> = [...values];
            const addedValues: Array<string | null> = [];
            for (const v of parsed) {
                const alreadyExists = combined.includes(v);
                if (!alreadyExists) {
                    combined.push(v);
                    addedValues.push(v);
                }
            }

            if (!addedValues.length) {
                return;
            }

            onValuesChange?.(combined);

            const addedValuesLabel = addedValues.map((value) => getDisplayLabel(value)).join(", ");
            const message = intl.formatMessage(
                {
                    id: "multiValueInput.announcement.valueAdded",
                },
                { values: addedValuesLabel },
            );
            announceValuesChanged(message);
        },
        [values, onValuesChange, getDisplayLabel, intl, announceValuesChanged],
    );

    const handleParseAndAdd = useCallback(
        (raw: string) => {
            if (!raw.trim()) return;
            const parsed = parseMultiValueInput(raw, emptyValueLabel);
            if (parsed.length > 0) {
                mergeParsedValues(parsed);
            }
        },
        [emptyValueLabel, mergeParsedValues],
    );

    const handleSelectSuggestion = useCallback(
        (suggestion: string) => {
            mergeParsedValues([suggestion]);
            setInputValue("");
            setActiveAutocompleteIndex(null);
        },
        [mergeParsedValues],
    );

    const handleBlur = useCallback(
        (e: FocusEvent<HTMLInputElement>) => {
            if (inputValue.trim()) {
                handleParseAndAdd(inputValue);
                setInputValue("");
            }
            onBlur?.(e);
        },
        [inputValue, handleParseAndAdd, onBlur],
    );

    const handlePaste = useCallback(
        (event: ClipboardEvent) => {
            const pasted = event.clipboardData.getData("text");
            if (pasted.includes(",") || pasted.includes("\n")) {
                event.preventDefault();
                handleParseAndAdd(pasted);
            }
        },
        [handleParseAndAdd],
    );

    const handleRemoveValue = useCallback(
        (value: string | null, index: number) => {
            const message = intl.formatMessage(
                { id: "multiValueInput.announcement.valueRemoved" },
                { value: getDisplayLabel(value) },
            );
            announceValuesChanged(message);
            onValuesChange?.(values.filter((_, i) => i !== index));
            if (values.length > 1) {
                focusValuesGroup();
            }
        },
        [values, onValuesChange, focusValuesGroup, announceValuesChanged, getDisplayLabel, intl],
    );

    const handleKeyDown = useCallback(
        (event: KeyboardEvent) => {
            // While an input method composes text (e.g. Japanese), the keys are its own; Safari reports
            // the key that ends the composition after it, with only the keyCode 229 left.
            if (event.nativeEvent.isComposing || event.keyCode === 229) {
                return;
            }
            if (shouldShowAutocompleteDropdown && isEscapeKey(event)) {
                event.preventDefault();
                event.stopPropagation();
                setAutocompleteDismissed(true);
                setActiveAutocompleteIndex(null);
                return;
            }
            if (isAutocompleteOpen) {
                if (isArrowDownKey(event)) {
                    event.preventDefault();
                    setActiveAutocompleteIndex((prev) =>
                        prev === null ? 0 : Math.min(prev + 1, filteredSuggestions.length - 1),
                    );
                    return;
                }
                if (event.key === "ArrowUp") {
                    event.preventDefault();
                    setActiveAutocompleteIndex((prev) =>
                        prev === null ? filteredSuggestions.length - 1 : Math.max(prev - 1, 0),
                    );
                    return;
                }
            }
            if (isEnterKey(event) && inputValue.trim()) {
                event.preventDefault();
                if (
                    isAutocompleteOpen &&
                    activeAutocompleteIndex !== null &&
                    filteredSuggestions[activeAutocompleteIndex]
                ) {
                    handleSelectSuggestion(filteredSuggestions[activeAutocompleteIndex]);
                } else {
                    handleParseAndAdd(inputValue);
                    setInputValue("");
                }
            }
        },
        [
            shouldShowAutocompleteDropdown,
            isAutocompleteOpen,
            filteredSuggestions,
            inputValue,
            handleParseAndAdd,
            activeAutocompleteIndex,
            handleSelectSuggestion,
        ],
    );

    const makeValuesGroupUnfocusable = useCallback(() => {
        requestAnimationFrame(() => {
            if (valuesGroupRef.current) {
                valuesGroupRef.current.removeAttribute("tabindex");
            }
        });
    }, []);

    return {
        chipsContainerRef,
        valuesGroupRef,
        inputValue,
        valuesAnnouncement,
        getDisplayLabel,
        setInputValue,
        activeAutocompleteIndex,
        filteredSuggestions,
        shouldShowAutocompleteDropdown,
        isAutocompleteOpen,
        suggestionsCount,
        hasMoreSuggestions,
        handleKeyDown,
        handleBlur,
        handlePaste,
        handleSelectSuggestion,
        handleRemoveValue,
        makeValuesGroupUnfocusable,
    };
}
