// (C) 2026 GoodData Corporation

import { type MouseEvent, type ReactNode, forwardRef, useId } from "react";

import { type IAccessibilityConfigBase } from "../../typings/accessibility.js";
import { type IconType } from "../@types/icon.js";
import { getActionAriaAttributes } from "../@utils/actionAccessibility.js";
import { ActionControl } from "../@utils/ActionControl.js";
import { ActionIconTile, ActionTrailingIcon } from "../@utils/ActionIcon.js";
import { bem } from "../@utils/bem.js";

const { b, e } = bem("gd-ui-kit-action-card");

/**
 * @internal
 */
export type UiActionCardVariant = "raised" | "flat";

/**
 * @internal
 */
export type UiActionCardTitleLevel = "h2" | "h3" | "h4" | "h5" | "h6";

/**
 * @internal
 */
export interface IUiActionCardProps {
    title: string;
    description?: string;
    /**
     * `"raised"` is a filled surface with a shadow. `"flat"` shows only an outline until the pointer is on it.
     * Defaults to `"raised"`.
     */
    variant?: UiActionCardVariant;
    /**
     * Decorative picture above the title. The card hides it from assistive technology.
     */
    media?: ReactNode;
    /**
     * Icon in a filled tile above the title. Not rendered when `media` is set.
     */
    iconBefore?: IconType;
    /**
     * Icon at the end of the title row. Defaults to `"arrowRight"`.
     */
    iconAfter?: IconType;
    /**
     * Destination. With `href` the card is a link. Without it the card is a button.
     */
    href?: string;
    target?: "_blank" | "_self";
    onClick?: (event: MouseEvent<HTMLElement>) => void;
    /**
     * Text for screen readers only, after the description. For example "Opens in a new tab."
     */
    assistiveText?: string;
    /**
     * Heading element of the title. Defaults to `"h3"`.
     */
    titleLevel?: UiActionCardTitleLevel;
    /**
     * Shows a skeleton with the dimensions of the content. The card does not react to input.
     */
    isLoading?: boolean;
    tabIndex?: number;
    accessibilityConfig?: IAccessibilityConfigBase;
    dataTestId?: string;
}

/**
 * @internal
 */
export const UiActionCard = forwardRef<HTMLButtonElement | HTMLAnchorElement, IUiActionCardProps>(
    (
        {
            title,
            description,
            variant = "raised",
            media,
            iconBefore,
            iconAfter = "arrowRight",
            href,
            target,
            onClick,
            assistiveText,
            titleLevel: Title = "h3",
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
        const hasDescription = !!description || !!assistiveText;
        const className = b({ variant, isLoading, isExternal: target === "_blank", hasMedia: !!media });

        const content = (
            <>
                {media ? (
                    <span className={e("media")} aria-hidden="true">
                        {media}
                    </span>
                ) : iconBefore ? (
                    <span className={e("icon")} aria-hidden="true">
                        <ActionIconTile icon={iconBefore} size={28} isLoading={isLoading} />
                    </span>
                ) : null}
                <div className={e("body")}>
                    <div className={e("header")}>
                        <Title className={e("title")} id={titleId}>
                            <span className={e("skeleton-text")}>{title}</span>
                        </Title>
                        <span className={e("icon-after")} aria-hidden="true">
                            <ActionTrailingIcon icon={iconAfter} />
                        </span>
                    </div>
                    {hasDescription ? (
                        <p className={e("description")} id={descriptionId}>
                            {description ? <span className={e("skeleton-text")}>{description}</span> : null}
                            {assistiveText ? (
                                <span className={e("assistive-text")}> {assistiveText}</span>
                            ) : null}
                        </p>
                    ) : null}
                </div>
            </>
        );

        if (isLoading) {
            return (
                <div className={className} aria-busy="true" data-testid={dataTestId}>
                    {content}
                </div>
            );
        }

        const control = {
            ref,
            href,
            target,
            onClick,
            tabIndex,
            dataTestId,
            ...getActionAriaAttributes(accessibilityConfig, titleId, [hasDescription && descriptionId]),
        };

        // A heading is not valid content of a button. The button is an empty layer over the content.
        return href === undefined ? (
            <div className={className}>
                {content}
                <ActionControl {...control} className={e("trigger")} />
            </div>
        ) : (
            <ActionControl {...control} className={className}>
                {content}
            </ActionControl>
        );
    },
);

UiActionCard.displayName = "UiActionCard";
