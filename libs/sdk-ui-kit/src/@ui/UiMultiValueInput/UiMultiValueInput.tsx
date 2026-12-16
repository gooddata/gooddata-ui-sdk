// (C) 2007-2026 GoodData Corporation

import { type FocusEventHandler, type JSX, useCallback, useEffect, useRef } from "react";

import { FormattedMessage, useIntl } from "react-intl";

import { Input } from "../../Form/Input.js";
import { type IInputPureHandle } from "../../Form/InputPure.js";
import { LoadingSpinner } from "../../LoadingSpinner/LoadingSpinner.js";
import { type IAccessibilityConfigBase } from "../../typings/accessibility.js";
import { useIdPrefixed } from "../../utils/useId.js";
import { bem } from "../@utils/bem.js";
import { UiSearchResultsAnnouncement } from "../UiSearchResultsAnnouncement/UiSearchResultsAnnouncement.js";
import { UiTag } from "../UiTag/UiTag.js";

import { useMultiValueInput } from "./useMultiValueInput.js";

const { b, e } = bem("gd-ui-kit-multi-value-input");

/**
 * @internal
 */
export type IUiMultiValueInputAccessibilityConfig = Pick<
    IAccessibilityConfigBase,
    "ariaLabelledBy" | "ariaDescribedBy"
>;

/**
 * Props for {@link UiMultiValueInput}.
 *
 * @internal
 */
export interface IUiMultiValueInputProps {
    /**
     * Current values.
     *
     * A `null` value stands for an empty (null) value and is rendered with `emptyValueLabel`.
     * Without `emptyValueLabel`, the input never produces `null` values.
     */
    values: Array<string | null>;

    /**
     * Called with the new list of values whenever the user adds or removes a value.
     */
    onValuesChange?: (values: Array<string | null>) => void;

    /**
     * Placeholder of the text field.
     */
    placeholder?: string;

    /**
     * Whether the input is disabled.
     */
    isDisabled?: boolean;

    /**
     * Focuses the text field when the component mounts.
     */
    autoFocus?: boolean;

    /**
     * Called when the text field loses focus.
     */
    onBlur?: FocusEventHandler<HTMLInputElement>;

    /**
     * Shows the error state (red border) and marks the text field as invalid.
     */
    hasError?: boolean;

    /**
     * Shows the warning state (yellow border). The error state wins when both are set.
     */
    hasWarning?: boolean;

    /**
     * Localized label of the empty (null) value, e.g. "(empty value)".
     *
     * When set, a typed or pasted value equal to the label becomes `null` and `null` values are shown
     * with this label.
     */
    emptyValueLabel?: string;

    /**
     * Suggestions shown in a dropdown while the user types. Selecting a suggestion adds it as a value.
     * Already selected values are excluded.
     */
    autocompleteOptions?: string[];

    /**
     * Whether more suggestions match the typed text than `autocompleteOptions` holds.
     */
    hasMoreAutocompleteOptions?: boolean;

    /**
     * Called as the user types, so that the caller can fetch matching suggestions.
     */
    onAutocompleteSearch?: (searchString: string) => void;

    /**
     * Whether suggestions are being loaded.
     */
    isAutocompleteLoading?: boolean;

    /**
     * Id of the text field.
     */
    inputId?: string;

    /**
     * Accessibility attributes of the text field, e.g. the id of an external label.
     */
    accessibilityConfig?: IUiMultiValueInputAccessibilityConfig;

    /**
     * Base test id. The text field gets it as is, the value tags get `<id>-tag-<index>` and the loading
     * indicator of the suggestions gets `<id>-autocomplete-loading`.
     */
    dataTestId?: string;
}

/**
 * Wraps the first occurrence of `query` inside `text` in a `<strong>` tag for visual highlighting.
 * The match is case-insensitive; original casing of the text is preserved.
 */
function highlightMatch(text: string, query: string): JSX.Element {
    if (!query) return <>{text}</>;
    const lowerText = text.toLowerCase();
    const lowerQuery = query.toLowerCase();
    const matchIndex = lowerText.indexOf(lowerQuery);
    if (matchIndex === -1) return <>{text}</>;
    const before = text.slice(0, matchIndex);
    const match = text.slice(matchIndex, matchIndex + query.length);
    const after = text.slice(matchIndex + query.length);
    return (
        <>
            {before}
            <strong>{match}</strong>
            {after}
        </>
    );
}

