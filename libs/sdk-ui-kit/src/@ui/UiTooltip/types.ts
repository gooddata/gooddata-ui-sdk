// (C) 2025-2026 GoodData Corporation

import { type CSSProperties, type ReactNode } from "react";

import { type IAccessibilityConfigBase } from "../../typings/accessibility.js";

/**
 * @internal
 */
export type TooltipArrowPlacement =
    | "top"
    | "top-start"
    | "top-end"
    | "bottom"
    | "bottom-start"
    | "bottom-end"
    | "left"
    | "left-start"
    | "left-end"
    | "right"
    | "right-start"
    | "right-end";

/**
 * @internal
 */
export interface IUiTooltipProps {
    /** Tooltip content id */
    id?: string;
    /** Position of the tooltip arrow relative to the tooltip, controls also the position of the tooltip */
    arrowPlacement?: TooltipArrowPlacement;

    /** Anchor element to be used as reference for the tooltip */
    anchor: ReactNode;

    /** Content to be rendered inside the tooltip */
    content: ReactNode | ((args: { onClose: () => void; type: "screen-reader" | "live" }) => ReactNode);

    /** Whether tooltip should show on hover, focus or click */
    triggerBy?: Array<"hover" | "focus" | "click">;

    /** Delay in milliseconds before showing tooltip on hover */
    hoverOpenDelay?: number;

    /** Delay in milliseconds before hiding tooltip after hover out */
    hoverCloseDelay?: number;

    /** Whether to show the arrow pointer */
    showArrow?: boolean;

    /**
     * Width of the tooltip in pixels, 'same-as-anchor' to match anchor width. If not specified, the
     * tooltip is as wide as its content, but no wider than `--gd-tooltip-maxWidth` (300px by default).
     * A value set here is a fixed width and also removes that cap.
     */
    width?: number | "same-as-anchor";

    /** Distance in pixels between tooltip and anchor element, default is arrow height */
    offset?: number;

    /** Whether tooltip should automatically adjust position if it would render outside viewport */
    optimalPlacement?: boolean;

    /** ARIA attributes configuration for accessibility */
    accessibilityConfig?: IAccessibilityConfigBase;
    /**
     * When true, the tooltip is purely visual — hidden from assistive technologies (the anchor conveys it).
     * @defaultValue false
     */
    accessibilityHidden?: boolean;
    /**
     * Tooltip styling variant
     * @defaultValue "default"
     */
    variant?: "default" | "error" | "none";
    /**
     * Tooltip behaviour of position
     */
    behaviour?: "tooltip" | "popover";

    /** If the tooltip is disabled, only the anchor element will be shown */
    disabled?: boolean;
    /**
     * Occurs when the tooltip is opened
     */
    onOpen?: () => void;
    /**
     * Occurs when the tooltip is closed
     */
    onClose?: () => void;
    /**
     * The component to use for the tooltip.
     */
    component?: "div" | "span";

    /**
     * Controls the open state of the tooltip, overrides the triggerBy prop if set.
     * In controlled mode the anchor's own hover/focus/click triggers are
     * suppressed — open state is driven solely by this prop — but outside-click
     * and Escape still request a close via `onOpenChange`.
     */
    isOpen?: boolean;

    /**
     * Fires whenever an interaction requests an open-state change (anchor
     * triggers when uncontrolled, outside-click / Escape always). Pair with
     * `isOpen` to drive the tooltip from the parent.
     */
    onOpenChange?: (open: boolean) => void;

    /**
     * When true, the anchor wrapper collapses to its content and centers it
     * (`display: inline-flex; align-items: center`). Use for inline/icon anchors that would
     * otherwise ride high on the wrapper's block line-box. `anchorWrapperStyles` still applies
     * on top and can override.
     * @defaultValue false
     */
    inlineAnchor?: boolean;

    /**
     * Custom styles for the anchor wrapper element
     */
    anchorWrapperStyles?: CSSProperties;

    /**
     * Role of the anchor wrapper element. Use "none" when the wrapper sits in a container
     * that allows only specific child roles, for example a menu.
     */
    anchorRole?: "none";

    /**
     * Close the tooltip when the anchor is clicked. Uncontrolled mode only.
     * @defaultValue false
     */
    closeOnAnchorClick?: boolean;

    /**
     * Take the hover delays from an enclosing floating-ui `FloatingDelayGroup` instead of
     * `hoverOpenDelay` / `hoverCloseDelay`. Sibling tooltips in the group open instantly while one
     * of them was recently open.
     * @defaultValue false
     */
    delayGroup?: boolean;
}

export type Dimensions = { width: number; height: number };

export type PlacementShift = { x?: number; y?: number };
