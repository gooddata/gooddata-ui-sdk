// (C) 2026 GoodData Corporation

import { type SyntheticEvent } from "react";

import { InputErrorMessage } from "../DateRangePicker/InputErrorMessage.js";

const keepFocus = (event: SyntheticEvent) => event.preventDefault();
const keepFromRangeSelector = (event: SyntheticEvent) => event.stopPropagation();

export interface IPeriodFieldErrorProps {
    id: string;
    errorText?: string;
}

/**
 * The error of a period range picker field, shown under its box.
 *
 * @remarks
 * Rendered even without an error, so that it also covers the empty space under a box when only the other
 * field shows one. A press on it keeps the focus where it is, and the click does not reach the range
 * selector, which would focus the start field and open the calendar.
 */
export function PeriodFieldError({ id, errorText }: IPeriodFieldErrorProps) {
    return (
        <div
            className="gd-period-range-picker__error"
            onMouseDown={keepFocus}
            onClick={keepFromRangeSelector}
        >
            <InputErrorMessage descriptionId={id} errorText={errorText} />
        </div>
    );
}
