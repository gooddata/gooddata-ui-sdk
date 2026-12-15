// (C) 2025-2026 GoodData Corporation

import { type KeyboardEvent, useCallback, useLayoutEffect, useMemo, useRef, useState } from "react";

import {
    FloatingArrow,
    FloatingPortal,
    type Middleware,
    safePolygon,
    useClick,
    useDelayGroup,
    useDismiss,
    useFocus,
    useHover,
    useInteractions,
} from "@floating-ui/react";

import { ConditionalScopedThemeProvider, useIsScopeThemed, useTheme } from "@gooddata/sdk-ui-theme-provider";

import { bem } from "../@utils/bem.js";
import { getClosestPortalRoot } from "../@utils/portalRoot.js";
import { useCloseOnEscape } from "../hooks/useCloseOnEscape.js";
import {
    FLOATING_ELEMENT_DATA_ATTR,
    useCloseOnOutsideClick,
    useRegisterFloatingAnchor,
} from "../hooks/useCloseOnOutsideClick.js";
import { useFloatingPosition } from "../UiFloatingElement/useFloatingPosition.js";

import { ARROW_HEIGHT, ARROW_WIDTH, HIDE_DELAY, SHOW_DELAY } from "./constants.js";
import { type Dimensions, type IUiTooltipProps } from "./types.js";
import {
    computeArrowOffset,
    computeTooltipShift,
    getDimensionsFromRect,
    getFlipFallbackOrder,
    getOppositeBasicPlacement,
} from "./utils.js";

const { b, e } = bem("gd-ui-kit-tooltip");

/**
 * @internal
 */
