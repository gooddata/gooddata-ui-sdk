// (C) 2025-2026 GoodData Corporation

import { type MouseEvent, type Ref } from "react";

import cx from "classnames";
import { useIntl } from "react-intl";

import { QuestionMark } from "../../Icon/icons/QuestionMark.js";
import { ShortenedText } from "../../ShortenedText/ShortenedText.js";
import { Typography } from "../../Typography/Typography.js";
import { useIdPrefixed } from "../../utils/useId.js";
import { type SizeLarge, type SizeMedium, type SizeSmall } from "../@types/size.js";
import { UiIconButton } from "../UiIconButton/UiIconButton.js";
import { UiTooltip } from "../UiTooltip/UiTooltip.js";

/**
 * @internal
 */
export interface IUiSubmenuHeaderProps {
    title?: string;
    tooltipText?: string;
    onBack?: (e: MouseEvent<HTMLButtonElement>) => void;
    onClose?: (e: MouseEvent<HTMLButtonElement>) => void;
    /** Ref to the back button, e.g. to focus it when the submenu opens. */
    backButtonRef?: Ref<HTMLButtonElement>;
    backAriaLabel?: string;
    closeAriaLabel?: string;
    useShortenedTitle?: boolean;
    textColor?: string;
    backgroundColor?: string;
    height?: SizeSmall | SizeMedium | SizeLarge;
    titleId?: string;
    /**
     * Heading element of the title. Defaults to `"h3"`; the title looks the same either way.
     */
    titleLevel?: "h2" | "h3";
}

/**
 * Unified submenu header: optional back button, title, and optional close button.
 * @internal
 */
export function UiSubmenuHeader({
    title = "",
    tooltipText,
    onBack,
    onClose,
    backButtonRef,
    backAriaLabel,
    closeAriaLabel,
    useShortenedTitle,
    textColor,
    backgroundColor,
    height = "medium",
    titleId,
    titleLevel = "h3",
}: IUiSubmenuHeaderProps) {
    const heightClass = cx({
        "gd-ui-kit-submenu-header--large": height === "large",
        "gd-ui-kit-submenu-header--medium": height === "medium",
        "gd-ui-kit-submenu-header--small": height === "small",
    });

    const backButtonSize = "small";
    const closeButtonSize = "small";

    return (
        <div
            className={cx("gd-ui-kit-submenu-header", heightClass)}
            style={{ backgroundColor: backgroundColor, color: textColor }}
        >
            {onBack ? (
                <UiIconButton
                    ref={backButtonRef}
                    icon={"navigateLeft"}
                    variant="bare"
                    size={backButtonSize}
                    onClick={onBack}
                    label={backAriaLabel}
                    dataId={"s-submenu-header-back-button"}
                    dataTestId={"s-submenu-header-back-button"}
                />
            ) : null}

            <div className={cx("gd-ui-kit-submenu-header__title")} data-testid="drill-filters-section">
                {useShortenedTitle ? (
                    <ShortenedText
                        tagName={titleLevel}
                        className={cx("gd-ui-kit-submenu-header__title-text")}
                        id={titleId}
                    >
                        {title}
                    </ShortenedText>
                ) : (
                    <Typography
                        tagName={titleLevel}
                        variant="h3"
                        className={cx("gd-ui-kit-submenu-header__title-text")}
                        id={titleId}
                    >
                        {title}
                    </Typography>
                )}
                {tooltipText ? <TitleTooltip tooltipText={tooltipText} /> : null}
            </div>

            {onClose ? (
                <UiIconButton
                    size={closeButtonSize}
                    variant="bare"
                    icon="close"
                    label={closeAriaLabel}
                    onClick={onClose}
                    dataId={"s-submenu-header-close-button"}
                    dataTestId={"s-submenu-header-close-button"}
                />
            ) : null}
        </div>
    );
}

function TitleTooltip({ tooltipText }: { tooltipText: string }) {
    const intl = useIntl();
    const tooltipId = useIdPrefixed("submenu-header-tooltip");

    return (
        <UiTooltip
            id={tooltipId}
            triggerBy={["hover", "focus"]}
            arrowPlacement="left"
            optimalPlacement
            content={<div className="gd-ui-kit-submenu-header__title-tooltip-content">{tooltipText}</div>}
            anchor={
                <span
                    className="gd-ui-kit-submenu-header__title-tooltip-anchor"
                    role="img"
                    tabIndex={0}
                    aria-label={intl.formatMessage({ id: "uiKit.submenuHeader.tooltip.ariaLabel" })}
                    aria-describedby={tooltipId}
                >
                    <QuestionMark
                        className="gd-ui-kit-submenu-header__title-tooltip-icon"
                        width={14}
                        height={14}
                        color="var(--gd-palette-complementary-6)"
                        ariaHidden
                    />
                </span>
            }
            offset={10}
            anchorWrapperStyles={{ lineHeight: 0, width: "fit-content" }}
        />
    );
}
