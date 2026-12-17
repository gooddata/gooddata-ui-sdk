// (C) 2026 GoodData Corporation

import {
    type ChangeEvent,
    type InputHTMLAttributes,
    type KeyboardEvent,
    type MouseEvent,
    forwardRef,
    useCallback,
    useContext,
    useEffect,
    useState,
} from "react";

import { isArrowDownKey, isArrowKey } from "@gooddata/sdk-ui-kit";

import { PeriodFieldError } from "./PeriodFieldError.js";
import { isPeriodGridKey } from "./periodGridNavigation.js";
import { PeriodRangeAccessibilityContext } from "./periodRangePickerAccessibility.js";

interface IAccessibleFieldInputProps extends InputHTMLAttributes<HTMLInputElement> {
    "date-range"?: "start" | "end";
}

/**
 * Replaces the plain `<input>` rc-picker renders for each half of the date range, adding the accessibility
 * attributes our a11y model needs - a visible label that doubles as the accessible name, an invalid state,
 * and a description pointing at a format hint or an error - plus that field's own leading calendar icon and
 * bordered box. Typing, masking and focus stay with rc-picker.
 *
 * @remarks
 * The label and the icon are rendered here because rc-picker's own icon props render once for the whole
 * range control, not once per field, and rc-picker has no per-field label slot. Returning a fragment is
 * safe: rc-picker reaches the input through `ref`. The icon is inert - `aria-hidden` plus
 * `pointer-events: none` - so it adds no tab stop, and it is positioned over the input rather than beside
 * it, so a click on it activates this field.
 *
 * Facts only observable here - whether the typed text parses (and if not, whether it names a day that does
 * not exist) and whether the field is blank - are reported upward raw, via an effect; the surrounding picker
 * turns them into an error kind or message. The user emptying the field is reported too, as it happens.
 */
