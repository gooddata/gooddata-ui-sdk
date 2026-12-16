// (C) 2025-2026 GoodData Corporation

import { type CSSProperties, useLayoutEffect, useRef, useState } from "react";

import { bem } from "../@utils/bem.js";

import { ChipActionButton } from "./ChipActionButton.js";
import { ChipContent } from "./ChipContent.js";
import { ChipDeleteButton } from "./ChipDeleteButton.js";
import { type IUiChipProps } from "./types.js";

const { b } = bem("gd-ui-kit-chip");

/**
 * @internal
 */
export function UiChip({
    label,
    tag,
    isDeletable = false,
    isActionable = false,
    isActive = false,
    isLocked = false,
    isExpandable = true,
    isDisabled = false,
    maxWidth,
    iconBefore,
    iconAfter,
    tooltip,
    actionIconTooltip,
    iconColor = "primary",
    onClick,
    onKeyDown,
    onDelete,
    onDeleteKeyDown,
    onAction,
    onActionKeyDown,
    accessibilityConfig,
    dataTestId,
    buttonRef,
    iconAction,
    variant = "normal",
    isFixedWidth = true,
    renderChipContent,
    renderActionButton,
}: IUiChipProps) {
    const [styleObj, setStyleObj] = useState<CSSProperties>();
    const defaultButtonRef = useRef<HTMLButtonElement>(null);
    const effectiveButtonRef = buttonRef || defaultButtonRef;

    useLayoutEffect(() => {
        if (!isFixedWidth) {
            setStyleObj(undefined);
            return;
        }
        const button = effectiveButtonRef.current;
        if (button) {
            // Reset width to auto to calculate the width of the label and tag
            button.style.width = "auto";
            const width = button.getBoundingClientRect().width;
            // Write the width back here. React skips the DOM write when the new width equals the old one.
            button.style.width = width > 0 ? `${width}px` : "";
            setStyleObj(width > 0 ? { width } : undefined);
        }
    }, [
        label,
        tag,
        effectiveButtonRef,
        isFixedWidth,
        isDisabled,
        isExpandable,
        isLocked,
        isDeletable,
        isActionable,
        iconBefore,
        iconAfter,
        variant,
    ]);

    const { deleteAriaLabel, deleteAriaDescribedBy, actionAriaLabel, actionAriaDescribedBy } =
        accessibilityConfig ?? {};

    const chipContent = (
        <ChipContent
            label={label}
            tag={tag}
            variant={variant}
            iconBefore={iconBefore}
            iconAfter={iconAfter}
            iconColor={iconColor}
            onClick={onClick}
            onKeyDown={onKeyDown}
            isActive={isActive}
            isLocked={isLocked}
            isExpandable={isExpandable}
            isDisabled={isDisabled}
            isDeletable={isDeletable}
            isActionable={isActionable}
            maxWidth={maxWidth}
            accessibilityConfig={accessibilityConfig}
            dataTestId={dataTestId}
            buttonRef={effectiveButtonRef}
            styleObj={styleObj}
            tooltip={tooltip}
        />
    );

    const actionButton = isDeletable ? (
        <ChipDeleteButton
            onDelete={onDelete}
            onDeleteKeyDown={onDeleteKeyDown}
            deleteAriaLabel={deleteAriaLabel}
            deleteAriaDescribedBy={deleteAriaDescribedBy}
            dataTestId={dataTestId}
        />
    ) : isActionable ? (
        <ChipActionButton
            onAction={onAction}
            onActionKeyDown={onActionKeyDown}
            actionIcon={iconAction}
            actionAriaLabel={actionAriaLabel}
            actionAriaDescribedBy={actionAriaDescribedBy}
            dataTestId={dataTestId}
            tooltip={actionIconTooltip}
        />
    ) : null;

    return (
        <div
            data-testid={dataTestId ? `${dataTestId}-container` : undefined}
            className={b({
                variant,
            })}
            style={{ maxWidth }}
        >
            {renderChipContent ? renderChipContent(chipContent) : chipContent}
            {actionButton && renderActionButton ? renderActionButton(actionButton) : actionButton}
        </div>
    );
}