export function UiTooltip({
    id,
    anchor,
    content,
    behaviour = "tooltip",
    arrowPlacement = "top",
    triggerBy = [],
    hoverOpenDelay = SHOW_DELAY,
    hoverCloseDelay = HIDE_DELAY,
    showArrow = true,
    width,
    offset: offsetProp,
    optimalPlacement = false,
    accessibilityConfig,
    accessibilityHidden = false,
    variant = "default",
    disabled,
    isOpen: isOpenProp,
    onOpen,
    onClose,
    onOpenChange,
    component = "div",
    inlineAnchor = false,
    anchorWrapperStyles,
    anchorRole,
    closeOnAnchorClick = false,
    delayGroup = false,
}: IUiTooltipProps) {
    const [isOpenInternal, setIsOpen] = useState(false);
    const isControlled = isOpenProp !== undefined;
    const isOpen = !disabled && (isControlled ? isOpenProp : isOpenInternal || triggerBy.length === 0);

    const arrowRef = useRef<SVGSVGElement>(null);
    const themeFromContext = useTheme();
    const isScopeThemed = useIsScopeThemed();
    const theme = isScopeThemed ? themeFromContext : undefined;

    const handleOpenChange = useCallback(
        (open: boolean) => {
            setIsOpen(open);
            onOpenChange?.(open);
            if (open) {
                onOpen?.();
            } else {
                onClose?.();
            }
        },
        [onClose, onOpen, onOpenChange],
    );

    const handleClose = useCallback(() => {
        setIsOpen(false);
        onOpenChange?.(false);
        onClose?.();
    }, [onClose, onOpenChange]);

    // Custom shift middleware for tooltip arrow positioning
    const customShiftMiddleware: Middleware = useMemo(
        () => ({
            name: "customShift",
            fn(args) {
                if (behaviour === "popover") {
                    return {};
                }
                const { x, y, rects, middlewareData } = args;
                const currentFloatingDimensions = getDimensionsFromRect(rects?.floating);
                const enable = !middlewareData?.["flip"]?.index;
                const shift = computeTooltipShift(arrowPlacement, currentFloatingDimensions, enable, theme);
                return {
                    x: shift.x ? x + shift.x : x,
                    y: shift.y ? y + shift.y : y,
                };
            },
        }),
        [arrowPlacement, behaviour, theme],
    );

    // Use shared floating position hook
    const { refs, floatingStyles, zIndex, context, middlewareData } = useFloatingPosition({
        isOpen,
        onOpenChange: handleOpenChange,
        placement: getOppositeBasicPlacement(arrowPlacement, behaviour),
        offset: offsetProp ?? ARROW_HEIGHT,
        autoFlip: optimalPlacement,
        fallbackPlacements: optimalPlacement ? getFlipFallbackOrder(arrowPlacement, behaviour) : undefined,
        arrowRef: showArrow ? arrowRef : undefined,
        customMiddleware: [customShiftMiddleware],
    });

    // Get dimensions for width calculation
    const triggerDimensions = useMemo(() => {
        const rect = refs.reference.current?.getBoundingClientRect?.();
        return getDimensionsFromRect(rect ?? null);
    }, [refs.reference, isOpen]); // oxlint-disable-line react-hooks/exhaustive-deps

    // Use state + layoutEffect to get dimensions AFTER DOM paints
    // This fixes arrow positioning for *-end placements on initial render
    const [floatingDimensions, setFloatingDimensions] = useState<Dimensions>({ width: 0, height: 0 });
    useLayoutEffect(() => {
        if (isOpen && refs.floating.current) {
            const rect = refs.floating.current.getBoundingClientRect();
            setFloatingDimensions(getDimensionsFromRect(rect));
        } else {
            setFloatingDimensions({ width: 0, height: 0 });
        }
    }, [isOpen, refs.floating]);

    // Trigger events using floating-ui interactions (handles hover, focus, click).
    // When controlled the open state is owned by the parent, so the anchor's own
    // triggers are suppressed — otherwise an anchor that is shared with another
    // popover (e.g. the labels picker reusing the permission-menu button) would
    // toggle both.
    // useHover does not read the group delay on its own; it has to be passed in.
    const group = useDelayGroup(context, { enabled: delayGroup });
    const hover = useHover(context, {
        enabled: !isControlled && triggerBy.includes("hover"),
        move: false,
        handleClose: safePolygon({ requireIntent: true }),
        delay: delayGroup
            ? group.delay
            : {
                  open: hoverOpenDelay,
                  close: hoverCloseDelay,
              },
    });

    const focus = useFocus(context, {
        enabled: !isControlled && triggerBy.includes("focus"),
    });

    const click = useClick(context, {
        enabled: !isControlled && triggerBy.includes("click"),
    });

    // Outside press and Escape stay with the DOM-based hooks below. Stays enabled while closed:
    // the close it emits cancels a hover open that is still waiting on its delay.
    const anchorPressDismiss = useDismiss(context, {
        enabled: closeOnAnchorClick && !isControlled,
        referencePress: true,
        referencePressEvent: "click",
        outsidePress: false,
        escapeKey: false,
    });

    // Read the anchor lazily — floating-ui's `refs.reference` is a mutable
    // ref that only has a current value once the reference element mounts,
    // which is independent of our render cycle.
    const setFloatingWithAnchorRegistry = useRegisterFloatingAnchor(refs.setFloating, () =>
        refs.reference.current instanceof Element ? refs.reference.current : null,
    );

    // Outside-click / Escape close via DOM-based hooks rather than floating-ui's
    // useDismiss. useDismiss bails out whenever the press lands inside the parent
    // floating element's React tree (its `insideReactTree` guard) — so a popover
    // portalled inside a modal (e.g. the OLP share dialog) never closed on any
    // click within that modal (F1-2608). useCloseOnOutsideClick keys off real DOM
    // containment plus the floating-anchor registry, so it correctly ignores our
    // own subtree and nested child popups while still closing on sibling/outside
    // clicks. It stays enabled when controlled so the close request still flows
    // through handleClose → onOpenChange.
    useCloseOnOutsideClick(isOpen, handleClose, {
        floatingRef: refs.floating,
        anchorRef: refs.reference,
    });
    useCloseOnEscape(isOpen, handleClose);

    // A tooltip shown on its own hover/focus trigger must be dismissible with Escape without also
    // closing the surrounding dialog or dropdown (WCAG 1.4.13). Escape pressed within the anchor
    // bubbles through the anchor wrapper first: hide the tooltip there and stop the key, so the next
    // Escape reaches the container. Handlers inside the anchor still run first and can take the key
    // themselves (e.g. a trigger that closes its own panel). Controlled and always-open tooltips leave
    // Escape to their owner, and popovers stop Escape inside their own content (UiPopover).
    const dismissesOnEscapeFirst = behaviour === "tooltip" && !isControlled && triggerBy.length > 0;
    const handleAnchorKeyDown = useCallback(
        (event: KeyboardEvent<HTMLElement>) => {
            if (!isOpen || !dismissesOnEscapeFirst || event.key !== "Escape" || event.defaultPrevented) {
                return;
            }
            event.stopPropagation();
            handleClose();
        },
        [isOpen, dismissesOnEscapeFirst, handleClose],
    );

    const { getReferenceProps, getFloatingProps } = useInteractions([
        hover,
        focus,
        click,
        anchorPressDismiss,
    ]);

    // A popover renders in the closest portal root of its anchor, or in the body if there is none.
    // Screen readers then do not announce that container again when focus goes back to it.
    // Null makes the portal wait for the anchor.
    const [popoverAnchor, setPopoverAnchor] = useState<HTMLElement | null>(null);
    const isPopover = behaviour === "popover";
    const setReference = useCallback(
        (node: HTMLElement | null) => {
            refs.setReference(node);
            if (isPopover) {
                setPopoverAnchor(node);
            }
        },
        [refs, isPopover],
    );
    const portalRoot = isPopover ? (popoverAnchor ? getClosestPortalRoot(popoverAnchor) : null) : undefined;

    const Component = component === "div" ? "div" : "span";

    return (
        <>
            <Component
                className={e("anchor", { inline: inlineAnchor })}
                ref={setReference}
                role={anchorRole}
                style={anchorWrapperStyles}
                {...getReferenceProps({ onKeyDown: handleAnchorKeyDown })}
            >
                {anchor}
            </Component>

            {/* Screen-reader copy of the content; skipped when accessibilityHidden (anchor conveys it). */}
            {accessibilityHidden ? null : (
                <span className="sr-only" id={id}>
                    {isOpen
                        ? typeof content === "function"
                            ? content({ onClose: handleClose, type: "screen-reader" })
                            : content
                        : null}
                </span>
            )}

            {isOpen ? (
                <FloatingPortal root={portalRoot}>
                    <ConditionalScopedThemeProvider>
                        <div
                            className={b({
                                // `max-width` wins over `width` in CSS. Apply the default cap only
                                // when the caller sets no width, and never to popovers, whose width
                                // comes from their own content surface.
                                defaultMaxWidth: behaviour === "tooltip" && width === undefined,
                                width: width === "same-as-anchor" ? "same-as-anchor" : false,
                                variant,
                            })}
                            ref={setFloatingWithAnchorRegistry}
                            style={{
                                zIndex,
                                ...floatingStyles,
                                width: width === "same-as-anchor" ? triggerDimensions?.width : width,
                            }}
                            {...{ [FLOATING_ELEMENT_DATA_ATTR]: true }}
                            aria-hidden={accessibilityHidden || undefined}
                            aria-label={accessibilityConfig?.ariaLabel}
                            aria-labelledby={accessibilityConfig?.ariaLabelledBy}
                            aria-describedby={accessibilityConfig?.ariaDescribedBy}
                            aria-expanded={accessibilityConfig?.ariaExpanded}
                            role={accessibilityConfig?.role ?? "tooltip"}
                            {...getFloatingProps()}
                        >
                            {typeof content === "function"
                                ? content({ onClose: handleClose, type: "live" })
                                : content}

                            {showArrow ? (
                                <FloatingArrow
                                    staticOffset={computeArrowOffset(
                                        arrowPlacement,
                                        floatingDimensions,
                                        !middlewareData?.["flip"]?.index,
                                        theme,
                                    )}
                                    className={e("arrow")}
                                    ref={arrowRef}
                                    tipRadius={1}
                                    context={context}
                                    height={ARROW_HEIGHT}
                                    width={ARROW_WIDTH}
                                />
                            ) : null}
                        </div>
                    </ConditionalScopedThemeProvider>
                </FloatingPortal>
            ) : null}
        </>
    );
}
