// (C) 2026 GoodData Corporation

import {
    type ChangeEvent,
    type FocusEventHandler,
    type KeyboardEventHandler,
    type MouseEventHandler,
    type ReactNode,
    type Ref,
    useId,
    useRef,
} from "react";

import { useMergeRefs } from "@floating-ui/react";

import { type IAccessibilityConfigBase } from "../../typings/accessibility.js";
import { accessibilityConfigToAttributes } from "../../typings/utilities.js";
import { type IconType } from "../@types/icon.js";
import { type SizeLarge, type SizeMedium, type SizeSmall } from "../@types/size.js";
import { bem } from "../@utils/bem.js";
import { UiIcon } from "../UiIcon/UiIcon.js";
import { UiIconButton } from "../UiIconButton/UiIconButton.js";

const { b, e } = bem("gd-ui-kit-text-input");

/**
 * Clickable trailing icon button (e.g. a clear button). Bundles its own
 * accessible name so the button can never be rendered unnamed.
 *
 * @internal
 */
export interface IUiTextInputIconAfterButton {
    /** Icon rendered inside the button. */
    icon: IconType;
    /** Fires on click. */
    onClick: () => void;
    /** Accessible name for the icon-only button. */
    ariaLabel: string;
    /** `-1` leaves the button out of the Tab order, for an action that has a key of its own. */
    tabIndex?: number;
}

/**
 * @internal
 */
export interface IUiTextInputProps {
    /** HTML input `type`. Defaults to `"text"`. */
    type?: "text" | "search" | "email" | "url";
    /** Id of the input, for the `htmlFor` of a label outside the component. Generated when omitted. */
    id?: string;
    /** Current value. */
    value: string;
    /** Fires with the next value on every change. */
    onChange: (next: string) => void;
    /** Optional label rendered above the input. */
    label?: string;
    /**
     * Height of the field: `"medium"` is 32px, `"small"` is 27px with smaller text, `"large"` is 44px
     * with larger text.
     * Defaults to `"medium"`.
     */
    size?: SizeSmall | SizeMedium | SizeLarge;
    /** Placeholder shown when the input is empty. */
    placeholder?: string;
    /**
     * Short muted text shown right after the value, for example a code.
     *
     * @remarks
     * While it is set, the input is as wide as its value, so the text follows the value. A browser
     * without `field-sizing: content` shows the text at the end of the field instead. In a field too
     * narrow for both, the value is cut off first, down to a third of the field, and then the text, so
     * both end with an ellipsis. A click on the text or on the rest of the field reaches the input, as a
     * click on its label does. The input's accessible description starts with the text.
     */
    secondaryText?: string;
    /** Optional icon rendered inside the input at the start. */
    iconBefore?: IconType;
    /** Optional static (non-interactive) icon rendered inside the input at the end. */
    iconAfter?: IconType;
    /**
     * Optional interactive trailing icon button (e.g. a clear button). Takes
     * precedence over `iconAfter`. Carries its own `ariaLabel`, so the button
     * always has an accessible name.
     */
    onIconAfter?: IUiTextInputIconAfterButton;
    /**
     * Content shown at the very end of the field, after the trailing icon, for example a chevron
     * that opens a list.
     */
    trailing?: ReactNode;
    /** Accessibility config forwarded to the input element. */
    accessibilityConfig?: IAccessibilityConfigBase;
    /** Marks the field invalid: error-colored border plus `aria-invalid`. */
    isError?: boolean;
    /**
     * Message below the field. It marks the field invalid and is the accessible description of the input.
     */
    errorMessage?: string;
    /** Marks the input as required for the browser and for assistive technology. */
    isRequired?: boolean;
    disabled?: boolean;
    /** The value can't be edited, but the input can still take the focus. */
    readOnly?: boolean;
    autoFocus?: boolean;
    /** Forwarded to the input element. Use for autocomplete / combobox patterns. */
    onKeyDown?: KeyboardEventHandler<HTMLInputElement>;
    /** Forwarded to the input element. */
    onFocus?: FocusEventHandler<HTMLInputElement>;
    /** Forwarded to the input element. */
    onBlur?: FocusEventHandler<HTMLInputElement>;
    /** Forwarded to the input element. */
    onClick?: MouseEventHandler<HTMLInputElement>;
    /** Test id forwarded to the input element. */
    dataTestId?: string;
    inputRef?: Ref<HTMLInputElement>;
    /** Use as the floating-popup anchor when the popup should match the full field width. */
    wrapperRef?: Ref<HTMLDivElement>;
    name?: string;
    /**
     * Browser-autofill control. Combobox/autocomplete patterns should set
     * `"off"` so the native dropdown doesn't overlap the listbox.
     */
    autoComplete?: string;
    autoCapitalize?: string;
    autoCorrect?: string;
}

