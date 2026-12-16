// (C) 2026 GoodData Corporation

import { type SyntheticEvent } from "react";

import { useTimeField } from "../utils/useTimeField.js";

import { PeriodFieldError } from "./PeriodFieldError.js";

export interface IPeriodTimeFieldProps {
    id: string;
    label: string;
    /** "HH:mm", or "HH:mm:ss" with seconds. */
    value: string;
    withSeconds: boolean;
    hintId: string;
    errorId: string;
    /** The time order error, when this field shows it. */
    errorText?: string;
    onFocus: () => void;
    /** Every time typed into the field, empty while it is cleared or not complete. */
    onChange: (time: string) => void;
    /** The field is left, or Enter is pressed in it, so the typed time counts. */
    onCommit: () => void;
    onEnter: () => void;
}

// The field sits inside rc-picker's range selector, which cancels a press on anything but its own inputs and opens
// the calendar on a click.
const keepFromRangeSelector = (event: SyntheticEvent) => event.stopPropagation();

/**
 * A start or end time typed into the Days tab of the period range picker, laid out like its date fields.
 */
export function PeriodTimeField({
    id,
    label,
    value,
    withSeconds,
    hintId,
    errorId,
    errorText,
    onFocus,
    onChange,
    onCommit,
    onEnter,
}: IPeriodTimeFieldProps) {
    const hasError = errorText !== undefined;
    const timeFieldProps = useTimeField({
        value,
        withSeconds,
        onTextChange: onChange,
        onCommit: (text, trigger) => {
            onCommit();
            // A cleared or half-typed time is not a time to apply.
            if (trigger === "enter" && text) {
                onEnter();
            }
        },
    });

    return (
        <div
            className="gd-period-range-picker__time"
            onMouseDown={keepFromRangeSelector}
            onClick={keepFromRangeSelector}
        >
            <label className="gd-period-range-picker__label" htmlFor={id}>
                {label}
            </label>
            <span className="gd-period-range-picker__field">
                <span className="gd-icon-clock" aria-hidden="true" />
                <input
                    {...timeFieldProps}
                    id={id}
                    className="s-period-range-picker-time"
                    onFocus={onFocus}
                    aria-invalid={hasError}
                    aria-describedby={hasError ? errorId : hintId}
                />
            </span>
            <PeriodFieldError id={errorId} errorText={errorText} />
        </div>
    );
}
