// (C) 2026 GoodData Corporation

import { type KeyboardEvent, type ReactNode, type Ref } from "react";

import cx from "classnames";

import { ShortenedText } from "../../ShortenedText/ShortenedText.js";
import { type IAlignPoint } from "../../typings/positioning.js";
import { isActionKey } from "../../utils/events.js";
import { useIdPrefixed } from "../../utils/useId.js";
import { bem } from "../@utils/bem.js";
import { useDisabledButton } from "../@utils/useDisabledButton.js";
import { UiTooltip } from "../UiTooltip/UiTooltip.js";

const { b, e } = bem("gd-ui-kit-control-button");

const TITLE_TOOLTIP_ALIGN_POINTS: IAlignPoint[] = [
    { align: "tc bc", offset: { x: 0, y: -2 } },
    { align: "cc tc", offset: { x: 0, y: 10 } },
    { align: "bl tr", offset: { x: -2, y: -8 } },
];

/**
 * @internal
 */
export interface IUiControlButtonProps {
    title: string;
    titleClassName?: string;
    subtitle?: ReactNode;
    subtitleClassName?: string;
    icon?: ReactNode;
    titleExtension?: ReactNode;
    subtitleExtension?: ReactNode;
    /**
     * `"stacked"` (default): title above subtitle, chevron beside subtitle.
     * `"row"`: single full-width line, flat background, chevron pinned right.
     */
    layout?: "stacked" | "row";
    hideChevron?: boolean;
    isOpen?: boolean;
    isDraggable?: boolean;
    isDragging?: boolean;
    isError?: boolean;
    /** Warning styling only; pair with `warningTooltip` to explain it. */
    isWarning?: boolean;
    /** Already-localized warning explanation. */
    warningTooltip?: string;
    disabled?: boolean;
    /**
     * Already-localized string. When set together with `disabled`, a tooltip is wired up and
     * `aria-describedby` points at it.
     */
    disabledTooltip?: string;
    onClick?: () => void;
    className?: string;
    "data-testid"?: string;
    buttonRef?: Ref<HTMLDivElement>;
    buttonId?: string;
    dropdownId?: string;
    /**
     * Overrides the accessible name. When omitted, the name is derived from the rendered title.
     */
    ariaLabel?: string;
    /**
     * Already-localized note.
     * The button shows this note as its accessible description, not in its accessible name.
     */
    ariaDescription?: string;
    /**
     * The button adds these ids to the internal tooltip id. They do not replace it.
     */
    ariaDescribedBy?: string;
}

/**
 * Generic dropdown trigger primitive. One source of truth for filter-bar button visuals;
 * consumed by both attribute filter buttons and parameter controls.
 *
 * Owns: layout, visual states, keyboard activation, ARIA contract.
 *
 * Does NOT own: lifecycle states (loading/filtering), count display, error-icon swap, domain i18n.
 *
 * @internal
 */
export function UiControlButton({
    title,
    titleClassName,
    subtitle,
    subtitleClassName,
    icon,
    titleExtension,
    subtitleExtension,
    layout = "stacked",
    hideChevron,
    isOpen,
    isDraggable,
    isDragging,
    isError,
    isWarning,
    warningTooltip,
    disabled,
    disabledTooltip,
    onClick,
    className,
    "data-testid": dataTestId,
    buttonRef,
    buttonId,
    dropdownId,
    ariaLabel,
    ariaDescription,
    ariaDescribedBy,
}: IUiControlButtonProps) {
    const tooltipId = useIdPrefixed("gd-ui-kit-control-button-tooltip");
    const descriptionId = useIdPrefixed("gd-ui-kit-control-button-description");
    const showDisabledTooltip = !!disabled && !!disabledTooltip;
    const showWarningTooltip = !!isWarning && !!warningTooltip && !showDisabledTooltip;
    const showTooltip = showDisabledTooltip || showWarningTooltip;
    const hasSubtitle = subtitle !== undefined || subtitleExtension !== undefined;
    // Trailing colon on the label, only when a subtitle follows it.
    const showLabelColon = layout === "row" && hasSubtitle;
    const describedByIds = [
        showTooltip ? tooltipId : null,
        ariaDescription ? descriptionId : null,
        ariaDescribedBy,
    ].filter(Boolean);
    const describedBy = describedByIds.length > 0 ? describedByIds.join(" ") : undefined;

    const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
        if (!isActionKey(event)) {
            return;
        }
        event.preventDefault();
        event.stopPropagation();
        onClick?.();
    };
    const disabledButtonProps = useDisabledButton<HTMLDivElement>({
        isDisabled: !!disabled,
        isEnabledExplicitly: disabled === false,
        onClick,
        onKeyDown,
        containedKeys: "activation",
        propagatesDisabledClick: true,
    });

    const button = (
        <div
            id={buttonId}
            ref={buttonRef}
            className={cx(
                b({
                    layout,
                    hideChevron: !!hideChevron,
                    isOpen: !!isOpen,
                    isDraggable: !!isDraggable,
                    isDragging: !!isDragging,
                    isError: !!isError,
                    isWarning: !!isWarning,
                    disabled: !!disabled,
                }),
                className,
            )}
            role="button"
            tabIndex={0}
            aria-haspopup="dialog"
            aria-expanded={isOpen}
            aria-controls={isOpen ? dropdownId : undefined}
            aria-describedby={describedBy}
            aria-label={ariaLabel}
            data-testid={dataTestId}
            {...disabledButtonProps}
        >
            {icon ? <div className={e("icon")}>{icon}</div> : null}
            <div className={e("content")}>
                <div className={e("title-row")}>
                    <div className={e("title", { withColon: showLabelColon })}>
                        <ShortenedText
                            tooltipAlignPoints={TITLE_TOOLTIP_ALIGN_POINTS}
                            className={titleClassName}
                        >
                            {title}
                        </ShortenedText>
                    </div>
                    {titleExtension}
                </div>
                {hasSubtitle ? (
                    <div className={e("subtitle-row")}>
                        {typeof subtitle === "string" ? (
                            <div className={e("subtitle")}>
                                <ShortenedText
                                    tooltipAlignPoints={TITLE_TOOLTIP_ALIGN_POINTS}
                                    className={subtitleClassName}
                                >
                                    {subtitle}
                                </ShortenedText>
                            </div>
                        ) : (
                            subtitle
                        )}
                        {subtitleExtension}
                    </div>
                ) : null}
            </div>
            {ariaDescription ? (
                <span id={descriptionId} hidden>
                    {ariaDescription}
                </span>
            ) : null}
        </div>
    );

    if (showTooltip) {
        return (
            <UiTooltip
                id={tooltipId}
                anchor={button}
                content={showWarningTooltip ? warningTooltip : disabledTooltip}
                triggerBy={showWarningTooltip ? ["hover", "focus"] : ["focus"]}
                arrowPlacement="top"
                showArrow
                disabled={!!isOpen}
            />
        );
    }

    return button;
}