/**
 * Input that turns typed text into a list of removable value tags.
 *
 * - Enter (or leaving the field) adds the typed text as a value.
 * - Pasted text containing commas or new lines is split into multiple values.
 * - Double quotes keep a comma inside a value, e.g. `"Berlin, Germany", Prague`.
 *
 * The component fills the width of its container and does not render a label; the caller owns the label
 * row and connects it through `accessibilityConfig`.
 *
 * @internal
 */
export function UiMultiValueInput(props: IUiMultiValueInputProps) {
    const {
        values,
        onValuesChange,
        placeholder,
        isDisabled,
        autoFocus,
        onBlur,
        hasError,
        hasWarning,
        emptyValueLabel,
        autocompleteOptions,
        hasMoreAutocompleteOptions,
        onAutocompleteSearch,
        isAutocompleteLoading,
        inputId: inputIdProp,
        accessibilityConfig,
        dataTestId = "ui-multi-value-input",
    } = props;

    const intl = useIntl();
    const previousValuesLengthRef = useRef<number>(values.length);
    const inputRef = useRef<IInputPureHandle | null>(null);
    const generatedInputId = useIdPrefixed("ui-multi-value-input");
    const inputId = inputIdProp ?? generatedInputId;
    const autocompleteListId = `${inputId}-autocomplete-list`;
    const groupValuesId = `${inputId}-group-values`;

    const {
        chipsContainerRef,
        valuesGroupRef,
        inputValue,
        valuesAnnouncement,
        getDisplayLabel,
        setInputValue,
        activeAutocompleteIndex,
        filteredSuggestions,
        shouldShowAutocompleteDropdown,
        suggestionsCount,
        hasMoreSuggestions,
        handleKeyDown,
        handleBlur,
        handlePaste,
        handleSelectSuggestion,
        handleRemoveValue,
        makeValuesGroupUnfocusable,
    } = useMultiValueInput({
        values,
        onValuesChange,
        onBlur,
        emptyValueLabel,
        autocompleteOptions,
        hasMoreAutocompleteOptions,
        onAutocompleteSearch,
        isAutocompleteLoading,
    });

    const getSuggestionsAnnouncement = useCallback(
        (count: number) =>
            hasMoreSuggestions
                ? intl.formatMessage(
                      { id: "multiValueInput.autocomplete.announcement.resultsMore" },
                      { count },
                  )
                : intl.formatMessage({ id: "multiValueInput.autocomplete.announcement.results" }, { count }),
        [intl, hasMoreSuggestions],
    );

    const hasValues = values.length > 0;
    const ariaDescribedByWithSummary =
        [accessibilityConfig?.ariaDescribedBy, hasValues ? groupValuesId : undefined]
            .filter(Boolean)
            .join(" ") || undefined;

    useEffect(() => {
        if (previousValuesLengthRef.current === 1 && values.length === 0) {
            requestAnimationFrame(() => {
                inputRef.current?.focus();
            });
        }
        previousValuesLengthRef.current = values.length;
    }, [values.length]);

    useEffect(() => {
        if (activeAutocompleteIndex === null) {
            return;
        }
        document
            .getElementById(`${autocompleteListId}-item-${activeAutocompleteIndex}`)
            ?.scrollIntoView?.({ block: "nearest" });
    }, [activeAutocompleteIndex, autocompleteListId]);

    const inputElement = (
        <Input
            ref={inputRef}
            id={inputId}
            type="text"
            className={e("input")}
            dataTestId={dataTestId}
            value={inputValue}
            onChange={(value) => setInputValue(String(value))}
            onKeyDown={handleKeyDown}
            onBlur={handleBlur}
            placeholder={placeholder}
            disabled={isDisabled}
            autofocus={autoFocus}
            accessibilityConfig={{
                role: "combobox",
                ariaAutocomplete: "list",
                ariaControls: autocompleteListId,
                ariaExpanded: shouldShowAutocompleteDropdown,
                ariaActiveDescendant:
                    activeAutocompleteIndex === null
                        ? undefined
                        : `${autocompleteListId}-item-${activeAutocompleteIndex}`,
                ariaLabelledBy: accessibilityConfig?.ariaLabelledBy,
                ariaDescribedBy: ariaDescribedByWithSummary,
                ariaInvalid: hasError || undefined,
            }}
        />
    );

    return (
        <div className={b()}>
            <div className="sr-only" id={groupValuesId}>
                <FormattedMessage id="multiValueInput.valuesGroupLabel" values={{ count: values.length }} />
            </div>

            <div
                className={e("container", {
                    hasError: Boolean(hasError),
                    hasWarning: Boolean(hasWarning) && !hasError,
                    hasValues,
                    isEmpty: !hasValues,
                })}
            >
                {hasValues ? (
                    <div className={e("chips-frame")} onPaste={handlePaste} ref={chipsContainerRef}>
                        <div
                            className={e("chips")}
                            role="group"
                            aria-labelledby={groupValuesId}
                            ref={valuesGroupRef}
                            onBlur={makeValuesGroupUnfocusable}
                        >
                            {values.map((value, index) => (
                                <UiTag
                                    key={`${value ?? "__null__"}-${index}`}
                                    label={getDisplayLabel(value)}
                                    isDeletable
                                    isDisabled={isDisabled}
                                    dataTestId={`${dataTestId}-tag-${index}`}
                                    tabIndex={-1}
                                    onDelete={(event) => {
                                        event.preventDefault();
                                        handleRemoveValue(value, index);
                                    }}
                                    onDeleteKeyDown={(event) => {
                                        if (event.key === "Enter" || event.key === " ") {
                                            event.preventDefault();
                                            event.stopPropagation();
                                            handleRemoveValue(value, index);
                                        }
                                    }}
                                    accessibilityConfig={{
                                        deleteAriaLabel: intl.formatMessage(
                                            { id: "multiValueInput.removeTagAriaLabel" },
                                            { value: getDisplayLabel(value) },
                                        ),
                                    }}
                                />
                            ))}
                        </div>
                    </div>
                ) : null}
                <div className={e("input-frame", { isStandalone: !hasValues })} onPaste={handlePaste}>
                    {inputElement}
                </div>
            </div>
            <ul
                id={autocompleteListId}
                className={e("autocomplete")}
                role="listbox"
                hidden={!shouldShowAutocompleteDropdown}
                aria-label={intl.formatMessage({ id: "multiValueInput.autocomplete.listLabel" })}
            >
                {shouldShowAutocompleteDropdown ? (
                    isAutocompleteLoading ? (
                        <li
                            className={e("autocomplete-loading")}
                            data-testid={`${dataTestId}-autocomplete-loading`}
                        >
                            <LoadingSpinner className="small" />
                        </li>
                    ) : (
                        filteredSuggestions.map((suggestion, index) => (
                            <li
                                key={suggestion}
                                id={`${autocompleteListId}-item-${index}`}
                                className={e("autocomplete-item", {
                                    isActive: index === activeAutocompleteIndex,
                                })}
                                role="option"
                                aria-selected={index === activeAutocompleteIndex}
                                // Prevent the input from blurring when clicking a suggestion.
                                onMouseDown={(event) => event.preventDefault()}
                                onClick={(event) => {
                                    event.preventDefault();
                                    handleSelectSuggestion(suggestion);
                                }}
                            >
                                {highlightMatch(suggestion, inputValue)}
                            </li>
                        ))
                    )
                ) : null}
            </ul>
            <div className="sr-only" aria-live="polite" aria-atomic="true" role="status">
                {valuesAnnouncement}
            </div>
            <UiSearchResultsAnnouncement
                // Remount for each query, so that the same count is announced again.
                key={inputValue.trim()}
                totalResults={suggestionsCount}
                resultsText={getSuggestionsAnnouncement}
                noResultsText={
                    hasMoreSuggestions
                        ? intl.formatMessage({
                              id: "multiValueInput.autocomplete.announcement.noResultsMore",
                          })
                        : intl.formatMessage({ id: "multiValueInput.autocomplete.announcement.noResults" })
                }
            />
        </div>
    );
}
