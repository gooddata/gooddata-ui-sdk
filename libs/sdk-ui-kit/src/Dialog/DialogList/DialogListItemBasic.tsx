// (C) 2022-2026 GoodData Corporation

import { type KeyboardEvent, useCallback, useMemo } from "react";

import cx from "classnames";

import { simplifyText } from "@gooddata/util";

import { Bubble } from "../../Bubble/Bubble.js";
import { BubbleHoverTrigger } from "../../Bubble/BubbleHoverTrigger.js";
import { ShortenedText } from "../../ShortenedText/ShortenedText.js";
import { isActionKey } from "../../utils/events.js";

import { type IDialogListItemComponentProps } from "./typings.js";

const ICON_TOOLTIP_ALIGN_POINTS = [
    { align: "cr cl", offset: { x: 10, y: 0 } },
    { align: "cl cr", offset: { x: -10, y: 0 } },
];

const TEXT_TOOLTIP_ALIGN_POINTS = [
    { align: "tc bc", offset: { x: 0, y: 0 } },
    { align: "bc tc", offset: { x: 0, y: 0 } },
];

/**
 * @internal
 */
export function DialogListItemBasic({
    item,
    className,
    onClick,
    onDelete,
    keyboardNavigation,
}: IDialogListItemComponentProps) {
    const {
        id,
        title,
        subtitle,
        isDisabled = false,
        isClickable = true,
        isDeletable = true,
        icon,
        action,
        deleteTooltipText,
        badgeAfter,
    } = item;

    const rootClassNames = useMemo(
        () =>
            cx(
                "gd-dialog-list-item-basic",
                "s-dialog-list-item-basic",
                `s-dialog-list-item-${simplifyText(id)}`,
                {
                    clickable: !isDisabled && isClickable,
                    disabled: isDisabled,
                    "gd-dialog-list-item-basic--keyboard-navigable": !!keyboardNavigation,
                },
                className,
            ),
        [id, isClickable, isDisabled, className, keyboardNavigation],
    );
    const showDeleteButton = useMemo(
        () => (!isDisabled || !!action) && isDeletable,
        [isDisabled, isDeletable, action],
    );

    const handleItemClick = useCallback(() => {
        if (!isDisabled && isClickable) {
            onClick?.(item);
        }
    }, [isDisabled, isClickable, item, onClick]);

    const handleItemDelete = useCallback(() => {
        if (!isDisabled && isDeletable) {
            onDelete?.(item);
        }
    }, [isDisabled, isDeletable, item, onDelete]);

    const isItemButton = !!keyboardNavigation && !isDisabled && isClickable;
    const isDeleteIconButton = !!keyboardNavigation && !isDisabled;
    // A list without keyboard navigation keeps its old roles, which are not ARIA roles.
    const legacyRole = (role: string) => (keyboardNavigation ? undefined : role);

    const deleteButton = showDeleteButton ? (
        <div className="gd-dialog-list-item-delete">
            <BubbleHoverTrigger showDelay={0} hideDelay={0}>
                <span
                    role={isDeleteIconButton ? "button" : legacyRole("icon-delete")}
                    tabIndex={isDeleteIconButton ? 0 : undefined}
                    aria-label={
                        isDeleteIconButton ? keyboardNavigation.getDeleteButtonLabel(item) : undefined
                    }
                    className={cx("gd-dialog-list-item-delete-icon s-dialog-list-item-delete-icon", {
                        disabled: isDisabled,
                    })}
                    onClick={handleItemDelete}
                    onKeyDown={isDeleteIconButton ? onActionKey(handleItemDelete) : undefined}
                />
                {deleteTooltipText ? (
                    <Bubble className="bubble-primary" alignPoints={ICON_TOOLTIP_ALIGN_POINTS}>
                        {deleteTooltipText}
                    </Bubble>
                ) : null}
            </BubbleHoverTrigger>
        </div>
    ) : null;

    return (
        <div role={keyboardNavigation ? "listitem" : "dialog-list-item"} className={rootClassNames}>
            {/* The row lays out from the right, so the delete icon comes first. From the keyboard it
                follows the row, in reading order. */}
            {keyboardNavigation ? null : deleteButton}
            {action ? <div className="gd-dialog-list-item-action">{action}</div> : null}
            <div
                role={isItemButton ? "button" : legacyRole("dialog-list-item-content")}
                id={keyboardNavigation?.getItemElementId(item)}
                tabIndex={isItemButton ? 0 : undefined}
                className="gd-dialog-list-item-content s-dialog-list-item-content"
                onClick={handleItemClick}
                onKeyDown={isItemButton ? onActionKey(handleItemClick) : undefined}
            >
                {icon ? <div className="gd-dialog-list-item-icon">{icon}</div> : null}
                <div className="gd-dialog-list-item-text s-dialog-list-item-text">
                    <div className="gd-dialog-list-item-title s-dialog-list-item-title">
                        <ShortenedText
                            className="gd-dialog-list-item-shortened-text"
                            tooltipAlignPoints={TEXT_TOOLTIP_ALIGN_POINTS}
                        >
                            {title}
                        </ShortenedText>
                        {badgeAfter ? (
                            <div className="gd-dialog-list-item-badge-after">{badgeAfter}</div>
                        ) : null}
                    </div>
                    {subtitle ? (
                        <div className="gd-dialog-list-item-subtitle s-dialog-list-item-subtitle">
                            <ShortenedText
                                className="gd-dialog-list-item-shortened-text"
                                tooltipAlignPoints={TEXT_TOOLTIP_ALIGN_POINTS}
                            >
                                {subtitle}
                            </ShortenedText>
                        </div>
                    ) : null}
                </div>
            </div>
            {keyboardNavigation ? deleteButton : null}
        </div>
    );
}

function onActionKey(action: () => void) {
    return (event: KeyboardEvent) => {
        if (isActionKey(event)) {
            event.preventDefault();
            action();
        }
    };
}
