// (C) 2026 GoodData Corporation

import { type MouseEvent, forwardRef, useId } from "react";

import { type IAccessibilityConfigBase } from "../../typings/accessibility.js";
import { type IconType } from "../@types/icon.js";
import { getActionAriaAttributes } from "../@utils/actionAccessibility.js";
import { ActionControl } from "../@utils/ActionControl.js";
import { ActionIconTile, ActionTrailingIcon } from "../@utils/ActionIcon.js";
import { bem } from "../@utils/bem.js";

const { b, e } = bem("gd-ui-kit-action-row");

/**
 * @internal
 */
export type UiActionRowLayout = "stacked" | "inline";

/**
 * @internal
 */
export type UiActionRowSurface = "plain" | "outlined";

/**
 * @internal
 */
export interface IUiActionRowProps {
    title: string;
    /**
     * Second text. In the `"stacked"` layout it is below the title. In the `"inline"` layout it is not rendered.
     */
    description?: string;
    /**
     * Secondary text between the title and the end of the row. Only in the `"inline"` layout.
     */
    meta?: string;
    /**
     * Icon in a filled tile at the start of the row.
     */
    iconBefore?: IconType;
    /**
     * Text before the icon at the end of the row.
     */
    trailingLabel?: string;
    /**
     * Icon at the end of the row. Defaults to `"arrowRight"`.
     */
    iconAfter?: IconType;
    /**
     * `"stacked"` puts the description below the title and lets both wrap.
     * `"inline"` keeps the row on one line and truncates the title.
     * Defaults to `"stacked"`.
     */
    layout?: UiActionRowLayout;
    /**
     * `"outlined"` is a filled surface with an outline. Defaults to `"plain"`.
     */
    surface?: UiActionRowSurface;
    /**
     * Destination. With `href` the row is a link. Without it the row is a button.
     */
    href?: string;
    target?: "_blank" | "_self";
    onClick?: (event: MouseEvent<HTMLElement>) => void;
    /**
     * Shows a skeleton with the dimensions of the content. The row does not react to input.
     */
    isLoading?: boolean;
    tabIndex?: number;
    accessibilityConfig?: IAccessibilityConfigBase;
    dataTestId?: string;
}

/**
 * @internal
 */
export const UiActionRow = forwardRef<HTMLButtonElement | HTMLAnchorElement, IUiActionRowProps>(
    (
        {
            title,
            description,
            meta,
            iconBefore,
            trailingLabel,
            iconAfter = "arrowRight",
            layout = "stacked",
            surface = "plain",
            href,
            target,
            onClick,
            isLoading = false,
            tabIndex = 0,
            accessibilityConfig,
            dataTestId,
        },
        ref,
    ) => {
        const id = useId();
        const titleId = `${id}-title`;
        const descriptionId = `${id}-description`;
        const trailingId = `${id}-trailing`;
        const className = b({ layout, surface, isLoading });
        const isInline = layout === "inline";
        const hasDescription = isInline ? !!meta : !!description;

        const content = (
            <span className={e("content")}>
                {iconBefore ? (
                    <span className={e("icon")} aria-hidden="true">
                        <ActionIconTile icon={iconBefore} size={32} isLoading={isLoading} />
                    </span>
                ) : null}
                <span className={e("text")}>
                    <span className={e("title")} id={titleId}>
                        <span className={e("skeleton-text")}>{title}</span>
                    </span>
                    {!isInline && description ? (
                        <span className={e("description")} id={descriptionId}>
                            <span className={e("skeleton-text")}>{description}</span>
                        </span>
                    ) : null}
                </span>
                {isInline && meta ? (
                    <span className={e("meta")} id={descriptionId}>
                        {meta}
                    </span>
                ) : null}
                <span className={e("trailing")}>
                    {trailingLabel ? <span id={trailingId}>{trailingLabel}</span> : null}
                    <span className={e("icon-after")} aria-hidden="true">
                        <ActionTrailingIcon icon={iconAfter} />
                    </span>
                </span>
            </span>
        );

        if (isLoading) {
            return (
                <div className={className} aria-busy="true" data-testid={dataTestId}>
                    {content}
                </div>
            );
        }

        return (
            <ActionControl
                ref={ref}
                className={className}
                href={href}
                target={target}
                onClick={onClick}
                tabIndex={tabIndex}
                dataTestId={dataTestId}
                {...getActionAriaAttributes(accessibilityConfig, titleId, [
                    hasDescription && descriptionId,
                    !!trailingLabel && trailingId,
                ])}
            >
                {content}
            </ActionControl>
        );
    },
);

UiActionRow.displayName = "UiActionRow";
