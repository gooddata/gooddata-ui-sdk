// (C) 2024-2026 GoodData Corporation

import { type KeyboardEvent, type MouseEvent, type ReactNode, forwardRef } from "react";

import { useIntl } from "react-intl";

import { simplifyText } from "@gooddata/util";

import { LoadingSpinner } from "../../LoadingSpinner/LoadingSpinner.js";
import { uiButtonMessages } from "../../locales.js";
import { type IAccessibilityConfigBase } from "../../typings/accessibility.js";
import { accessibilityConfigToAttributes } from "../../typings/utilities.js";
import { type IconType } from "../@types/icon.js";
import { type SizeLarge, type SizeMedium, type SizeSmall, type SizeXLarge } from "../@types/size.js";
import {
    type VariantDanger,
    type VariantDropdownInline,
    type VariantLink,
    type VariantLinkDimmed,
    type VariantPopOut,
    type VariantPrimary,
    type VariantSecondary,
    type VariantTertiary,
    type VariantTooltip,
} from "../@types/variant.js";
import { bem } from "../@utils/bem.js";
import { useDisabledButton } from "../@utils/useDisabledButton.js";
import { UiIcon } from "../UiIcon/UiIcon.js";

/**
 * @internal
 */
export interface IUiButtonAccessibilityConfig extends IAccessibilityConfigBase {
    iconAriaHidden?: boolean;
}

/**
 * @internal
 */
export interface IUiButtonProps {
    id?: string;
    size?: SizeSmall | SizeMedium | SizeLarge | SizeXLarge;
    variant?:
        | VariantPrimary
        | VariantSecondary
        | VariantTertiary
        | VariantPopOut
        | VariantDanger
        | VariantTooltip
        | VariantLink
        | VariantLinkDimmed
        | VariantDropdownInline;
    disableIconAnimation?: boolean;
    iconBefore?: IconType;
    iconBeforeSize?: number;
    badgeAfter?: number | string;
    iconAfter?: IconType;
    iconAfterSize?: number;
    label: string;
    type?: "button" | "submit" | "reset";
    isDisabled?: boolean;
    /**
     * @deprecated Doesn't do anything. Use `isPending` instead.
     */
    isLoading?: boolean;
    isPending?: boolean;
    isSelected?: boolean;
    tooltip?: ReactNode;
    onClick?: (e: MouseEvent<HTMLButtonElement>) => void;
    onKeyDown?: (e: KeyboardEvent<HTMLButtonElement>) => void;
    dataId?: string;
    dataTestId?: string;
    accessibilityConfig?: IUiButtonAccessibilityConfig;
    maxWidth?: number;
    tabIndex?: number;
    /**
     * When true, the button is focused on mount via the native HTML
     * `autofocus` attribute. Use sparingly — best fit is the safest
     * action in a confirmation dialog so accidental Enter presses cancel
     * rather than confirm a destructive action.
     */
    autoFocus?: boolean;
}

const { b, e } = bem("gd-ui-kit-button");

const getGeneratedTestId = (label: string, ariaLabel: string) => {
    return ariaLabel ? `${simplifyText(ariaLabel)}` : `${simplifyText(label)}`;
};

/**
 * @internal
 */
export const UiButton = forwardRef<HTMLButtonElement, IUiButtonProps>(
    (
        {
            id,
            size = "medium",
            variant = "secondary",
            tabIndex = 0,
            label,
            type,
            isDisabled,
            isSelected,
            isLoading,
            isPending,
            disableIconAnimation,
            iconBefore,
            iconBeforeSize: iconBeforeSizeProp,
            iconAfter,
            iconAfterSize: iconAfterSizeProp,
            badgeAfter,
            onClick,
            onKeyDown,
            dataId,
            dataTestId,
            accessibilityConfig,
            maxWidth,
            autoFocus,
        },
        ref,
    ) => {
        const iconBeforeSize = iconBeforeSizeProp ?? (size === "small" ? 16 : 18);
        const iconAfterSize = iconAfterSizeProp ?? (size === "small" ? 16 : 18);
        const hasIconBefore = !!iconBefore;
        const hasIconAfter = !!iconAfter;

        const testId = dataTestId || getGeneratedTestId(label, accessibilityConfig?.ariaLabel ?? "");
        const isUnavailable = isDisabled === true || isPending === true;
        const disabledButtonProps = useDisabledButton({
            isDisabled: isUnavailable,
            onClick,
            onKeyDown,
        });

        return (
            <button
                id={id}
                ref={ref}
                type={type}
                className={b({
                    size,
                    variant,
                    isLoading: isLoading ?? false,
                    isPending: isPending ?? false,
                    hasIconBefore,
                    hasIconAfter,
                    isSelected: isSelected ?? false,
                    isDisabled: isDisabled === true && isPending !== true,
                })}
                tabIndex={tabIndex}
                autoFocus={autoFocus && !isUnavailable}
                {...disabledButtonProps}
                data-id={dataId}
                data-testid={testId}
                {...accessibilityConfigToAttributes(accessibilityConfig)}
            >
                {iconBefore ? (
                    <UiIcon
                        type={iconBefore}
                        size={iconBeforeSize}
                        accessibilityConfig={{ ariaHidden: accessibilityConfig?.iconAriaHidden }}
                        disableAnimation={disableIconAnimation}
                    />
                ) : null}
                <span className={e("text")} data-testid={`${testId}-label`} style={{ maxWidth }}>
                    {label}
                </span>
                {badgeAfter !== undefined && typeof badgeAfter === "number" ? (
                    <span className={e("badge-number")} data-testid={`${testId}-badge`}>
                        ({badgeAfter})
                    </span>
                ) : null}
                {badgeAfter !== undefined && typeof badgeAfter === "string" ? (
                    <span className={e("badge-text")} data-testid={`${testId}-badge`}>
                        {badgeAfter}
                    </span>
                ) : null}
                {iconAfter ? (
                    <UiIcon
                        type={iconAfter}
                        size={iconAfterSize}
                        accessibilityConfig={{ ariaHidden: accessibilityConfig?.iconAriaHidden }}
                        disableAnimation={disableIconAnimation}
                    />
                ) : null}
                {isPending ? <UiButtonPendingIndicator /> : null}
            </button>
        );
    },
);

UiButton.displayName = "UiButton";

/**
 * Extracted into a component because many current tests do not hook up `<IntlProvider />` in them
 * (or do not use global `render()` function). `useIntl()` would otherwise throw there.
 */
function UiButtonPendingIndicator() {
    const intl = useIntl();

    return (
        <span
            className={e("pending-indicator")}
            role="progressbar"
            aria-label={intl.formatMessage(uiButtonMessages.pending)}
        >
            <LoadingSpinner className="small" color="currentColor" />
        </span>
    );
}