/**
 * Single-line text input with optional label and leading / trailing icons.
 * The kit's canonical text-field rendering: 32px height (27px when `size` is `"small"`, 44px when
 * it is `"large"`), 1px complementary-4 border, inset shadow, primary-blue focus state.
 *
 * @internal
 */
export function UiTextInput({
    type = "text",
    id: idProp,
    value,
    onChange,
    label,
    size = "medium",
    placeholder,
    secondaryText,
    iconBefore,
    iconAfter,
    onIconAfter,
    trailing,
    accessibilityConfig,
    isError: isErrorProp = false,
    errorMessage,
    isRequired = false,
    disabled = false,
    readOnly = false,
    autoFocus = false,
    onKeyDown,
    onFocus,
    onBlur,
    onClick,
    dataTestId,
    inputRef,
    wrapperRef,
    name,
    autoComplete,
    autoCapitalize,
    autoCorrect,
}: IUiTextInputProps) {
    const generatedId = useId();
    const id = idProp ?? generatedId;
    const secondaryTextId = useId();
    const localInputRef = useRef<HTMLInputElement>(null);
    const mergedInputRef = useMergeRefs([inputRef, localInputRef]);
    const errorId = `${id}-error`;
    const isError = isErrorProp || !!errorMessage;
    const { ariaLabel, ariaDescribedBy, ...restA11y } = accessibilityConfig ?? {};
    const describedBy = [
        secondaryText ? secondaryTextId : undefined,
        ariaDescribedBy,
        errorMessage ? errorId : undefined,
    ]
        .filter(Boolean)
        .join(" ");
    // When a visible <label> is present, the label provides the accessible name;
    // forwarding aria-label would override it (WCAG name-in-name mismatch).
    const inputA11y = label ? restA11y : { ...restA11y, ariaLabel };

    return (
        <div ref={wrapperRef} className={b()}>
            {label ? (
                <label className={e("label")} htmlFor={id}>
                    {label}
                </label>
            ) : null}
            <div className={e("field", { disabled, error: isError, size })}>
                {iconBefore ? (
                    <span className={e("icon-before")}>
                        <UiIcon type={iconBefore} size={14} />
                    </span>
                ) : null}
                <input
                    ref={mergedInputRef}
                    id={id}
                    name={name}
                    type={type}
                    className={e("input", { "fit-value": Boolean(secondaryText) })}
                    value={value}
                    placeholder={placeholder}
                    disabled={disabled}
                    readOnly={readOnly}
                    autoFocus={autoFocus}
                    autoComplete={autoComplete}
                    autoCapitalize={autoCapitalize}
                    autoCorrect={autoCorrect}
                    data-testid={dataTestId}
                    onChange={(event: ChangeEvent<HTMLInputElement>) => onChange(event.target.value)}
                    onKeyDown={onKeyDown}
                    onFocus={onFocus}
                    onBlur={onBlur}
                    onClick={onClick}
                    required={isRequired || undefined}
                    aria-invalid={isError || undefined}
                    {...accessibilityConfigToAttributes(inputA11y)}
                    aria-describedby={describedBy || undefined}
                />
                {secondaryText ? (
                    <span
                        className={e("secondary-text")}
                        aria-hidden
                        // Keep focus in the input so blur does not close the list before the click.
                        onMouseDown={(event) => event.preventDefault()}
                        onClick={() => {
                            if (!disabled) {
                                localInputRef.current?.focus();
                                localInputRef.current?.click();
                            }
                        }}
                    >
                        <span id={secondaryTextId}>{secondaryText}</span>
                    </span>
                ) : null}
                {onIconAfter ? (
                    <span className={e("icon-after")}>
                        <UiIconButton
                            icon={onIconAfter.icon}
                            size="xxsmall"
                            variant="tertiary"
                            onClick={onIconAfter.onClick}
                            isDisabled={disabled}
                            label={onIconAfter.ariaLabel}
                            tabIndex={onIconAfter.tabIndex}
                            iconColor="complementary-6"
                        />
                    </span>
                ) : iconAfter ? (
                    <span className={e("icon-after")}>
                        <UiIcon type={iconAfter} size={14} />
                    </span>
                ) : null}
                {trailing ? <span className={e("trailing")}>{trailing}</span> : null}
            </div>
            {errorMessage ? (
                <p className={e("error-message")} id={errorId} role="alert">
                    <span className={e("error-icon")}>
                        <UiIcon
                            type="exclamationCircle"
                            size={16}
                            color="error"
                            accessibilityConfig={{ ariaHidden: true }}
                        />
                    </span>
                    {errorMessage}
                </p>
            ) : null}
        </div>
    );
}
