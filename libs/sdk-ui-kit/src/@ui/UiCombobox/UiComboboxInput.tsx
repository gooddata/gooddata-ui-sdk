// (C) 2025-2026 GoodData Corporation

import {
    type FocusEvent,
    type KeyboardEvent,
    type MouseEvent,
    type Ref,
    forwardRef,
    useCallback,
    useRef,
} from "react";

import { useMergeRefs } from "@floating-ui/react";

import { type IAccessibilityConfigBase } from "../../typings/accessibility.js";
import { type SizeMedium, type SizeSmall } from "../@types/size.js";
import { useIsTextTruncated } from "../hooks/useIsTextTruncated.js";
import { UiIcon } from "../UiIcon/UiIcon.js";
import { UiTextInput } from "../UiTextInput/UiTextInput.js";
import { UiTooltip } from "../UiTooltip/UiTooltip.js";

import { e } from "./comboboxBem.js";
import { useComboboxState } from "./UiComboboxContext.js";

/** @internal */
export interface IUiComboboxInputProps {
    /**
     * Accessible name/description for the input (e.g. `ariaLabel`,
     * `ariaDescribedBy`). The combobox role and listbox-wiring attributes are
     * owned by the component and override anything passed here.
     */
    accessibilityConfig?: IAccessibilityConfigBase;
    /** Id of the input, for the `htmlFor` of a label outside the component. Generated when omitted. */
    id?: string;
    /** Visible placeholder. */
    placeholder?: string;
    /** Marks the field invalid: error-colored border plus `aria-invalid`. */
    isError?: boolean;
    /**
     * Height of the field: `"medium"` is 32px, `"small"` is 27px with smaller text.
     * Defaults to `"medium"`.
     */
    size?: SizeSmall | SizeMedium;
    /**
     * Shows the selected option like the value of a select while the input holds its label.
     *
     * @remarks
     * The label can't be edited, the option's secondary text follows it muted, a tooltip shows the
     * whole label when the field cuts it off, and Backspace or Delete clears the input and the
     * selection.
     */
    showSelectedOption?: boolean;
    /**
     * What a click into the input does: `true` opens the list and leaves an open list open, as a select
     * opens on a click, and `false` only focuses the input. Without it, a click opens and closes the
     * list in turn.
     *
     * @remarks
     * The chevron of `showChevron` opens and closes the list in every case, and the arrow keys and
     * typing open it.
     */
    openOnInputClick?: boolean;
    /**
     * Accessible name of a button that clears the input and the selection. The button shows while
     * the input has text. Without the name, there is no button.
     *
     * @remarks
     * The button is not a Tab stop, so that Tab moves on to the next field: the keyboard clears the
     * input by editing it, and a selection shown by `showSelectedOption` with Backspace or Delete.
     */
    clearButtonLabel?: string;
    /**
     * Shows a chevron at the end of the field. A click on it opens and closes the list.
     */
    showChevron?: boolean;
    /** Form field name forwarded to the underlying input. */
    name?: string;
    autoFocus?: boolean;
    onKeyDown?: (event: KeyboardEvent<HTMLInputElement>) => void;
    onFocus?: (event: FocusEvent<HTMLInputElement>) => void;
    onBlur?: (event: FocusEvent<HTMLInputElement>) => void;
    onClick?: (event: MouseEvent<HTMLInputElement>) => void;
    dataTestId?: string;
}

// The tooltip's anchor wraps the field, which keeps the full width it has without the tooltip.
const FULL_WIDTH_ANCHOR = { width: "100%" };

/**
 * Binds `UiTextInput` to the surrounding `UiCombobox` state: value, keyboard
 * handler, open/close, ARIA combobox+listbox attributes.
 *
 * @internal
 */