export const AccessibleFieldInput = forwardRef<HTMLInputElement, IAccessibleFieldInputProps>((props, ref) => {
    const { "date-range": side, "aria-invalid": rcPickerInvalid, onKeyDown, onChange, ...restProps } = props;
    const accessibility = useContext(PeriodRangeAccessibilityContext);
    const field = side ? accessibility?.[side] : undefined;
    const isCalendarOpen = accessibility?.isCalendarOpen ?? false;
    const onFieldCleared = accessibility?.onFieldCleared;
    const onFieldTyped = accessibility?.onFieldTyped;
    const onRequestOpen = accessibility?.onRequestOpen;
    const onEnterCommit = accessibility?.onEnterCommit;
    const onEscapeCommit = accessibility?.onEscapeCommit;
    const hasTimeField = accessibility?.renderTimeField !== undefined;
    const isGridNavigable = accessibility?.isGridNavigable ?? false;
    const isNavigationPanel = accessibility?.isNavigationPanel ?? false;
    const activeCellId =
        side && accessibility?.activeCell?.side === side ? accessibility.activeCell.id : undefined;
    const onActivateGrid = accessibility?.onActivateGrid;
    const onMoveActiveCell = accessibility?.onMoveActiveCell;
    const onSelectActiveCell = accessibility?.onSelectActiveCell;
    const onDeactivateGrid = accessibility?.onDeactivateGrid;
    // rc-picker sets its invalid flag only on typing and keeps it after a calendar pick replaces the text,
    // so it is trusted only while the field still holds what the user typed.
    const [typedText, setTypedText] = useState<string>();
    const hasParseError = rcPickerInvalid === true && props.value === typedText;
    const isNonexistentDate =
        hasParseError && (accessibility?.isNonexistentDate?.(String(props.value ?? "")) ?? false);
    const isBlank = !props.value;

    // Focuses the field while the click is still bubbling: rc-picker moves focus to the start field on any click
    // that finds focus outside the picker, and the label's own focusing runs only after the click, so the start
    // field would be focused and blurred first, which commits it and shows its empty error.
    const handleLabelClick = useCallback((e: MouseEvent<HTMLLabelElement>) => {
        e.currentTarget.control?.focus();
    }, []);

    useEffect(() => {
        if (side) {
            accessibility?.onFieldStateChange(side, { hasParseError, isNonexistentDate, isBlank });
        }
    }, [accessibility, side, hasParseError, isNonexistentDate, isBlank]);

    // Read from the change event rather than from `isBlank`: rc-picker also empties the text itself when it
    // resets a field to an empty value, which is not the user clearing it.
    const handleChange = useCallback(
        (e: ChangeEvent<HTMLInputElement>) => {
            setTypedText(e.target.value);
            // Typing gives the arrows back to the caret.
            onDeactivateGrid?.();
            if (side) {
                onFieldTyped?.(side);
            }
            onChange?.(e);
            if (side && e.target.value === "") {
                onFieldCleared?.(side);
            }
        },
        [onChange, side, onFieldTyped, onFieldCleared, onDeactivateGrid],
    );

    // While the calendar grid has an active cell, the arrow, Page and Home/End keys move it, and Enter picks it.
    // Otherwise rc-picker's own key handling (forwarded as onKeyDown) runs first; stopping propagation
    // afterwards for arrow/Home/End keys - without preventDefault - lets the browser move the caret normally
    // instead of DateFilterBody/DateFilterCore treating it as back/roving-focus navigation.
    const handleKeyDown = useCallback(
        (e: KeyboardEvent<HTMLInputElement>) => {
            if (side && activeCellId !== undefined && e.key === "Enter") {
                e.preventDefault();
                if (onSelectActiveCell?.(side)) {
                    return;
                }
            }
            // Down arrow sets the active cell to the field's period, Alt+Down also while there is one.
            if (
                side &&
                isGridNavigable &&
                isCalendarOpen &&
                !isNavigationPanel &&
                isArrowDownKey(e) &&
                (e.altKey || activeCellId === undefined)
            ) {
                e.preventDefault();
                e.stopPropagation();
                onActivateGrid?.(side);
                return;
            }
            if (
                activeCellId !== undefined &&
                isPeriodGridKey(e.key) &&
                !e.altKey &&
                !e.ctrlKey &&
                !e.metaKey
            ) {
                e.preventDefault();
                e.stopPropagation();
                onMoveActiveCell?.(e.key);
                return;
            }
            if (e.key === "Enter") {
                // This Enter confirms an input method's composition, not the field.
                if (e.nativeEvent.isComposing) {
                    return;
                }
                // rc-picker would confirm the field and move focus to the other one. Enter commits in place
                // instead, keeping the caret where the user is typing.
                if (side) {
                    onEnterCommit?.(side);
                }
                // The calendar is closed the way Escape closes it. Closing it through `open` alone makes rc-picker
                // finish the typed field as confirmed and move focus to the other one. Escape ends the interaction
                // without moving focus, and the value is already committed just above, as it is for Escape.
                if (isCalendarOpen) {
                    onKeyDown?.({ ...e, key: "Escape" });
                }
                return;
            }
            // With the calendar closed, Escape steps the form back instead and keeps nothing typed.
            if (e.key === "Escape" && side && isCalendarOpen) {
                onEscapeCommit?.(side);
            }
            // With time fields, Tab follows the page order to this side's time; rc-picker would jump to the other
            // date. Leaving the field still commits it.
            if (e.key === "Tab" && hasTimeField) {
                if (isCalendarOpen) {
                    e.stopPropagation();
                }
                return;
            }
            onKeyDown?.(e);

            if (isArrowKey(e) || e.key === "Home" || e.key === "End") {
                e.stopPropagation();
            }
            // rc-picker already closes its own calendar on Escape internally; without this, the event keeps
            // bubbling up to DateFilterBody, which would also step the form back to the option list. The Tab
            // branch is a deliberate extra guard so Tab-ing between the two fields, which the browser handles
            // natively, never also reaches the outer handlers' own key routing.
            if (isCalendarOpen && (e.key === "Escape" || e.key === "Tab")) {
                e.stopPropagation();
            }

            // rc-picker silently swallows every "open" request while the field is being typed into, so opening
            // the calendar via keyboard has to be detected explicitly here rather than relying on rc-picker's
            // own onOpenChange. Alt+ArrowDown rather than plain ArrowDown: it matches the ARIA combobox pattern's
            // "open the popup without moving focus" binding, and leaves bare ArrowDown to the caret while the
            // calendar is closed.
            if (!isCalendarOpen && e.altKey && isArrowDownKey(e)) {
                onRequestOpen?.();
            }
        },
        [
            onKeyDown,
            isCalendarOpen,
            onRequestOpen,
            onEnterCommit,
            onEscapeCommit,
            side,
            hasTimeField,
            activeCellId,
            isGridNavigable,
            isNavigationPanel,
            onActivateGrid,
            onMoveActiveCell,
            onSelectActiveCell,
        ],
    );

    return (
        <>
            {field ? (
                <label
                    className="gd-period-range-picker__label"
                    htmlFor={props.id}
                    onClick={handleLabelClick}
                >
                    {field.label}
                </label>
            ) : null}
            <span className="gd-period-range-picker__field">
                <span className="gd-icon-calendar" aria-hidden="true" />
                <input
                    ref={ref}
                    {...restProps}
                    date-range={side}
                    {...(field && isGridNavigable
                        ? {
                              role: "combobox",
                              "aria-haspopup": "grid" as const,
                              "aria-expanded": isCalendarOpen,
                              "aria-controls": isCalendarOpen ? accessibility?.panelsId : undefined,
                              "aria-activedescendant": activeCellId,
                          }
                        : {})}
                    onChange={handleChange}
                    onKeyDown={handleKeyDown}
                    // Follows the shown error rather than `hasParseError`, which changes on every keystroke: a
                    // field still being typed into is not announced as invalid until the user leaves it.
                    aria-invalid={field ? field.errorKind !== undefined : rcPickerInvalid}
                    aria-describedby={
                        field ? (field.errorKind === undefined ? field.hintId : field.errorId) : undefined
                    }
                />
            </span>
            {field ? <PeriodFieldError id={field.errorId} errorText={field.errorMessage} /> : null}
            {side ? accessibility?.renderTimeField?.(side) : null}
        </>
    );
});
AccessibleFieldInput.displayName = "AccessibleFieldInput";
