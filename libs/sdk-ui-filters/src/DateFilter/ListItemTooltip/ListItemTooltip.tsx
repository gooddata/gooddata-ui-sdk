// (C) 2007-2026 GoodData Corporation

import { type HTMLProps } from "react";

import cx from "classnames";

import { Bubble, BubbleHoverTrigger, type IAlignPoint } from "@gooddata/sdk-ui-kit";

interface IListItemTooltipProps extends HTMLProps<HTMLSpanElement> {
    bubbleAlignPoints: IAlignPoint[];
}

export function ListItemTooltip({
    children,
    className,
    bubbleAlignPoints,
    ...restProps
}: IListItemTooltipProps) {
    return (
        <span className={cx("gd-list-item-tooltip", className)} {...restProps}>
            <BubbleHoverTrigger className="gd-list-item-tooltip-trigger">
                <span
                    className="gd-icon-circle-question gd-list-item-tooltip-icon"
                    data-testid="list-item-tooltip-icon"
                />
                <Bubble alignPoints={bubbleAlignPoints}>{children}</Bubble>
            </BubbleHoverTrigger>
        </span>
    );
}