export const UiComboboxInput = forwardRef<HTMLInputElement, IUiComboboxInputProps>(
    function UiComboboxInput(props, forwardedRef) {
        const {
            accessibilityConfig,
            id,
            placeholder,
            isError,
            size,
            showSelectedOption = false,
            openOnInputClick,
            clearButtonLabel,
            showChevron = false,
            name,
            autoFocus,
            onKeyDown: callerOnKeyDown,
            onFocus: callerOnFocus,
            onBlur: callerOnBlur,
            onClick: callerOnClick,
            dataTestId,
        } = props;

        const {
            inputValue,
            onInputChange,
            onInputKeyDown,
            onInputBlur,
            isOpen,
            setIsOpen,
            anchorRef,
            activeOption,
            selectedOption,
            clear,
            shouldRenderPopup,
            listboxId,
        } = useComboboxState();

        const shownOption =
            showSelectedOption && selectedOption?.label === inputValue ? selectedOption : undefined;
        const inputRef = useRef<HTMLInputElement | null>(null);
        const shownLabel = useIsTextTruncated(shownOption?.label ?? "");
        const mergedInputRef = useMergeRefs([forwardedRef, inputRef, shownLabel.ref]);

        const handleKeyDown = useCallback(
            (event: KeyboardEvent<HTMLInputElement>) => {
                if (shownOption && (event.key === "Backspace" || event.key === "Delete")) {
                    event.preventDefault();
                    clear();
                    return;
                }
                onInputKeyDown(event);
                if (!event.isDefaultPrevented()) {
                    callerOnKeyDown?.(event);
                }
            },
            [shownOption, clear, onInputKeyDown, callerOnKeyDown],
        );

        const handleBlur = useCallback(
            (event: FocusEvent<HTMLInputElement>) => {
                onInputBlur();
                callerOnBlur?.(event);
            },
            [onInputBlur, callerOnBlur],
        );

        // Click toggles open state (matches floating-ui's default `useClick`),
        // so the user can also click to close, unless `openOnInputClick` says what a click does.
        // Focus alone doesn't open — Tab / programmatic focus shouldn't expand the listbox.
        const handleClick = useCallback(
            (event: MouseEvent<HTMLInputElement>) => {
                if (openOnInputClick === undefined) {
                    setIsOpen(!isOpen);
                } else if (openOnInputClick) {
                    setIsOpen(true);
                }
                callerOnClick?.(event);
            },
            [openOnInputClick, isOpen, setIsOpen, callerOnClick],
        );

        const textInput = (
            <UiTextInput
                id={id}
                inputRef={mergedInputRef}
                wrapperRef={anchorRef as Ref<HTMLDivElement>}
                value={inputValue}
                onChange={onInputChange}
                name={name}
                placeholder={placeholder}
                isError={isError}
                size={size}
                readOnly={shownOption !== undefined}
                secondaryText={shownOption?.secondaryText}
                onIconAfter={
                    clearButtonLabel && inputValue
                        ? {
                              icon: "cross",
                              ariaLabel: clearButtonLabel,
                              tabIndex: -1,
                              onClick: () => {
                                  clear();
                                  inputRef.current?.focus();
                              },
                          }
                        : undefined
                }
                trailing={
                    showChevron ? (
                        // Decorative: the keyboard opens and closes the list with the arrow keys and Escape.
                        <span
                            className={e("chevron")}
                            aria-hidden
                            // Keeps the focus in the input, so that a blur does not close the list first.
                            onMouseDown={(event) => event.preventDefault()}
                            onClick={() => {
                                inputRef.current?.focus();
                                setIsOpen(!isOpen);
                            }}
                        >
                            <UiIcon type={isOpen ? "navigateUp" : "navigateDown"} size={14} />
                        </span>
                    ) : undefined
                }
                autoFocus={autoFocus}
                // Browser autofill would overlap the listbox; the combobox
                // owns its own typeahead so we suppress all native suggestions.
                autoComplete="off"
                autoCapitalize="none"
                autoCorrect="off"
                dataTestId={dataTestId}
                onKeyDown={handleKeyDown}
                onFocus={callerOnFocus}
                onBlur={handleBlur}
                onClick={handleClick}
                accessibilityConfig={{
                    ...accessibilityConfig,
                    role: "combobox",
                    ariaAutocomplete: "list",
                    ariaExpanded: isOpen,
                    ariaActiveDescendant: activeOption?.id,
                    ariaHaspopup: "listbox",
                    // `UiComboboxPopup` renders the listbox only while open and `shouldRenderPopup`.
                    ariaControls: isOpen && shouldRenderPopup ? listboxId : undefined,
                }}
            />
        );

        if (!showSelectedOption) {
            return textInput;
        }

        return (
            <UiTooltip
                anchor={textInput}
                anchorWrapperStyles={FULL_WIDTH_ANCHOR}
                content={shownOption?.label}
                triggerBy={["hover", "focus"]}
                disabled={!shownOption || !shownLabel.isTruncated}
                // The input holds the whole label already.
                accessibilityHidden
            />
        );
    },
);
