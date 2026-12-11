// (C) 2026 GoodData Corporation

import { type ChangeEvent, type ReactNode, forwardRef } from "react";

import { type IAccessibilityConfigBase } from "../../typings/accessibility.js";
import { accessibilityConfigToAttributes } from "../../typings/utilities.js";
import { bem } from "../@utils/bem.js";

/**
 * @internal
 */
export type UiToggleLabelPosition = "start" | "end";

/**
 * @internal
 */
export interface IUiToggleProps {
    checked: boolean;
    onChange?: (event: ChangeEvent<HTMLInputElement>) => void;
    /**
     * Visible label. Without it, give the switch a name with `accessibilityConfig.ariaLabel`.
     */
    label?: ReactNode;
    /**
     * Side of the switch the label is on. Defaults to `end`.
     */
    labelPosition?: UiToggleLabelPosition;
    disabled?: boolean;
    id?: string;
    accessibilityConfig?: IAccessibilityConfigBase;
    dataTestId?: string;
}

const { b, e } = bem("gd-ui-kit-toggle");

/**
 * On/off switch. Renders a native checkbox with the `switch` role, so it works with a keyboard
 * and is announced as a switch.
 *
 * @internal
 */
export const UiToggle = forwardRef<HTMLInputElement, IUiToggleProps>(function UiToggle(
    {
        checked,
        onChange,
        label,
        labelPosition = "end",
        disabled = false,
        id,
        accessibilityConfig,
        dataTestId,
    },
    ref,
) {
    return (
        <label className={b({ labelPosition, isChecked: checked, isDisabled: disabled })}>
            <input
                // The spread goes first, so a caller role cannot replace the switch role.
                {...accessibilityConfigToAttributes(accessibilityConfig)}
                ref={ref}
                id={id}
                type="checkbox"
                role="switch"
                className={e("input")}
                checked={checked}
                disabled={disabled}
                onChange={onChange}
                readOnly={!onChange}
                data-testid={dataTestId}
            />
            <span className={e("track")} aria-hidden="true">
                <span className={e("knob")} />
            </span>
            {label ? <span className={e("label")}>{label}</span> : null}
        </label>
    );
});
