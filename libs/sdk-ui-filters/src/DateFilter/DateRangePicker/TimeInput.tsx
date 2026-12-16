// (C) 2025-2026 GoodData Corporation

import cx from "classnames";
import moment, { type Moment } from "moment/moment.js";

import { useId } from "@gooddata/sdk-ui-kit";

import { TIME_FORMAT, TIME_FORMAT_WITH_SECONDS } from "../constants/Platform.js";
import { useTimeField } from "../utils/useTimeField.js";

import { InputErrorMessage } from "./InputErrorMessage.js";
import { type IInputAccessibilityConfig, type ITime } from "./types.js";

export interface ITimeInputProps {
    value?: ITime;
    inputLabel: string;
    onChange: (time: ITime | undefined, shouldSubmitForm?: boolean) => void;
    accessibilityConfig: IInputAccessibilityConfig;
    errorText?: string;
    isMobile: boolean;
    withoutApply?: boolean;
    withSeconds?: boolean;
}

const padTo2Digits = (num: number) => String(num).padStart(2, "0");

const stringifyTime = (time: ITime | undefined, withSeconds: boolean) => {
    if (time === undefined) {
        return undefined;
    }
    const base = `${padTo2Digits(time.hours!)}:${padTo2Digits(time.minutes!)}`;
    return withSeconds ? `${base}:${padTo2Digits(time.seconds ?? 0)}` : base;
};

const asTime = (time: Moment | undefined, withSeconds: boolean): ITime | undefined =>
    time?.isValid()
        ? {
              hours: time.hours(),
              minutes: time.minutes(),
              ...(withSeconds ? { seconds: time.seconds() } : {}),
          }
        : undefined;

export function TimeInput({
    value,
    inputLabel,
    onChange,
    accessibilityConfig,
    errorText,
    isMobile,
    withoutApply,
    withSeconds = false,
}: ITimeInputProps) {
    const timeFormat = withSeconds ? TIME_FORMAT_WITH_SECONDS : TIME_FORMAT;
    const toTime = (text: string) => asTime(moment(text, timeFormat), withSeconds);

    const inputLabelId = useId();
    const inputErrorId = useId();

    const hasError = errorText !== undefined;

    const timeFieldProps = useTimeField({
        value: stringifyTime(value, withSeconds) ?? "",
        withSeconds,
        // A valid time clears the error at once. On mobile the time is reported as it is typed.
        shouldCommitOnChange: (text) => isMobile || (hasError && toTime(text) !== undefined),
        onCommit: (text, trigger) => onChange(toTime(text), trigger === "enter"),
        ignoreEnter: withoutApply,
    });

    return (
        <div className="gd-date-range-column gd-date-range-column--with-time">
            <label id={inputLabelId}>{inputLabel}</label>
            <span
                className={cx(
                    "gd-date-range-picker-input",
                    "gd-date-range-picker-input-time",
                    "s-date-range-picker-input-time",
                    {
                        "gd-date-range-picker-input-error": !!errorText,
                        "has-error": !!errorText,
                    },
                )}
            >
                <span className="gd-icon-clock" aria-hidden="true" />
                <input
                    {...timeFieldProps}
                    className="input-text"
                    aria-label={accessibilityConfig.ariaLabel}
                    aria-labelledby={inputLabelId}
                    aria-describedby={errorText ? inputErrorId : accessibilityConfig.inputHintId}
                    {...(errorText ? { "aria-invalid": true } : {})}
                />
            </span>
            <InputErrorMessage descriptionId={inputErrorId} errorText={errorText} />
        </div>
    );
}
