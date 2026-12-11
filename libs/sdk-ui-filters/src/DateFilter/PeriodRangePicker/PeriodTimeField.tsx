// (C) 2026 GoodData Corporation

import { type ChangeEvent, type KeyboardEvent, type SyntheticEvent, useEffect, useState } from "react";

import { isArrowKey, isEnterKey } from "@gooddata/sdk-ui-kit";

export interface IPeriodTimeFieldProps {
    id: string;
    label: string;
    /** "HH:mm", or "HH:mm:ss" with seconds. */
    value: string;
    withSeconds: boolean;
    hintId: string;
    errorId: string;
    hasError: boolean;
    onFocus: () => void;
    /** Every complete time typed into the field. */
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
    hasError,
    onFocus,
    onChange,
    onCommit,
    onEnter,
}: IPeriodTimeFieldProps) {
    // The time input reports an empty value until every part of the time is typed, and when it is cleared.
    const [text, setText] = useState(value);
    useEffect(() => {
        setText(value);
    }, [value]);

    const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
        setText(event.target.value);
        if (event.target.value) {
            onChange(event.target.value);
        }
    };

    // A field left incomplete or cleared shows its last complete time again.
    const handleBlur = () => {
        if (!text) {
            setText(value);
        }
        onCommit();
    };

    const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
        if (isEnterKey(event)) {
            // A cleared or half-typed time is not a time to apply.
            if (text) {
                onCommit();
                onEnter();
            }
        } else if (isArrowKey(event)) {
            // The arrows change the part of the time under the caret, not the focus in the dropdown.
            event.stopPropagation();
        }
    };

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
                    id={id}
                    type="time"
                    className="s-period-range-picker-time"
                    step={withSeconds ? 1 : undefined}
                    value={text}
                    onChange={handleChange}
                    onFocus={onFocus}
                    onBlur={handleBlur}
                    onKeyDown={handleKeyDown}
                    aria-invalid={hasError}
                    aria-describedby={hasError ? errorId : hintId}
                />
            </span>
        </div>
    );
}
