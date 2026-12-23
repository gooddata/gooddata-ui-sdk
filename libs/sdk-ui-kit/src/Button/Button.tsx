// (C) 2007-2026 GoodData Corporation

import { type MouseEventHandler, type ReactNode, forwardRef, useCallback, useMemo } from "react";

import cx from "classnames";

import { ValidationContextStore } from "@gooddata/sdk-ui";
import { simplifyText } from "@gooddata/util";

import { type IButtonProps } from "./typings.js";

const getGeneratedTestId = (effectiveValue: ReactNode, title: string, ariaLabel: string) => {
    if (effectiveValue && typeof effectiveValue === "string") {
        return `${simplifyText(effectiveValue)}`;
    }
    return ariaLabel ? `${simplifyText(ariaLabel)}` : `${simplifyText(title)}`;
};

function Icon({ icon }: { icon: string | undefined }) {
    if (!icon) {
        return null;
    }

    return <span className={cx("gd-button-icon", icon)} data-testid="gd-button-icon" aria-hidden="true" />;
}

/**
 * @internal
 */
export const Button = forwardRef<HTMLElement, IButtonProps>(function Button(
    {
        className,
        describedByFromValidation: isDescribedByFromValidation = false,
        disabled = false,
        onClick = () => {},
        tabIndex = 0,
        tagName = "button",
        type = "button",
        id,
        title,
        iconLeft,
        iconRight,
        accessibilityConfig,
        dataId,
        dataTestId,
        intent,
        size,
        variant,
        value,
        children,
    },
    ref,
) {
    const {
        isExpanded,
        popupId,
        ariaLabel,
        ariaLabelledBy,
        ariaDescribedBy: ariaDescribedByFromConfig,
        popupType,
        ariaHaspopup,
        role = "button",
        ariaControls,
        ariaExpanded,
        ariaPressed,
        ariaCurrent,
        ariaDisabled,
        ariaInvalid,
    } = accessibilityConfig ?? {};

    const ariaDropdownProps = {
        ...(popupId && isExpanded ? { "aria-controls": popupId } : {}),
        ...(ariaHaspopup ? { "aria-haspopup": ariaHaspopup } : {}),
        ...(popupId ? { "aria-haspopup": popupType ?? !!popupId } : {}),
        ...(isExpanded === undefined ? {} : { "aria-expanded": isExpanded }),
    };

    const ariaDropdownAttributesFromConfig = {
        ...ariaDropdownProps,
        // override calculated dropdown props by explicit overrides from props, when set
        ...(ariaControls === undefined ? {} : { "aria-controls": ariaControls }),
        ...(ariaExpanded === undefined ? {} : { "aria-expanded": ariaExpanded }),
    };

    const handleClick = useCallback<MouseEventHandler>(
        (e) => {
            if (disabled) {
                return;
            }
            onClick(e);
        },
        [disabled, onClick],
    );

    const describedByFromValidation = ValidationContextStore.useContextStoreOptional((ctx) =>
        ctx
            .getInvalidDatapoints({ recursive: true })
            .map((datapoint) => datapoint.id)
            .join(" "),
    );

    const ariaDescribedBy = isDescribedByFromValidation
        ? [describedByFromValidation, ariaDescribedByFromConfig].filter(Boolean).join(" ") || undefined
        : ariaDescribedByFromConfig;

    const effectiveValue = useMemo(() => value ?? children, [children, value]);
    const testId = dataTestId || getGeneratedTestId(effectiveValue, title ?? "", ariaLabel ?? "");

    const classNames = useMemo(() => {
        const generatedSeleniumClass =
            effectiveValue && typeof effectiveValue === "string" ? `s-${simplifyText(effectiveValue)}` : "";

        return cx([
            "gd-button",
            generatedSeleniumClass,
            className,
            {
                [`gd-button-${variant}`]: !!variant,
                [`gd-button-${size}`]: !!size,
                [`gd-button-${intent}`]: !!intent,
                disabled: disabled,
            },
        ]);
    }, [className, disabled, effectiveValue, intent, size, variant]);

    const TagName = tagName as any;
    return (
        <TagName
            id={id}
            data-id={dataId}
            data-testid={testId}
            ref={ref}
            title={title}
            className={classNames}
            type={type}
            onClick={handleClick}
            aria-disabled={ariaDisabled ?? disabled}
            aria-label={ariaLabel}
            aria-labelledby={ariaLabelledBy}
            aria-describedby={ariaDescribedBy}
            aria-pressed={ariaPressed}
            aria-current={ariaCurrent}
            aria-invalid={ariaInvalid}
            {...ariaDropdownAttributesFromConfig}
            // Native buttons ignore tabIndex: callers pass positive and negative values that must not take effect.
            // The explicit 0 is there because WebKit's Tab skips buttons without a tabindex.
            tabIndex={tagName === "button" ? 0 : tabIndex}
            {...(tagName !== "button" || role !== "button" ? { role } : {})}
        >
            <Icon icon={iconLeft} />

            {effectiveValue ? <span className="gd-button-text">{effectiveValue}</span> : null}

            <Icon icon={iconRight} />
        </TagName>
    );
});
